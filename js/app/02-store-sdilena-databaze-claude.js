"use strict";
/* ============================================================
   02 · STORE — sdílená databáze (claude db), lokální režim, zápisy
   ============================================================ */
const COLS = ['px', 'chat', 'cfg', 'staff', 'players', 'sessions', 'drills', 'tactics', 'programs', 'gymex', 'periods', 'lineups', 'wellness', 'results', 'loads', 'med', 'cards', 'tests', 'threads', 'materials', 'pub', 'events', 'gyms', 'rozbory'];
const LOCAL_KEY = 'fbc-trenerske-centrum-local-v1';

const S = {
  phase: 'boot', // boot | ready
  mode: 'local', // cloud | local | portal
  me: { id: null, name: '', isOwner: false, canEdit: false, avatarUrl: '', color: '#888' },
  d: Object.fromEntries(COLS.map((c) => [c, {}])),
  mine: {}, // soukromé dokumenty přihlášeného (karty trenérů)
  loaded: {},
  stale: false,
  saving: 0,
  lastSaved: null,
  writeError: null,
  fatal: null,
  ui: { cat: 'all' },
  profiles: {},
};
let DB = null, USER = null, ASSETS = null, DOWNLOADS = null;
const listeners = new Set();
let notifyQueued = false;
const notify = () => {
  if (notifyQueued) return;
  notifyQueued = true;
  setTimeout(() => { notifyQueued = false; listeners.forEach((l) => l()); }, 16);
};
/* mezipaměť výpočtů: platí, dokud se nezmění den, režim ani žádná kolekce (S.d.x se při změně vždy nahradí novým objektem).
   Výsledek je sdílený – volající ho nesmí měnit (jen filter/map). */
let memoGen = 0, memoSig = [];
function memoCheck() {
  const k = [today(), S.mode, S.pxRm, ...Object.values(S.d)];
  if (k.length !== memoSig.length || k.some((x, i) => x !== memoSig[i])) { memoSig = k; memoGen++; }
  return memoGen;
}
const memo = (f) => { let g = -1, m = new Map(); return function (...a) { const cg = memoCheck(); if (cg !== g) { g = cg; m = new Map(); } const k = a.join('|'); if (!m.has(k)) m.set(k, f.apply(this, a)); return m.get(k); }; };
/* výsledky jednoho hráče bez procházení všech výsledků klubu */
const resultsOf = (pid) => resultsIdx()[pid] || [];
const resultsIdx = memo(() => { const o = {}; for (const r of Object.values(S.d.results || {})) if (r && r.pid) (o[r.pid] = o[r.pid] || []).push(r); return o; });
const pxIdx = memo(() => { const o = {}; for (const x of Object.values(S.d.px || {})) if (x && x.pid) (o[x.pid] = o[x.pid] || []).push(x); return o; });
/* mezipaměť pro výpočet jednoho hráče: přepočítá se, jen když se změní JEHO výsledky / testy / px / karta (nebo tréninky, zásobník, nastavení) – ne když zapíše někdo jiný */
const memoPid = (f) => { const c = new Map(); return function (pid, ...rest) {
  const d = [today(), S.mode, S.pxRm, S.d.sessions, S.d.loads, S.d.gymex, S.d.pub, S.d.cfg, S.d.cards, S.d.players[pid], S.d.tests[pid], ...resultsOf(pid), ...(pxIdx()[pid] || [])];
  const k = pid + "|" + rest.join("|"), h = c.get(k);
  if (h && h.d.length === d.length && h.d.every((x, i) => x === d[i])) return h.v;
  const v = f.call(this, pid, ...rest); c.set(k, { d, v }); return v;
}; };
function useStore() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((x) => x + 1); listeners.add(l); l(); return () => listeners.delete(l); }, []);
  return S;
}

/* ---------- localStorage helpers (per-device preference) ---------- */
const pref = {
  get(k, d) { try { const v = localStorage.getItem('fbc-pref-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fbc-pref-' + k, JSON.stringify(v)); } catch {} },
};

/* ---------- deep merge ---------- */
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
function deepMerge(target, src) {
  for (const k of Object.keys(src)) {
    if (isObj(src[k]) && isObj(target[k])) deepMerge(target[k], src[k]);
    else target[k] = clone(src[k]);
  }
  return target;
}
/* porovnání nezávislé na pořadí klíčů (databáze může klíče vracet v jiném pořadí) */
const stableStr = (o) => JSON.stringify(o === undefined ? null : o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => { if (v[x] !== undefined) a[x] = v[x]; return a; }, {}) : v));
const jsonClean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? null : v)));

