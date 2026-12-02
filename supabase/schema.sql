-- =============================================================
-- FBC Strakonice · Trenérské centrum — schéma Supabase
-- Spusť celé v Supabase: SQL Editor → New query → vložit → Run.
-- Skript je opakovatelný (můžeš ho spustit znovu po úpravě).
-- =============================================================

-- ---------- 1) Členové s plným přístupem (trenéři) ----------
-- role 'owner' = vlastník (šéftrenér), 'editor' = trenér.
-- Kdo tu není, je po přihlášení "hráč": vidí zveřejněné tréninky (pub)
-- a zapisuje jen do svého dokumentu px/<své id> a data/users/<své id>/…
create table if not exists public.app_members (
  email text primary key,
  role  text not null check (role in ('owner', 'editor')),
  added_at timestamptz not null default now()
);
alter table public.app_members enable row level security;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.app_members where lower(email) = lower(auth.jwt() ->> 'email') limit 1;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('owner', 'editor'), false);
$$;

drop policy if exists "members: admin read" on public.app_members;
create policy "members: admin read" on public.app_members for select to authenticated using (public.is_admin());
drop policy if exists "members: owner write" on public.app_members;
create policy "members: owner write" on public.app_members for all to authenticated
  using (public.my_role() = 'owner') with check (public.my_role() = 'owner');

-- ---------- 2) Dokumenty (kolekce/id, data jako JSON) ----------
create table if not exists public.docs (
  path       text primary key,          -- např. 'players/abc' nebo 'data/users/<uid>/<id>'
  parent     text not null,             -- kolekce, např. 'players'
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  constraint docs_path_ok check (path = parent || '/' || id)
);
create index if not exists docs_parent_idx on public.docs (parent);
alter table public.docs enable row level security;

-- Pravidla 1:1 podle původního artefaktu:
--   ""                 read admin    write admin
--   pub                read view     write admin
--   px                 read admin    write admin
--   px/{self}          read interact write interact
--   data/users/{self}  read interact write interact
create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or p like 'pub/%'
      or p = 'px/' || auth.uid()::text
      or p like 'data/users/' || auth.uid()::text || '/%';
$$;
create or replace function public.can_write_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or p = 'px/' || auth.uid()::text
      or p like 'data/users/' || auth.uid()::text || '/%';
$$;

drop policy if exists "docs: read"   on public.docs;
drop policy if exists "docs: insert" on public.docs;
drop policy if exists "docs: update" on public.docs;
drop policy if exists "docs: delete" on public.docs;
create policy "docs: read"   on public.docs for select to authenticated using (public.can_read_doc(path));
create policy "docs: insert" on public.docs for insert to authenticated with check (public.can_write_doc(path));
create policy "docs: update" on public.docs for update to authenticated using (public.can_write_doc(path)) with check (public.can_write_doc(path));
create policy "docs: delete" on public.docs for delete to authenticated using (public.can_write_doc(path));

-- hluboké sloučení JSON (update dokumentu jen o změněná pole)
create or replace function public.jsonb_deep_merge(a jsonb, b jsonb) returns jsonb
language plpgsql immutable as $$
declare k text; result jsonb;
begin
  if jsonb_typeof(a) <> 'object' or jsonb_typeof(b) <> 'object' or a is null then return b; end if;
  result := a;
  for k in select jsonb_object_keys(b) loop
    if result ? k and jsonb_typeof(result -> k) = 'object' and jsonb_typeof(b -> k) = 'object' then
      result := jsonb_set(result, array[k], public.jsonb_deep_merge(result -> k, b -> k));
    else
      result := jsonb_set(result, array[k], b -> k);
    end if;
  end loop;
  return result;
end $$;

-- vrací false, když dokument neexistuje (nebo k němu není přístup) → aplikace pak zapíše celý dokument
create or replace function public.doc_patch(p_path text, p_patch jsonb) returns boolean
language plpgsql security invoker set search_path = public as $$
begin
  update public.docs set data = public.jsonb_deep_merge(data, p_patch), updated_at = now(), updated_by = auth.uid()
   where path = p_path;
  return found;
end $$;

create or replace function public.docs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before update on public.docs for each row execute function public.docs_touch();

-- ---------- 3) Profily (jména a barvy u komentářů, chatu…) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text, avatar_url text, color text,
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles: own insert" on public.profiles;
create policy "profiles: own insert" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles: own update" on public.profiles;
create policy "profiles: own update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------- 4) Realtime (živá synchronizace mezi trenéry) ----------
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs') then
    alter publication supabase_realtime add table public.docs;
  end if;
end $$;

-- ---------- 5) Úložiště souborů (materiály, videa, zálohy) ----------
-- Bucket je veřejný pro čtení: soubory mají náhodné, neuhodnutelné názvy.
insert into storage.buckets (id, name, public, file_size_limit)
values ('assets', 'assets', true, 52428800)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit;

drop policy if exists "assets: upload" on storage.objects;
create policy "assets: upload" on storage.objects for insert to authenticated with check (bucket_id = 'assets');
drop policy if exists "assets: admin delete" on storage.objects;
create policy "assets: admin delete" on storage.objects for delete to authenticated using (bucket_id = 'assets' and public.is_admin());

-- ---------- 6) Vlastník ----------
-- ZMĚŇ e-mail na svůj a spusť. Další trenéry přidáš stejně s rolí 'editor'.
insert into public.app_members (email, role) values ('TVUJ@EMAIL.cz', 'owner')
on conflict (email) do update set role = excluded.role;

-- ---------- 7) Oprávnění pro přihlášené (nové projekty Supabase je nedávají automaticky) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs, public.profiles, public.app_members to authenticated;
grant execute on function public.my_role(), public.is_admin(), public.can_read_doc(text), public.can_write_doc(text),
  public.jsonb_deep_merge(jsonb, jsonb), public.doc_patch(text, jsonb) to authenticated;
