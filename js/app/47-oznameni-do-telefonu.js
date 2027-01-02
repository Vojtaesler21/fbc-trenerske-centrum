"use strict";
/* ============================================================
   47 · OZNÁMENÍ DO TELEFONU (Web Push)
   Zapnutí na zařízení, výběr typů, zkušební oznámení a skok na správné místo po klepnutí.
   Komu co přijde, rozhoduje databáze (supabase/07-oznameni-push.sql) – aplikace jen přihlásí toto zařízení.
   ============================================================ */
const LIN_PUSH = false; // oznámení o rozestavení na zápas: zapni (true), až v databázi poběží supabase/24-rozestaveni-hracum.sql
const PUSH_TYPES = {
  chat: { label: 'Zprávy', desc: 'Nová zpráva od trenéra, od hráče nebo v chatu týmu, kde jsi' },
  train: { label: 'Nový trénink', desc: 'Když trenér naplánuje trénink tobě nebo tvému týmu', player: true },
  note: { label: 'Vzkaz od trenéra', desc: 'Když trenér napíše nebo změní vzkaz k tvému tréninku', player: true },
  ...(LIN_PUSH ? { form: { label: 'Rozestavení na zápas', desc: 'Když ti trenér zpřístupní rozestavení na zápas', player: true } } : {}),
  well: { label: 'Připomínka wellness', desc: 'V 7:30, jen když ho ten den ještě nemáš vyplněné', player: true },
};
const pushSb = () => window.fbcSupabase || null;
const pushOk = () => !!pushSb() && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
const pushIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const pushKeyBytes = (s) => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)); };
const pushB64 = (buf) => { if (!buf) return ''; let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

async function pushReg() {
  if (!('serviceWorker' in navigator)) return null;
  try { return (await navigator.serviceWorker.getRegistration('/')) || (await navigator.serviceWorker.register('/sw.js', { scope: '/' })); } catch { return null; }
}
async function pushSub() { const r = await pushReg(); return r ? r.pushManager.getSubscription() : null; }
async function pushRpc(fn, args) { const { data, error } = await pushSb().rpc(fn, args || {}); if (error) throw error; return data; }
async function pushPublicKey() {
  let k = await pushRpc('push_public_key');
  if (!k) { // první spuštění: klíče si vytvoří serverová funkce
    try { await fetch((window.FBC_CONFIG || {}).supabaseUrl + '/functions/v1/push', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }); } catch {}
    k = await pushRpc('push_public_key');
  }
  return k;
}
async function pushSave(sub, prefs) {
  const j = sub.toJSON();
  await pushRpc('push_save', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_prefs: prefs || null, p_ua: navigator.userAgent.slice(0, 200) });
}
const pushDefaults = () => ({ chat: true, train: S.mode === 'portal', well: S.mode === 'portal' });

async function pushEnable(prefs) {
  if (!pushOk()) throw new Error('unsupported');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('denied');
  const key = await pushPublicKey(); if (!key) throw new Error('nokey');
  const reg = await pushReg(); if (!reg) throw new Error('nosw');
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && pushB64(sub.options && sub.options.applicationServerKey) !== key) { try { await sub.unsubscribe(); } catch {} sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(key) });
  await pushSave(sub, prefs || pushDefaults());
  return sub;
}
async function pushDisable() {
  const sub = await pushSub(); if (!sub) return;
  try { await pushRpc('push_remove', { p_endpoint: sub.endpoint }); } catch {}
  try { await sub.unsubscribe(); } catch {}
}

/* při spuštění: zařízení s oznámeními znovu přiřadit přihlášenému účtu (např. po přepnutí účtu) */
async function pushRefresh() {
  if (!pushOk() || S.mode === 'local' || Notification.permission !== 'granted') return;
  try {
    const sub = await pushSub(); if (!sub) return;
    const key = await pushRpc('push_public_key');
    if (key && pushB64(sub.options && sub.options.applicationServerKey) !== key) { await pushEnable(await pushRpc('push_prefs', { p_endpoint: sub.endpoint })); return; }
    await pushSave(sub, null);
  } catch {}
}
/* odhlášení: toto zařízení už nemá dostávat oznámení odhlášeného účtu */
(() => {
  const orig = window.fbcSignOut; if (typeof orig !== 'function') return;
  window.fbcSignOut = async (...a) => { try { await Promise.race([pushDisable(), new Promise((r) => setTimeout(r, 2500))]); } catch {} return orig(...a); };
})();

/* ---------- po klepnutí na oznámení skočit na správné místo ---------- */
function pushGo(goTo) {
  if (!goTo) return;
  if (S.mode === 'portal') { window.FBC_GO = goTo; window.dispatchEvent(new CustomEvent('fbc-go', { detail: goTo })); return; }
  if (goTo.startsWith('pchat:')) {
    pref.set('chat-ch', 'hraci'); pref.set('pc-open', goTo.slice(6));
    if (location.hash.slice(1) === 'chat') { go('prehled'); setTimeout(() => go('chat'), 60); } else go('chat');
    return;
  }
  if (goTo === 'chat') { go('chat'); return; }
  if (goTo === 'plan') { go('kalendar'); return; }
  if (goTo === 'wellness') { go('moje-karta'); return; } // trenér: Moje wellness
  if (/^([ht]-|kondice)/.test(goTo)) { go(goTo); return; } // hráč / trénink
  if (goTo === 'rekordy') { go('kondice-rekordy'); return; } // na Přehledu jsou jen v silové přípravě
}
(() => {
  const q = new URLSearchParams(location.search).get('go');
  if (q) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch {}
    window.FBC_GO = q;
    const wait = (n) => { if (S.mode === 'cloud') pushGo(q); else if (S.mode !== 'portal' && n < 60) setTimeout(() => wait(n + 1), 250); };
    wait(0);
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'fbc-go') pushGo(e.data.go || ''); });
  let tries = 0;
  const boot = () => { if (S.mode === 'cloud' || S.mode === 'portal') { pushRefresh(); return; } if (++tries < 40) setTimeout(boot, 500); };
  setTimeout(boot, 1500);
})();

