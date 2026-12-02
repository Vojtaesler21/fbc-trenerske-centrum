-- =============================================================
-- Týmový chat kategorie, sdílené tréninky, společný trénink
-- Spusť po 02-registrace.sql. Opakovatelné.
--   cc_<kategorie>/<uid>_<id>  týmový chat (členové kategorie + trenéři)
--   share/<KÓD>                sdílený trénink (každý schválený)
--   grp_<KÓD>/_plan, /<uid>    společný trénink (každý píše jen svůj průběh)
-- =============================================================

-- kategorie, do kterých člověk patří: hráč podle propojené karty, trenér podle přidělení
create or replace function public.my_cats() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct c) filter (where c is not null and c <> ''), '{}')
  from (
    select d2.data->>'cat' as c
      from public.docs d1
      join public.docs d2 on d2.path = 'players/' || (d1.data->>'pid')
     where d1.path = 'px/' || auth.uid()::text and coalesce((d1.data->>'ok')::boolean, false)
    union all
    select jsonb_array_elements_text(coalesce(d.data->'categories', '[]'::jsonb))
      from public.docs d where d.path = 'staff/' || auth.uid()::text
  ) x;
$$;

create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or (public.my_role() is not null and (
            p like 'pub/%'
         or p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'
         or p like 'share/%'
         or p like 'grp\_%' escape '\'
         or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats()))));
$$;

create or replace function public.can_write_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or (public.my_role() is not null and (
            p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'
         or p like 'share/%'
         or (p like 'grp\_%' escape '\' and (split_part(p, '/', 2) = auth.uid()::text or split_part(p, '/', 2) = '_plan'))
         or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats())
             and split_part(p, '/', 2) like auth.uid()::text || '\_%' escape '\')));
$$;

grant execute on function public.my_cats() to authenticated;
