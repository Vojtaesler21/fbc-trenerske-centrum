"use strict";
/* ============================================================
   23 · HRÁČSKÉ ÚČTY (px/<uid>) — hráč zapisuje do svého dokumentu,
        trenérská aplikace to automaticky přepíše do karet
   ============================================================ */
const normTxt = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const myPx = () => (S.me.id && S.d.px[S.me.id]) || null;
S.pxReady = false;

/* zápis v hráčském režimu: lokálně do S.d + do vlastního px dokumentu */
function portalWrite(col, id, data, isPatch) {
  const prev = S.d[col][id];
  const next = isPatch ? deepMerge(clone(prev) || {}, data) : { ...data };
  S.d[col] = { ...S.d[col], [id]: next };
  notify();
  if (col === 'px') { if (id === S.me.id) enqueue(`px/${id}`, { type: isPatch ? 'patch' : 'set', data: clone(data) }); return next; } // vlastní nastavení (skrýt v žebříčku, čas připomínky)
  const px = myPx(); if (!px || !px.ok) return next;
  const pid = px.pid, t = Date.now();
  let inn = null;
  if (col === 'wellness' && next.entries && next.entries[pid]) inn = { w: { [next.date]: { ...next.entries[pid], cat: next.cat, _t: t } } };
  if (col === 'results' && next.sessionId) { const { updatedAt, updatedBy, ...r } = next; inn = { r: { [next.sessionId]: { ...r, _t: t } } }; }
  if (col === 'sessions') { const o = {}; if (data.rpe && data.rpe[pid]) o.rpe = data.rpe[pid]; if (data.attendance && data.attendance[pid]) o.att = data.attendance[pid]; if (Object.keys(o).length) inn = { s: { [id]: { ...o, _t: t } } }; }
  if (!inn) return next;
  const cur = S.d.px[S.me.id];
  S.d.px = { ...S.d.px, [S.me.id]: deepMerge(clone(cur), { in: inn }) };
  enqueue(`px/${S.me.id}`, { type: 'patch', data: clone({ in: inn }) });
  return next;
}