/* hráčská aplikace: přepnutí záložky podle oznámení */
function usePushGo(handler) {
  useEffect(() => {
    if (window.FBC_GO) { const g = window.FBC_GO; window.FBC_GO = null; setTimeout(() => handler(g), 0); }
    const f = (e) => { window.FBC_GO = null; handler(e.detail); };
    window.addEventListener('fbc-go', f);
    return () => window.removeEventListener('fbc-go', f);
  }, []);
}

/* ---------- nastavení na tomto zařízení ---------- */
function usePushState() {
  const [st, setSt] = useState({ loading: true });
  const load = async () => {
    if (!pushOk()) { setSt({ unsupported: true }); return; }
    const perm = Notification.permission;
    const sub = perm === 'granted' ? await pushSub() : null;
    let prefs = null;
    if (sub) { try { prefs = await pushRpc('push_prefs', { p_endpoint: sub.endpoint }); } catch {} }
    setSt({ perm, on: !!(sub && prefs), prefs: prefs || pushDefaults() });
  };
  useEffect(() => { load(); }, []);
  return [st, load];
}

function PushCard({ compact }) {
  const [st, reload] = usePushState();
  const [busy, setBusy] = useState(false);
  const player = S.mode === 'portal';
  const types = Object.entries(PUSH_TYPES).filter(([, t]) => player || !t.player);
  const run = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast(okMsg); }
    catch (e) {
      const m = String((e && e.message) || e);
      toast(m === 'denied' ? 'Oznámení nejsou povolená. Povol je v nastavení telefonu nebo prohlížeče a zkus to znovu.' : m === 'unsupported' ? 'Tento prohlížeč oznámení neumí.' : 'Oznámení se nepodařilo zapnout. Zkus to prosím znovu.', 'warn');
    }
    setBusy(false); reload();
  };
  const setPref = (k, v) => run(async () => { const sub = await pushSub(); if (sub) await pushSave(sub, { ...st.prefs, [k]: v }); });

  if (S.mode === 'local') return compact ? null : html`<${Card} title="Oznámení do telefonu"><p class="muted small">Fungují po přihlášení v online verzi aplikace.</p><//>`;
  if (st.loading) return null;
  if (st.unsupported || (pushIOS() && !pushStandalone())) {
    if (compact && !pushIOS()) return null;
    return html`<${Card} title="Oznámení do telefonu" eyebrow="Zprávy, tréninky, wellness">
      ${pushIOS() && !pushStandalone()
        ? html`<p class="small">Na iPhonu chodí oznámení jen z aplikace přidané na plochu: v Safari klepni na <b>Sdílet</b> → <b>Přidat na plochu</b>, otevři FBC z plochy a tady oznámení zapni. (Potřeba iOS 16.4 nebo novější.)</p>`
        : html`<p class="muted small">Tady oznámení nejdou. Android: Chrome, iPhone: aplikace z plochy.</p>`}
    <//>`;
  }
  if (compact && st.on) return null;
  if (!st.on) {
    return html`<${Card} title="Oznámení do telefonu" eyebrow=${compact ? 'Ať ti nic neuteče' : 'Na tomto zařízení vypnuto'}>
      <p class="small">${player ? 'Dostaneš oznámení, když ti napíše trenér nebo tým, když dostaneš nový trénink a ráno připomínku wellness, pokud ho ještě nemáš.' : 'Dostaneš oznámení o nové zprávě od hráče, v týmovém chatu tvých týmů a v chatu trenérů (kanál „všichni“, váš tým nebo @zmínka).'}${player ? ' Jen to, co se tě týká.' : ' Jen to, co se tě týká.'}</p>
      ${st.perm === 'denied' ? html`<div class="alert alert-warn"><${Icon} n="alert" /><div>Oznámení jsou zakázaná. Povol je v nastavení telefonu a klepni znovu.</div></div>` : ''}
      <div class="row gap-s wrap"><${Btn} kind="primary" icon="bell" disabled=${busy} onClick=${() => run(() => pushEnable(), 'Oznámení zapnuta')}>Zapnout oznámení<//></div>
    <//>`;
  }
  return html`<${Card} title="Oznámení do telefonu" eyebrow="Na tomto zařízení zapnuto">
    <div class="ntopics">${types.map(([k, t]) => html`<label class="ntopic"><input type="checkbox" checked=${st.prefs[k] !== false} disabled=${busy} onChange=${(e) => setPref(k, e.target.checked)} /><span><b>${t.label}</b><span class="muted small">${t.desc}</span></span></label>`)}</div>
    <div class="row gap-s wrap">
      <${Btn} small icon="bell" disabled=${busy} onClick=${() => run(() => pushRpc('push_test'), 'Zkušební oznámení odesláno – mělo by přijít do pár sekund')}>Poslat zkušební<//>
      <${Btn} small disabled=${busy} onClick=${() => run(pushDisable, 'Oznámení na tomto zařízení vypnuta')}>Vypnout na tomto zařízení<//>
    </div>
    <p class="muted small">Chodí jen sem, kde je zapneš. Odhlášením se zastaví.</p>
  <//>`;
}
