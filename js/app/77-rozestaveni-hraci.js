"use strict";
/* ============================================================
   77 · ROZESTAVENÍ PRO HRÁČE — trenér ho u zápasu zpřístupní, hráčům přijde oznámení a mají ho na obrazovce Dnes,
   trenér vidí, kdo ho otevřel a kolik času na něm strávil
   lineups/<id>.share = { at: zpřístupněno, ping: naposledy oznámeno } (null = skryté) → kopie pro hráče pub/_lin_<id>
   Individuální úkol (lineups.focus) jde každému hráči zvlášť do px/<uid>.card.lin[<id>], spoluhráči ho nevidí.
   Oznámení posílá databáze při změně ping (supabase/24-rozestaveni-hracum.sql).
   Hráč zapisuje do px/<uid>.in.form[<id>] = { first, last, n: počet otevření, sec: čas s otevřenou obrazovkou }.
   ============================================================ */
const linPub = (id) => '_lin_' + id;
/* komu je určené: hráči zápasu (nominovaní, jinak celý tým) a všichni, kdo jsou v sestavě */
function lineupPids(l) {
  const s = S.d.sessions[l.sessionId];
  const base = s ? sessionPlayers(s).map((p) => p.id) : playersList(l.cat).map((p) => p.id);
  const inL = linesOf(l).flatMap((x) => ['u', 'o'].flatMap((ph) => Object.values(formPlayers(l, x, ph))).concat(Object.values(x.slots || {})));
  return [...new Set([...base, ...inL, ...subsOf(l), l.goalie, l.reserveGoalie])].filter((p) => p && S.d.players[p]);
}
/* preview = trenérův náhled, funguje i před zpřístupněním */
function lineupView(id, preview) {
  const l = S.d.lineups[id]; if (!l || (!preview && !(l.share && l.share.at)) || !hasFormations(l.cat)) return null;
  const share = l.share || {};
  const s = S.d.sessions[l.sessionId];
  if (l.sessionId && (!s || s.status === 'cancelled')) return null;
  const lines = linesOf(l);
  return jsonClean({ kind: 'lineup', cat: l.cat, date: (s && s.date) || l.date || '', start: (s && s.start) || '', opponent: l.opponent || (s && s.title) || '', at: share.at, ping: share.ping || share.at,
    playerIds: lineupPids(l), goalie: l.goalie || '', reserveGoalie: l.reserveGoalie || '', subs: subsOf(l), t: (S.d.cfg.rozestaveni || {}).t || {}, v: (S.d.cfg.rozestaveni || {}).v || {},
    lines: lines.map((x) => ({ id: x.id, name: x.name || '', slots: x.slots || {}, add: 1 })),
    forms: Object.fromEntries(lines.map((x, i) => [x.id, { def: defOfLine(l, x, i), u: formFull(formPlayers(l, x, 'u')), o: formFull(formPlayers(l, x, 'o')) }])) });
}
function syncLineupPub(id) {
  const v = lineupView(id), prev = S.d.pub[linPub(id)];
  if (!v) { if (prev) del('pub', linPub(id)); return; }
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(v)) return; }
  put('pub', linPub(id), v);
}
/* úprava sestavy, zápasu nebo textů úkolů se k hráčům propíše sama (bez nového oznámení) */
const _afterWrite77 = afterWrite;
afterWrite = function (col, id, deleted, prev) {
  _afterWrite77(col, id, deleted, prev);
  if (S.mode === 'portal') return;
  if (col === 'lineups' || col === 'sessions') schedulePx();
  const ids = col === 'lineups' ? [id] : col === 'sessions' ? Object.keys(S.d.lineups).filter((k) => S.d.lineups[k].sessionId === id && S.d.pub[linPub(k)])
    : col === 'cfg' && id === 'rozestaveni' ? Object.keys(S.d.lineups).filter((k) => S.d.pub[linPub(k)]) : [];
  for (const k of ids) { clearTimeout(pubTimers[linPub(k)]); pubTimers[linPub(k)] = setTimeout(() => syncLineupPub(k), 800); }
};
/* zaměření na zápas v kartě hráče: jen zpřístupněné zápasy od minulého týdne, jinak se smaže (null) */
const _buildCard77 = buildCard;
buildCard = function (pid) {
  const card = _buildCard77(pid);
  if (!S.loaded.lineups || !S.loaded.sessions) return card;
  const old = ((S.d.px[pxOf(pid)] || {}).card || {}).lin || {}, lin = Object.fromEntries(Object.keys(old).map((k) => [k, null]));
  for (const [k, l] of Object.entries(S.d.lineups)) { const t = l && l.share && l.share.at && (l.focus || {})[pid]; if (!t) continue; const v = lineupView(k); if (v && v.date >= addDays(today(), -7)) lin[k] = t; }
  return Object.keys(lin).length ? { ...card, lin } : card;
};
const myFocus = (id) => (((myPx() || {}).card || {}).lin || {})[id.slice(5)] || '';
const fmtSpent = (sec) => { const s = Math.round(sec || 0); return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`; };

/* ---------- trenér: dovednost, kterou chce konkrétnímu hráči v zápase připomenout ---------- */
function LineupTasks({ l, id }) {
  const rows = [];
  const put1 = (pid, post) => { if (pid && S.d.players[pid] && !rows.some((r) => r[0] === pid)) rows.push([pid, post]); };
  put1(l.goalie, 'Brankář'); put1(l.reserveGoalie, 'Druhý brankář');
  linesOf(l).forEach((x) => FORM_SLOTS.forEach((k) => put1((x.slots || {})[k], `${x.name || 'Lajna'} · ${slotLabel(k)}`)));
  subsOf(l).forEach((p) => put1(p, 'Náhradník'));
  linesOf(l).forEach((x) => ['u', 'o'].forEach((ph) => FORM_SLOTS.forEach((k) => put1(formPlayers(l, x, ph)[k], `${x.name || 'Lajna'} · jen v ${ph === 'u' ? 'útoku' : 'obraně'} ${slotLabel(k)}`))));
  Object.entries(l.focus || {}).forEach(([p, t]) => t && put1(p, 'Mimo sestavu'));
  return html`<${Card} title="Individuální úkoly" eyebrow="Dovednost, kterou chceš hráči v zápase připomenout">
    <div class="stack">
      <p class="muted small">Úkol vidí jen ten hráč a trenéři, spoluhráči ne. ${l.share && l.share.at ? 'Hráč ho má nahoře u rozestavení.' : 'Hráč ho uvidí, až mu rozestavení zpřístupníš.'}</p>
      ${!rows.length && html`<p class="muted">Nejdřív dej hráče do sestavy.</p>`}
      <div class="form-posts">${rows.map(([pid, post]) => html`<div class="form-post" key=${pid}><div class="grow"><b>${playerName(pid)}</b><span class="muted small">${' · ' + post}</span></div>
        <${TF} multiline rows=${1} ariaLabel=${'Individuální úkol: ' + playerName(pid)} placeholder="Třeba: po přihrávce hned proběhni" value=${(l.focus || {})[pid] || ''} onCommit=${(v) => patch('lineups', id, { focus: { [pid]: v.trim() } })} /></div>`)}</div>
    </div>
  <//>`;
}

