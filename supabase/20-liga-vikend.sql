-- 20 · Statistiky a tabulky z ceskyflorbal.cz i o víkendu: pátek, sobota, neděle ve 20:00 UTC (21:00/22:00 u nás)
-- + pondělní 5:00 (supabase/10-liga-tabulka.sql) pro konečné výsledky. Volá Edge Function „liga“ (dorost, starší žáci).
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'fbc-liga-vikend';
end $$;
select cron.schedule('fbc-liga-vikend', '0 20 * * 5,6,0',
  $c$select net.http_post(url := 'https://ownxkvdctaqnmmygwrko.supabase.co/functions/v1/liga', body := '{}'::jsonb)$c$);