/* hráčský režim: z vlastního px dokumentu a zveřejněných tréninků postav lokální data */
function hydratePortal() {
  const px = myPx(); if (!px || !px.ok) return;
  const pid = px.pid, c = px.card || {}, inn = px.in || {};
  S.d.players = { [pid]: { name: c.name || playerName(pid), cat: c.cat, weight: c.weight || null, active: true } };
  const pr = selfProfile(px);
  const extra = [...Object.entries(inn.bw || {}).filter(([, v]) => num(v)).map(([date, v]) => ({ id: 'self-bw-' + date, date, mode: 'field', testId: 'bw', value: num(v) })), ...Object.entries(inn.h || {}).filter(([, v]) => num(v)).map(([date, v]) => ({ id: 'self-h-' + date, date, mode: 'growth', heightCm: num(v) }))];
  const xids = new Set(extra.map((e) => e.id));
  S.d.tests = { [pid]: { pid, entries: [...(c.tests || []).filter((e) => !xids.has(e.id)), ...extra] } };
  S.d.players[pid] = { ...S.d.players[pid], name: pr.name || S.d.players[pid].name, birth: pr.birth || '', number: pr.number || '' };
  S.pxRm = c.rm || {};
  const well = {};
  for (const [date, e] of Object.entries(inn.w || {})) well[`${date}_${e.cat || c.cat}`] = { date, cat: e.cat || c.cat, entries: { [pid]: e } };
  S.d.wellness = well;
  const res = {};
  for (const [sid, r] of Object.entries(inn.r || {})) res[`${sid}_${pid}`] = { ...r, sessionId: sid, pid };
  S.d.results = res;
  const ses = {};
  for (const [sid, v] of Object.entries(S.d.pub)) {
    if (sid.startsWith('_') || sid.startsWith('tac_') || sid.startsWith('tpl_')) continue;
    if (!((v.playerIds || []).includes(pid) || (!(v.playerIds || []).length && v.cat === c.cat))) continue;
    const mods = (v.mods || {})[pid] || {}, loads = (v.loads || {})[pid] || {};
    const blocks = (v.blocks || []).map((b) => ({ ...b, exercises: (b.exercises || []).filter((e) => !(mods[e.id] && mods[e.id].skip)).map((e) => {
      const m = mods[e.id]; const sets = (m ? m.sets : e.sets) || [];
      return { ...e, name: m ? m.name || e.name : e.name, modded: !!m, notes: [m && m.note, e.notes].filter(Boolean).join(' · '), sets: sets.map((x, k) => ({ ...x, weightKg: loads[e.id] && loads[e.id][k] != null ? String(loads[e.id][k]) : x.weightKg, pct: loads[e.id] && loads[e.id][k] != null ? '' : x.pct, pctLabel: x.pct })) };
    }) }));
    const s0 = (inn.s || {})[sid] || {};
    ses[sid] = { ...v, blocks, rpe: s0.rpe ? { [pid]: s0.rpe } : {}, attendance: s0.att ? { [pid]: s0.att } : {} };
  }
  for (const [fid, w] of Object.entries(inn.f || {})) {
    if (!w || !w.done || w.deleted) continue;
    const sid = 'self_' + fid; const exs = w.exs || [];
    ses[sid] = { type: 'gym', date: w.date || '', title: w.title || 'Vlastní trénink', self: true, status: 'done', blocks: [{ id: 'b0', title: '', exercises: exs.map((e, i) => ({ id: 'e' + i, name: e.name, track: e.track, sets: (e.sets || []).map((x) => ({ reps: x.reps != null ? String(x.reps) : '' })) })) }], rpe: w.rpe != null ? { [pid]: { rpe: w.rpe, min: w.min } } : {}, attendance: {} };
    res[`${sid}_${pid}`] = { sessionId: sid, pid, date: w.date, status: 'done', log: Object.fromEntries(exs.map((e, i) => ['e' + i, (e.sets || []).map((x) => ({ ...x, done: true }))])) };
  }
  // rozpracovaný vlastní trénink hráče (jen v zařízení) nesmí při obnově dat zmizet – dřív to „shodilo“ trénink při každém zápisu
  for (const [sid, v] of Object.entries(S.d.sessions || {})) if (v && (v.src === 'pself' || v.local) && !ses[sid]) ses[sid] = v;
  S.d.sessions = ses;
}

function startPx() {
  if (!S.me.id) { S.pxReady = true; return; }
  const t = setTimeout(() => { S.pxReady = true; notify(); }, 8000);
  try {
    DB.doc(`px/${S.me.id}`).onSnapshot((snap) => {
      clearTimeout(t);
      const d = snap && snap.exists !== false && snap.data ? snap.data() : null;
      const keep = pending[`px/${S.me.id}`] || inflight[`px/${S.me.id}`];
      if (!keep) S.d.px = d ? { [S.me.id]: d } : {};
      else if (d) {
        const op = mergeOps(inflight[`px/${S.me.id}`] && clone(inflight[`px/${S.me.id}`]), pending[`px/${S.me.id}`] && clone(pending[`px/${S.me.id}`]));
        S.d.px = { [S.me.id]: deepMerge(deepMerge(clone(d), (S.d.px[S.me.id] && { in: S.d.px[S.me.id].in }) || {}), op.type === 'patch' ? op.data : {}) };
      }
      S.pxReady = true; hydratePortal(); notify();
    }, () => { clearTimeout(t); S.pxReady = true; notify(); });
  } catch (e) { console.warn(e); S.pxReady = true; }
}