/* ---------- write queue (jeden zápis na dokument, slučování) + offline fronta ---------- */
const pending = {}, running = {}, inflight = {};
const OUTBOX_KEY = () => 'fbc-outbox-v1-' + (S.me.id || 'anon');
const NET_CODES = ['unavailable', 'deadline_exceeded', 'resource_exhausted', 'aborted', 'internal', 'network'];
const isNetErr = (e) => !e || !e.code || NET_CODES.includes(e.code);
function mergeOps(older, newer) {
  if (!older) return newer; if (!newer) return older;
  if (newer.type !== 'patch' || older.type === 'delete') return clone(newer);
  return { type: older.type, data: deepMerge(clone(older.data), newer.data) };
}
let outboxTimer = null;
function outboxPaths() { return [...new Set([...Object.keys(pending), ...Object.keys(inflight)])]; }
function saveOutbox() {
  S.outbox = outboxPaths().length;
  if (S.mode === 'local') return; // hráč i trenér: neodeslané zápisy přežijí zavření aplikace
  clearTimeout(outboxTimer);
  outboxTimer = setTimeout(() => {
    const o = {}; for (const pth of outboxPaths()) o[pth] = mergeOps(inflight[pth], pending[pth]);
    try { if (Object.keys(o).length) localStorage.setItem(OUTBOX_KEY(), JSON.stringify(o)); else localStorage.removeItem(OUTBOX_KEY()); } catch {}
  }, 150);
}
function restoreOutbox() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(OUTBOX_KEY()) || 'null'); } catch {}
  if (!o) return 0;
  const paths = Object.keys(o);
  for (const pth of paths) {
    const [col, id] = pth.split('/');
    if (COLS.includes(col) && id && pth.split('/').length === 2) {
      const op = o[pth];
      if (op.type === 'delete') { const n = { ...S.d[col] }; delete n[id]; S.d[col] = n; }
      else S.d[col] = { ...S.d[col], [id]: op.type === 'set' ? clone(op.data) : deepMerge(clone(S.d[col][id] || {}), op.data) };
    }
    enqueue(pth, o[pth]);
  }
  return paths.length;
}
let retryTimer = null, retryDelay = 5000;
function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { retryDelay = Math.min(retryDelay * 2, 60000); flushQueue(); }, retryDelay);
}
function flushQueue() { for (const pth of Object.keys(pending)) if (!running[pth]) runQueue(pth); }
window.addEventListener('online', () => { retryDelay = 5000; S.offline = false; notify(); flushQueue(); });
window.addEventListener('offline', () => { S.offline = true; notify(); });
function enqueue(path, op) {
  const cur = pending[path];
  if (op.type === 'patch' && cur && cur.type !== 'delete') deepMerge(cur.data, op.data);
  else pending[path] = op;
  saveOutbox();
  if (!running[path] && !S.offline) runQueue(path);
}
async function runQueue(path) {
  running[path] = true;
  while (pending[path]) {
    const op = pending[path];
    delete pending[path];
    inflight[path] = op;
    S.saving++; notify();
    let retry = false;
    try {
      await execOp(path, op);
      S.lastSaved = Date.now(); S.writeError = null; S.offline = false; retryDelay = 5000;
    } catch (e) {
      if (S.mode !== 'local' && isNetErr(e)) {
        pending[path] = mergeOps(op, pending[path]);
        S.offline = true; retry = true;
        console.warn('write deferred (offline)', path, e);
      } else handleWriteError(e, path, op);
    } finally {
      delete inflight[path];
      saveOutbox();
      S.saving--; notify();
    }
    if (retry) { scheduleRetry(); break; }
  }
  running[path] = false;
}
async function execOp(path, op) {
  if (S.mode === 'local') { saveLocal(); return; }
  const ref = DB.doc(path);
  const attempt = async () => {
    if (op.type === 'set') return ref.set(jsonClean(op.data));
    if (op.type === 'delete') return ref.delete();
    try { return await ref.update(jsonClean(op.data)); }
    catch (e) {
      if (e && e.code === 'invalid_argument') {
        // dokument ještě neexistuje → zapiš celý lokální stav
        const parts = path.split('/');
        const full = parts[0] === 'data' ? S.mine[parts[parts.length - 1]] : S.d[parts[0]]?.[parts[1]];
        if (full) return ref.set(jsonClean(full));
      }
      throw e;
    }
  };
  try { await attempt(); }
  catch (e) {
    if (e && e.code === 'unavailable') { await new Promise((r) => setTimeout(r, 400 + Math.random() * 800)); return attempt(); }
    throw e;
  }
}
function handleWriteError(e, path) {
  const code = e && e.code;
  const msg = code === 'quota_exceeded' ? 'Databáze je plná. Smaž staré záznamy a zkus to znovu.'
    : code === 'invalid_argument' ? 'Změnu se nepodařilo uložit — nemáte oprávnění zapisovat, nebo je záznam příliš velký.'
    : code === 'revoked' ? 'Přístup k aplikaci byl odebrán.'
    : code === 'permission_denied' ? 'Na tuto změnu nemáte oprávnění.'
    : 'Změnu se nepodařilo uložit. Zkontroluj připojení.';
  S.writeError = msg;
  toast(msg, 'bad');
  console.warn('write failed', path, e);
}
/* offline kopie dat pro tablet v posilovně (bez zdravotních detailů) */
const CACHE_COLS = ['cfg', 'staff', 'players', 'sessions', 'gymex', 'gyms', 'wellness', 'results', 'loads', 'tests', 'programs', 'pub', 'px'];
const CACHE_KEY = () => 'fbc-cache-v1-' + (S.me.id || 'anon');
let cacheTimer = null;
function saveCache() {
  if (S.mode !== 'cloud' && S.mode !== 'portal') return; // hráč i trenér: poslední data i bez signálu
  if (!cacheTimer) cacheTimer = setTimeout(writeCache, 15000); // nejvýš 1× za 15 s: zápis celé databáze (MB) při živých změnách sekal telefon
}
function writeCache() { clearTimeout(cacheTimer); cacheTimer = null; try { localStorage.setItem(CACHE_KEY(), JSON.stringify({ at: Date.now(), d: Object.fromEntries(CACHE_COLS.map((c) => [c, S.d[c]])) })); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden && cacheTimer) writeCache(); }); // odchod z aplikace: ulož hned
function loadCache() {
  try { const c = JSON.parse(localStorage.getItem(CACHE_KEY()) || 'null'); if (c && c.d) { CACHE_COLS.forEach((k) => { if (c.d[k]) S.d[k] = c.d[k]; }); S.cacheAt = c.at; } } catch {}
}

/* ---------- public API ---------- */
function put(col, id, data) {
  if (S.mode === 'portal') return portalWrite(col, id, data, false);
  const prev = S.d[col][id];
  data = { ...data, updatedAt: Date.now(), updatedBy: S.me.id || null };
  S.d[col] = { ...S.d[col], [id]: data };
  notify();
  enqueue(`${col}/${id}`, { type: 'set', data });
  afterWrite(col, id, false, prev);
  return data;
}
function patch(col, id, partial) {
  if (S.mode === 'portal') return portalWrite(col, id, partial, true);
  const prev = S.d[col][id];
  const base = clone(prev) || {};
  const next = deepMerge(base, { ...partial, updatedAt: Date.now(), updatedBy: S.me.id || null });
  S.d[col] = { ...S.d[col], [id]: next };
  notify();
  enqueue(`${col}/${id}`, { type: 'patch', data: clone({ ...partial, updatedAt: next.updatedAt, updatedBy: next.updatedBy }) });
  afterWrite(col, id, false, prev);
  return next;
}
function del(col, id) {
  const prev = S.d[col][id];
  const next = { ...S.d[col] }; delete next[id]; S.d[col] = next;
  notify();
  enqueue(`${col}/${id}`, { type: 'delete' });
  afterWrite(col, id, true, prev);
}
/* soukromé dokumenty — data/users/<id>/<docId> */
function putMine(id, data) {
  if (!S.me.id && S.mode !== 'local') { toast('Soukromé poznámky potřebují přihlášení.', 'bad'); return; }
  data = { ...data, updatedAt: Date.now() };
  S.mine = { ...S.mine, [id]: data }; notify();
  enqueue(`data/users/${S.me.id || 'local'}/${id}`, { type: 'set', data });
}
function delMine(id) {
  const n = { ...S.mine }; delete n[id]; S.mine = n; notify();
  enqueue(`data/users/${S.me.id || 'local'}/${id}`, { type: 'delete' });
}

