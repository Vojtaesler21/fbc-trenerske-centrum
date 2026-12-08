-- =============================================================
-- 11 · Ranní připomínka wellness i pro trenéry, kteří si ho zapnuli (Moje karta → Moje wellness).
-- Rozšiřuje push_wellness_reminder z 07; cron 'fbc-push-wellness' zůstává (7:30 Praha).
-- =============================================================
create or replace function public.push_wellness_reminder(p_force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare v_today text := to_char(public.push_today(), 'YYYY-MM-DD'); n int; m int;
begin
  delete from public.push_queue where created_at < now() - interval '45 days';
  if not p_force and extract(hour from now() at time zone 'Europe/Prague') <> 7 then return 0; end if;
  insert into public.push_queue (uid, kind, title, body, go, tag, ref)
  select public.push_uuid(x.id), 'well', 'Ranní wellness', 'Vyplň, jak ses vyspal(a) a jak se cítíš – zabere to 20 sekund.', 'wellness', 'well', 'well/' || v_today
    from public.docs x
    join public.docs p on p.path = 'players/' || (x.data->>'pid')
   where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
     and coalesce(p.data->>'active', 'true') <> 'false'
     and exists (select 1 from public.push_subs s where s.uid = public.push_uuid(x.id))
     and not (public.push_obj(x.data->'in'->'w') ? v_today)
     and not exists (select 1 from public.docs w where w.parent = 'wellness' and w.data->>'date' = v_today
                      and public.push_obj(w.data->'entries') ? (x.data->>'pid'))
     and not exists (select 1 from public.push_queue q where q.uid = public.push_uuid(x.id) and q.ref = 'well/' || v_today);
  get diagnostics n = row_count;
  -- trenéři, kteří si wellness zapnuli v Moje karta (data/users/<uid>/wellcfg) a dnes ho ještě nemají
  insert into public.push_queue (uid, kind, title, body, go, tag, ref)
  select public.push_uuid(substr(c.parent, 12)), 'well', 'Tvoje ranní wellness', 'Zapnul(a) sis denní wellness – vyplň ho, zabere 20 sekund.', 'wellness', 'well', 'well/' || v_today
    from public.docs c
   where c.parent like 'data/users/%' and c.id = 'wellcfg' and (c.data->>'on') = 'true'
     and public.push_uuid(substr(c.parent, 12)) is not null
     and exists (select 1 from public.push_subs s where s.uid = public.push_uuid(substr(c.parent, 12)))
     and not exists (select 1 from public.docs w where w.path = c.parent || '/well_' || v_today)
     and not exists (select 1 from public.push_queue q where q.uid = public.push_uuid(substr(c.parent, 12)) and q.ref = 'well/' || v_today);
  get diagnostics m = row_count;
  return n + m;
end $$;
