-- 14 · Živé rekordy: Realtime broadcast na soukromém kanálu „live-pr“.
-- Číst i posílat smí jen schválený člen klubu (hráč nebo trenér). Nic se neukládá do tabulek.
drop policy if exists live_pr_read on realtime.messages;
create policy live_pr_read on realtime.messages for select to authenticated
  using (realtime.topic() = 'live-pr' and public.push_approved(auth.uid()));
drop policy if exists live_pr_send on realtime.messages;
create policy live_pr_send on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'live-pr' and public.push_approved(auth.uid()));
