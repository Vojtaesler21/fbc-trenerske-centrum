-- 17 · WHOOP přímo (OAuth + webhooky) – Edge Function „whoop“ (supabase/functions/whoop/index.ts).
-- Tokeny jsou v tabulce bez politik: čte je jen funkce (service_role). Data jdou stejně jako z Apple Zdraví
-- do px/<uid>.in.hk.<datum> (spánek, HRV, klidový tep, recovery) – wellness se tím NEvyplní, jen předvyplní.

create table if not exists public.whoop_links (
  uid uuid primary key, whoop_user bigint unique, access text, refresh text, expires timestamptz,
  at timestamptz not null default now(), synced timestamptz);
create table if not exists public.whoop_states (state text primary key, uid uuid not null, ret text, at timestamptz not null default now());
alter table public.whoop_links enable row level security;   -- bez politik
alter table public.whoop_states enable row level security;  -- bez politik

-- zápis jednoho dne do hráčova dokumentu (volá health_push i funkce whoop)
create or replace function public.health_put(p_uid uuid, p_date text, p_v jsonb) returns void
language sql security definer set search_path = public as $$
  update public.docs set data = public.jsonb_deep_merge(data, jsonb_build_object('in', jsonb_build_object('hk', jsonb_build_object(p_date,
         p_v || jsonb_build_object('at', (extract(epoch from now()) * 1000)::bigint))))), updated_at = now()
   where path = 'px/' || p_uid::text and p_date ~ '^\d{4}-\d{2}-\d{2}$';
$$;
revoke all on function public.health_put(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.health_put(uuid, text, jsonb) to service_role;

-- Apple Zdraví (16) teď zapisuje přes health_put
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
  perform public.health_put(v_uid, d, v);
  return 'uloženo ' || d;
end $$;

-- pro aplikaci: je WHOOP připojený?
create or replace function public.whoop_status() returns jsonb
language sql security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('on', true, 'at', at, 'synced', synced) from public.whoop_links where uid = auth.uid() and refresh is not null), '{"on": false}'::jsonb);
$$;
revoke all on function public.whoop_status() from public, anon;
grant execute on function public.whoop_status() to authenticated;
