-- =============================================================
-- Registrace bez čekání: nový uživatel se rovnou dostane do aplikace
-- jako hráč (vidí jen svoje věci a zveřejněné tréninky, žádná klubová data).
-- Trenér ho pak může povýšit na trenéra nebo odebrat (status rejected).
-- =============================================================
drop policy if exists "members: request" on public.app_members;
create policy "members: request" on public.app_members for insert to authenticated
  with check (lower(email) = lower(auth.jwt() ->> 'email')
              and ((status = 'pending' and role is null) or (status = 'approved' and role = 'player')));

-- kdo dosud čekal na schválení, je rovnou uvnitř jako hráč
update public.app_members set status = 'approved', role = 'player', decided_at = now(), decided_by = 'auto'
 where status = 'pending';