/* trenérská strana: přepis hráčských zápisů do karet + karta pro hráče */
let pxTimer = null;
function schedulePx() { if (S.mode !== 'cloud' && S.mode !== 'local') return; clearTimeout(pxTimer); pxTimer = setTimeout(syncPx, 2500); }
function buildCard(pid) {
  const p = S.d.players[pid] || {};
  const tests = testEntries(pid).filter((e) => e.mode === 'strength' || e.testId === 'bw').slice(0, 80);
  const names = new Set([...KEY_LIFTS, ...tests.map((e) => e.exercise).filter(Boolean)]);
  for (const v of Object.values(S.d.pub)) for (const b of (v && v.blocks) || []) for (const e of b.exercises || []) names.add(e.name);
  const rm = {};
  for (const n of names) { const v = n && best1RM(pid, n); if (v) rm[n.trim().toLowerCase()] = round(v, 1); }
  const bw = playerBW(pid);
  const lifts = [...KEY_LIFTS, ...STRENGTH_LIFTS.upper].filter((n, i, a) => a.indexOf(n) === i).map((n) => ({ ex: n, rm: rm[n.toLowerCase()] || null })).filter((x) => x.rm).map((x) => ({ ...x, rel: bw ? round(x.rm / bw, 2) : null }));
  const mates = playersList(p.cat).map((q) => [relStrength(q.id, 'lower').rel, relStrength(q.id, 'upper').rel]);
  const avg = (i) => { const v = mates.map((m) => m[i]).filter(Boolean); return v.length ? round(v.reduce((a, b) => a + b, 0) / v.length, 2) : null; };
  const ls = loadSummary(pid); const at = attendanceStats(pid);
  return jsonClean({ name: p.name || '', cat: p.cat || '', weight: bw || null, tests, rm, lifts,
    rel: { lower: round(relStrength(pid, 'lower').rel || 0, 2) || null, upper: round(relStrength(pid, 'upper').rel || 0, 2) || null },
    team: { lower: avg(0), upper: avg(1), n: mates.length },
    prs: recentPRs(60).filter((r) => r.pid === pid).slice(0, 6),
    att: at.pct != null ? Math.round(at.pct * 100) : null,
    acwr: ls.acwr != null ? round(ls.acwr, 2) : null, week: Math.round(ls.acute || 0), perf: perfCard(pid), deload: p.deloadUntil && p.deloadUntil >= today() ? p.deloadUntil : null, plan: devPublic(p) });
}
function syncPx() {
  if (!S.loaded.px || !(S.mode === 'cloud' || S.mode === 'local')) return;
  quiet(() => {
    for (const [uidv, px] of Object.entries(S.d.px)) {
      if (!px || !px.ok || !px.pid || !S.d.players[px.pid]) continue;
      const pid = px.pid, p = S.d.players[pid], inn = px.in || {};
      for (const [date, e] of Object.entries(inn.w || {})) {
        const docId = `${date}_${p.cat}`; const cur = S.d.wellness[docId];
        const old = cur && cur.entries && cur.entries[pid];
        if (old && (old.at || 0) >= (e.at || 0)) continue;
        const { cat, _t, ...entry } = e;
        cur ? patch('wellness', docId, { entries: { [pid]: entry } }) : put('wellness', docId, { date, cat: p.cat, entries: { [pid]: entry } });
        if (entry.pain && (entry.pain.areas || []).length && date === today()) muteDepth--, logEvent({ topic: 'wellness', pid, cat: p.cat, title: `Bolest · ${p.name}`, text: entry.pain.areas.join(', ') + (entry.pain.note ? ' — ' + entry.pain.note : ''), link: 'h-' + pid, level: 'high' }, 'pain/' + pid + date), muteDepth++;
      }
      for (const [sid, r] of Object.entries(inn.r || {})) {
        if (!S.d.sessions[sid]) continue;
        const rid = `${sid}_${pid}`; const cur = S.d.results[rid];
        if (cur && (cur._t || 0) >= (r._t || 0)) continue;
        const overs = overloadList(S.d.sessions[sid], r.log || {}, pid);
        put('results', rid, { ...(cur || {}), sessionId: sid, pid, date: r.date || S.d.sessions[sid].date, status: r.status || 'started', log: r.log || {}, rpe: r.rpe ?? (cur && cur.rpe) ?? null, min: r.min ?? (cur && cur.min) ?? null, doneAt: r.doneAt || null, _t: r._t, src: 'player', overLogged: !!(overs.length || (cur && cur.overLogged)) });
        if (overs.length && !(cur && cur.overLogged)) { muteDepth--; try { logEvent({ topic: 'sc', pid, cat: p.cat, title: `Přetížení v gymu · ${p.name}`, text: overs.slice(0, 3).join(' · '), link: 't-' + sid, level: 'high' }, 'over/' + sid + pid); } finally { muteDepth++; } }
      }
      for (const [sid, v] of Object.entries(inn.s || {})) {
        const s = S.d.sessions[sid]; if (!s) continue;
        const f = {};
        if (v.rpe && (!s.rpe || !s.rpe[pid] || (s.rpe[pid].at || 0) < (v.rpe.at || 0))) f.rpe = { [pid]: v.rpe };
        if (v.att && !(s.attendance && s.attendance[pid])) f.attendance = { [pid]: v.att };
        if (Object.keys(f).length) patch('sessions', sid, f);
      }
      syncPxSelf(uidv, px);
      const card = buildCard(pid);
      if (stableStr(deepMerge(clone(px.card || {}), card)) !== stableStr(px.card || {})) patch('px', uidv, { card });
    }
    if (S.mode === 'cloud' && S.loaded.results && S.loaded.sessions && S.loaded.players) { syncDeloadEvents(); syncBoard(); }
  });
}

