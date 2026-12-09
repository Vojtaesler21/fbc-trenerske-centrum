-- 18 · Pozvánky do společného tréninku: seznam všech lidí klubu s účtem (hráči s propojeným účtem + trenéři).
-- Vrací jen jméno, kategorii a roli; volat smí jen hráč s propojeným účtem nebo trenér.
create or replace function public.grp_people() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(z order by z->>'name'), '[]'::jsonb) from (
    select jsonb_build_object('id', x.id, 'name', case when trim(p.data->>'name') ~ ' '  -- jako pubName: „Jan N.“
        then split_part(trim(p.data->>'name'), ' ', 1) || ' ' || left(regexp_replace(trim(p.data->>'name'), '^.* ', ''), 1) || '.' else trim(p.data->>'name') end, 'cat', coalesce(p.data->>'cat', ''), 'role', 'hráč') z
      from public.docs x join public.docs p on p.path = 'players/' || (x.data->>'pid')
     where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
       and coalesce(p.data->>'active', 'true') <> 'false' and coalesce(p.data->>'name', '') <> ''
    union all
    select jsonb_build_object('id', s.id, 'name', coalesce(nullif(s.data->>'displayName', ''), 'Trenér'),
                              'cat', coalesce(public.push_arr(s.data->'categories')->>0, ''), 'role', 'trenér')
      from public.docs s
     where s.parent = 'staff' and public.push_uuid(s.id) is not null and coalesce(s.data->>'role', '') <> 'pending'
  ) q where exists (select 1 from public.docs me where (me.path = 'px/' || auth.uid()::text and me.data->'ok' = 'true'::jsonb)
                      or (me.path = 'staff/' || auth.uid()::text and coalesce(me.data->>'role', '') <> 'pending'));
$$;
revoke all on function public.grp_people() from public, anon;
grant execute on function public.grp_people() to authenticated;
