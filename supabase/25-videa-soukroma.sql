-- 25 · Soukromé úložiště videí z našich zápasů (js/app/75: Příklady rotací a proběhů).
-- Na rozdíl od bucketu assets není veřejné: přehraje je jen přihlášený se schváleným účtem, nahrává a maže jen trenér.
-- Opakovatelné, existující data a soubory nemění.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videa', 'videa', false, 52428800, array['video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "videa: read" on storage.objects;
create policy "videa: read" on storage.objects for select to authenticated using (bucket_id = 'videa' and public.my_role() is not null);
drop policy if exists "videa: upload" on storage.objects;
create policy "videa: upload" on storage.objects for insert to authenticated with check (bucket_id = 'videa' and public.is_admin());
drop policy if exists "videa: replace" on storage.objects;
create policy "videa: replace" on storage.objects for update to authenticated using (bucket_id = 'videa' and public.is_admin()) with check (bucket_id = 'videa' and public.is_admin());
drop policy if exists "videa: delete" on storage.objects;
create policy "videa: delete" on storage.objects for delete to authenticated using (bucket_id = 'videa' and public.is_admin());
