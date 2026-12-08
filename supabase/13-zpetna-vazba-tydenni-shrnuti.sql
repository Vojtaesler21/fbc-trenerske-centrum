-- =============================================================
-- 13 · Anonymní zpětná vazba hráčů na trénink + pondělní shrnutí minulého týdne do telefonu
--      (trenér: jeho kategorie, šéftrenér: celý klub, fyzio: zranění).
-- =============================================================

-- ---------- anonymní zpětná vazba: tabulka bez uid; k = otisk (hráč+trénink) jen proti dvojímu hlasování ----------
create table if not exists public.fb_anon (
  id bigserial primary key, sid text not null, cat text, rating int not null check (rating between 1 and 5),
  txt text, at timestamptz not null default now(), k text not null unique);
alter table public.fb_anon enable row level security;   -- bez politik: jen přes funkce níže

create or replace function public.fb_anon_send(p_sid text, p_rating int, p_txt text) returns void
language plpgsql security definer set search_path = public as $$
declare v_cat text;
begin
  if auth.uid() is null or not exists (select 1 from public.docs where path = 'px/' || auth.uid()::text and data->'ok' = 'true'::jsonb) then raise exception 'denied'; end if;
  if p_rating not between 1 and 5 or length(coalesce(p_sid, '')) not between 1 and 80 then raise exception 'bad input'; end if;
  select data->>'cat' into v_cat from public.docs where path = 'pub/' || p_sid;
  if not found then raise exception 'unknown session'; end if;
  insert into public.fb_anon (sid, cat, rating, txt, k) values (p_sid, v_cat, p_rating, nullif(left(trim(coalesce(p_txt, '')), 500), ''), md5(auth.uid()::text || '/' || p_sid))
  on conflict (k) do update set rating = excluded.rating, txt = excluded.txt, at = now();
end $$;
revoke all on function public.fb_anon_send(text, int, text) from public, anon;
grant execute on function public.fb_anon_send(text, int, text) to authenticated;

-- trenéři: souhrn po trénincích; texty jen od 2 odpovědí (ať se nedá poznat, kdo psal)
create or replace function public.fb_anon_list(p_days int default 21) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.docs where path = 'staff/' || auth.uid()::text and coalesce(data->>'role', '') <> 'pending') then raise exception 'denied'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('sid', sid, 'cat', max(cat), 'n', count(*), 'avg', round(avg(rating), 1),
           'txt', case when count(*) >= 2 then (select jsonb_agg(t order by random()) from unnest(array_agg(txt)) t where t is not null) else '[]'::jsonb end))
    from public.fb_anon where at > now() - make_interval(days => least(greatest(p_days, 1), 120)) group by sid), '[]'::jsonb);
end $$;
revoke all on function public.fb_anon_list(int) from public, anon;
grant execute on function public.fb_anon_list(int) to authenticated;

-- ---------- pondělní shrnutí (7:00) ----------
create or replace function public.push_week_summary(p_force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_from text := to_char(public.push_today() - 7, 'YYYY-MM-DD'); v_to text := to_char(public.push_today() - 1, 'YYYY-MM-DD');
  v_ref text := 'week/' || to_char(public.push_today(), 'YYYY-MM-DD'); r record; n int; inj int; k int := 0; v_all boolean; v_cats jsonb; v_med boolean;
begin
  if not p_force and (extract(isodow from now() at time zone 'Europe/Prague') <> 1 or extract(hour from now() at time zone 'Europe/Prague') <> 7) then return 0; end if;
  for r in select s.id, s.data from public.docs s where s.parent = 'staff' and coalesce(s.data->>'role', '') <> 'pending' and public.push_uuid(s.id) is not null loop
    v_cats := public.push_arr(r.data->'categories');
    v_all := (r.data->>'role') = 'head' or public.push_arr(r.data->'roles') ? 'head' or coalesce((r.data->>'admin')::boolean, false) or jsonb_array_length(v_cats) = 0;
    v_med := v_all or public.push_arr(r.data->'roles') ?| array['physio', 'sc', 'cathead'] or (r.data->>'role') in ('physio', 'sc', 'cathead');
    select count(*) into n from public.docs x where x.parent = 'sessions' and coalesce(x.data->>'src', '') <> 'self'
       and x.data->>'date' between v_from and v_to and (v_all or v_cats ? (x.data->>'cat'));
    select count(*) into inj from public.docs m join public.docs p on p.path = 'players/' || (m.data->>'pid')
     where m.parent = 'med' and coalesce(m.data->>'status', '') <> 'closed' and coalesce(m.data->>'kind', '') <> 'nemoc' and (v_all or v_cats ? (p.data->>'cat'));
    perform public.push_add(array[public.push_uuid(r.id)], 'week', 'Shrnutí minulého týdne',
      case when v_all then 'Celý klub: ' else '' end || n || ' tréninků' || case when v_med then ' · aktivní zranění: ' || inj else '' end || ' – report na Přehledu.',
      case when v_med and inj > 0 and (public.push_arr(r.data->'roles') ? 'physio' or r.data->>'role' = 'physio') then 'kondice-zraneni' else 'prehled' end, 'week', v_ref);
    k := k + 1;
  end loop;
  return k;
end $$;

do $$ begin perform cron.unschedule('fbc-push-week'); exception when others then null; end $$;
select cron.schedule('fbc-push-week', '0 5,6 * * 1', $$select public.push_week_summary()$$);