/* ---------- hráčská aplikace (mobil) ---------- */
function PlayerCardView({ pid, c }) {
  const cmp = (v, avg) => (v && avg ? html`<span class=${v >= avg ? 'tone-ok' : 'tone-warn'}>${v >= avg ? '▲' : '▼'} tým ${fmtNum(avg, 2)}×</span>` : null);
  return html`<div class="stack">
    <div class="stats">
      <${Stat} icon="dumbbell" info="rel" label="Síla dolní pol. (× váha)" value=${c.rel && c.rel.lower ? fmtNum(c.rel.lower, 2) + '×' : '—'} sub=${cmp(c.rel && c.rel.lower, c.team && c.team.lower)} />
      <${Stat} icon="dumbbell" label="Síla horní pol. (× váha)" value=${c.rel && c.rel.upper ? fmtNum(c.rel.upper, 2) + '×' : '—'} sub=${cmp(c.rel && c.rel.upper, c.team && c.team.upper)} />
      <${Stat} icon="check" label="Docházka · 60 dní" value=${c.att != null ? c.att + ' %' : '—'} />
      <${Stat} icon="pulse" info="acwr" label="Zátěž (ACWR)" value=${c.acwr != null ? fmtNum(c.acwr, 2) : '—'} sub=${c.acwr == null ? 'málo dat' : c.acwr > 1.5 ? 'pozor, rychlý nárůst' : c.acwr < 0.8 ? 'nízká zátěž' : 'v normě'} tone=${c.acwr == null ? null : c.acwr > 1.5 ? 'bad' : 'ok'} />
    </div>
    <${LigaStatCard} pid=${pid} />
    <${Card} title=${html`Moje maxima <${Info} k="onerm" />`} eyebrow="Nejlepší 1RM">
      ${(c.lifts || []).length ? html`<div class="list">${c.lifts.map((l) => html`<div class="list-row"><b class="grow">${l.ex}</b><span class="tnum"><b>${fmtNum(l.rm, 1)} kg</b>${l.rel ? html` <span class="muted">${fmtNum(l.rel, 2)}×</span>` : ''}</span></div>`)}</div>` : html`<p class="muted">Zatím žádné maximum. Zapisuj váhy v gymu.</p>`}
    <//>
    ${(c.prs || []).length > 0 && html`<${Card} title="Osobní rekordy" eyebrow="Posledních 60 dní"><div class="list">${c.prs.map((r) => html`<div class="list-row"><${Icon} n="trophy" cls="tone-ok" /><span class="grow">${r.ex} · ${fmtShort(r.date)}</span><b class="tnum">${fmtNum(r.kg, 1)} kg</b></div>`)}</div><//>`}
    <${Card} title="Můj vývoj"><${ProgressCharts} pid=${pid} /><//>
  </div>`;
}

/* párování účtu s hráčem (v portálu) */
/* vlastní profil hráče — hráč nic nevybírá, jen vyplní sám sebe */
const POS_OPTS = ['Útočník', 'Centr', 'Obránce', 'Brankář', 'Nevím'];
function cleanProfile(f) {
  return { name: (f.name || '').trim().replace(/\s+/g, ' ').slice(0, 80), birth: f.birth || '', number: String(f.number || '').replace(/\D/g, '').slice(0, 3), position: f.position || '', hand: f.hand || '', phone: '' };
}
function pxRequest(f) { const pr = cleanProfile(f); return { pid: '', name: pr.name, profile: pr, cat: '', code: genCode(), at: Date.now(), ok: false }; }
function PlayerProfileForm({ onSubmit, busy, onBack }) {
  const [f, setF] = useState({ name: '', birth: '', number: '', position: '', hand: '' });
  const u = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.name.trim().split(/\s+/).length >= 2 && !!f.birth;
  return html`<div class="stack prof-f">
    <p class="muted small">Vyplň svůj profil. Trenér tě pak zařadí do týmu.</p>
    <${Field} label="Jméno a příjmení"><input class="inp" value=${f.name} placeholder="Např. Jan Novák" autocomplete="name" onInput=${u('name')} /><//>
    <${Field} label="Datum narození"><input type="date" class="inp" value=${f.birth} max=${today()} onInput=${u('birth')} /><//>
    <div class="form-grid">
      <${Field} label="Číslo dresu" hint="nepovinné"><input class="inp" inputMode="numeric" value=${f.number} onInput=${u('number')} /><//>
      <${Field} label="Pozice"><select class="inp sel" value=${f.position} onChange=${u('position')}><option value="">—</option>${POS_OPTS.map((x) => html`<option value=${x}>${x}</option>`)}</select><//>
      <${Field} label="Hokejka"><select class="inp sel" value=${f.hand} onChange=${u('hand')}><option value="">—</option><option value="L">Levá</option><option value="P">Pravá</option></select><//>
    </div>
    <div class="row gap-s wrap"><${Btn} kind="primary" disabled=${!ok || busy} onClick=${() => onSubmit(f)}>${busy ? 'Odesílám…' : 'Vytvořit profil a získat kód'}<//>${onBack && html`<button type="button" class="link small" onClick=${onBack}><${Icon} n="chevL" size=${14} /> Zpět</button>`}</div>
    ${!ok && html`<p class="muted small">Vyplň jméno i příjmení a datum narození.</p>`}
  </div>`;
}

function PxLink() {
  const [want, setWant] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const px = myPx();
  if (!S.me.id || !S.pxReady) return null;
  if (px && !px.ok) return html`<div class="card pad stack join-pend">
    <b>Pošli tento kód trenérovi</b>
    <div class="jcode" aria-label="Tvůj kód">${px.code || '—'}</div>
    <p class="muted small">${px.name || playerName(px.pid)} · čeká na schválení. Jakmile trenér kód zadá a zařadí tě do týmu, uvidíš tu svůj dnešní trénink a svou kartu.</p>
    <div class="row gap-s wrap"><${Btn} small icon="copy" onClick=${async () => { try { await navigator.clipboard.writeText(px.code || ''); toast('Kód zkopírován'); } catch { toast('Kód si opiš: ' + px.code, 'warn'); } }}>Zkopírovat kód<//>
      <button type="button" class="link small" onClick=${() => { const n = { ...S.d.px }; delete n[S.me.id]; S.d.px = n; notify(); enqueue('px/' + S.me.id, { type: 'delete' }); }}>Zrušit žádost</button></div></div>`;
  const send = async (f) => {
    const d = pxRequest(f);
    setBusy(true); setErr('');
    try {
      await DB.doc(`px/${S.me.id}`).set(jsonClean(d));
      const chk = await DB.doc(`px/${S.me.id}`).get();
      if (!chk || chk.exists === false) throw { code: 'not_saved' };
      S.d.px = { ...S.d.px, [S.me.id]: d }; notify();
      toast('Profil uložen — pošli kód trenérovi');
    } catch (e) {
      console.warn('px save', e);
      setErr(e && (e.code === 'invalid_argument' || e.code === 'permission_denied') ? 'perm' : 'net');
    }
    setBusy(false);
  };
  return html`<div class="card pad stack">
    ${!want ? html`<b>Chceš zapisovat tréninky a vidět svou kartu? Kdo jsi?</b>
      <div class="role-pick">
        <button type="button" class="role-b" onClick=${() => setWant('player')}><${Icon} n="users" size=${24} /><b>Hráč</b><span>Moje karta, tréninky, váhy, RPE a wellness</span></button>
        <button type="button" class="role-b" onClick=${() => setWant('coach')}><${Icon} n="board" size=${24} /><b>Trenér</b><span>Plánování tréninků a vedení hráčů</span></button>
      </div>`
    : want === 'coach' ? html`<div class="alert alert-warn"><${Icon} n="lock" /><div>Požádej šéftrenéra o přidání e-mailu mezi trenéry, pak stránku obnov – dostaneš kód a roli.</div></div>
      <button type="button" class="link small" onClick=${() => setWant(null)}><${Icon} n="chevL" size=${14} /> Zpět</button>`
    : html`<b>Můj hráčský profil</b>
      ${err && html`<div class="alert alert-bad"><${Icon} n="lock" /><div>${err === 'perm' ? html`<b>Profil se nepodařilo uložit — nemáš oprávnění zapisovat.</b> Odhlas se, přihlas se znovu a zkus to ještě jednou. Když to nepomůže, napiš trenérovi.` : html`<b>Profil se nepodařilo uložit.</b> Zkontroluj připojení a zkus to znovu.`}</div></div>`}
      <${PlayerProfileForm} busy=${busy} onSubmit=${send} onBack=${() => setWant(null)} />
      <p class="muted small">Po odeslání dostaneš kód. Pošli ho trenérovi — zařadí tě do týmu. </p>`}
  </div>`;
}
function PlayerAccounts() {
  const [code, setCode] = useState('');
  const [open, setOpen] = useState(null);
  const all = Object.entries(S.d.px).map(([id, x]) => ({ ...x, id })).filter((x) => x && (x.pid || x.name || x.code));
  const pend = all.filter((x) => !x.ok).map((x) => ({ kind: 'px', id: x.id, name: x.name || playerName(x.pid), code: x.code || '', cat: x.cat || (S.d.players[x.pid] || {}).cat || '', at: x.at || 0 }));
  const pendStaff = Object.entries(S.d.staff).filter(([, st]) => st.role === 'pending').map(([id, st]) => ({ kind: 'staff', id, name: st.displayName || '', code: st.code || '', at: st.joinedAt || 0 }));
  const reqs = [...pend, ...pendStaff].sort((a, b) => b.at - a.at);
  const ok = all.filter((x) => x.ok).sort((a, b) => czSort(playerName(a.pid), playerName(b.pid)));
  useEffect(() => resolveProfiles(all.map((x) => x.id).concat(pendStaff.map((x) => x.id))), [all.length, pendStaff.length]);
  const acct = (id) => (S.profiles[id] && S.profiles[id].name) || '';
  const find = () => { const c = normCode(code); const r = reqs.find((x) => x.code && normCode(x.code) === c); if (!r) { toast('Kód nenalezen. Ať se hráč odhlásí, přihlásí a vytvoří profil znovu.', 'warn'); return; } setOpen(r); setCode(''); };
  const reject = (r) => { if (r.kind === 'px') del('px', r.id); else del('staff', r.id); toast('Žádost zamítnuta'); };
  const setGroup = (x, c) => { if (!c || !S.d.players[x.pid]) return; patch('players', x.pid, { cat: c }); toast('Tým změněn'); };
  return html`<div class="stack">
    <${Card} title="Nové žádosti" eyebrow=${reqs.length ? plural(reqs.length, 'čeká žádost', 'čekají žádosti', 'čeká žádostí') : 'Hráč nebo trenér ti pošle kód z aplikace'}>
      <div class="compose"><input class="inp jcode-in" value=${code} placeholder="K7M4QX" maxlength="9" autocomplete="off" onInput=${(e) => setCode(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && find()} aria-label="Kód od hráče nebo trenéra" /><${Btn} kind="primary" icon="check" disabled=${normCode(code).length < 6} onClick=${find}>Ověřit kód<//></div>
      ${reqs.length ? html`<div>${reqs.map((r) => html`<div class="req-r">
        <${Avatar} name=${r.name} size=${36} />
        <div class="grow"><b>${r.name || 'Bez jména'}</b><div class="muted small">${r.kind === 'staff' ? 'Trenér' : 'Hráč'}${r.cat ? ' · ' + catById(r.cat).name : ''}${acct(r.id) ? ' · účet ' + acct(r.id) : ''}${r.at ? ' · ' + fmtTs(r.at) : ''}</div></div>
        ${r.code && html`<span class="req-code">${r.code}</span>`}
        <${Btn} small kind="primary" icon="check" onClick=${() => setOpen(r)}>Schválit<//>
        <${ConfirmBtn} small kind="ghost" icon="x" confirm="Zamítnout?" onConfirm=${() => reject(r)}>${''}<//>
      </div>`)}</div>` : html`<p class="muted small">Nic nečeká. Žádosti o kód se objeví tady.</p>`}
    <//>
    <${Card} title="Hráči s vlastním účtem" eyebrow=${plural(ok.length, 'hráč', 'hráči', 'hráčů') + ' používá hráčskou aplikaci'}>
      ${ok.length ? html`<div>${ok.map((x) => { const p = S.d.players[x.pid]; return html`<div class="req-r">
        <${Avatar} name=${p ? p.name : '?'} size=${36} />
        <div class="grow"><button type="button" class="link" onClick=${() => p && go('h-' + x.pid)}>${p ? p.name : 'Karta hráče byla smazána'}</button><div class="muted small">${acct(x.id) ? 'účet ' + acct(x.id) : 'účet hráče'}</div></div>
        ${p && html`<${Sel} value=${p.cat} onChange=${(v) => setGroup(x, v)} options=${categories().map((c) => [c.id, c.name])} ariaLabel=${'Tým hráče ' + p.name} />`}
        <${Btn} small icon="chat" onClick=${() => { pref.set('chat-ch', 'hraci'); pref.set('pc-open', x.id); go('chat'); }}>Napsat${coachPlayerUnread(x.id) ? ' (' + coachPlayerUnread(x.id) + ')' : ''}<//>
        <${ConfirmBtn} small confirm="Odpojit účet?" icon="x" onConfirm=${() => del('px', x.id)}>Odpojit<//>
      </div>`; })}</div>` : html`<p class="muted small">Zatím nikdo. Po schválení kódu se hráč objeví tady.</p>`}
    <//>
    ${open && html`<${ApproveModal} req=${open} onClose=${() => setOpen(null)} />`}
  </div>`;
}
