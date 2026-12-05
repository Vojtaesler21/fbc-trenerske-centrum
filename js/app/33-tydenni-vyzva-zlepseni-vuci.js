"use strict";
/* ============================================================
   30 · TÝDENNÍ VÝZVA (zlepšení vůči sobě) + NÁVRH LEHČÍHO TÝDNE
   ============================================================ */
GLOSSARY.challenge = { t: 'Týdenní výzva', d: 'Žebříček podle toho, o kolik ses tento týden zlepšil sám proti sobě — tvůj nejlepší výkon v každém cviku tento týden proti tvému nejlepšímu za předchozí 4 týdny. Nezáleží na tom, kolik zvedneš, ale o kolik se posuneš. V pondělí se začíná znovu.' };
GLOSSARY.deload = { t: 'Lehčí týden (deload)', d: 'Týden s nižší zátěží (asi −15 % váhy, kvalita pohybu, víc spánku). Tělo se zregeneruje a výkon pak zase roste. Navrhuje se, když výkon dva tréninky po sobě klesá a tréninky jsou hodně těžké.' };

/* ---------- týdenní výzva ---------- */
function computeBoard() {
  const ws = weekStart(today()); const from = addDays(ws, -28); const t = today(); const cats = {};
  const byPid = {};
  for (const r of Object.values(S.d.results)) {
    if (!r || !r.log || !S.d.players[r.pid]) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    const date = r.date || s.date || ''; if (!date || date < from || date > t) continue;
    const key = date >= ws ? 'w' : 'p';
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = effectiveEx(e0, r.pid) || e0; const bb = sessBest((r.log[e0.id] || []).filter(isDoneSet)); if (!bb) continue;
      const per = (byPid[r.pid] = byPid[r.pid] || {}); const o = (per[normName(e.name)] = per[normName(e.name)] || { name: e.name });
      if (!o[key] || (o[key].kind === bb.kind && bb.v > o[key].v)) o[key] = bb;
    }
  }
  for (const [pid, per] of Object.entries(byPid)) {
    const p = S.d.players[pid]; if (!p || p.active === false) continue;
    const ch = Object.values(per).filter((o) => o.w && o.p && o.w.kind === o.p.kind && o.p.v > 0).map((o) => ({ name: o.name, pct: ((o.w.v - o.p.v) / o.p.v) * 100 }));
    if (!ch.length) continue;
    const pct = ch.reduce((a, c) => a + c.pct, 0) / ch.length; const top = ch.slice().sort((a, b) => b.pct - a.pct)[0];
    (cats[p.cat] = cats[p.cat] || []).push({ id: pid, n: pubName(p), pct: round(pct, 1), up: ch.filter((c) => c.pct > 0.5).length, of: ch.length, ex: top.name, exPct: round(top.pct, 1) });
  }
  for (const k of Object.keys(cats)) cats[k] = cats[k].sort((a, b) => b.pct - a.pct || b.up - a.up).slice(0, 30);
  return { week: ws, cats };
}
function syncBoard() {
  const v = jsonClean(computeBoard()); const prev = S.d.pub._board;
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(v)) return; }
  if (!prev && !Object.keys(v.cats).length) return;
  put('pub', '_board', v);
}
function BoardRows({ rows, me }) {
  return html`<div class="lb">${rows.map((r) => html`<div class=${cls('lb-r chl-r', r.id === me && 'chl-me')}><span class="lb-i tnum">${r.rank}</span><b class="lb-n">${r.n}${r.id === me ? ' (ty)' : ''}</b>
    <span class="small muted chl-ex">${r.ex} ${r.exPct > 0 ? '+' : ''}${fmtNum(r.exPct, 1)} %</span>
    <b class=${'tnum lb-v ' + (r.pct > 0.5 ? 'tone-ok' : r.pct < -0.5 ? 'tone-bad' : '')}>${r.pct > 0 ? '+' : ''}${fmtNum(r.pct, 1)} %</b></div>`)}</div>`;
}
function TeamChallenge({ pid, cat }) {
  const b = S.d.pub._board; const ws = weekStart(today());
  const all = (b && b.week === ws && b.cats && b.cats[cat]) || [];
  const ranked = all.map((r, i) => ({ ...r, rank: i + 1 }));
  const mine = ranked.find((r) => r.id === pid);
  const show = ranked.filter((r) => r.pct > 0.5 || r.id === pid).slice(0, 5); if (mine && !show.includes(mine)) show.push(mine);
  return html`<${Card} title=${html`Týdenní výzva <${Info} k="challenge" />`} eyebrow=${`Kdo se nejvíc zlepšil sám proti sobě · ${fmtShort(ws)}–${fmtShort(addDays(ws, 6))}`}>
    ${show.length ? html`<${BoardRows} rows=${show} me=${pid} />` : html`<p class="muted small">Tento týden zatím nikdo. Zapiš trénink a buď první v žebříčku!</p>`}
    ${mine ? html`<p class="small"><b>${mine.rank}. místo</b> · zlepšil ses v ${mine.up} z ${mine.of} cviků.${mine.rank > 1 ? ' Překonej se v dalším tréninku a posuň se nahoru!' : ' Jsi na špici — udrž to!'}</p>`
      : html`<p class="muted small">Do žebříčku se dostaneš, když tento týden zopakuješ cvik, který jsi cvičil v posledních 4 týdnech.</p>`}
  <//>`;
}
function CoachChallenge() {
  const b = computeBoard(); const cats = categories().filter((c) => scopeCats().includes(c.id) && (b.cats[c.id] || []).length);
  if (!cats.length) return null;
  return html`<${Card} title=${html`Týdenní výzva <${Info} k="challenge" />`} eyebrow="Zlepšení vůči sobě · hráči s účtem vidí žebříček své kategorie">
    ${cats.map((c) => html`<div class="stack-s"><div class="field-l">${c.name}</div><${BoardRows} rows=${b.cats[c.id].slice(0, 5).map((r, i) => ({ ...r, rank: i + 1 }))} /></div>`)}
  <//>`;
}

