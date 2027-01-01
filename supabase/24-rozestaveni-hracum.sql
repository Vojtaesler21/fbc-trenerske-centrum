-- 24 · Oznámení hráčům, když trenér zpřístupní rozestavení na zápas (pub/_lin_<id>, js/app/77) nebo klepne na „Upozornit znovu“.
-- Jen hráčům z playerIds, jen dnešní nebo budoucí zápas. Pošle se po 1 minutě; když ho trenér mezitím skryje, neodejde nic.
-- Běžná úprava sestavy (ping se nezmění) nic neposílá. Opakovatelné, data nemění.
create or replace function public.docs_push_lineup() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb; dt date; v_when text;
begin
  if tg_op = 'DELETE' then
    delete from public.push_queue where tag = 'form-' || old.id and sent_at is null and claimed_at is null;
    return null;
  end if;
  d := new.data;
  if not public.push_fresh(d->'ping') or coalesce(d->>'date', '') !~ '^\d{4}-\d{2}-\d{2}$' then return null; end if;
  if tg_op = 'UPDATE' and d->>'ping' is not distinct from old.data->>'ping' then return null; end if;
  dt := (d->>'date')::date;
  if dt < public.push_today() then return null; end if;
  v_when := case when dt = public.push_today() then 'dnes' when dt = public.push_today() + 1 then 'zítra'
    else (array['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'])[extract(isodow from dt)::int] || ' ' || to_char(dt, 'FMDD. FMMM.') end
    || coalesce(' v ' || nullif(d->>'start', ''), '');
  delete from public.push_queue where tag = 'form-' || new.id and sent_at is null and claimed_at is null;
  perform public.push_add(
    array(select public.push_player_uids(array(select jsonb_array_elements_text(public.push_arr(d->'playerIds'))), null)),
    'form', 'Rozestavení na zápas' || coalesce(' · ' || nullif(d->>'opponent', ''), ''),
    'Zápas ' || v_when || '. Podívej se, kde hraješ a co máš za úkol.',
    'rozestaveni:' || new.id, 'form-' || new.id, 'form/' || new.id || '/' || (d->>'ping'), interval '1 minute');
  return null;
exception when others then
  raise warning 'docs_push_lineup %: %', coalesce(new.path, old.path), sqlerrm; -- oznámení nikdy nesmí zablokovat uložení dat
  return null;
end $$;
revoke all on function public.docs_push_lineup() from public, anon, authenticated;
drop trigger if exists docs_push_lineup on public.docs;
create trigger docs_push_lineup after insert or update on public.docs
  for each row when (new.parent = 'pub' and new.id like '\_lin\_%') execute function public.docs_push_lineup();
drop trigger if exists docs_push_lineup_del on public.docs;
create trigger docs_push_lineup_del after delete on public.docs
  for each row when (old.parent = 'pub' and old.id like '\_lin\_%') execute function public.docs_push_lineup();
