-- =============================================================
-- Zdravotní záznamy (med/*) čtou jen lidé s rolí „zdravotní“ (vlastník, šéftrenér, hlavní trenér kategorie,
-- silově-kondiční trenér, fyzioterapeut; role lze změnit v Nastavení → role: cfg/club.roles.<role>.med).
-- Dřív to hlídala jen aplikace; databáze pustila ke všemu každého trenéra (owner/editor). Spusť po 20.
-- Psaní zůstává jako dřív (kterýkoli trenér může založit záznam o nemoci), čtení je omezené.
-- =============================================================
create or replace function public.is_med() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare st jsonb; cr jsonb; k text;
begin
  if public.my_role() = 'owner' then return true; end if;
  select data into st from public.docs where path = 'staff/' || auth.uid()::text;
  if st is null then return false; end if;
  select data -> 'roles' into cr from public.docs where path = 'cfg/club';
  for k in
    select x from (
      select jsonb_array_elements_text(case when jsonb_typeof(st -> 'roles') = 'array' then st -> 'roles' else '[]'::jsonb end) as x
      union all select st ->> 'role'
    ) s where x is not null and x not in ('', 'pending')
  loop
    if k = 'head' then return true; end if;
    if coalesce((cr -> k ->> 'med')::boolean, k in ('cathead', 'sc', 'physio')) then return true; end if;
  end loop;
  return false;
end $$;

create or replace function public.can_read_doc(p text) returns boolean
language sql stable as $$
  select case when p like 'med/%' then public.is_med() else (
    public.is_admin()
      or (public.my_role() is not null and (
            p like 'pub/%'
         or p = 'px/' || auth.uid()::text
         or p like 'data/users/' || auth.uid()::text || '/%'
         or p like 'share/%'
         or p like 'grp\_%' escape '\'
         or p like 'fb/%' or p like 'fbm/%' or p like 'fbs/%'
         or (p like 'cc\_%' escape '\' and substring(split_part(p, '/', 1) from 4) = any(public.my_cats()))))
  ) end;
$$;
