-- =============================================================
-- 12 · Wellness: čas připomínky si volí hráč i trenér (výchozí 8:00); 2 dny bez wellness → hráči i jeho trenérům.
--      Rekordy: komu někdo přeskočil rekord, dostane oznámení; nový top 3 (váha nebo ×BW) → všem.
--      Živý kalendář: odkaz (.ics) s tajným tokenem pro telefon.
-- Navazuje na 07 a 11. Cron 'fbc-push-wellness' běží každých 15 minut.
-- =============================================================

create or replace function public.push_well_has(p_pid text, p_px jsonb, p_day text) returns boolean
language sql stable security definer set search_path = public as $$
  select (public.push_obj(p_px->'in'->'w') ? p_day)
      or exists (select 1 from public.docs w where w.parent = 'wellness' and w.data->>'date' = p_day
                  and public.push_obj(w.data->'entries') ? p_pid);
$$;

create or replace function public.push_wellness_reminder(p_force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_today text := to_char(public.push_today(), 'YYYY-MM-DD');
  v_d1 text := to_char(public.push_today() - 1, 'YYYY-MM-DD');
  v_d2 text := to_char(public.push_today() - 2, 'YYYY-MM-DD');
  v_now text := to_char(now() at time zone 'Europe/Prague', 'HH24:MI');
  n int; m int; k int := 0; r record;
begin
  delete from public.push_queue where created_at < now() - interval '45 days';
  if not p_force and (v_now < '05:00' or v_now > '21:30') then return 0; end if;
  -- hráči: od svého času (px.wtime, výchozí 08:00)
  insert into public.push_queue (uid, kind, title, body, go, tag, ref)
  select public.push_uuid(x.id), 'well', 'Ranní wellness', 'Vyplň, jak ses vyspal(a) a jak se cítíš – zabere to 20 sekund.', 'wellness', 'well', 'well/' || v_today
    from public.docs x
    join public.docs p on p.path = 'players/' || (x.data->>'pid')
   where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
     and coalesce(p.data->>'active', 'true') <> 'false'
     and (p_force or v_now >= coalesce(nullif(x.data->>'wtime', ''), '08:00'))
     and exists (select 1 from public.push_subs s where s.uid = public.push_uuid(x.id))
     and not public.push_well_has(x.data->>'pid', x.data, v_today)
     and not exists (select 1 from public.push_queue q where q.uid = public.push_uuid(x.id) and q.ref = 'well/' || v_today);
  get diagnostics n = row_count;
  -- trenéři se zapnutým wellness (data/users/<uid>/wellcfg), čas wellcfg.time
  insert into public.push_queue (uid, kind, title, body, go, tag, ref)
  select public.push_uuid(substr(c.parent, 12)), 'well', 'Tvoje ranní wellness', 'Zapnul(a) sis denní wellness – vyplň ho, zabere 20 sekund.', 'wellness', 'well', 'well/' || v_today
    from public.docs c
   where c.parent like 'data/users/%' and c.id = 'wellcfg' and (c.data->>'on') = 'true'
     and (p_force or v_now >= coalesce(nullif(c.data->>'time', ''), '08:00'))
     and public.push_uuid(substr(c.parent, 12)) is not null
     and exists (select 1 from public.push_subs s where s.uid = public.push_uuid(substr(c.parent, 12)))
     and not exists (select 1 from public.docs w where w.path = c.parent || '/well_' || v_today)
     and not exists (select 1 from public.push_queue q where q.uid = public.push_uuid(substr(c.parent, 12)) and q.ref = 'well/' || v_today);
  get diagnostics m = row_count;
  -- 2 dny bez wellness (včera i předevčírem): hráči + jeho trenérům, jednou denně od 10:00
  if p_force or v_now >= '10:00' then
    for r in
      select x.id, x.data->>'pid' pid, public.push_player_name(x.data->>'pid') nm
        from public.docs x join public.docs p on p.path = 'players/' || (x.data->>'pid')
       where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
         and coalesce(p.data->>'active', 'true') <> 'false'
         and not public.push_well_has(x.data->>'pid', x.data, v_d1)
         and not public.push_well_has(x.data->>'pid', x.data, v_d2)
         and not public.push_well_has(x.data->>'pid', x.data, v_today)
    loop
      perform public.push_add(array[public.push_uuid(r.id)], 'well', 'Wellness chybí 2 dny', 'Už 2 dny jsi nevyplnil(a) wellness – trenéři to vidí. Vyplň ho dnes.', 'wellness', 'well', 'well2/' || r.pid || '/' || v_today);
      perform public.push_add(public.push_player_coaches(r.pid), 'well', 'Chybí wellness', r.nm || ' už 2 dny nevyplnil(a) wellness.', 'h-' || r.pid, 'well2', 'well2/' || r.pid || '/' || v_today);
      k := k + 1;
    end loop;
  end if;
  return n + m + k;
end $$;

do $$ begin
  perform cron.unschedule('fbc-push-wellness');
exception when others then null; end $$;
select cron.schedule('fbc-push-wellness', '*/15 * * * *', $$select public.push_wellness_reminder()$$);

-- ---------- rekordy (pub/_rec: lifts.{lower,upper} = [[pid, jméno, kat, kg, opak., datum, bw, trenér, cvik], …]) ----------
create or replace function public.rec_uids(p_pid text) returns uuid[]
language sql stable security definer set search_path = public as $$
  select case when p_pid like 'self\_%' then array[public.push_uuid(substr(p_pid, 6))]
              else (select array_agg(u) from public.push_player_uids(array[p_pid], null) u) end;
$$;

create or replace function public.docs_rec_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k text; lbl text; o jsonb; nw jsonb; r jsonb; s jsonb; ro jsonb; kg numeric; okg numeric; ra int; rr int; v_all uuid[];
begin
  if new.path <> 'pub/_rec' or old is null or old.data->'lifts' is null then return null; end if;
  for k in select jsonb_object_keys(public.push_obj(new.data->'lifts')) loop
    lbl := case k when 'lower' then 'Lower body' when 'upper' then 'Upper body' else k end;
    o := public.push_arr(old.data->'lifts'->k); nw := public.push_arr(new.data->'lifts'->k);
    if jsonb_array_length(o) = 0 then continue; end if;
    for r in select * from jsonb_array_elements(nw) loop
      kg := (r->>3)::numeric;
      select e into ro from jsonb_array_elements(o) e where e->>0 = r->>0 limit 1;
      okg := coalesce((ro->>3)::numeric, 0);
      if kg <= okg then continue; end if;          -- jen nové nebo vyšší rekordy
      -- komu přeskočil: dřív měl ≥ starého výkonu, teď má míň než nový
      for s in select e from jsonb_array_elements(nw) e where e->>0 <> r->>0 and (e->>3)::numeric < kg and (e->>3)::numeric >= okg
                         and (okg > 0 or (e->>3)::numeric >= kg * 0.9) loop   -- nový v tabulce: jen ti, kdo byli těsně pod ním
        perform public.push_add(public.rec_uids(s->>0), 'rec', 'Překonaný rekord', (r->>1) || ' tě překonal(a) v ' || lbl || ': ' || (r->>3) || ' kg.', 'rekordy', 'rec', 'recx/' || k || '/' || (r->>0) || '/' || (r->>3));
      end loop;
      -- pořadí na váhu (absolutně) a na kg/BW, teď a předtím
      select 1 + count(*) into ra from jsonb_array_elements(nw) e where (e->>3)::numeric > kg;
      rr := null;
      if nullif(r->>6, '')::numeric > 0 then
        select 1 + count(*) into rr from jsonb_array_elements(nw) e where nullif(e->>6, '')::numeric > 0 and (e->>3)::numeric / (e->>6)::numeric > kg / (r->>6)::numeric;
      end if;
      if ra <= 3 or rr <= 3 then
        select array_agg(distinct uid) into v_all from public.push_subs;
        perform public.push_add(v_all, 'rec', 'Nový top 3 rekord 🏆', (r->>1) || ' · ' || lbl || ' ' || (r->>3) || ' kg' || case when ra <= 3 then ' · ' || ra || '. místo' else ' · ' || rr || '. místo na váhu' end, 'rekordy', 'rec', 'rec3/' || k || '/' || (r->>0) || '/' || (r->>3));
      end if;
    end loop;
  end loop;
  return null;
exception when others then
  raise warning 'docs_rec_push: %', sqlerrm;   -- oznámení nikdy nesmí zablokovat zápis
  return null;
end $$;

drop trigger if exists docs_rec_push on public.docs;
create trigger docs_rec_push after update on public.docs for each row when (new.path = 'pub/_rec') execute function public.docs_rec_push();

-- ---------- živý kalendář: GET /rest/v1/rpc/ical?t=<token>&apikey=<anon> → text/calendar ----------
create table if not exists public.ical_tokens (token text primary key, uid uuid not null unique, created_at timestamptz not null default now());
alter table public.ical_tokens enable row level security;   -- bez politik: jen přes funkce níže

create or replace function public.ical_token(p_new boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'denied'; end if;
  if p_new then delete from public.ical_tokens where uid = auth.uid(); end if;
  select token into t from public.ical_tokens where uid = auth.uid();
  if t is null then
    t := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    insert into public.ical_tokens (token, uid) values (t, auth.uid());
  end if;
  return t;
end $$;
revoke all on function public.ical_token(boolean) from public, anon;
grant execute on function public.ical_token(boolean) to authenticated;

-- PostgREST: doména "*/*" = odpověď pro jakýkoli Accept (kalendáře posílají */*), typ určí response.headers
do $$ begin create domain public."*/*" as bytea; exception when duplicate_object then null; end $$;

create or replace function public.ical_esc(s text) returns text language sql immutable as $$
  select replace(replace(replace(replace(replace(coalesce(s, ''), '\', '\\'), ';', '\;'), ',', '\,'), chr(13), ''), chr(10), '\n');
$$;

drop function if exists public.ical(text);
create or replace function public.ical(t text) returns public."*/*"
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid; v_px jsonb; v_pid text; v_cat text; v_staff jsonb; v_cats jsonb; nl text := chr(13) || chr(10);
  o text; r record; d date; st timestamp;
begin
  perform set_config('response.headers', '[{"Content-Type": "text/calendar; charset=utf-8"}, {"Cache-Control": "max-age=900"}]', true);
  select uid into v_uid from public.ical_tokens where token = t;
  o := 'BEGIN:VCALENDAR' || nl || 'VERSION:2.0' || nl || 'PRODID:-//FBC Strakonice//Trenerske centrum//CS' || nl || 'CALSCALE:GREGORIAN' || nl
    || 'X-WR-CALNAME:FBC Strakonice' || nl || 'X-WR-TIMEZONE:Europe/Prague' || nl || 'REFRESH-INTERVAL;VALUE=DURATION:PT1H' || nl;
  if v_uid is null then return convert_to(o || 'END:VCALENDAR' || nl, 'UTF8'); end if;
  select data into v_px from public.docs where path = 'px/' || v_uid::text and data->'ok' = 'true'::jsonb;
  select data into v_staff from public.docs where path = 'staff/' || v_uid::text and coalesce(data->>'role', '') <> 'pending';
  if v_px is not null then
    v_pid := v_px->>'pid'; select data->>'cat' into v_cat from public.docs where path = 'players/' || v_pid;
  end if;
  v_cats := public.push_arr(v_staff->'categories');
  for r in
    select x.id, x.data from public.docs x
     where x.data->>'date' >= to_char(current_date - 60, 'YYYY-MM-DD')
       and ((v_staff is not null and x.parent = 'sessions' and coalesce(x.data->>'src', '') <> 'self'
             and (jsonb_array_length(v_cats) = 0 or v_cats ? (x.data->>'cat')))
         or (v_staff is null and v_pid is not null and x.parent = 'pub' and x.id not like '\_%'
             and (public.push_arr(x.data->'playerIds') ? v_pid or (jsonb_array_length(public.push_arr(x.data->'playerIds')) = 0 and x.data->>'cat' = v_cat))))
     order by x.data->>'date' limit 1500
  loop
    begin d := (r.data->>'date')::date; exception when others then continue; end;
    o := o || 'BEGIN:VEVENT' || nl || 'UID:' || r.id || '@fbc-strakonice' || nl || 'DTSTAMP:' || to_char(now() at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"') || nl;
    if coalesce(r.data->>'start', '') ~ '^\d{1,2}:\d{2}$' then
      st := d + (r.data->>'start')::time;
      o := o || 'DTSTART;TZID=Europe/Prague:' || to_char(st, 'YYYYMMDD"T"HH24MI"00"') || nl
             || 'DTEND;TZID=Europe/Prague:' || to_char(st + make_interval(mins => coalesce(nullif(r.data->>'duration', '')::int, 60)), 'YYYYMMDD"T"HH24MI"00"') || nl;
    else
      o := o || 'DTSTART;VALUE=DATE:' || to_char(d, 'YYYYMMDD') || nl || 'DTEND;VALUE=DATE:' || to_char(d + 1, 'YYYYMMDD') || nl;
    end if;
    o := o || 'SUMMARY:' || public.ical_esc(coalesce(nullif(r.data->>'title', ''), case r.data->>'type' when 'zapas' then 'Zápas' when 'gym' then 'Gym' else 'Trénink' end)) || nl;
    if coalesce(r.data->>'location', '') <> '' then o := o || 'LOCATION:' || public.ical_esc(r.data->>'location') || nl; end if;
    o := o || 'END:VEVENT' || nl;
  end loop;
  return convert_to(o || 'END:VCALENDAR' || nl, 'UTF8');
end $$;
revoke all on function public.ical(text) from public;
grant execute on function public.ical(text) to anon, authenticated;