/* hromadný zápis po skupinách (import) */
async function bulkPut(entries, onProgress) {
  let i = 0;
  for (const [col, id, data] of entries) {
    quiet(() => put(col, id, data));
    i++;
    if (i % 8 === 0) { onProgress && onProgress(i, entries.length); await new Promise((r) => setTimeout(r, 250)); }
  }
  onProgress && onProgress(entries.length, entries.length);
}

/* ---------- navázané zápisy (publikace pro hráče) ---------- */
const pubTimers = {};
function afterWrite(col, id, deleted, prev) {
  if (S.mode === 'portal') return;
  try { autoEvent(col, id, deleted, prev); } catch (e) { console.warn('event', e); }
  if (col === 'sessions') {
    clearTimeout(pubTimers[id]);
    pubTimers[id] = setTimeout(() => { syncPub(id); syncTplPub(id); }, 1200);
  }
  if (col === 'tactics') { clearTimeout(pubTimers['t' + id]); pubTimers['t' + id] = setTimeout(() => syncTacticPub(id), 1200); }
  if (col === 'gymex') { clearTimeout(pubTimers._lib); pubTimers._lib = setTimeout(syncLib, 2500); }
  if (col === 'players') {
    clearTimeout(pubTimers._roster);
    pubTimers._roster = setTimeout(syncRoster, 1500);
  }
}
/* trénink vidí hráči, když je zveřejněný, nebo když je určený vybraným hráčům (individuální) a není rozpracovaný */
// shortcut: osobní tréninky (self/own/pself/client) a fyzio se nezveřejňují samy – pub čtou všichni členové a fyzio má v textu zdraví
const isPublic = (s) => !!s && !!(s.published || ((s.playerIds || []).length && s.status !== 'draft' && s.type !== 'fyzio' && !s.self && !s.own && !['self', 'pself', 'client'].includes(s.src)));
function syncPub(id) {
  const s = S.d.sessions[id];
  const has = !!S.d.pub[id];
  if (!isPublic(s)) { if (has) del('pub', id); return; }
  const view = pubView(s);
  const prev = S.d.pub[id];
  const strip = (o) => { if (!o) return o; const { updatedAt, updatedBy, ...r } = o; return JSON.stringify(r); };
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(jsonClean(view))) return; }
  put('pub', id, view);
}
function pubName(p) {
  const parts = (p.name || '').trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || 'Hráč';
}
function syncRoster() {
  const players = Object.entries(S.d.players).filter(([, p]) => p.active !== false)
    .map(([id, p]) => ({ id, name: pubName(p), cat: p.cat })).sort((a, b) => czSort(a.name, b.name));
  const cats = categories().map((c) => ({ id: c.id, name: c.name || '', short: c.short || '' }));
  const view = { players, club: cfg().name || 'FBC Strakonice', cats };
  const prev = S.d.pub._roster;
  if (prev && stableStr(prev.players) === stableStr(view.players) && prev.club === view.club && stableStr(prev.cats || []) === stableStr(cats)) return;
  put('pub', '_roster', view);
}
function pubView(s) {
  const assigned = sessionPlayers(s).map((p) => p.id);
  const v = {
    date: s.date || '', start: s.start || '', duration: s.duration || null, type: s.type, cat: s.cat || null,
    title: s.title || '', focus: s.focus || '', location: s.location || '', playerIds: assigned,
    notesForPlayers: s.notesForPlayers || '', ind: (s.playerIds || []).length ? 1 : 0, // 1 = určený vybraným hráčům (individuální)
  };
  if (s.type === 'gym' || (s.blocks && s.blocks.length)) {
    v.blocks = (s.blocks || []).map((b) => ({
      title: b.title || '', notes: b.notes || '',
      exercises: (b.exercises || []).map((e) => ({ id: e.id, name: e.name, method: methodOf(e) || '', bulg: e.bulg && e.bulg.on ? e.bulg : null, notes: e.notes || '', videoUrl: videoFor(e) || '', links: linksFor(e).slice(0, 8), track: trackOf(e), targetRir: e.targetRir ?? null, tempo: e.tempo || '', restSeconds: e.restSeconds || null, targetRpe: e.targetRpe || null, targetVel: e.vbt ? e.targetVel || null : null, sets: (e.sets || []).map((x) => ({ reps: x.reps || '', weightKg: x.weightKg || '', pct: x.pct || '', seconds: x.seconds || '', distanceM: x.distanceM || '', label: x.label || '' })), method: methodOf(e), accom: e.accom || '' })),
    }));
    // individuální zátěž z %1RM
    const loads = {}, mods = {};
    for (const pid of assigned) {
      for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
        const e = effectiveEx(e0, pid);
        const m = exMod(e0, pid);
        if (m || (e && e.altNote)) { mods[pid] = mods[pid] || {}; mods[pid][e0.id] = e ? { name: e.name, note: (m && m.note) || e.altNote || '', sets: (e.sets || []).map((x) => ({ reps: x.reps || '', weightKg: x.weightKg || '', pct: x.pct || '', seconds: x.seconds || '' })) } : { skip: true, note: m.note || '' }; }
        if (!e) continue;
        const arr = (e.sets || []).map((x) => (num(x.pct) || num(x.bwx) ? setTargetKg(pid, e.name, x) : null));
        if (arr.some((x) => x != null)) { loads[pid] = loads[pid] || {}; loads[pid][e0.id] = arr; }
      }
    }
    v.loads = loads; v.mods = mods;
  }
  if (s.items && s.items.length) {
    v.items = s.items.map((it) => ({ title: it.title || '', minutes: it.minutes || null, mode: it.mode || '', focus: it.focus || '', description: it.description || '', board: itemBoard(it) || null }));
    if (JSON.stringify(v).length > 200000) v.items.forEach((i) => (i.board = null));
  }
  return v;
}

