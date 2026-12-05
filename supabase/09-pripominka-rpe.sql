-- 09 · Připomínka RPE po tréninku / zápase (navazuje na 07-oznameni-push.sql)
-- 20 minut až 3 hodiny po konci tréninku pošle hráči, který ještě nezadal RPE, oznámení „Jak těžký byl trénink?“.
-- Jen jednou za trénink (ref rpe/<id>), jen hráčům, kterým je trénink určen, a jen když mají oznámení zapnutá (prefs.rpe).

create or replace function public.push_rpe_reminder() returns int
language plpgsql security definer set search_path = public as $$
declare v_now timestamp := now() at time zone 'Europe/Prague'; n int := 0; t record; v_uids uuid[];
begin
  for t in
    select p.id as sid, p.data as d,
           ((p.data->>'date')::date + (p.data->>'start')::time
             + make_interval(mins => coalesce(nullif(p.data->>'duration', '')::numeric, 60)::int)) as ends
      from public.docs p
     where p.parent = 'pub'
       and coalesce(p.data->>'date', '') = to_char(public.push_today(), 'YYYY-MM-DD')
       and coalesce(p.data->>'start', '') ~ '^\d{1,2}:\d{2}$'
       and coalesce(p.data->>'type', '') in ('florbal', 'gym', 'kondice', 'pohyb', 'zapas')
       and coalesce(p.data->>'status', '') <> 'cancelled'
  loop
    if v_now < t.ends + interval '20 minutes' or v_now > t.ends + interval '3 hours' then continue; end if;
    v_uids := array(
      select u from public.push_train_uids(t.d) u
        join public.docs x on x.path = 'px/' || u::text
       where not (public.push_obj(public.push_obj(public.push_obj(x.data->'in')->'s')->t.sid) ? 'rpe')
         and not (public.push_obj(public.push_obj(public.push_obj(x.data->'in')->'r')->t.sid) ? 'rpe')
         and not exists (select 1 from public.docs s where s.path = 'sessions/' || t.sid
                          and public.push_obj(s.data->'rpe') ? (x.data->>'pid')));
    if coalesce(array_length(v_uids, 1), 0) = 0 then continue; end if;
    perform public.push_add(v_uids, 'rpe',
      case when t.d->>'type' = 'zapas' then 'Jak těžký byl zápas?' else 'Jak těžký byl trénink?' end,
      'Ohodnoť RPE 1–10 – zabere to 10 sekund.', 'plan', 'rpe', 'rpe/' || t.sid);
    n := n + coalesce(array_length(v_uids, 1), 0);
  end loop;
  return n;
end $$;

revoke all on function public.push_rpe_reminder() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'fbc-push-rpe';
end $$;
select cron.schedule('fbc-push-rpe', '*/10 * * * *', 'select public.push_rpe_reminder()');
