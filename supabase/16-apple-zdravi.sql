-- 16 · Apple Zdraví (a WHOOP přes Apple Zdraví): zkratka v iPhonu ráno pošle spánek, HRV a klidový tep.
-- Hráč si v aplikaci vytvoří osobní klíč (health_token); zkratka volá health_push s tímto klíčem (bez přihlášení).
-- Data jdou do px/<uid>.in.hk.<datum> – wellness dotazník tím NENÍ vyplněný (připomínka wellness chodí dál),
-- jen se v něm předvyplní hodiny spánku. Klíč trenéři nevidí (je v tabulce bez politik).
create table if not exists public.health_tokens (uid uuid primary key, token text not null unique, at timestamptz not null default now());
alter table public.health_tokens enable row level security;   -- bez politik: jen přes funkce níže

-- p_new = true → nový klíč (starý přestane platit)
create or replace function public.health_token(p_new boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null or not exists (select 1 from public.docs where path = 'px/' || auth.uid()::text and data->'ok' = 'true'::jsonb) then raise exception 'denied'; end if;
  if not p_new then select token into t from public.health_tokens where uid = auth.uid(); if t is not null then return t; end if; end if;
  t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.health_tokens (uid, token) values (auth.uid(), t) on conflict (uid) do update set token = excluded.token, at = now();
  return t;
end $$;
revoke all on function public.health_token(boolean) from public, anon;
grant execute on function public.health_token(boolean) to authenticated;

create or replace function public.health_push(p_token text, p_sleep_h numeric default null, p_hrv numeric default null, p_rhr numeric default null) returns text
language plpgsql security definer set search_path = public as $$
declare v_uid uuid; d text := to_char(public.push_today(), 'YYYY-MM-DD'); v jsonb := '{}'::jsonb;
begin
  select uid into v_uid from public.health_tokens where token = p_token and length(p_token) >= 32;
  if v_uid is null then raise exception 'neplatný klíč'; end if;
  if p_sleep_h > 0 and p_sleep_h < 16 then v := v || jsonb_build_object('sleepH', round(p_sleep_h, 1)); end if;
  if p_hrv > 0 and p_hrv < 300 then v := v || jsonb_build_object('hrv', round(p_hrv)); end if;
  if p_rhr > 20 and p_rhr < 150 then v := v || jsonb_build_object('rhr', round(p_rhr)); end if;
  if v = '{}'::jsonb then return 'nic k uložení'; end if;
  update public.docs set data = public.jsonb_deep_merge(data, jsonb_build_object('in', jsonb_build_object('hk', jsonb_build_object(d, v || jsonb_build_object('at', (extract(epoch from now()) * 1000)::bigint))))), updated_at = now()
   where path = 'px/' || v_uid::text;
  return 'uloženo ' || d;
end $$;
revoke all on function public.health_push(text, numeric, numeric, numeric) from public;
grant execute on function public.health_push(text, numeric, numeric, numeric) to anon, authenticated;