/* ---------- boot ---------- */
async function boot() {
  const cl = window.claude;
  if (cl && typeof cl.use === 'function') {
    try {
      const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
      DB = db; USER = user;
      if (user) {
        const me = await user.me();
        S.me = { id: me.id, name: me.name || '', isOwner: !!me.isOwner, canEdit: !!me.canEdit, avatarUrl: me.avatarUrl, color: me.color };
      }
      cl.use('assets').then((a) => { ASSETS = a; notify(); });
      cl.use('downloads').then((d) => { DOWNLOADS = d; notify(); });
    } catch (e) { console.warn(e); }
  }
  if (!DB) { startLocal(); return; }
  if (!(S.me.canEdit || S.me.isOwner)) { startPortal(); return; }
  if (!S.me.isOwner && S.me.id) {
    try {
      const to = (p) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))]);
      const st = await to(DB.doc('staff/' + S.me.id).get());
      if (!st.exists) { const px = await to(DB.doc('px/' + S.me.id).get()); if (px.exists) { startPortal(); return; } }
    } catch (e) { console.warn('identity', e); if (localStorage.getItem('fbc-mode-' + S.me.id) === 'portal') { startPortal(); return; } } // bez signálu: hráč zůstane hráčem
  }
  try { localStorage.setItem('fbc-mode-' + S.me.id, 'cloud'); } catch {}
  S.mode = 'cloud';
  loadCache();
  subscribeAll(COLS);
  S.offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (restoreOutbox()) toast('Dokončuji uložení změn z minula…', 'warn');
  if (S.me.id) {
    DB.collection(`data/users/${S.me.id}`).onSnapshot((snap) => {
      const m = {}; snap.docs.forEach((d) => (m[d.id] = d.data())); S.mine = m; notify();
    }, () => {});
  }
  S.phase = 'ready'; notify();
}
let staleTimer = null;
function subscribeAll(cols) {
  staleTimer = setTimeout(() => { if (cols.some((c) => !S.loaded[c])) { S.stale = true; notify(); } }, 10000);
  for (const c of cols) {
    let q = DB.collection(c);
    if (c === 'events' || c === 'chat') { try { q = q.orderBy('at', 'desc').limit(300); } catch { q = DB.collection(c); } }
    q.onSnapshot((snap) => {
      const m = {};
      snap.docs.forEach((d) => { m[d.id] = d.data(); });
      // zachovej lokální neuložené změny: server může poslat starší verzi, než co je právě rozepsané
      for (const pth of outboxPaths()) {
        const parts = pth.split('/'); if (parts.length !== 2 || parts[0] !== c) continue;
        const op = mergeOps(inflight[pth] && clone(inflight[pth]), pending[pth] && clone(pending[pth])); if (!op) continue;
        if (op.type === 'delete') delete m[parts[1]];
        else if (op.type === 'set') m[parts[1]] = clone(op.data);
        else m[parts[1]] = deepMerge(clone(m[parts[1]] || {}), clone(op.data));
      }
      S.d[c] = m;
      if (!snap.metadata.fromCache) S.loaded[c] = true;
      if (cols.every((x) => S.loaded[x])) { S.stale = false; clearTimeout(staleTimer); }
      if (CACHE_COLS.includes(c)) saveCache();
      if (S.mode === 'portal') hydratePortal();
      if (['px', 'tests', 'results', 'players', 'wellness'].includes(c)) schedulePx();
      if (S.mode === 'cloud' && ['players', 'cfg', 'pub', 'gymex'].includes(c) && S.loaded.players && S.loaded.cfg && S.loaded.pub && myStaff() && myStaff().role !== 'pending') { clearTimeout(pubTimers._roster); pubTimers._roster = setTimeout(syncRoster, 2500); if (S.loaded.gymex) { clearTimeout(pubTimers._lib); pubTimers._lib = setTimeout(syncLib, 4000); } }
      if (S.mode === 'cloud' && ['results', 'players', 'tests', 'px', 'pub'].includes(c) && typeof scheduleRecSync === 'function') scheduleRecSync();
      if (c === 'events') { onEventsSnapshot(); if (S.loaded.events) pruneEvents(); }
      notify();
    }, (e) => {
      if (e.code === 'revoked') S.fatal = 'Přístup k datům klubu byl odebrán.';
      else S.stale = true;
      notify();
    });
  }
}
function startPortal() {
  S.mode = 'portal';
  try { localStorage.setItem('fbc-mode-' + S.me.id, 'portal'); } catch {}
  S.offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  loadCache();
  const waiting = restoreOutbox(); // zápisy z minula, které bez signálu neodešly
  if (typeof hydratePortal === 'function') hydratePortal();
  if (waiting) toast('Dokončuji uložení změn z minula…', 'warn');
  subscribeAll(['pub']);
  startPx();
  S.phase = 'ready'; notify();
}
function startLocal() {
  S.mode = 'local';
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch {}
  if (saved && saved.d) { for (const c of COLS) S.d[c] = saved.d[c] || {}; S.mine = saved.mine || {}; }
  else seedDemo();
  S.me = { id: 'local', name: 'Ukázkový trenér', isOwner: true, canEdit: true, avatarUrl: '', color: '#c8102e' };
  COLS.forEach((c) => (S.loaded[c] = true));
  S.phase = 'ready'; notify();
}
let localTimer = null;
function saveLocal() {
  clearTimeout(localTimer);
  localTimer = setTimeout(() => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ d: S.d, mine: S.mine })); } catch {} }, 300);
}

/* ---------- výběry a odvozené hodnoty ---------- */
const cfg = () => S.d.cfg.club || {};
const categories = () => (cfg().categories && cfg().categories.length ? cfg().categories : DEFAULT_CATEGORIES);
const catById = (id) => categories().find((c) => c.id === id) || { id, name: id || 'Celý klub', short: id ? id.toUpperCase() : 'KLUB' };
/* měříme jen maximálku, rychlost na čince (Metric), diagnostiku a váhu → terénní testy skryté */
const UNMEASURED_TESTS = ['cmj', 'broad', 'sp5', 'sp10', 'sp20', 'cod505', 'yoyo'];
const testDefs = () => (cfg().tests && cfg().tests.length ? cfg().tests : DEFAULT_TESTS).filter((d) => !UNMEASURED_TESTS.includes(d.id));
const myStaff = () => (S.me.id ? S.d.staff[S.me.id] : null);
function myRole() {
  if (S.mode === 'local') return 'head';
  const st = myStaff();
  if (S.me.isOwner) return st && st.role && st.role !== 'pending' ? st.role : 'head';
  return (st && st.role) || 'pending';
}
function myRoles() {
  if (S.mode === 'local') return ['head'];
  const r = staffRoles(myStaff());
  if (S.me.isOwner) return r.length ? r : ['head'];
  return r.length ? r : ['pending'];
}
const canManage = () => S.me.isOwner || S.mode === 'local' || myRoles().some((k) => !!roleDef(k).manage) || !!(myStaff() && myStaff().admin);
const canMed = () => S.me.isOwner || S.mode === 'local' || myRoles().some((k) => !!(roles()[k] && roles()[k].med));
/* fyzio a silově-kondiční trenér (bez trenérské role) vidí jen Dorost a Starší žáky
   + z ostatních kategorií hráče se zraněním nebo nahlášenou bolestí (posledních 7 dní) */
