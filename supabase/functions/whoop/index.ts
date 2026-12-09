// =============================================================
// Edge Function „whoop“ — přímé napojení WHOOP (API v2): hráč se přihlásí k WHOOPu, ráno se mu předvyplní spánek
// a uloží HRV, klidový tep a recovery (px/<uid>.in.hk.<datum>, stejně jako Apple Zdraví – supabase/16, 17).
//   POST /whoop/start       (přihlášený hráč) → adresa přihlášení k WHOOP
//   GET  /whoop/callback    (WHOOP po přihlášení) → uloží tokeny, načte data, vrátí hráče do aplikace
//   POST /whoop/webhook     (WHOOP: sleep.updated / recovery.updated) → načte nová data
//   POST /whoop/sync        (přihlášený hráč) → načíst teď
//   POST /whoop/disconnect  (přihlášený hráč) → odpojit
// Tajné hodnoty (Edge Functions → Secrets, zadává správce): WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET.
// Nasazení bez ověření JWT (callback a webhook volá WHOOP): --no-verify-jwt. Hráče ověřuje funkce sama.
// =============================================================

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CID = Deno.env.get('WHOOP_CLIENT_ID') || '';
const CSECRET = Deno.env.get('WHOOP_CLIENT_SECRET') || '';
const APP = 'https://fbc-trenerske-centrum.vercel.app/';
const W = 'https://api.prod.whoop.com';
const REDIRECT = `${SB_URL}/functions/v1/whoop/callback`;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

const sbH = () => { const h: Record<string, string> = { apikey: SB_KEY, 'Content-Type': 'application/json' }; if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`; return h; };
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { ...sbH(), Prefer: 'return=representation', ...(init.headers || {}) } });
  const t = await r.text(); if (!r.ok) throw new Error(`${path}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}
const rpc = (fn: string, args: Record<string, unknown>) => rest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });

type Link = { uid: string; whoop_user: number | null; access: string | null; refresh: string | null; expires: string | null };
const getLink = async (q: string): Promise<Link | null> => ((await rest(`whoop_links?${q}&select=*`)) || [])[0] || null;
const saveLink = (l: Partial<Link> & { uid: string }) => rest('whoop_links?on_conflict=uid', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(l) });

/* přihlášený hráč (JWT z aplikace), jen schválený hráč (px/<uid>.ok) */
async function player(req: Request): Promise<string | null> {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return null;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const uid = (await r.json()).id as string;
  const d = await rest(`docs?path=eq.px/${uid}&select=ok:data->ok`);
  return d && d[0] && d[0].ok === true ? uid : null;
}

