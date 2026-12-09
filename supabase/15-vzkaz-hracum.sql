-- 15 · Oznámení hráčům, když trenér napíše nebo změní „Vzkaz pro hráče“ u zveřejněného tréninku (pub/<id>.notesForPlayers).
-- Jen hráčům toho tréninku (push_train_uids), jen budoucí/dnešní trénink, nový trénink má vlastní oznámení (docs_push).
-- Víc úprav za sebou = jedno oznámení s posledním textem (neodeslané se smažou, odešle se po 1 minutě).
create or replace function public.docs_push_note() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(new.data->>'notesForPlayers', ''));
begin
  if new.parent <> 'pub' or new.id ~ '^(_|tac_|tpl_)' or n = '' then return null; end if;
  if n = btrim(coalesce(old.data->>'notesForPlayers', '')) then return null; end if;
  if coalesce(new.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' and (new.data->>'date')::date < public.push_today() then return null; end if;
  if not exists (select 1 from public.push_subs) then return null; end if;
  delete from public.push_queue where tag = 'note-' || new.id and sent_at is null and claimed_at is null;
  perform public.push_add(array(select public.push_train_uids(new.data)), 'note',
    'Vzkaz od trenéra · ' || coalesce(nullif(new.data->>'title', ''), 'trénink'), n, 'plan', 'note-' || new.id, null, interval '1 minute');
  return null;
end $$;
drop trigger if exists docs_push_note on public.docs;
create trigger docs_push_note after update on public.docs
  for each row when (new.parent = 'pub') execute function public.docs_push_note();