const MED_CATS = ['dor', 'sz'];
const medOnly = () => S.mode !== 'local' && !canManage() && myRoles().length > 0 && myRoles().every((k) => k === 'sc' || k === 'physio');
function myCats() {
  if (canManage()) return categories().map((c) => c.id);
  const st = myStaff();
  if (st && st.categories && st.categories.length) return st.categories;
  if (medOnly()) return categories().map((c) => c.id).filter((id) => MED_CATS.includes(id));
  return categories().map((c) => c.id);
}
function painRecent(pid, days = 7) {
  for (let i = 0; i < days; i++) { const w = wellnessFor(pid, addDays(today(), -i)); if (w && w.pain && w.pain.areas && w.pain.areas.length) return true; }
  return false;
}
const medExtra = (p) => S.ui.cat === 'all' && medOnly() && !myCats().includes(p.cat) && (activeInjuries(p.id).length > 0 || painRecent(p.id));
const scopeCats = () => (S.ui.cat !== 'all' ? [S.ui.cat] : location.hash === '#reporty' ? myCats().filter(isReportCat) : myCats()); // reporty jen pro starší (71)
const inScope = (cat) => !cat || scopeCats().includes(cat);

const playersList = (cat, includeInactive) => Object.entries(S.d.players)
  .map(([id, p]) => ({ ...p, id }))
  .filter((p) => (includeInactive || p.active !== false) && (!cat || p.cat === cat))
  .sort((a, b) => czSort(a.name, b.name));
const playersInScope = () => playersList().filter((p) => scopeCats().includes(p.cat) || medExtra(p));
const playerName = (id) => (S.d.players[id] && S.d.players[id].name) || (S.d.pub._roster && (S.d.pub._roster.players || []).find((p) => p.id === id) || {}).name || 'Neznámý hráč';
function sessionPlayers(s) {
  if (s.playerIds && s.playerIds.length) return s.playerIds.map((id) => ({ ...(S.d.players[id] || { name: playerName(id) }), id })).filter((p) => p.name);
  return playersList(s.cat);
}
const sessionsList = memo((all) => Object.entries(S.d.sessions).filter(([, s]) => all || !s || s.src !== 'self').map(([id, s]) => ({ ...s, id }))); // sdílené pole – volající jen filter/map; trenérovy vlastní tréninky (src: self) se do klubových přehledů nepočítají

function staffName(uidv) {
  if (!uidv) return 'Neznámý';
  const st = S.d.staff[uidv];
  if (st && st.displayName) return st.displayName;
  const p = S.profiles[uidv];
  return (p && p.name) || (uidv === S.me.id ? S.me.name || 'Ty' : 'Člen týmu');
}
let profTimer = null;
function resolveProfiles(ids) {
  if (!USER || !ids.length) return;
  clearTimeout(profTimer);
  profTimer = setTimeout(async () => {
    try {
      const ps = await USER.profiles([...new Set(ids)]);
      let changed = false;
      for (const [id, p] of Object.entries(ps)) { if (!S.profiles[id] || S.profiles[id].name !== p.name) { S.profiles[id] = { name: p.name, avatarUrl: p.avatarUrl, color: p.color }; changed = true; } }
      if (changed) notify();
    } catch {}
  }, 50);
}

/* ----- zátěž, připravenost, docházka ----- */
function loadEntries(pid) {
  const out = [];
  for (const s of sessionsList()) {
    const r = s.rpe && s.rpe[pid];
    if (r && num(r.rpe) != null) out.push({ date: s.date, min: num(r.min) ?? num(s.duration) ?? 0, rpe: num(r.rpe), type: s.type, sessionId: s.id });
  }
  for (const [id, l] of Object.entries(S.d.loads)) if (l.pid === pid && num(l.rpe) != null) out.push({ date: l.date, min: num(l.min) || 0, rpe: num(l.rpe), type: l.kind || 'jine', loadId: id });
  for (const r of resultsOf(pid)) if (r.status === 'done' && num(r.rpe) != null && !(S.d.sessions[r.sessionId] && S.d.sessions[r.sessionId].rpe && S.d.sessions[r.sessionId].rpe[pid])) out.push({ date: r.date, min: num(r.min) || 0, rpe: num(r.rpe), type: 'gym' });
  return out.filter((e) => e.date).sort(byKey('date'));
}
function loadSummary(pid, refDate = today()) {
  const es = loadEntries(pid);
  const sum = (from, to) => es.filter((e) => e.date > from && e.date <= to).reduce((a, e) => a + e.min * e.rpe, 0);
  const acute = sum(addDays(refDate, -7), refDate);
  const chronic28 = sum(addDays(refDate, -28), refDate);
  const chronic = chronic28 / 4;
  const days = es.filter((e) => e.date > addDays(refDate, -28) && e.date <= refDate).length;
  return { acute, chronic, acwr: chronic > 0 && days >= 6 ? acute / chronic : null, entries: es };
}
function dailyLoads(pid, from, to) {
  const es = loadEntries(pid);
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ date: d, load: es.filter((e) => e.date === d).reduce((a, e) => a + e.min * e.rpe, 0) });
  return out;
}
function wellnessFor(pid, date) {
  const p = S.d.players[pid]; if (!p) return null;
  const doc = S.d.wellness[`${date}_${p.cat}`];
  if (doc && doc.entries && doc.entries[pid]) return doc.entries[pid];
  // hráč mohl během sezóny přejít do jiné kategorie — hledej i v ostatních
  for (const c of categories()) { if (c.id === p.cat) continue; const d2 = S.d.wellness[`${date}_${c.id}`]; if (d2 && d2.entries && d2.entries[pid]) return d2.entries[pid]; }
  return null;
}
/* individuální normál hráče: průměr a směrodatná odchylka za 28 dní před daným dnem */
function wellBaseline(pid, date = today(), days = 28) {
  const vals = [];
  for (let i = 1; i <= days; i++) { const v = wellScore(wellnessFor(pid, addDays(date, -i))); if (v != null) vals.push(v); }
  if (vals.length < 7) return { n: vals.length, mean: null, sd: null };
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length - 1));
  return { n: vals.length, mean, sd: Math.max(sd, 0.25) };
}
function readinessFlag(pid, date = today()) {
  const w = wellnessFor(pid, date); const score = wellScore(w);
  if (score == null) return { score: null, z: null, tone: 'mute', w: null };
  const b = wellBaseline(pid, date);
  const z = b.mean != null ? (score - b.mean) / b.sd : null;
  let tone = z == null ? readinessTone(score) : z <= -1.5 ? 'bad' : z <= -1 ? 'warn' : 'ok';
  if (score < 2) tone = 'bad';
  return { score, z, mean: b.mean, n: b.n, tone, w };
}
const zTxt = (z) => (z == null ? '' : (z > 0 ? '+' : '−') + fmtNum(Math.abs(z), 1));
const wellScore = (w) => { if (!w) return null; const v = WELLNESS_Q.map((q) => num(w[q.id])).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
function latestWellness(pid, maxAgeDays = 3) {
  for (let i = 0; i <= maxAgeDays; i++) { const d = addDays(today(), -i); const w = wellnessFor(pid, d); if (w) return { ...w, date: d }; }
  return null;
}
function wellnessHistory(pid, days = 28) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) { const d = addDays(today(), -i); const w = wellnessFor(pid, d); out.push({ date: d, score: wellScore(w), w }); }
  return out;
}
/* docházka podle hráče: index se staví jen když se změní tréninky (ne při zápisu výsledků) */
let attIdxS = null, attIdxV = null;
function attIdx() {
  if (attIdxS === S.d.sessions) return attIdxV;
  const o = {};
  for (const [id, s] of Object.entries(S.d.sessions)) { if (!s || s.src === 'self' || !s.date || !s.attendance) continue; for (const [pid, a] of Object.entries(s.attendance)) if (a) (o[pid] = o[pid] || []).push([s.date, a]); }
  attIdxS = S.d.sessions; return (attIdxV = o);
}
function attendanceStats(pid, from = addDays(today(), -60), to = today()) {
  let present = 0, total = 0;
  for (const [date, a] of attIdx()[pid] || []) {
    if (date < from || date > to) continue;
    total++; if (a === 'present' || a === 'late') present++;
  }
  return { present, total, pct: total ? present / total : null };
}
function best1RM(pid, exName) {
  if (!exName) return null;
  const key = exName.trim().toLowerCase();
  if (S.mode === 'portal' && S.pxRm && S.pxRm[key] != null) return S.pxRm[key];
  let best = null;
  const t = S.d.tests[pid];
  for (const e of (t && t.entries) || []) {
    if ((e.exercise || '').trim().toLowerCase() !== key) continue;
    const v = num(e.oneRmKg) || e1rm(e.loadKg, e.reps || 1);
    if (v && (!best || v > best)) best = v;
  }
  for (const r of resultsOf(pid)) {
    if (!r.log) continue;
    const s = S.d.sessions[r.sessionId];
    for (const b of (s && s.blocks) || []) for (const ex of b.exercises || []) {
      if ((ex.name || '').trim().toLowerCase() !== key) continue;
      for (const st of r.log[ex.id] || []) { const v = e1rmLog(st); if (v && (!best || v > best)) best = v; }
    }
  }
  return best;
}
function activeInjuries(pid) {
  return Object.entries(S.d.med).map(([id, m]) => ({ ...m, id })).filter((m) => (!pid || m.pid === pid) && m.status !== 'closed' && m.kind !== 'nemoc');
}
function availability(pid) {
  const p = S.d.players[pid];
  return (p && p.avail && p.avail.status) || 'ok';
}
const itemBoard = (it) => it.board || (it.drillId && S.d.drills[it.drillId] && S.d.drills[it.drillId].board) || null;

