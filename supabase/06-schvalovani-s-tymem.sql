-- =============================================================
-- Schvalování s rolí a týmem. Nový uživatel čeká (nevidí nic),
-- trenér ho schválí jako hráče/trenéra a přiřadí tým.
-- =============================================================
-- registrace jen jako čekající
drop policy if exists "members: request" on public.app_members;
create policy "members: request" on public.app_members for insert to authenticated
  with check (lower(email) = lower(auth.jwt() ->> 'email') and status = 'pending' and role is null);

-- ID účtu podle e-mailu (jen pro trenéry) – potřeba pro propojení karty hráče / trenéra
create or replace function public.member_uid(p_email text) returns uuid
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'denied'; end if;
  return (select id from auth.users where lower(email) = lower(p_email) limit 1);
end $$;
revoke all on function public.member_uid(text) from public;
grant execute on function public.member_uid(text) to authenticated;

-- kdo byl automaticky vpuštěn jako hráč, vrací se ke schválení
update public.app_members set status = 'pending', role = null, decided_at = null, decided_by = null
 where decided_by = 'auto';
