-- 22 · Upozornění před tréninkem a opakovaná připomínka RPE + známky (nahrazuje připomínku z 09).
-- Řídí se zveřejněným kalendářem (pub/*), takže přesuny a zrušení se počítají samy. Zprávy jen těm, komu je trénink určen.

-- 30 minut před tréninkem (nebo rezervovanou hodinou v gymu): „otevři si ho“
create or replace function public.push_start_reminder() returns int
language plpgsql security definer set search_path = public as $$
declare v_now timestamp := now() at time zone 'Europe/Prague'; n int := 0; t record; v_uids uuid[];
begin
  for t in
    select p.id as sid, p.data as d, ((p.data->>'date')::date + (p.data->>'start')::time) as starts
      from public.docs p
     where p.parent = 'pub'
       and coalesce(p.data->>'date', '') = to_char(public.push_today(), 'YYYY-MM-DD')
       and coalesce(p.data->>'start', '') ~ '^\d{1,2}:\d{2}$'
       and coalesce(p.data->>'type', '') in ('florbal', 'gym', 'kondice', 'pohyb', 'zapas')
       and coalesce(p.data->>'status', '') <> 'cancelled'
  loop
    if v_now < t.starts - interval '30 minutes' or v_now > t.starts then continue; end if;
    v_uids := array(select u from public.push_player_uids(array(select jsonb_array_elements_text(public.push_arr(t.d->'playerIds'))), t.d->>'cat') u
      where exists (select 1 from public.push_subs s where s.uid = u and s.prefs->>'train' is distinct from 'false')); -- kdo vypnul tréninky, nedostane nic
    perform public.push_add(v_uids, 'start', 'Za chvíli trénink', 'Začíná v ' || (t.d->>'start') || ' – otevři si ho v aplikaci.', 'dnes', 'start',
      'start/' || t.sid || '/' || (t.d->>'date') || '/' || (t.d->>'start'));
    n := n + coalesce(array_length(v_uids, 1), 0);
  end loop;
  for t in
    select g.uid, g.slot, g.day from public.gym_res g
     where g.day = public.push_today() and v_now between (g.day + g.slot::time) - interval '30 minutes' and (g.day + g.slot::time)
       -- druhá hodina po sobě: v gymu už je
       and not exists (select 1 from public.gym_res h where h.day = g.day and h.uid = g.uid and h.slot::time = g.slot::time - interval '1 hour')
       and exists (select 1 from public.push_subs s where s.uid = g.uid and s.prefs->>'train' is distinct from 'false')
  loop
    perform public.push_add(array[t.uid], 'start', 'Za chvíli gym', 'Máš rezervaci od ' || t.slot || ' – otevři si trénink v aplikaci.', 'dnes', 'start',
      'res/' || t.day || '/' || t.slot);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.push_start_reminder() from public, anon, authenticated;

-- 5 minut po konci a pak každou hodinu (8–22 h, nejdéle 48 h), dokud hráč nevyplní RPE nebo neoznačí, že nebyl
create or replace function public.push_rpe_reminder() returns int
language plpgsql security definer set search_path = public as $$
declare v_now timestamp := now() at time zone 'Europe/Prague'; n int := 0; t record; v_uids uuid[];
begin
  if extract(hour from v_now) < 8 or extract(hour from v_now) >= 22 then return 0; end if;
  for t in
    select p.id as sid, p.data as d,
           ((p.data->>'date')::date + (p.data->>'start')::time
             + make_interval(mins => coalesce(nullif(p.data->>'duration', '')::numeric, 60)::int)) as ends
      from public.docs p
     where p.parent = 'pub'
       and coalesce(p.data->>'date', '') >= greatest('2026-12-24', to_char(public.push_today() - 3, 'YYYY-MM-DD'))
       and coalesce(p.data->>'date', '') <= to_char(public.push_today(), 'YYYY-MM-DD')
       and coalesce(p.data->>'start', '') ~ '^\d{1,2}:\d{2}$'
       and coalesce(p.data->>'type', '') in ('florbal', 'gym', 'kondice', 'pohyb', 'zapas')
       and coalesce(p.data->>'status', '') <> 'cancelled'
  loop
    if v_now < t.ends + interval '5 minutes' or v_now >= t.ends + interval '48 hours' then continue; end if;
    v_uids := array(
      select u from public.push_player_uids(array(select jsonb_array_elements_text(public.push_arr(t.d->'playerIds'))), t.d->>'cat') u
        join public.docs x on x.path = 'px/' || u::text
       where not (public.push_obj(public.push_obj(public.push_obj(x.data->'in')->'s')->t.sid) ? 'rpe')
         and not (public.push_obj(public.push_obj(public.push_obj(x.data->'in')->'r')->t.sid) ? 'rpe')
         and coalesce(public.push_obj(public.push_obj(x.data->'in')->'s')->t.sid->>'att', '') not in ('absent', 'excused')
         and not exists (select 1 from public.docs s where s.path = 'sessions/' || t.sid
                          and (public.push_obj(s.data->'rpe') ? (x.data->>'pid')
                            or coalesce(s.data->'attendance'->>(x.data->>'pid'), '') in ('absent', 'excused'))));
    if coalesce(array_length(v_uids, 1), 0) = 0 then continue; end if;
    perform public.push_add(v_uids, 'rpe',
      case when t.d->>'type' = 'zapas' then 'Jak těžký byl zápas?' else 'Vyplň RPE a známku trenérovi' end,
      'RPE 1–10 = jak moc tě to zmohlo. Známka 1–5 jako ve škole = jak trénink vedl trenér.', 'plan', 'rpe',
      'rpe/' || t.sid || '/' || floor(extract(epoch from v_now - t.ends - interval '5 minutes') / 3600)::int);
    n := n + coalesce(array_length(v_uids, 1), 0);
  end loop;
  return n;
end $$;
revoke all on function public.push_rpe_reminder() from public, anon, authenticated;

do $$ begin perform cron.unschedule(jobid) from cron.job where jobname in ('fbc-push-rpe', 'fbc-push-start'); end $$;
select cron.schedule('fbc-push-rpe', '*/5 * * * *', 'select public.push_rpe_reminder()');
select cron.schedule('fbc-push-start', '*/5 * * * *', 'select public.push_start_reminder()');