/* ---------- návrh lehčího týdne ---------- */
function perfSessions(pid) {
  const rs = Object.values(S.d.results).filter((r) => r && r.pid === pid && r.log && S.d.sessions[r.sessionId]).map((r) => ({ r, s: S.d.sessions[r.sessionId], date: r.date || S.d.sessions[r.sessionId].date || '' })).filter((x) => x.date).sort((a, b) => a.date.localeCompare(b.date));
  const lastBest = {}; const out = [];
  for (const { r, s, date } of rs) {
    const ch = []; let hard = 0;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = effectiveEx(e0, pid) || e0; const sets = (r.log[e0.id] || []).filter(isDoneSet); if (!sets.length) continue;
      hard += sets.filter((x) => x.flag === 'hard').length;
      const bb = sessBest(sets); const n = normName(e.name); const pv = lastBest[n];
      if (bb && pv && pv.kind === bb.kind && pv.v > 0) ch.push(((bb.v - pv.v) / pv.v) * 100);
      if (bb) lastBest[n] = bb;
    }
    const rpe = num(r.rpe) ?? num(s.rpe && s.rpe[pid] && s.rpe[pid].rpe);
    out.push({ date, sid: r.sessionId, idx: ch.length ? ch.reduce((a, c) => a + c, 0) / ch.length : null, rpe, hard });
  }
  return out;
}
function deloadCheck(pid) {
  const p = S.d.players[pid]; if (!p || (p.deloadUntil && p.deloadUntil >= today())) return null;
  const ss = perfSessions(pid).filter((x) => x.idx != null && x.date >= addDays(today(), -21));
  if (ss.length < 2) return null;
  const [a, b] = ss.slice(-2);
  if (!(a.idx < -1.5 && b.idx < -1.5)) return null;
  if (![a, b].every((x) => (x.rpe != null && x.rpe >= 8) || x.hard >= 2)) return null;
  return { a, b, text: `výkon ${fmtNum(a.idx, 1)} % a ${fmtNum(b.idx, 1)} % proti předchozímu tréninku · ${[a, b].map((x) => (x.rpe != null ? 'RPE ' + x.rpe : x.hard + '× přetížení')).join(' / ')}` };
}
function applyDeload(pid) {
  const to = addDays(today(), 7); let n = 0;
  for (const s of sessionsList()) {
    if (!s.date || s.date < today() || s.date > to || !hasStrength(s) || s.self) continue;
    if (!sessionPlayers(s).some((p) => p.id === pid)) continue;
    const blocks = clone(s.blocks || []); let ch = false;
    blocks.forEach((b) => (b.exercises || []).forEach((e) => { if (!(e.mods && e.mods[pid] && e.mods[pid].mode)) { e.mods = { ...(e.mods || {}), [pid]: { mode: 'pct', pct: -15, note: 'Lehčí týden — o 15 % méně váhy, soustřeď se na techniku' } }; ch = true; } }));
    if (ch) { patch('sessions', s.id, { blocks }); n++; }
  }
  patch('players', pid, { deloadUntil: to });
  logEvent({ topic: 'sc', pid, cat: (S.d.players[pid] || {}).cat, title: `Lehčí týden · ${playerName(pid)}`, text: `do ${fmtShort(to)} · upraveno ${n} tréninků (−15 %)`, link: 'h-' + pid });
  toast(n ? `Lehčí týden nastaven · upraveno ${n} tréninků` : 'Lehčí týden nastaven — hráč ho uvidí i u vlastních tréninků');
  return n;
}
const deloadActive = () => { const px = S.mode === 'portal' && myPx(); return !!(px && px.card && px.card.deload && px.card.deload >= today()); };
function DeloadRow({ p, c }) {
  return html`<div class="dl-row"><${Icon} n="alert" cls="tone-warn" /><span class="grow"><b>Navrhuji lehčí týden · ${p.name}</b> <${Info} k="deload" /><span class="muted small"> ${c.text}</span></span>
    <${Btn} small kind="primary" onClick=${() => applyDeload(p.id)}>Nastavit lehčí týden<//><${Btn} small onClick=${() => go('h-' + p.id)}>Karta<//></div>`;
}
/* trenérská synchronizace: návrh lehčího týdne jako upozornění (1× za týden na hráče) */
function syncDeloadEvents() {
  const wk = weekStart(today());
  for (const [pid, p] of Object.entries(S.d.players)) {
    if (!p || p.active === false || p.deloadFlag === wk) continue;
    const c = deloadCheck(pid); if (!c) continue;
    patch('players', pid, { deloadFlag: wk });
    muteDepth--; try { logEvent({ topic: 'sc', pid, cat: p.cat, title: `Navrhuji lehčí týden · ${p.name}`, text: c.text, link: 'h-' + pid, level: 'high' }, 'deload/' + pid + wk); } finally { muteDepth++; }
  }
}