/* tokeny WHOOP: obnovovací klíč se při každé obnově mění → při souběhu (sleep + recovery webhook) si druhý vezme nový z databáze */
async function tokenRequest(body: Record<string, string>) {
  const r = await fetch(`${W}/oauth/oauth2/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...body, client_id: CID, client_secret: CSECRET }) });
  if (!r.ok) throw new Error(`token ${r.status} ${await r.text()}`);
  return await r.json() as { access_token: string; refresh_token?: string; expires_in: number };
}
const exp = (s: number) => new Date(Date.now() + (s - 120) * 1000).toISOString();
async function access(l: Link): Promise<string | null> {
  if (l.access && l.expires && new Date(l.expires).getTime() > Date.now()) return l.access;
  if (!l.refresh) return null;
  try {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: l.refresh, scope: 'offline' });
    await saveLink({ uid: l.uid, access: t.access_token, refresh: t.refresh_token || l.refresh, expires: exp(t.expires_in) });
    return t.access_token;
  } catch (e) {
    const n = await getLink(`uid=eq.${l.uid}`); // mezitím obnovil jiný požadavek?
    if (n && n.access && n.expires && new Date(n.expires).getTime() > Date.now()) return n.access;
    console.error('refresh', String(e)); return null;
  }
}
async function wget(tok: string, path: string) {
  const r = await fetch(`${W}/developer${path}`, { headers: { Authorization: `Bearer ${tok}` } });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return await r.json();
}

const pragueDate = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date(iso));
const num = (x: unknown) => (typeof x === 'number' && isFinite(x) ? x : null);

/* poslední hlavní spánek + recovery → hk[den, kdy spánek skončil] */
async function sync(l: Link) {
  const tok = await access(l); if (!tok) return 'odpojeno';
  const sl = ((await wget(tok, '/v2/activity/sleep?limit=5')).records || []).find((s: any) => !s.nap && s.score_state === 'SCORED');
  const rc = ((await wget(tok, '/v2/recovery?limit=1')).records || []).find((r: any) => r.score_state === 'SCORED');
  const out: Record<string, Record<string, number | string>> = {};
  if (sl) {
    const st = sl.score.stage_summary || {};
    const ms = (st.total_light_sleep_time_milli || 0) + (st.total_slow_wave_sleep_time_milli || 0) + (st.total_rem_sleep_time_milli || 0);
    if (ms > 0) out[pragueDate(sl.end)] = { sleepH: Math.round(ms / 360000) / 10, src: 'whoop' };
  }
  if (rc && rc.score) {
    let end = sl && sl.id === rc.sleep_id ? sl.end : null;
    if (!end && rc.sleep_id) { try { end = (await wget(tok, `/v2/activity/sleep/${rc.sleep_id}`)).end; } catch { /* bez dne nic */ } }
    if (end) {
      const d = pragueDate(end), s = rc.score, v: Record<string, number | string> = { ...(out[d] || {}), src: 'whoop' };
      if (num(s.hrv_rmssd_milli)) v.hrv = Math.round(s.hrv_rmssd_milli);
      if (num(s.resting_heart_rate)) v.rhr = Math.round(s.resting_heart_rate);
      if (num(s.recovery_score) != null) v.rec = Math.round(s.recovery_score);
      out[d] = v;
    }
  }
  for (const [d, v] of Object.entries(out)) await rpc('health_put', { p_uid: l.uid, p_date: d, p_v: v });
  await saveLink({ uid: l.uid, synced: new Date().toISOString() } as any);
  return Object.keys(out).length ? 'načteno' : 'zatím nic nového';
}

/* podpis webhooku: base64(HMAC-SHA256(časové razítko + tělo, client secret)) */
async function signed(req: Request, raw: string) {
  const sig = req.headers.get('x-whoop-signature') || '', ts = req.headers.get('x-whoop-signature-timestamp') || '';
  if (!sig || !ts || Math.abs(Date.now() - Number(ts)) > 10 * 60 * 1000) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(CSECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(ts + raw)));
  const b64 = btoa(String.fromCharCode(...mac));
  if (b64.length !== sig.length) return false;
  let d = 0; for (let i = 0; i < b64.length; i++) d |= b64.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
// aplikace používá # pro stránky → výsledek jde v ?whoop=
const back = (ret: string, msg: string) => new Response(null, { status: 302, headers: { Location: `${ret.split(/[?#]/)[0]}?whoop=${msg}` } });
const okRet = (r: unknown) => (typeof r === 'string' && (/^https:\/\/[^/]+/.test(r) || /^http:\/\/localhost(:\d+)?\//.test(r)) ? r : APP);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!CID || !CSECRET) return json({ error: 'WHOOP není nastavený (chybí WHOOP_CLIENT_ID / WHOOP_CLIENT_SECRET)' }, 503);
  const url = new URL(req.url), p = url.pathname.replace(/\/+$/, '');
  try {
    if (p.endsWith('/start') && req.method === 'POST') {
      const uid = await player(req); if (!uid) return json({ error: 'nepřihlášen' }, 401);
      const body = await req.json().catch(() => ({}));
      const state = crypto.randomUUID().replace(/-/g, '');
      await rest('whoop_states', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ state, uid, ret: okRet(body.ret) }) });
      const q = new URLSearchParams({ client_id: CID, response_type: 'code', redirect_uri: REDIRECT, scope: 'offline read:sleep read:recovery read:profile', state });
      return json({ url: `${W}/oauth/oauth2/auth?${q}` });
    }
    if (p.endsWith('/callback')) {
      const st = url.searchParams.get('state') || '', code = url.searchParams.get('code');
      const row = ((await rest(`whoop_states?state=eq.${encodeURIComponent(st)}`, { method: 'DELETE' })) || [])[0];
      if (!row || Date.now() - new Date(row.at).getTime() > 15 * 60 * 1000) return back(APP, 'chyba');
      if (!code) return back(row.ret, 'zruseno');
      const t = await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT });
      const prof = await wget(t.access_token, '/v2/user/profile/basic');
      await rest(`whoop_links?whoop_user=eq.${prof.user_id}&uid=neq.${row.uid}`, { method: 'DELETE' }); // jeden WHOOP = jeden hráč
      const l = { uid: row.uid, whoop_user: prof.user_id, access: t.access_token, refresh: t.refresh_token || null, expires: exp(t.expires_in) };
      await saveLink({ ...l, at: new Date().toISOString() } as any);
      await sync(l).catch((e) => console.error('sync', String(e)));
      return back(row.ret, 'ok');
    }
    if (p.endsWith('/webhook') && req.method === 'POST') {
      const raw = await req.text();
      if (!(await signed(req, raw))) return json({ error: 'podpis' }, 401);
      const ev = JSON.parse(raw);
      if (/^(sleep|recovery)\.updated$/.test(ev.type)) {
        const l = await getLink(`whoop_user=eq.${Number(ev.user_id)}`);
        if (l) await sync(l).catch((e) => console.error('webhook sync', String(e)));
      }
      return json({ ok: true });
    }
    if ((p.endsWith('/sync') || p.endsWith('/disconnect')) && req.method === 'POST') {
      const uid = await player(req); if (!uid) return json({ error: 'nepřihlášen' }, 401);
      const l = await getLink(`uid=eq.${uid}`); if (!l) return json({ msg: 'nepřipojeno' });
      if (p.endsWith('/sync')) return json({ msg: await sync(l) });
      const tok = await access(l);
      if (tok) await fetch(`${W}/developer/v2/user/access`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok}` } }).catch(() => {});
      await rest(`whoop_links?uid=eq.${uid}`, { method: 'DELETE' });
      return json({ msg: 'odpojeno' });
    }
    return json({ error: 'neznámá cesta' }, 404);
  } catch (e) {
    console.error(String(e));
    return p.endsWith('/callback') ? back(APP, 'chyba') : json({ error: 'chyba' }, 500);
  }
});
