-- =============================================================
-- Oznámení do telefonu (Web Push). Spusť po 06-schvalovani-s-tymem.sql. Opakovatelné.
--
-- Kdo co dostane (rozhoduje databáze, ne prohlížeč):
--   • Zpráva od trenéra hráči (px/<uid>.cm)        → jen ten hráč
--   • Zpráva od hráče trenérům (px/<uid>.in.m)      → jeho přiřazení trenéři (karta hráče),
--                                                     jinak trenéři jeho týmu, jinak vlastník
--   • Týmový chat cc_<tým>                          → hráči toho týmu + trenéři přiřazení k týmu (ne autor)
--   • Chat trenérů (chat/*)                         → kanál „všichni“: všichni trenéři; kanál týmu: trenéři
--                                                     přiřazení k týmu; @zmínka: vždy zmíněný (ne autor)
--   • Nový trénink (pub/<id>)                       → jen hráči, kterým je trénink přiřazen (jmenovitě
--                                                     nebo celému jejich týmu); odešle se po 2 min a znovu
--                                                     se ověří, že trénink pořád platí a hráč v něm je
--   • Wellness v 7:30                               → jen hráči, kteří ho ten den ještě nevyplnili
-- Posílá se jen schváleným účtům, jen na zařízení, kde si oznámení zapnuli, a jen typy, které nechali zapnuté.
-- =============================================================

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---------- tabulky (přístup jen přes funkce níže) ----------
create table if not exists public.push_subs (
  endpoint   text primary key,
  uid        uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  prefs      jsonb not null default '{"chat": true, "train": true, "well": true}'::jsonb,
  ua         text,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists push_subs_uid on public.push_subs (uid);
alter table public.push_subs enable row level security;

create table if not exists public.push_queue (
  id         bigserial primary key,
  uid        uuid not null,
  kind       text not null,            -- chat | train | well | test
  title      text not null default '',
  body       text not null default '',
  go         text not null default '', -- kam aplikace po klepnutí skočí
  tag        text not null default '',
  ref        text,                     -- u tréninku pub/<id>, u wellness well/<datum>
  send_after timestamptz not null default now(),
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at    timestamptz,
  note       text
);
create index if not exists push_queue_open on public.push_queue (send_after) where sent_at is null;
create index if not exists push_queue_ref on public.push_queue (uid, ref) where ref is not null;
alter table public.push_queue enable row level security;

create table if not exists public.push_keys (
  id         int primary key default 1 check (id = 1),
  pub        text not null,
  jwk        jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_keys enable row level security;

revoke all on public.push_subs, public.push_queue, public.push_keys from anon, authenticated;
revoke all on sequence public.push_queue_id_seq from anon, authenticated;

-- ---------- pomocné funkce ----------
create or replace function public.push_uuid(p text) returns uuid
language sql immutable as $$
  select case when p ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p::uuid end;
$$;

create or replace function public.push_obj(j jsonb) returns jsonb
language sql immutable as $$ select case when jsonb_typeof(j) = 'object' then j else '{}'::jsonb end; $$;

create or replace function public.push_arr(j jsonb) returns jsonb
language sql immutable as $$ select case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end; $$;

-- čas zprávy (ms) není starší než hodina → staré zprávy z obnovy zálohy nebo importu se neposílají
create or replace function public.push_fresh(j jsonb) returns boolean
language sql stable as $$
  select coalesce(j #>> '{}', '') ~ '^\d{10,14}(\.\d+)?$'
     and (j #>> '{}')::numeric > extract(epoch from now()) * 1000 - 3600000;
$$;

create or replace function public.push_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Prague')::date; $$;

-- schválený účet (hráč i trenér)
create or replace function public.push_approved(p_uid uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.users u join public.app_members m on lower(m.email) = lower(u.email)
                  where u.id = p_uid and m.status = 'approved' and m.role is not null);
$$;

-- hráčské účty: propojené (ok) a aktivní karty; podle seznamu karet, nebo celého týmu
create or replace function public.push_player_uids(p_pids text[], p_cat text) returns setof uuid
language sql stable security definer set search_path = public as $$
  select public.push_uuid(x.id)
    from public.docs x
    join public.docs p on p.path = 'players/' || (x.data->>'pid')
   where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
     and coalesce(p.data->>'active', 'true') <> 'false'
     and case when coalesce(cardinality(p_pids), 0) > 0 then (x.data->>'pid') = any (p_pids)
              else p_cat is not null and p_cat <> '' and p.data->>'cat' = p_cat end;
$$;

-- trenéři: všichni (p_cat null) nebo jen přiřazení k týmu
create or replace function public.push_staff_uids(p_cat text) returns setof uuid
language sql stable security definer set search_path = public as $$
  select public.push_uuid(s.id)
    from public.docs s
   where s.parent = 'staff' and public.push_uuid(s.id) is not null
     and coalesce(s.data->>'role', '') <> 'pending'
     and (p_cat is null or public.push_arr(s.data->'categories') ? p_cat);
$$;

-- komu jde zpráva od hráče: jeho trenéři → trenéři týmu → vlastník
create or replace function public.push_player_coaches(p_pid text) returns uuid[]
language plpgsql stable security definer set search_path = public, auth as $$
declare v uuid[]; v_cat text;
begin
  select array_agg(public.push_uuid(c)) into v
    from public.docs p, jsonb_array_elements_text(public.push_arr(p.data->'coachIds')) c
   where p.path = 'players/' || p_pid
     and exists (select 1 from public.docs s where s.path = 'staff/' || c and coalesce(s.data->>'role', '') <> 'pending');
  if coalesce(cardinality(v), 0) > 0 then return v; end if;
  select data->>'cat' into v_cat from public.docs where path = 'players/' || p_pid;
  select array_agg(u) into v from public.push_staff_uids(v_cat) u where v_cat is not null;
  if coalesce(cardinality(v), 0) > 0 then return v; end if;
  select array_agg(u.id) into v from public.app_members m join auth.users u on lower(u.email) = lower(m.email)
   where m.role = 'owner' and m.status = 'approved';
  return coalesce(v, '{}');
end $$;

create or replace function public.push_staff_name(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(data->>'displayName', '') from public.docs where path = 'staff/' || p_uid::text), 'Trenér');
$$;

create or replace function public.push_player_name(p_pid text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(data->>'name', '') from public.docs where path = 'players/' || p_pid), 'Hráč');
$$;

create or replace function public.push_cat_name(p_cat text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select c->>'name' from public.docs d, jsonb_array_elements(public.push_arr(d.data->'categories')) c
      where d.path = 'cfg/club' and c->>'id' = p_cat limit 1),
    case p_cat when 'mele' then 'Mladší elévové' when 'sele' then 'Starší elévové' when 'mz' then 'Mladší žáci'
               when 'mzky' then 'Mladší žákyně' when 'sz' then 'Starší žáci' when 'dor' then 'Dorostenci' end,
    'Tým');
$$;

-- komu je trénink určen (stejně jako v hráčské aplikaci: jmenovitě, nebo celý tým, když nikdo jmenovitě)
create or replace function public.push_train_uids(d jsonb) returns setof uuid
language sql stable security definer set search_path = public as $$
  select u from public.push_player_uids(
    array(select jsonb_array_elements_text(public.push_arr(d->'playerIds'))), d->>'cat') u
   where d ? 'type' and coalesce(d->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' and (d->>'date')::date >= public.push_today();
$$;

create or replace function public.push_train_text(d jsonb) returns text
language plpgsql stable as $$
declare dt date := (d->>'date')::date; v_day text; v_type text;
begin
  v_type := case d->>'type' when 'florbal' then 'Florbal' when 'gym' then 'Gym' when 'pohyb' then 'Pohybovka'
    when 'kondice' then 'Kondice' when 'regen' then 'Regenerace' when 'fyzio' then 'Fyzio / rehab' when 'zapas' then 'Zápas' else 'Trénink' end;
  v_day := case when dt = public.push_today() then 'dnes' when dt = public.push_today() + 1 then 'zítra'
    else (array['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'])[extract(isodow from dt)::int] || ' ' || to_char(dt, 'FMDD. FMMM.') end;
  return concat_ws(' · ', coalesce(nullif(trim(d->>'title'), ''), v_type),
    v_day || coalesce(' v ' || nullif(d->>'start', ''), ''), nullif(trim(d->>'location'), ''));
end $$;

-- zařadit do fronty (jen lidem, kteří mají oznámení zapnutá; trénink / wellness nikdy dvakrát)
create or replace function public.push_add(p_uids uuid[], p_kind text, p_title text, p_body text, p_go text, p_tag text,
                                           p_ref text default null, p_delay interval default '0 seconds') returns void
language sql security definer set search_path = public as $$
  insert into public.push_queue (uid, kind, title, body, go, tag, ref, send_after)
  select distinct u, p_kind, left(coalesce(p_title, ''), 120), left(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g'), 180),
         coalesce(p_go, ''), coalesce(p_tag, ''), p_ref, now() + p_delay
    from unnest(coalesce(p_uids, '{}')) u
   where u is not null
     and exists (select 1 from public.push_subs s where s.uid = u)
     and (p_ref is null or not exists (select 1 from public.push_queue q where q.uid = u and q.ref = p_ref and q.created_at > now() - interval '30 days'));
$$;

-- ---------- spouštěč nad dokumenty ----------
create or replace function public.docs_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d jsonb := new.data;
  o jsonb := case when tg_op = 'UPDATE' then old.data else '{}'::jsonb end;
  v_author uuid; v_uids uuid[]; v_cat text; v_pid text; k text; m jsonb;
begin
  if not exists (select 1 from public.push_subs) then return null; end if;

  -- chat trenérů
  if new.parent = 'chat' and tg_op = 'INSERT' then
    if not public.push_fresh(d->'at') then return null; end if;
    v_author := public.push_uuid(d->>'uid');
    v_cat := coalesce(nullif(d->>'ch', ''), 'all');
    v_uids := array(
      select u from (
        select public.push_staff_uids(case when v_cat = 'all' then null else v_cat end) u
        union select public.push_uuid(x) from jsonb_array_elements_text(public.push_arr(d->'uids')) x
      ) z where u is not null and u is distinct from v_author);
    perform public.push_add(v_uids, 'chat', 'Chat trenérů · ' || public.push_staff_name(v_author), d->>'text', 'chat', 'chat-' || v_cat);

  -- týmový chat
  elsif new.parent like 'cc\_%' escape '\' and tg_op = 'INSERT' then
    if not public.push_fresh(d->'at') then return null; end if;
    v_cat := substring(new.parent from 4);
    v_author := public.push_uuid(split_part(new.id, '_', 1));
    v_uids := array(
      select u from (select public.push_player_uids(null, v_cat) u union select public.push_staff_uids(v_cat)) z
       where u is not null and u is distinct from v_author);
    perform public.push_add(v_uids, 'chat', coalesce(nullif(d->>'name', ''), 'Zpráva') || ' · ' || public.push_cat_name(v_cat), d->>'text', 'chat', 'cc-' || v_cat);

  -- soukromé zprávy hráč ↔ trenér (dokument hráče px/<uid>)
  elsif new.parent = 'px' and d->'ok' = 'true'::jsonb then
    v_pid := d->>'pid';
    for k, m in select key, value from jsonb_each(public.push_obj(d->'cm')) loop
      if not (public.push_obj(o->'cm') ? k) and public.push_fresh(m->'at') then
        perform public.push_add(array[public.push_uuid(new.id)], 'chat',
          coalesce(nullif(m->>'name', ''), public.push_staff_name(public.push_uuid(m->>'by'))) || ' · trenér', m->>'t', 'chat', 'pc');
      end if;
    end loop;
    for k, m in select key, value from jsonb_each(public.push_obj(d->'in'->'m')) loop
      if not (public.push_obj(o->'in'->'m') ? k) and public.push_fresh(m->'at') then
        perform public.push_add(public.push_player_coaches(v_pid), 'chat', public.push_player_name(v_pid) || ' · hráč', m->>'t', 'pchat:' || new.id, 'pc-' || new.id);
      end if;
    end loop;

  -- nový trénink pro hráče (nebo hráč nově přidaný do tréninku)
  elsif new.parent = 'pub' and new.id !~ '^(_|tac_|tpl_)' and d ? 'type' then
    if tg_op = 'UPDATE' and coalesce(o->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' and (o->>'date')::date < public.push_today() then o := '{}'::jsonb; end if;
    v_uids := array(select public.push_train_uids(d) except select public.push_train_uids(o));
    perform public.push_add(v_uids, 'train', '', '', 'plan', 'train-' || new.id, 'pub/' || new.id, interval '2 minutes');
  end if;
  return null;
exception when others then
  raise warning 'docs_push %: %', new.path, sqlerrm;   -- oznámení nikdy nesmí zablokovat uložení dat
  return null;
end $$;

drop trigger if exists docs_push on public.docs;
create trigger docs_push after insert or update on public.docs for each row execute function public.docs_push();

-- ---------- ranní připomínka wellness (7:30 Praha) ----------
create or replace function public.push_wellness_reminder(p_force boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare v_today text := to_char(public.push_today(), 'YYYY-MM-DD'); n int;
begin
  delete from public.push_queue where created_at < now() - interval '45 days';
  if not p_force and extract(hour from now() at time zone 'Europe/Prague') <> 7 then return 0; end if;
  insert into public.push_queue (uid, kind, title, body, go, tag, ref)
  select public.push_uuid(x.id), 'well', 'Ranní wellness', 'Vyplň, jak ses vyspal(a) a jak se cítíš – zabere to 20 sekund.', 'wellness', 'well', 'well/' || v_today
    from public.docs x
    join public.docs p on p.path = 'players/' || (x.data->>'pid')
   where x.parent = 'px' and x.data->'ok' = 'true'::jsonb and public.push_uuid(x.id) is not null
     and coalesce(p.data->>'active', 'true') <> 'false'
     and exists (select 1 from public.push_subs s where s.uid = public.push_uuid(x.id))
     and not (public.push_obj(x.data->'in'->'w') ? v_today)
     and not exists (select 1 from public.docs w where w.parent = 'wellness' and w.data->>'date' = v_today
                      and public.push_obj(w.data->'entries') ? (x.data->>'pid'))
     and not exists (select 1 from public.push_queue q where q.uid = public.push_uuid(x.id) and q.ref = 'well/' || v_today);
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- odeslání: zavolá funkci „push“ (Edge Function), když je co poslat ----------
create or replace function public.push_kick() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.push_queue where sent_at is null and send_after <= now()
              and (claimed_at is null or claimed_at < now() - interval '2 minutes')) then
    perform net.http_post(url := 'https://ownxkvdctaqnmmygwrko.supabase.co/functions/v1/push',
                          body := '{}'::jsonb, headers := '{"Content-Type": "application/json"}'::jsonb, timeout_milliseconds := 20000);
  end if;
exception when others then
  raise warning 'push_kick: %', sqlerrm;
end $$;

create or replace function public.push_queue_kick() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.push_kick(); return null; end $$;
drop trigger if exists push_queue_kick on public.push_queue;
create trigger push_queue_kick after insert on public.push_queue for each statement execute function public.push_queue_kick();

-- ---------- pro Edge Function (jen service_role) ----------
create or replace function public.push_keys_get() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pub', pub, 'jwk', jwk) from public.push_keys where id = 1;
$$;
create or replace function public.push_keys_set(p_pub text, p_jwk jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.push_keys (id, pub, jwk) values (1, p_pub, p_jwk) on conflict (id) do nothing;
$$;

-- vezme frontu k odeslání; u tréninku znovu ověří, že pořád platí a hráč v něm je, a obnoví text
create or replace function public.push_claim() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record; dd jsonb; v_items jsonb := '[]'::jsonb; v_uids uuid[] := '{}';
begin
  update public.push_queue set sent_at = now(), note = 'prošlé'
   where sent_at is null and created_at < now() - interval '6 hours';
  for r in
    with c as (select id from public.push_queue
                where sent_at is null and send_after <= now() and (claimed_at is null or claimed_at < now() - interval '2 minutes')
                order by id limit 300 for update skip locked)
    update public.push_queue q set claimed_at = now() from c where q.id = c.id returning q.*
  loop
    if not public.push_approved(r.uid) then
      update public.push_queue set sent_at = now(), note = 'neschválený účet' where id = r.id; continue;
    end if;
    if r.kind = 'train' then
      select data into dd from public.docs where path = r.ref;
      if dd is null or not exists (select 1 from public.push_train_uids(dd) u where u = r.uid) then
        update public.push_queue set sent_at = now(), note = 'trénink už neplatí' where id = r.id; continue;
      end if;
      r.title := case when dd->>'type' = 'zapas' then 'Nový zápas' else 'Nový trénink' end;
      r.body := public.push_train_text(dd);
    end if;
    if r.kind = 'well' and exists (select 1 from public.docs x where x.path = 'px/' || r.uid::text
                                    and public.push_obj(x.data->'in'->'w') ? to_char(public.push_today(), 'YYYY-MM-DD')) then
      update public.push_queue set sent_at = now(), note = 'už vyplněno' where id = r.id; continue;
    end if;
    v_items := v_items || jsonb_build_object('id', r.id, 'uid', r.uid, 'kind', r.kind, 'title', r.title, 'body', r.body, 'go', r.go, 'tag', r.tag);
    v_uids := v_uids || r.uid;
  end loop;
  return jsonb_build_object('items', v_items, 'subs', coalesce((
    select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth, 'uid', uid, 'prefs', prefs))
      from public.push_subs where uid = any (v_uids)), '[]'::jsonb));
end $$;

create or replace function public.push_done(p_ids bigint[], p_dead text[]) returns void
language sql security definer set search_path = public as $$
  update public.push_queue set sent_at = now() where id = any (coalesce(p_ids, '{}'));
  delete from public.push_subs where endpoint = any (coalesce(p_dead, '{}'));
$$;

revoke all on function public.push_keys_get(), public.push_keys_set(text, jsonb), public.push_claim(), public.push_done(bigint[], text[]),
  public.push_wellness_reminder(boolean), public.push_kick(), public.push_add(uuid[], text, text, text, text, text, text, interval),
  public.push_player_coaches(text), public.push_player_uids(text[], text), public.push_staff_uids(text), public.push_approved(uuid),
  public.push_train_uids(jsonb) from public, anon, authenticated;
grant execute on function public.push_keys_get(), public.push_keys_set(text, jsonb), public.push_claim(), public.push_done(bigint[], text[]) to service_role;

-- ---------- pro aplikaci (přihlášený uživatel) ----------
create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = public as $$ select pub from public.push_keys where id = 1; $$;

create or replace function public.push_save(p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb, p_ua text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'denied'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then raise exception 'bad subscription'; end if;
  insert into public.push_subs (endpoint, uid, p256dh, auth, prefs, ua)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, coalesce(p_prefs, '{"chat": true, "train": true, "well": true}'::jsonb), left(p_ua, 200))
  on conflict (endpoint) do update set uid = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
    prefs = coalesce(p_prefs, public.push_subs.prefs), ua = excluded.ua, seen_at = now();
end $$;

create or replace function public.push_remove(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint and uid = auth.uid();
$$;

create or replace function public.push_prefs(p_endpoint text) returns jsonb
language sql stable security definer set search_path = public as $$
  select prefs from public.push_subs where endpoint = p_endpoint and uid = auth.uid();
$$;

-- zkušební oznámení jen na vlastní zařízení
create or replace function public.push_test() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.my_role() is null then raise exception 'denied'; end if;
  if exists (select 1 from public.push_queue where uid = auth.uid() and kind = 'test' and created_at > now() - interval '10 seconds') then return; end if;
  insert into public.push_queue (uid, kind, title, body, go, tag)
  values (auth.uid(), 'test', 'FBC Strakonice', 'Oznámení fungují ✔', '', 'test');
end $$;

grant execute on function public.push_public_key(), public.push_save(text, text, text, jsonb, text), public.push_remove(text),
  public.push_prefs(text), public.push_test() to authenticated;

-- ---------- plán: každou minutu odeslat čekající, ráno wellness ----------
do $$ begin
  perform cron.unschedule(jobid) from cron.job where jobname in ('fbc-push-flush', 'fbc-push-wellness');
end $$;
select cron.schedule('fbc-push-flush', '* * * * *', 'select public.push_kick()');
select cron.schedule('fbc-push-wellness', '30 5,6 * * *', 'select public.push_wellness_reminder()');
