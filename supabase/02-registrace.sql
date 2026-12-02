-- =============================================================
-- Registrace se schvalováním v aplikaci
-- Kdo se přihlásí poprvé, vytvoří žádost (status 'pending').
-- Trenér (owner/editor) ji v aplikaci schválí jako trenéra ('editor')
-- nebo hráče ('player'), případně zamítne ('rejected').
-- Spusť po schema.sql. Opakovatelné.
-- =============================================================

alter table public.app_members add column if not exists status text not null default 'approved';
alter table public.app_members add column if not exists name text;
alter table public.app_members add column if not exists requested_at timestamptz not null default now();
alter table public.app_members add column if not exists decided_by text;
alter table public.app_members add column if not exists decided_at timestamptz;
alter table public.app_members alter column role drop not null;
alter table public.app_members drop constraint if exists app_members_role_check;
alter table public.app_members add constraint app_members_role_check check (role is null or role in ('owner', 'editor', 'player'));
alter table public.app_members drop constraint if exists app_members_status_check;
alter table public.app_members add constraint app_members_status_check check (status in ('pending', 'approved', 'rejected'));

-- role platí jen u schválených
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.app_members
   where lower(email) = lower(auth.jwt() ->> 'email') and status = 'approved' limit 1;
$$;

-- k datům se dostane jen schválený člověk
create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or (public.my_role() is not null and (
            p like 'pub/%'
         or p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'));
$$;
create or replace function public.can_write_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or (public.my_role() is not null and (
            p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'));
$$;

-- pravidla pro žádosti
drop policy if exists "members: admin read" on public.app_members;
drop policy if exists "members: owner write" on public.app_members;
drop policy if exists "members: read" on public.app_members;
drop policy if exists "members: request" on public.app_members;
drop policy if exists "members: decide" on public.app_members;
drop policy if exists "members: remove" on public.app_members;

create policy "members: read" on public.app_members for select to authenticated
  using (public.is_admin() or lower(email) = lower(auth.jwt() ->> 'email'));
-- každý si může podat jen vlastní žádost, bez role
create policy "members: request" on public.app_members for insert to authenticated
  with check (lower(email) = lower(auth.jwt() ->> 'email') and status = 'pending' and role is null);
-- trenéři rozhodují; vlastníka může jmenovat jen vlastník
create policy "members: decide" on public.app_members for update to authenticated
  using (public.is_admin() and (role is distinct from 'owner' or public.my_role() = 'owner'))
  with check (public.is_admin() and (role is distinct from 'owner' or public.my_role() = 'owner'));
create policy "members: remove" on public.app_members for delete to authenticated
  using (public.is_admin() and (role is distinct from 'owner' or public.my_role() = 'owner'));

-- nahrávat soubory smí jen schválení
drop policy if exists "assets: upload" on storage.objects;
create policy "assets: upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'assets' and public.my_role() is not null);

grant select, insert, update, delete on public.app_members to authenticated;