/* ---------- ukázková data pro lokální náhled ---------- */
function seedDemo() {
  const cats = DEFAULT_CATEGORIES;
  S.d.cfg = { club: { name: 'FBC Strakonice', season: '2026/27', categories: cats, tests: DEFAULT_TESTS, demo: true } };
  const names = ['Ukázka Adam', 'Ukázka Beneš', 'Ukázka Cibulka', 'Ukázka Dvořák', 'Ukázka Elstner', 'Ukázka Fiala', 'Ukázka Gregor', 'Ukázka Holub'];
  const pids = names.map((n, i) => {
    const id = 'demo-p' + i;
    S.d.players[id] = { name: n, cat: 'dor', number: String(10 + i), position: POSITIONS[i % 5], year: '2009', active: true, avail: { status: i === 2 ? 'limited' : i === 5 ? 'out' : 'ok', note: i === 2 ? 'Bez kontaktu, kotník' : i === 5 ? 'Zadní stehno' : '' } };
    return id;
  });
  const t = today();
  const ws = weekStart(t);
  S.d.sessions['demo-s1'] = { type: 'florbal', cat: 'dor', date: addDays(ws, 1), start: '18:30', duration: 90, title: 'Herní trénink · ukázka', focus: 'Přechod do útoku po zisku', location: 'Oblouková hala', status: 'planned', published: true, items: [
    { id: uid(), title: 'Rozcvičení s míčkem', mode: 'warmup', minutes: 15, focus: 'Kontakt s míčkem, aktivace' },
    { id: uid(), title: 'Rozehrávka 2–1–2', mode: 'game', minutes: 20, focus: 'Šířka, načasování a podpora', board: demoBoard() },
    { id: uid(), title: 'Hra 4 na 4 + 2 žolíci', mode: 'game', minutes: 25, focus: 'Rychlé přenesení hry' },
  ] };
  S.d.sessions['demo-s2'] = { type: 'gym', cat: 'dor', date: addDays(ws, 2), start: '16:00', duration: 60, title: 'Síla · spodní polovina', focus: 'Kyčelní dominance', status: 'planned', published: true, blocks: [
    { id: uid(), title: 'Zahřátí a aktivace', exercises: [{ id: uid(), name: 'CARs – kyčel', sets: [{ id: uid(), reps: '5' }] }] },
    { id: uid(), title: 'Hlavní část', exercises: [{ id: 'demo-ex1', name: 'Trap Bar Deadlift', sets: [1, 2, 3, 4].map(() => ({ id: uid(), reps: '5', pct: '75' })), targetRpe: 7 }] },
  ] };
  Object.assign(S.d.players[pids[0]], { strengths: [{ id: 's1', text: 'Vedení míčku', date: t }, { id: 's2', text: 'Čtení hry', date: t }], weaknesses: [{ id: 'w1', text: 'Přihrávka v pohybu', date: t }, { id: 'w2', text: 'Přechod do obrany', date: t }],
    goals: [{ id: 'g1', wid: 'w1', text: 'Přihrávka v pohybu', area: 'Florbal', date: addDays(t, -14), st: 1, due: addDays(t, 42), how: 'Na začátku tréninku 5 minut přihrávky ve dvojici v běhu', sign: 'Dvakrát za zápas přihraje v běhu na první dotek', log: [{ id: 'l1', d: addDays(t, -3), t: 'V tréninku už bez zastavení, v zápase ještě váhá.' }] }] });
  S.d.rozbory['demo-r1'] = { title: 'Rozbor: Ligové utkání · ukázka', date: addDays(ws, 5), cat: 'dor', opponent: 'Ukázkový soupeř', sid: 'demo-s3', createdAt: 1, text: '## Co fungovalo\n- **Presink** v útočné třetině\n- Rychlé založení po zisku\n\n## Co nefungovalo\n- Vzdálenosti mezi řadami při bránění\n\n## Klíčové situace\n| Čas | Situace |\n|---|---|\n| 12:30 | Ztráta na modré, protiútok 2 na 1 |\n\n## Co z toho plyne pro trénink\n- Přechod do obrany po ztrátě, hra 3 na 3' };
  S.mine['mt_demo'] = { date: addDays(t, -31), cat: 'sele', coachIds: [], createdAt: 1, improved: 'Vedení míčku pod tlakem', works: 'Pohybovka na začátku tréninku', transfer: 'Uvolnění 1 na 1 už děti zkouší i v zápase', bad: 'Přihrávka v pohybu', fix: 'Víc her 3 na 3 na malém prostoru', next: [{ id: 'd1', text: 'Přihrávka v pohybu v každém tréninku' }, { id: 'd2', text: 'Každý trenér pošle trénink den předem', done: true }], transcript: '' };
  S.d.sessions['demo-s3'] = { type: 'zapas', cat: 'dor', date: addDays(ws, 5), start: '10:00', duration: 90, title: 'Ligové utkání · ukázka', location: 'Strakonice', status: 'planned', published: true };
  pids.forEach((pid, i) => {
    S.d.tests[pid] = { entries: [{ id: uid(), date: addDays(t, -20), mode: 'strength', body: 'lower', exercise: 'Trap Bar Deadlift', loadKg: 100 + i * 7.5, reps: 1, bodyWeightKg: 68 + i }, { id: uid(), date: addDays(t, -20), testId: 'cmj', value: 38 + i * 1.3 }, { id: uid(), date: addDays(t, -20), testId: 'sp10', value: round(1.92 - i * 0.02, 2) }] };
  });
  for (let k = 0; k < 21; k++) {
    const d = addDays(t, -k);
    const wd = wdIdx(d);
    if (wd === 1 || wd === 3 || wd === 5) {
      const id = 'demo-past' + k;
      S.d.sessions[id] = { type: wd === 3 ? 'gym' : 'florbal', cat: 'dor', date: d, start: '17:00', duration: 75, title: wd === 3 ? 'Gym · ukázka' : 'Florbal · ukázka', status: 'done', attendance: {}, rpe: {} };
      pids.forEach((pid, i) => { if ((i + k) % 7 !== 0) { S.d.sessions[id].attendance[pid] = 'present'; S.d.sessions[id].rpe[pid] = { rpe: 4 + ((i + k) % 5), min: 75 }; } else S.d.sessions[id].attendance[pid] = 'excused'; });
    }
    const doc = { date: d, cat: 'dor', entries: {} };
    pids.forEach((pid, i) => { if ((i + k) % 4 !== 3) doc.entries[pid] = { sleep: 3 + ((i + k) % 3), fatigue: 2 + ((i * 3 + k) % 4), soreness: 2 + ((i + k * 2) % 4), stress: 3 + ((i + k) % 2), mood: 4, at: Date.now() }; });
    S.d.wellness[`${d}_dor`] = doc;
  }
  S.d.med['demo-m1'] = { pid: pids[5], date: addDays(t, -9), area: 'Stehno – zadní', side: 'L', type: 'Svalové', mechanism: 'Sprint v zápase', severity: 'Střední', status: 'active', stage: 3, expectedReturn: addDays(t, 10), diagnosis: 'Natažení hamstringu 1. stupně', plan: 'Nordic hamstring progresivně, běžecká ABC bez maxima.', notes: [] };
  /* starší elévové: jednoduchý režim mladších kategorií (71) */
  const kids = ['Ála', 'Bedřich', 'Cyril', 'Dita', 'Emil', 'Filip', 'Hugo', 'Ivo', 'Jáchym', 'Kuba'].map((n, i) => { S.d.players['demo-k' + i] = { name: 'Dítě ' + n, cat: 'sele', year: '2016', active: true }; return 'demo-k' + i; });
  [[-2, 'florbal', 'Vedení míčku a hra', 'Trenér Novák', 8], [-5, 'pohyb', 'Opičí dráha a vybíjená', 'Trenér Malý', 7], [-9, 'florbal', 'Střelba', 'Trenér Novák', 0], [3, 'florbal', 'Hra 3 na 3', 'Trenér Malý', 0]].forEach(([d, type, title, coach, n], i) => {
    S.d.sessions['demo-e' + i] = { type, cat: 'sele', date: addDays(t, d), start: '16:30', duration: 60, title, coach, focus: '', status: d < 0 ? 'done' : 'planned', items: type === 'pohyb' ? YOUNG_POHYB.map((x) => ({ ...x, id: uid() })) : [{ id: uid(), title: 'Honička s míčkem', mode: 'warmup', minutes: 10 }, { id: uid(), title: 'Hra 3 na 3', mode: 'game', minutes: 25, dev: 'Bez obránce', hob: 'Hra na čtyři branky' }],
      ...(n ? { attendance: Object.fromEntries(kids.map((k, j) => [k, j < n ? 'present' : 'absent'])) } : {}) };
  });
  const dm = dmBlock(t); S.d.periods[dmId('sele', dm)] = { cat: 'sele', title: dm.title, start: dm.start, end: dm.end, principles: 'Vedení míčku se zvednutou hlavou\nHledání volného prostoru', pohyb: 'Kotouly a rovnováha\nRychlé starty', groups: { vyk: 'Rozhodování 2 na 1', roz: 'Jistota s míčkem', hob: 'Radost ze hry' }, successCriteria: '', evaluations: [] };
  S.d.drills['demo-d1'] = { title: 'Rozehrávka 2–1–2', folder: 'Rozehrávka', focus: 'Šířka, načasování a podpora hráče s míčkem', duration: 10, mode: 'game', scope: 'club', board: demoBoard(), description: 'Obránci rozehrávají přes střed, křídla drží šířku.' };
  [['Rozcvička ve dvojicích', 'prucv', 'warmup', 10, 'Přihrávka a pohyb', 'Dvojice přes šířku hřiště, přihrávka a náběh.'], ['Střelba z první', 'prucv', 'skill', 15, 'Rychlé zakončení', 'Dvě řady, přihrávka zpoza brány, střelba bez zpracování.\nPo 5 střelách vyměnit strany.'], ['Uvolnění 1 na 1', 'dovednosti', 'skill', 12, 'Krytí míčku tělem', ''], ['Hra 3 na 3 na malé branky', 'pruhry', 'game', 15, 'Rychlý přechod po zisku', 'Hřiště 20 × 14 m, střídat po 45 s.']]
    .forEach(([title, section, mode, duration, focus, description], i) => { S.d.drills['demo-d' + (i + 2)] = { title, section, mode, duration, focus, description, scope: 'club', board: null, ...(i === 1 ? { coachingPoints: 'Hokejka na zemi před střelou\nOči na bránu' } : {}) }; });
  S.d.med['demo-m1'] = { ...S.d.med['demo-m1'], context: 'match', contact: 'non', onset: 'acute', recurrence: 'new', osiics: 'TMM', criteria: { 3: { str: { ok: false, healthy: 120, injured: 92, value: 76.7 }, loadpain: { ok: true, value: 1, date: addDays(t, -1), by: 'demo-coach' } } }, notes: [{ id: 'n1', date: addDays(t, -8), text: 'Vstupní vyšetření, bolest při extenzi kolena.', pain: 5, uid: 'demo-coach' }, { id: 'n2', date: addDays(t, -4), text: 'Izometrie bez bolesti.', pain: 3, uid: 'demo-coach' }, { id: 'n3', date: addDays(t, -1), text: 'Běh v přímém směru OK.', pain: 1, uid: 'demo-coach' }] };
  S.d.med['demo-m0'] = { pid: pids[3], date: addDays(t, -70), area: 'Kotník', side: 'P', type: 'Vazivové/kloubní', severity: 'Lehká', status: 'closed', stage: 6, closedAt: addDays(t, -58), context: 'training', contact: 'indirect', onset: 'acute', recurrence: 'new', diagnosis: 'Distorze hlezna', notes: [] };
  pids.forEach((pid, i) => {
    S.d.players[pid].birth = `${2010 + (i % 3)}-0${1 + (i % 9)}-1${i % 9}`;
    S.d.tests[pid].entries.push({ id: uid(), date: addDays(t, -200), mode: 'growth', heightCm: 158 + i * 2.5, sitCm: 82 + i, weightKg: 50 + i * 2 }, { id: uid(), date: addDays(t, -10), mode: 'growth', heightCm: 158 + i * 2.5 + (i % 3 === 0 ? 5.5 : 2.2), sitCm: 84 + i, weightKg: 54 + i * 2, bodyWeightKg: 54 + i * 2 });
  });
  [[30, 1.12], [50, 0.98], [70, 0.82], [85, 0.66], [95, 0.55]].forEach(([kg, ms], k) => S.d.tests[pids[0]].entries.push({ id: uid(), date: addDays(t, -30 + k), mode: 'de', body: 'lower', exercise: 'Trap Bar Deadlift', loadKg: kg + 40, speedMps: ms }));
  const evs = [['health', 'Fáze návratu 2 → 3 · Ukázka Fiala', 'Stehno – zadní L — Posilování', 'fyzio', true, 'normal', 26], ['avail', 'Ukázka Cibulka: Omezeně', 'Bez kontaktu, kotník', 'h-' + pids[2], false, 'normal', 20], ['wellness', 'Bolest · Ukázka Dvořák', 'Koleno — při doskocích', 'h-' + pids[3], false, 'high', 3], ['training', 'Upravený trénink · Síla · spodní polovina', 'Přesunuto ze středy na čtvrtek', 't-demo-s2', false, 'high', 2], ['tests', 'Osobní rekord · Ukázka Holub', 'Trap Bar Deadlift: ≈1RM 160 kg', 'h-' + pids[7], false, 'normal', 1]];
  evs.forEach(([topic, title, text, link, med, level, h], k) => { S.d.events['demo-ev' + k] = { at: Date.now() - h * 3600e3, by: 'demo-coach', topic, title, text, link, med, level, cat: 'dor', n: 1 }; });
  S.d.periods['demo-per'] = { cat: 'dor', title: 'Chytrý presink · ukázka', start: addDays(t, -40), end: addDays(t, 30), principles: '- Nejbližší hráč vytváří tlak na míček\n- Hráči vyplňují střed', successCriteria: 'Zisk míčku do 6 s po ztrátě', evaluations: [] };
}
function demoBoard() {
  const base = [['A', '1', 260, 160], ['A', '2', 260, 340], ['A', '3', 420, 250], ['A', '4', 600, 90], ['A', '5', 600, 410], ['A', 'G', 80, 250, true], ['B', '1', 520, 250], ['B', '2', 700, 180], ['ball', '', 272, 176]]
    .map(([team, n, x, y, gk]) => ({ id: uid(), team, number: n, name: '', goalkeeper: !!gk, x, y }));
  const moved = { 1: [300, 330], 2: [470, 230], 3: [640, 110], 4: [620, 400], 6: [500, 280], 7: [690, 200], 8: [462, 236] };
  const eq = () => [{ id: 'g1', type: 'standardGoal', x: 87.5, y: 250, rotation: 0, scale: 1 }, { id: 'g2', type: 'standardGoal', x: 912.5, y: 250, rotation: 180, scale: 1 }];
  return { version: 1, goalsInEquipment: true, steps: [
    { id: uid(), name: 'Výchozí postavení', players: base, drawings: [{ id: uid(), type: 'movement', points: [{ x: 420, y: 250 }, { x: 450, y: 238 }, { x: 470, y: 230 }] }], equipment: eq() },
    { id: uid(), name: 'Přihrávka do středu', players: base.map((p, i) => (moved[i] ? { ...p, x: moved[i][0], y: moved[i][1] } : p)), drawings: [{ id: uid(), type: 'pass', points: [{ x: 272, y: 176 }, { x: 462, y: 236 }] }], equipment: eq() },
  ] };
}
const hasStrength = (s) => !!s && (s.blocks || []).some((b) => (b.exercises || []).length > 0);
const defaultCat = () => (S.ui.cat !== 'all' ? S.ui.cat : (categories().find((c) => myCats().includes(c.id) && playersList(c.id).length) || { id: myCats()[0] }).id);
/* mladší kategorie (přípravka až mladší žáci): pohybovka místo gymu, bez fyzia; pozná se i podle názvu (kategorie přidané v Nastavení) */
const YOUNG_CATS = ['prip', 'mele', 'sele', 'mz', 'mzky'];
const isYoung = (cat) => { if (!cat) return false; const c = categories().find((x) => x.id === cat) || {}; return YOUNG_CATS.includes(cat) || !!c.young || /pripravk|elev|mladsi za[ck]/.test(normTxt(c.name)); };
const YOUNG_TYPES = ['florbal', 'pohyb', 'zapas', 'regen', 'jine'];
const typesFor = (cat) => Object.entries(SESSION_TYPES).filter(([k]) => !isYoung(cat) || YOUNG_TYPES.includes(k));
const olderInScope = () => playersInScope().filter((p) => !isYoung(p.cat));
loadEntries = memoPid(loadEntries); loadSummary = memoPid(loadSummary); readinessFlag = memo(readinessFlag); attendanceStats = memo(attendanceStats); wellBaseline = memo(wellBaseline); best1RM = memo(best1RM);