/* ============================================================
   PŘÍSTUPY · kódy, schvalování a role
   ============================================================ */
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genCode() { const a = new Uint32Array(6); crypto.getRandomValues(a); return Array.from(a, (x) => CODE_ABC[x % CODE_ABC.length]).join(''); }
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1');
const normName = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function accessPendingCount() { return Object.values(S.d.px).filter((x) => x && !x.ok && (x.pid || x.name || x.code)).length + Object.values(S.d.staff).filter((st) => st && st.role === 'pending').length; }

function ApproveModal({ req, onClose }) {
  const isStaff = req.kind === 'staff';
  const px = isStaff ? null : S.d.px[req.id] || {};
  const st = isStaff ? S.d.staff[req.id] || {} : null;
  const prof = (px && px.profile) || {};
  const guess = () => { if (px && px.pid && S.d.players[px.pid]) return px.pid; const n = normName(req.name); const hit = n && playersList(null, true).find((p) => normName(p.name) === n && !Object.values(S.d.px).some((x) => x && x.ok && x.pid === p.id)); return hit ? hit.id : '__new'; };
  const initPid = isStaff ? '' : guess();
  const [cat, setCat] = useState((initPid !== '__new' && S.d.players[initPid] && S.d.players[initPid].cat) || req.cat || '');
  const [pid, setPid] = useState(initPid);
  const [name, setName] = useState(req.name || '');
  const [rls, setRls] = useState(() => { const r = staffRoles(st); return r.length ? r : ['assistant']; });
  const [cats, setCats] = useState((st && st.categories) || []);
  const roleOpts = Object.entries(roles()).filter(([k]) => k !== 'pending').map(([k, r]) => [k, r.label]);
  const inCat = playersList(cat, true);
  const opts = [['__new', '+ Nová karta z profilu hráče'], ...inCat.map((p) => [p.id, 'Propojit s: ' + p.name]), ...(pid && pid !== '__new' && !inCat.some((p) => p.id === pid) && S.d.players[pid] ? [[pid, 'Propojit s: ' + S.d.players[pid].name + ' (' + catById(S.d.players[pid].cat).short + ')']] : [])];
  const approve = () => {
    if (isStaff) {
      patch('staff', req.id, { ...rolesPatch(rls), categories: cats, code: null, displayName: (name || '').trim() || st.displayName || '' });
      toast('Trenér schválen');
    } else {
      let id = pid;
      if (!cat) { toast('Vyberte skupinu hráče', 'warn'); return; }
      const extra = { birth: prof.birth || '', year: prof.birth ? prof.birth.slice(0, 4) : '', number: prof.number || '', position: POSITIONS.includes(prof.position) ? prof.position : prof.position === 'Útočník' ? 'Křídlo' : '', hand: prof.hand || '' };
      if (id === '__new') { if (!name.trim()) { toast('Vyplňte jméno hráče', 'warn'); return; } id = addPlayer(cat, name); patch('players', id, Object.fromEntries(Object.entries(extra).filter(([, v]) => v))); }
      else { const cur = S.d.players[id] || {}; const fill = Object.fromEntries(Object.entries(extra).filter(([k, v]) => v && !cur[k])); if (cur.cat !== cat) fill.cat = cat; if (Object.keys(fill).length) patch('players', id, fill); }
      patch('px', req.id, { ok: true, pid: id, cat, code: null, card: buildCard(id) });
      toast('Hráč schválen — od teď vidí svou kartu a tréninky');
    }
    onClose();
  };
  return html`<${Modal} title=${isStaff ? 'Schválit trenéra' : 'Schválit hráče'} onClose=${onClose}
    footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" icon="check" onClick=${approve}>Schválit<//>`}>
    <div class="stack">
      <div class="req-r"><${Avatar} name=${req.name} size=${40} /><div class="grow"><b>${req.name || 'Bez jména'}</b><div class="muted small">${isStaff ? 'Trenér' : 'Hráč'}${S.profiles[req.id] && S.profiles[req.id].name ? ' · účet ' + S.profiles[req.id].name : ''}</div></div>${req.code && html`<span class="req-code">${req.code}</span>`}</div>
      ${isStaff ? html`
        <${Field} label="Jméno"><input class="inp" value=${name} onInput=${(e) => setName(e.target.value)} /><//>
        <${Field} label="Role (můžeš zaškrtnout více)" wide><${RoleChecks} value=${rls} onChange=${setRls} /><//>
        <${Field} label="Kategorie" hint="Které týmy trenér vede"><div class="chips">${categories().map((c) => html`<button type="button" class=${cls('chip chip-s', cats.includes(c.id) && 'on')} onClick=${() => setCats(cats.includes(c.id) ? cats.filter((x) => x !== c.id) : [...cats, c.id])}>${c.name}</button>`)}</div><//>`
      : html`
        ${(prof.birth || prof.number || prof.position || prof.hand) && html`<div class="prof-sum">${[prof.birth && 'nar. ' + fmtDate(prof.birth, { year: true }), prof.number && '#' + prof.number, prof.position, prof.hand && 'hokejka ' + (prof.hand === 'L' ? 'levá' : 'pravá')].filter(Boolean).map((x) => html`<span class="pill">${x}</span>`)}</div>`}
        <${Field} label="Skupina"><${Sel} value=${cat} onChange=${setCat} placeholder="Vyber skupinu" options=${categories().map((c) => [c.id, c.name])} ariaLabel="Skupina" /><//>
        <${Field} label="Karta hráče" hint=${pid === '__new' ? 'Z profilu hráče se založí nová karta.' : 'Hráč už v soupisce je — profil se propojí s jeho kartou a historií.'}><${Sel} value=${pid} onChange=${setPid} options=${opts} ariaLabel="Karta hráče" /><//>
        ${pid === '__new' && html`<${Field} label="Jméno nové karty"><input class="inp" value=${name} onInput=${(e) => setName(e.target.value)} /><//>`}
        <p class="muted small">Hráč pak uvidí jen svou kartu, plánované tréninky svého týmu a své zápisy.</p>`}
    </div>
  <//>`;
}

