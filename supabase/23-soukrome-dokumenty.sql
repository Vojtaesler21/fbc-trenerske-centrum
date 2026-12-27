-- =============================================================
-- Soukromé dokumenty (data/users/<id>/*: poznámky o trenérech, záznamy schůzek) čte a mění jen jejich autor.
-- Dřív to hlídala jen aplikace: is_admin() pustil v databázi ke všem dokumentům každého trenéra (owner/editor).
-- Zálohy a serverové funkce (service_role) se nemění. Spusť po 21 (nahrazuje can_read_doc) a 04 (nahrazuje can_write_doc).
-- =============================================================
create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select case
    when p like 'data/users/%' then public.my_role() is not null and split_part(p, '/', 3) = auth.uid()::text
    when p like 'med/%' then public.is_med()
    else (
      public.is_admin()
        or (public.my_role() is not null and (
              p like 'pub/%'
           or p = 'px/' || auth.uid()::text
           or p like 'share/%'
           or p like 'grp\_%' escape '\'
           or p like 'fb/%' or p like 'fbm/%' or p like 'fbs/%'
           or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats()))))
    ) end;
$$;

create or replace function public.can_write_doc(p text) returns boolean
language sql stable as $$
  select case
    when p like 'data/users/%' then public.my_role() is not null and split_part(p, '/', 3) = auth.uid()::text
    else (
      public.is_admin()
        or (public.my_role() is not null and (
              p = 'px/' || auth.uid()::text
           or p like 'share/%'
           or (p like 'grp\_%' escape '\' and (split_part(p, '/', 2) = auth.uid()::text or split_part(p, '/', 2) = '_plan'))
           or ((p like 'fb/%' or p like 'fbm/%') and split_part(p, '/', 2) like auth.uid()::text || '\_%' escape '\')
           or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats())
               and split_part(p, '/', 2) like auth.uid()::text || '\_%' escape '\')))
    ) end;
$$;

notify pgrst, 'reload schema';