/* ---------- trenér: zpřístupnit a kdo si to otevřel ---------- */
function LineupShare({ l, id }) {
  const [look, setLook] = useState(false);
  const on = !!(l.share && l.share.at);
  const holes = linesOf(l).flatMap((x) => [['u', 'útok'], ['o', 'obrana']].filter(([ph]) => { const w = formPlayers(l, x, ph); return FORM_SLOTS.some((k) => !w[k]); }).map(([, t]) => `${x.name || 'Lajna'} ${t}`));
  const rows = lineupPids(l).map((pid) => { const u = pxOf(pid); return { pid, u, f: u && (((S.d.px[u].in || {}).form || {})[id] || null) }; });
  const acc = rows.filter((r) => r.u), seen = acc.filter((r) => r.f).sort((a, b) => (b.f.sec || 0) - (a.f.sec || 0));
  const not = acc.filter((r) => !r.f), none = rows.filter((r) => !r.u);
  const names = (rs) => rs.map((r) => playerName(r.pid)).sort(czSort).join(', ');
  const ping = (first) => { const t = Date.now(); patch('lineups', id, { share: first ? { at: t, ping: t } : { ping: t } }); toast(first ? 'Zpřístupněno hráčům' : 'Upozornění odesláno znovu'); };
  return html`<${Card} title="Hráči" eyebrow=${on ? `Zpřístupněno ${fmtTs(l.share.at)}` : 'Rozestavení zatím vidí jen trenéři'}>
    <div class="stack">
      ${holes.length > 0 && html`<div class="alert alert-info"><div><b>Hráči by viděli neobsazená místa:</b> ${holes.join(', ')}. Doplň je v Rozestavení.</div></div>`}
      <div class="row"><${Btn} icon="users" onClick=${() => setLook(true)}>Podívat se jako hráč<//></div>
      ${!on ? html`<p class="small">${LIN_PUSH ? 'Hráčům přijde oznámení a rozestavení' : 'Hráči rozestavení'} uvidí hned na obrazovce Dnes: svůj post, úkoly a animace.${LIN_PUSH ? '' : ' Oznámení do telefonu zatím nechodí, dej jim vědět.'} Účet v aplikaci má ${acc.length} z ${plural(rows.length, 'hráče', 'hráčů', 'hráčů')}.</p>
          <div class="row"><${ConfirmBtn} kind="primary" icon="users" confirm=${LIN_PUSH ? 'Opravdu zpřístupnit a upozornit?' : 'Opravdu zpřístupnit?'} onConfirm=${() => ping(true)}>Zpřístupnit hráčům<//></div>`
      : html`<p><b>Otevřelo ${seen.length} z ${acc.length}</b> <span class="muted small">hráčů s účtem</span></p>
          ${seen.length > 0 && html`<div class="list">${seen.map((r) => html`<div class="list-row" key=${r.pid}><${Icon} n="check" cls="tone-ok" /><div class="grow"><b>${playerName(r.pid)}</b><div class="muted small">naposledy ${fmtTs(r.f.last)}${r.f.n > 1 ? ` · otevřeno ${r.f.n}×` : ''}</div></div><b class="tnum">${fmtSpent(r.f.sec)}</b></div>`)}</div>`}
          ${not.length > 0 && html`<p class="small"><b>Ještě neotevřeli:</b> ${names(not)}</p>`}
          ${none.length > 0 && html`<p class="muted small"><b>Nemají účet v aplikaci:</b> ${names(none)}</p>`}
          <p class="muted small">Čas se počítá, jen když má hráč rozestavení opravdu na obrazovce. Úpravy sestavy se hráčům propíšou samy${LIN_PUSH ? ', bez nového oznámení' : ''}.</p>
          <div class="row gap-s wrap">${LIN_PUSH && html`<${ConfirmBtn} small kind="ghost" icon="bell" confirm="Poslat všem znovu?" onConfirm=${() => ping(false)}>Upozornit znovu<//>`}<${ConfirmBtn} small kind="ghost" icon="lock" confirm="Opravdu skrýt?" onConfirm=${() => { patch('lineups', id, { share: { at: null, ping: null } }); toast('Hráči rozestavení už nevidí'); }}>Skrýt hráčům<//></div>`}
    </div>
    ${look && html`<${LineupPreview} id=${id} onClose=${() => setLook(false)} />`}
  <//>`;
}
/* stejná obrazovka, jakou má hráč; nic se nezapisuje a hráči se nic neukáže */
function LineupPreview({ id, onClose }) {
  const l = S.d.lineups[id] || {}, v = lineupView(id, true);
  const inLines = linesOf(l).flatMap((x) => FORM_SLOTS.map((k) => (x.slots || {})[k]));
  const all = v ? [...new Set([...inLines, ...subsOf(l), l.goalie, l.reserveGoalie, ...v.playerIds])].filter((p) => p && v.playerIds.includes(p)) : [];
  const [pick, setPick] = useState('');
  const pid = all.includes(pick) ? pick : all[0];
  return html`<${Modal} title="Jak to uvidí hráč" full onClose=${onClose}>
    <div class="stack">
      ${!pid ? html`<p class="muted">Zápas zatím nemá hráče, nebo je zrušený.</p>` : html`
        <label class="row gap-s wrap"><span class="muted small">Koukáš se jako</span><select class="inp grow" value=${pid} onChange=${(e) => setPick(e.target.value)}>${all.map((p) => html`<option value=${p}>${playerName(p)}</option>`)}</select></label>
        <p class="muted small">Je to jen náhled. Nic se neuloží a hráčům se tím nic neukáže.</p>
        <${PlayerLineup} key=${pid} v=${v} id=${linPub(id)} pid=${pid} focus=${(l.focus || {})[pid] || ''} />`}
    </div>
  <//>`;
}

