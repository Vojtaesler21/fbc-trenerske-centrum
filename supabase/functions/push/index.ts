// =============================================================
// Edge Function „push“ — odešle čekající oznámení z fronty push_queue (Web Push, RFC 8291 + VAPID).
// Kdo co dostane rozhoduje databáze (supabase/07-oznameni-push.sql); tahle funkce jen šifruje a posílá.
// Volá ji databáze (pg_net) hned po zařazení zprávy a každou minutu, když něco čeká.
// Klíče VAPID si vytvoří sama při prvním spuštění a uloží do tabulky push_keys (soukromý klíč nikdy neopustí server).
// Nasazení: npx supabase functions deploy push --project-ref ownxkvdctaqnmmygwrko --no-verify-jwt
// =============================================================

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SUBJECT = 'https://fbc-trenerske-centrum.vercel.app';
const enc = new TextEncoder();

const b64u = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = ''; for (const x of u) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s: string) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/'); const p = t + '='.repeat((4 - (t.length % 4)) % 4);
  return Uint8Array.from(atob(p), (c) => c.charCodeAt(0));
};
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

async function rpc(fn: string, args: Record<string, unknown> = {}) {
  const h: Record<string, string> = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

/* ---------- VAPID ---------- */
type Keys = { pub: string; jwk: JsonWebKey };
async function vapidKeys(): Promise<Keys> {
  let k = await rpc('push_keys_get');
  if (k && k.pub) return k;
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey));
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  await rpc('push_keys_set', { p_pub: pub, p_jwk: jwk });
  k = await rpc('push_keys_get'); // kdyby je mezitím vytvořilo souběžné volání
  return k;
}
const jwtCache = new Map<string, { t: string; exp: number }>();
async function vapidAuth(endpoint: string, keys: Keys, signKey: CryptoKey) {
  const aud = new URL(endpoint).origin; const now = Math.floor(Date.now() / 1000);
  const c = jwtCache.get(aud); if (c && c.exp - now > 3600) return `vapid t=${c.t}, k=${keys.pub}`;
  const exp = now + 12 * 3600;
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp, sub: SUBJECT })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signKey, enc.encode(`${head}.${body}`));
  const t = `${head}.${body}.${b64u(sig)}`; jwtCache.set(aud, { t, exp });
  return `vapid t=${t}, k=${keys.pub}`;
}

/* ---------- šifrování obsahu (aes128gcm) ---------- */
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
async function encrypt(payload: Uint8Array, p256dh: string, authSecret: string) {
  const uaPub = unb64u(p256dh); const auth = unb64u(authSecret);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, cat(enc.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

/* ---------- sloučení více oznámení stejného druhu pro jednoho člověka ---------- */
type Item = { id: number; uid: string; kind: string; title: string; body: string; go: string; tag: string };
function merge(list: Item[]) {
  if (list.length === 1) { const x = list[0]; return { title: x.title, body: x.body, go: x.go, tag: x.tag }; }
  const last = list[list.length - 1]; const n = list.length;
  if (last.kind === 'train') {
    const zap = list.every((x) => x.title === 'Nový zápas');
    return { title: zap ? `Nové zápasy (${n})` : `Nové tréninky (${n})`, body: list.slice(0, 3).map((x) => x.body).join('\n') + (n > 3 ? `\n… a další ${n - 3}` : ''), go: 'plan', tag: 'train' };
  }
  if (last.kind === 'chat') {
    const same = list.every((x) => x.tag === last.tag);
    return { title: same ? last.title : `Nové zprávy (${n})`, body: same ? list.slice(-3).map((x) => x.body).join('\n') : `${last.title}: ${last.body}`, go: same ? last.go : 'chat', tag: same ? last.tag : 'chat' };
  }
  return { title: last.title, body: last.body, go: last.go, tag: last.tag };
}

let running = false;
Deno.serve(async () => {
  if (running) return new Response(JSON.stringify({ busy: true }), { headers: { 'Content-Type': 'application/json' } });
  running = true;
  const out = { sent: 0, failed: 0, dead: 0, items: 0 };
  try {
    const keys = await vapidKeys();
    const signKey = await crypto.subtle.importKey('jwk', keys.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    for (let round = 0; round < 5; round++) {
      const q = await rpc('push_claim');
      const items: Item[] = q.items || []; const subs = q.subs || [];
      if (!items.length) break;
      out.items += items.length;
      const groups = new Map<string, Item[]>();
      for (const it of items) { const k = it.uid + '|' + it.kind; groups.set(k, [...(groups.get(k) || []), it]); }
      const dead: string[] = []; const done: number[] = [];
      const jobs: Promise<void>[] = [];
      for (const list of groups.values()) {
        const { uid, kind } = list[0];
        const msg = merge(list);
        const payload = enc.encode(JSON.stringify({ ...msg, kind, at: Date.now() }));
        const targets = subs.filter((s: any) => s.uid === uid && (kind === 'test' || !s.prefs || s.prefs[kind] !== false));
        for (const s of targets) jobs.push((async () => {
          try {
            const body = await encrypt(payload, s.p256dh, s.auth);
            const r = await fetch(s.endpoint, { method: 'POST', body, headers: {
              Authorization: await vapidAuth(s.endpoint, keys, signKey), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
              TTL: kind === 'well' ? '10800' : '86400', Urgency: kind === 'chat' ? 'high' : 'normal', Topic: (msg.tag || kind).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || kind } });
            if (r.status === 404 || r.status === 410) { dead.push(s.endpoint); out.dead++; }
            else if (!r.ok) { out.failed++; console.warn('push', r.status, (await r.text()).slice(0, 200)); }
            else out.sent++;
          } catch (e) { out.failed++; console.warn('push error', String(e)); }
        })());
        done.push(...list.map((x) => x.id));
      }
      await Promise.all(jobs);
      await rpc('push_done', { p_ids: done, p_dead: dead });
      if (items.length < 300) break;
    }
  } catch (e) {
    console.error(String(e));
    running = false;
    return new Response(JSON.stringify({ error: 'failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
  running = false;
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
});
