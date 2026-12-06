-- 08 · Dobrovolný gym — rezervace hodin (pondělí 15:00–17:00, pátek 12:30–16:30, max 5 lidí na hodinu)
-- Číst smí každý schválený člen (trenér i hráč), zapisovat jen přes funkce gym_reserve / gym_cancel,
-- které hlídají den, čas, minulost a kapacitu (zámek proti dvěma rezervacím naráz).

create table if not exists public.gym_res (
  day        date        not null,
  slot       text        not null,
  uid        uuid        not null default auth.uid(),
  name       text        not null default '',
  created_at timestamptz not null default now(),
  primary key (day, slot, uid)
);
alter table public.gym_res enable row level security;

drop policy if exists "gym_res: read" on public.gym_res;
create policy "gym_res: read" on public.gym_res for select to authenticated using (public.my_role() is not null);
-- žádná insert/update/delete policy: zápis jen přes funkce níže

create or replace function public.gym_reserve(p_day date, p_slot text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'Rezervovat může jen schválený člen týmu'; end if;
  if not ((extract(isodow from p_day) = 1 and p_slot in ('15:00', '16:00'))
       or (extract(isodow from p_day) = 5 and p_slot in ('12:30', '13:30', '14:30', '15:30'))) then
    raise exception 'Dobrovolný gym je v pondělí 15:00–17:00 a v pátek 12:30–16:30'; end if;
  if (p_day + p_slot::time) < (now() at time zone 'Europe/Prague') then raise exception 'Tahle hodina už začala'; end if;
  if p_day > (now() at time zone 'Europe/Prague')::date + 28 then raise exception 'Rezervovat jde nejvýš 4 týdny dopředu'; end if;
  perform pg_advisory_xact_lock(hashtext('gym_res:' || p_day::text || p_slot));
  if exists (select 1 from public.gym_res where day = p_day and slot = p_slot and uid = auth.uid()) then return; end if;
  select count(*) into n from public.gym_res where day = p_day and slot = p_slot;
  if n >= 5 then raise exception 'Hodina je plná (max 5 lidí)'; end if;
  insert into public.gym_res (day, slot, uid, name) values (p_day, p_slot, auth.uid(), left(coalesce(p_name, ''), 60));
end $$;

-- zrušit vlastní rezervaci; admin (trenér) může zrušit i cizí (p_uid)
create or replace function public.gym_cancel(p_day date, p_slot text, p_uid uuid default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Nepřihlášen'; end if;
  delete from public.gym_res
   where day = p_day and slot = p_slot
     and uid = case when p_uid is not null and public.is_admin() then p_uid else auth.uid() end;
end $$;

revoke all on function public.gym_reserve(date, text, text) from public, anon;
revoke all on function public.gym_cancel(date, text, uuid) from public, anon;
grant execute on function public.gym_reserve(date, text, text) to authenticated;
grant execute on function public.gym_cancel(date, text, uuid) to authenticated;
-- čtení rezervací (kdo má kterou hodinu) — řádky omezuje pravidlo „gym_res: read“ jen na členy týmu
grant select on public.gym_res to authenticated;

-- živé obnovování obsazenosti
do $$ begin
  alter publication supabase_realtime add table public.gym_res;
exception when duplicate_object then null; end $$;