/* ---------- hráč ---------- */
const myLineups = (pid) => Object.entries(S.d.pub).filter(([k, v]) => k.startsWith('_lin_') && v && v.date >= today() && (v.playerIds || []).includes(pid)).map(([k, v]) => ({ ...v, id: k })).sort(byKey('date'));
function myPost(v, pid) {
  if (v.goalie === pid || v.reserveGoalie === pid) return v.goalie === pid ? 'Chytáš' : 'Druhý brankář';
  for (const ln of v.lines || []) {
    const [u, o] = ['u', 'o'].map((ph) => { const w = formPlayers(v, ln, ph); return FORM_SLOTS.find((k) => w[k] === pid); });
    if (u || o) return `${ln.name || 'Lajna'} · ${u === o ? slotLabel(u) : [u && 'v útoku ' + slotLabel(u), o && 'v obraně ' + slotLabel(o)].filter(Boolean).join(', ')}`;
  }
  for (const ln of v.lines || []) { const k = FORM_SLOTS.find((q) => (ln.slots || {})[q] === pid); if (k) return `${ln.name || 'Lajna'} · ${slotLabel(k)}`; }
  return subsOf(v).includes(pid) ? 'Náhradník' : '';
}
const linWhen = (v) => `${[...new Set([relDay(v.date), fmtShort(v.date)])].join(' ')}${v.start ? ' · ' + v.start : ''}`;
function FormationTiles({ pid, onOpen }) {
  const seen = (((myPx() || {}).in || {}).form) || {};
  return myLineups(pid).map((v) => { const f = seen[v.id.slice(5)], post = myPost(v, pid); return html`<button type="button" key=${v.id} class=${cls('pa-tile', f ? 'done' : 'pa-mine')} onClick=${() => onOpen(v.id)}>
    <${Icon} n="board" /><div class="grow"><b>Rozestavení na zápas${v.opponent ? ' · ' + v.opponent : ''}</b><span class="muted small">${linWhen(v)}</span>${post && html`<span class="small"><b>${post}</b></span>`}${myFocus(v.id) && html`<span class="small">Máš tu svůj úkol na zápas</span>`}</div>
    <span class="btn btn-primary btn-sm">${f ? 'Otevřít' : 'Podívat se'}</span></button>`; });
}
/* čas se počítá, jen když je obrazovka vidět a hráč na ni za poslední 2 minuty sáhl; ukládá se po 30 s a při odchodu */
function useFormTime(id) {
  useEffect(() => {
    const key = id.slice(5); const rec = () => (((myPx() || {}).in || {}).form || {})[key] || {};
    let sec = 0, touch = Date.now(), t0 = Date.now();
    const r0 = rec();
    pxInWrite({ form: { [key]: { first: r0.first || t0, last: t0, n: (r0.n || 0) + 1, sec: r0.sec || 0 } } });
    const save = () => { const s = Math.round(sec); if (s < 1) return; sec -= s; pxInWrite({ form: { [key]: { last: Date.now(), sec: (rec().sec || 0) + s } } }); };
    const tick = () => { const n = Date.now(); if (!document.hidden && n - touch < 120000) sec += Math.min(2, (n - t0) / 1000); t0 = n; if (sec >= 30) save(); };
    const timer = setInterval(tick, 1000);
    const act = () => { touch = Date.now(); };
    const hide = () => { if (document.hidden) save(); else { t0 = Date.now(); act(); } };
    const evs = ['pointerdown', 'scroll', 'keydown'];
    evs.forEach((e) => window.addEventListener(e, act, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', save);
    return () => { clearInterval(timer); evs.forEach((e) => window.removeEventListener(e, act, { capture: true })); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', save); save(); };
  }, [id]);
}
function PlayerFormations({ id, pid }) {
  useFormTime(id);
  useEffect(() => { window.scrollTo(0, 0); }, [id]); // dlaždice bývá níž na stránce, rozestavení začíná nahoře
  const v = S.d.pub[id]; if (!v) return null;
  return html`<${PlayerLineup} v=${v} id=${id} pid=${pid} focus=${myFocus(id)} />`;
}
function PlayerLineup({ v, id, pid, focus }) {
  const post = myPost(v, pid);
  return html`<div class="stack">
    <div><h2 class="pa-h">Zápas${v.opponent ? ' · ' + v.opponent : ''}</h2><p class="muted small">${linWhen(v)}</p>${post ? html`<p><b>${post}</b></p>` : html`<p class="muted small">V lajnách zatím nejsi, projdi si všechny posty.</p>`}</div>
    ${focus && html`<div class="alert alert-info"><${Icon} n="flag" /><div><b>Tvůj úkol na zápas</b><div style="white-space:pre-line">${focus}</div></div></div>`}
    <${LineFormations} l=${v} id=${id} pid=${pid} />
    <p class="muted small">Trenér uvidí, že sis rozestavení otevřel(a) a kolik času sis ho prohlížel(a).</p>
  </div>`;
}
