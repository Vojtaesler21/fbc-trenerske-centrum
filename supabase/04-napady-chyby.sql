-- =============================================================
-- Nástěnka Nápady a chyby (vlákna jako na Discordu). Spusť po 03.
--   fb/<uid>_<id>    vlákno (zakládá kdokoli schválený, upravuje jen autor nebo trenér)
--   fbm/<uid>_<id>   odpověď ve vlákně (píše kdokoli schválený, upravuje jen autor nebo trenér)
--   fbs/<vlákno>     stav vlákna (mění jen trenéři)
-- =============================================================
create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select public.is_admin()
      or (public.my_role() is not null and (
            p like 'pub/%'
         or p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'
         or p like 'share/%'
         or p like 'grp\_%' escape '\'
         or p like 'fb/%' or p like 'fbm/%' or p like 'fbs/%'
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
         or ((p like 'fb/%' or p like 'fbm/%') and split_part(p, '/', 2) like auth.uid()::text || '\_%' escape '\')
         or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats())
             and split_part(p, '/', 2) like auth.uid()::text || '\_%' escape '\')));
$$;