function RolesEditor() {
  const all = roles();
  const custom = (S.d.cfg.club && S.d.cfg.club.roles) || {};
  const [nl, setNl] = useState('');
  const save = (k, f) => { const next = { ...custom, [k]: { ...(custom[k] || {}), ...f } }; S.d.cfg.club ? patch('cfg', 'club', { roles: next }) : put('cfg', 'club', { name: 'FBC Strakonice', categories: DEFAULT_CATEGORIES, tests: DEFAULT_TESTS, roles: next }); };
  const used = (k) => Object.values(S.d.staff).some((st) => hasStaffRole(st, k));
  const add = () => { const l = nl.trim(); if (!l) return; save('r' + uid().replace(/-/g, '').slice(0, 8), { label: l.slice(0, 40), med: false, manage: false }); setNl(''); toast('Role přidána'); };
  if (!canManage()) return null;
  return html`<${Card} title="Role" eyebrow="Přejmenujte role, nastavte oprávnění nebo přidejte vlastní">
    <div>${Object.entries(all).filter(([k]) => k !== 'pending').map(([k, r]) => html`<div class="role-r">
      <input class="inp grow" value=${r.label} aria-label=${'Název role ' + r.label} onChange=${(e) => e.target.value.trim() && save(k, { label: e.target.value.trim().slice(0, 40) })} />
      <label class="switch" title="Vidí zdravotní detail hráčů"><input type="checkbox" checked=${!!r.med} disabled=${k === 'head'} onChange=${(e) => save(k, { med: e.target.checked })} /><span class="switch-t"></span><span class="small">Zdraví</span></label>
      <label class="switch" title="Může spravovat přístupy, role a nastavení"><input type="checkbox" checked=${!!r.manage} disabled=${k === 'head'} onChange=${(e) => save(k, { manage: e.target.checked })} /><span class="switch-t"></span><span class="small">Správa</span></label>
      <span class="muted small role-n">${plural(Object.values(S.d.staff).filter((st) => hasStaffRole(st, k)).length, 'člověk', 'lidé', 'lidí')}</span>
      ${r.builtin ? html`<span class="pill pill-mute">výchozí</span>` : used(k) ? html`<span class="pill pill-mute" title="Nejdřív roli nikomu nepřidělujte">používá se</span>` : html`<${ConfirmBtn} small confirm="Smazat roli?" onConfirm=${() => save(k, { deleted: true })}>${''}<//>`}
    </div>`)}</div>
    <div class="compose" style="margin-top:12px"><input class="inp" value=${nl} placeholder="Nová role, např. Brankářský trenér" onInput=${(e) => setNl(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} aria-label="Název nové role" /><${Btn} kind="primary" icon="plus" disabled=${!nl.trim()} onClick=${add}>Přidat roli<//></div>
  <//>`;
}

/* vykreslit až po načtení VŠECH souborů aplikace (pozdější soubory přepisují komponenty,
   jinak přímý odkaz např. #muj-trenink spadne na „X is not defined“) */
function startApp() {
  if (window.__fbcStarted) return; window.__fbcStarted = true;
  render(html`<${App} />`, document.getElementById('app'));
  boot().then(() => { if (S.ui.cat !== 'all' && !myCats().includes(S.ui.cat)) S.ui.cat = 'all'; notify(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp); else setTimeout(startApp, 0);
