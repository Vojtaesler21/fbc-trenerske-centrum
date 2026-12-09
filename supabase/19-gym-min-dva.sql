-- 19 · Dobrovolný gym: pátek 12:30–17:00 (poslední úsek 16:30–17:00), minimálně 2 na hodinu nebo schválení trenérem.
-- Hodina s 1 člověkem „čeká na dalšího“, dokud se někdo nepřidá, nebo ji trenér neschválí (approved).

alter table public.gym_res add column if not exists approved boolean not null default false;

create or replace function public.gym_reserve(p_day date, p_slot text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'Rezervovat může jen schválený člen týmu'; end if;
  if not ((extract(isodow from p_day) = 1 and p_slot in ('15:00', '16:00'))
       or (extract(isodow from p_day) = 5 and p_slot in ('12:30', '13:30', '14:30', '15:30', '16:30'))) then
    raise exception 'Dobrovolný gym je v pondělí 15:00–17:00 a v pátek 12:30–17:00'; end if;
  if (p_day + p_slot::time) < (now() at time zone 'Europe/Prague') then raise exception 'Tahle hodina už začala'; end if;
  if p_day > (now() at time zone 'Europe/Prague')::date + 28 then raise exception 'Rezervovat jde nejvýš 4 týdny dopředu'; end if;
  perform pg_advisory_xact_lock(hashtext('gym_res:' || p_day::text || p_slot));
  if exists (select 1 from public.gym_res where day = p_day and slot = p_slot and uid = auth.uid()) then return; end if;
  select count(*) into n from public.gym_res where day = p_day and slot = p_slot;
  if n >= 5 then raise exception 'Hodina je plná (max 5 lidí)'; end if;
  insert into public.gym_res (day, slot, uid, name) values (p_day, p_slot, auth.uid(), left(coalesce(p_name, ''), 60));
end $$;

-- trenér (admin) schválí / zruší schválení hodiny, kde je jen jeden člověk
create or replace function public.gym_approve(p_day date, p_slot text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Schválit může jen trenér'; end if;
  update public.gym_res set approved = coalesce(p_on, false) where day = p_day and slot = p_slot;
end $$;
revoke all on function public.gym_approve(date, text, boolean) from public, anon;
grant execute on function public.gym_approve(date, text, boolean) to authenticated;
