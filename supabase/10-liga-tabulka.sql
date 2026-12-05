-- 10 · Tabulka ligy z ceskyflorbal.cz — každé pondělí v 6:00 (UTC 5:00) zavolá Edge Function „liga“,
-- která stáhne tabulku soutěže a zapíše ji do docs cfg/liga (Přehled → Tabulka ligy).
grant select, insert, update on public.docs to service_role;  -- funkce „liga“ zapisuje cfg/liga (service_role je jen na serveru)
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'fbc-liga';
end $$;
select cron.schedule('fbc-liga', '0 5 * * 1',
  $c$select net.http_post(url := 'https://ownxkvdctaqnmmygwrko.supabase.co/functions/v1/liga', body := '{}'::jsonb)$c$);
