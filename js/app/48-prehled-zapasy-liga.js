"use strict";
/* ============================================================
   48 · PŘEHLED (nový) — logo, další zápas / MATCH WEEK, týden Po–Ne,
   tabulka ligy (cfg/liga, plní automatizace), rekordy Lower/Upper body.
   „Co trénujeme“ je jen v Kondici → Přehled.
   ============================================================ */

/* Tabulka ligy: dokument cfg/liga = { name, updated, rows: [{ team, z, v, vp, pp, p, gf, ga, b, us }] } */
const LIGA_DEMO = { name: 'Ukázková tabulka', demo: true, rows: [
  { team: 'FBC Strakonice', z: 10, v: 7, vp: 1, pp: 0, p: 2, gf: 68, ga: 41, b: 23, us: true },
  { team: 'Florbal Písek', z: 10, v: 7, vp: 0, pp: 1, p: 2, gf: 61, ga: 44, b: 22 },
  { team: 'FBC Tábor', z: 10, v: 6, vp: 0, pp: 1, p: 3, gf: 55, ga: 47, b: 19 },
  { team: 'SK Jihlava', z: 10, v: 4, vp: 1, pp: 1, p: 4, gf: 49, ga: 50, b: 15 },
  { team: 'TJ Sokol Č. Budějovice', z: 10, v: 3, vp: 1, pp: 0, p: 6, gf: 40, ga: 57, b: 11 },
  { team: 'FbK Klatovy', z: 10, v: 1, vp: 0, pp: 0, p: 9, gf: 31, ga: 65, b: 3 },
] };
/* cfg/ligy (trenéři) nebo pub/_ligy (hráči) = { updated, byCat: { dor: { name, rows, stats }, sz: … } } — plní Edge Function „liga“ */
const ligyDoc = () => ((S.d.cfg && S.d.cfg.ligy) || (S.d.pub && S.d.pub._ligy) || {}).byCat || {};
/* kategorie pro tabulku: hráč = jeho kategorie, trenér = vybraná nahoře („Celý klub“ = Dorost) */
function ligaCat() {
  if (S.mode === 'portal') { const px = typeof myPx === 'function' && myPx(); return (px && px.card && px.card.cat) || 'dor'; }
  return S.ui.cat && S.ui.cat !== 'all' ? S.ui.cat : 'dor';
}
function ligaData() {
  const c = ligaCat(); const d = ligyDoc()[c];
  if (d && d.rows && d.rows.length) { const us = d.rows.find((r) => r.us); return { ...d, rows: us && us.pot ? d.rows.filter((r) => r.pot === us.pot) : d.rows }; }
  const old = S.d.cfg && S.d.cfg.liga;
  if (c === 'dor' && old && old.rows && old.rows.length) return old;
  if (S.mode !== 'local') return { none: true, rows: [], name: (catById(c) || {}).name || '' };
  return LIGA_DEMO;
}

function LeagueTable() {
  const L = ligaData();
  if (L.none) return html`<${Card} cls="duo-c" title="Tabulka ligy" eyebrow=${L.name}><p class="muted small">Tahle kategorie hraje turnajový přebor bez tabulky.</p><//>`;
  const rows = L.rows; /* pořadí přebíráme ze svazu (rozhoduje i vzájemný zápas) */
  const [full, setFull] = useState(false);
  return html`<${Card} cls=${cls('duo-c', full && 'is-full')} actions=${html`<button type="button" class="duo-more" onClick=${() => setFull(!full)}>${full ? 'Méně' : 'Vše'}</button>`} title="Tabulka ligy" eyebrow=${L.demo ? 'Ukázka · napojí se automatizace' : (L.name || 'Liga') + (L.updated ? ' · ' + fmtDate(L.updated.slice(0, 10)) : '')} pad=${false}>
    <div class="liga-wrap"><table class="liga">
      <thead><tr><th>#</th><th class="liga-t">Tým</th><th class="cx">Z</th><th class="cx">V</th><th class="cx">VP</th><th class="cx">PP</th><th class="cx">P</th><th class="cx">Skóre</th><th>B</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr class=${r.us ? 'is-us' : ''}>
        <td class="tnum">${i + 1}.</td><td class="liga-t">${r.team}</td><td class="tnum cx">${r.z}</td><td class="tnum cx">${r.v}</td><td class="tnum cx">${r.vp}</td><td class="tnum cx">${r.pp}</td><td class="tnum cx">${r.p}</td>
        <td class="tnum cx">${r.gf}:${r.ga}</td><td class="tnum"><b>${r.b}</b></td></tr>`)}</tbody>
    </table></div>
  <//>`;
}

/* Statistiky hráčů: dokument cfg/statistiky = { updated, rows: [{ pid?, name, z, g, a, pm, tm }] } — plní automatizace */
function statsData(cat = ligaCat()) {
  const L = ligyDoc()[cat];
  if (L && L.stats && L.stats.length) {
    const norm = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    const byName = Object.fromEntries(Object.entries(S.d.players || {}).map(([id, p]) => [norm(p.name), id]));
    return { updated: L.updated, rows: L.stats.filter((r) => r.post !== 'G' || r.g || r.a).map((r) => ({ ...r, pid: byName[norm(r.name)] })) };
  }
  if (S.mode !== 'local') return { rows: [], none: true };
  const ps = playersInScope().slice(0, 12);
  const rows = ps.map((p, i) => { const h = [...p.id].reduce((a, c) => a + c.charCodeAt(0), i * 7); return { pid: p.id, name: p.name, z: 6 + h % 5, g: h % 9, a: (h >> 2) % 8, pm: (h % 11) - 4, tm: (h % 4) * 2 }; });
  return { demo: true, rows };
}
/* statistiky ze svazu na kartě hráče (trenér: Přehled hráče, hráč: Moje karta) */
function LigaStatCard({ pid }) {
  const p = S.d.players[pid] || {};
  const D = statsData(p.cat || ligaCat()); const r = (D.rows || []).find((x) => x.pid === pid);
  if (!r) return null;
  return html`<${Card} title="Statistiky v soutěži" eyebrow=${D.demo ? 'ukázka' : 'ceskyflorbal.cz · ' + (D.updated ? fmtShort(D.updated.slice(0, 10)) : '')}>
    <div class="stats stats-c">${[['Zápasy', r.z], ['Góly', r.g], ['Asistence', r.a], ['Body', (r.g || 0) + (r.a || 0)], ['+/−', r.pm], ['Trestné min.', r.tm]].map(([l, v]) => html`<${Stat} label=${l} value=${v ?? '—'} />`)}</div>
  <//>`;
}
/* týdenní report pro trenéra: minulý týden (po–ne) v aktuální kategorii */
function weekReport(from) {
  const to = addDays(from, 6), avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const ss = sessionsList().filter((s) => inScope(s.cat) && s.date >= from && s.date <= to);
  const att = ss.flatMap((s) => Object.values(s.attendance || {})); const rpe = ss.flatMap((s) => Object.values(s.rpe || {}).map((r) => num(r && r.rpe)).filter((x) => x != null));
  const ps = playersInScope().filter((p) => p.active !== false), days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(from, i));
  const ws = ps.flatMap((p) => days.map((d) => wellnessFor(p.id, d)).filter(Boolean));
  return { to, n: ss.length, att: att.length ? Math.round(100 * att.filter((x) => x === 'present').length / att.length) : null, rpe: avg(rpe),
    fill: ps.length ? Math.round(100 * ws.length / (ps.length * 7)) : null, well: avg(ws.map((w) => avg(WELLNESS_Q.map((q) => num(w[q.id])).filter((x) => x != null))).filter((x) => x != null)),
    inj: ps.reduce((a, p) => a + activeInjuries(p.id).length, 0), prs: recentPRs(7 + (new Date().getDay() + 6) % 7).filter((r) => r.date >= from && r.date <= to).length };
}
function WeekReport() {
  const from = addDays(weekStart(today()), -7), r = weekReport(from), pc = (v) => (v == null ? '—' : v + ' %'), f1 = (v) => (v == null ? '—' : fmtNum(v, 1));
  return html`<${Card} title="Týdenní report" eyebrow=${`Minulý týden · ${fmtShort(from)} – ${fmtShort(r.to)}`}>
    <div class="stats stats-c">${[['Tréninky', r.n], ['Docházka', pc(r.att)], ['Wellness vyplněno', pc(r.fill)], ['Wellness průměr', f1(r.well) + ' / 5'], ['Průměr RPE', f1(r.rpe)], ['Aktivní zranění', r.inj], ['Nové rekordy', r.prs]].map(([l, v]) => html`<${Stat} label=${l} value=${v} />`)}</div>
    ${typeof exportPhysioPdf === 'function' && html`<div class="row end"><${Btn} small icon="download" onClick=${() => exportPhysioPdf(from, r.to)}>PDF zpráva<//></div>`}
  <//>`;
}
/* na telefonu jen příjmení (+ iniciála), na počítači celé jméno */
function shortName(n) { const p = (n || '').trim().split(/\s+/); return p.length < 2 ? n : html`<span class="nm-f">${p.slice(0, -1).join(' ')} </span><span class="nm-i">${p[0][0]}. </span>${p[p.length - 1]}`; }
function PlayerStats() {
  const D = statsData();
  const [sort, setSort] = useState('b');
  const val = (r, k) => k === 'b' ? (r.g || 0) + (r.a || 0) : (r[k] || 0);
  const rows = D.rows.slice().sort((a, b) => val(b, sort) - val(a, sort) || val(b, 'g') - val(a, 'g'));
  const [full, setFull] = useState(false);
  const th = (k, l, x) => html`<th class=${x ? 'cx' : ''}><button type="button" class=${cls('liga-s', sort === k && 'on')} onClick=${() => setSort(k)}>${l}</button></th>`;
  return html`<${Card} cls=${cls('duo-c', full && 'is-full')} actions=${html`<button type="button" class="duo-more" onClick=${() => setFull(!full)}>${full ? 'Méně' : 'Vše'}</button>`} title="Statistiky hráčů" eyebrow=${D.demo ? 'Ukázka · napojí se automatizace' : 'Sezona' + (D.updated ? ' · ' + fmtDate(D.updated.slice(0, 10)) : '')} pad=${false}>
    <div class="liga-wrap"><table class="liga">
      <thead><tr><th class="cx">#</th><th class="liga-t">Hráč</th>${th('z', 'Z', 1)}${th('g', 'G')}${th('a', 'A')}${th('b', 'B')}${th('pm', '+/−', 1)}${th('tm', 'TM', 1)}</tr></thead>
      <tbody>${rows.map((r, i) => html`<tr class=${i === 0 ? 'is-us' : ''}>
        <td class="tnum cx">${i + 1}.</td>
        <td class="liga-t">${r.pid && S.d.players[r.pid] ? html`<button type="button" class="link" onClick=${() => go('h-' + r.pid)}>${shortName(r.name)}</button>` : shortName(r.name)}</td>
        <td class="tnum cx">${r.z}</td><td class="tnum">${r.g}</td><td class="tnum">${r.a}</td><td class="tnum"><b>${(r.g || 0) + (r.a || 0)}</b></td>
        <td class=${'tnum cx' + (r.pm > 0 ? ' tone-ok' : r.pm < 0 ? ' tone-bad' : '')}>${r.pm > 0 ? '+' + r.pm : r.pm}</td><td class="tnum cx">${r.tm}</td></tr>`)}
        ${!rows.length && html`<tr><td colspan="8" class="muted">Zatím žádní hráči.</td></tr>`}</tbody>
    </table></div>
  <//>`;
}

function MatchBanner({ t, ws }) {
  const sess = sessionsList().filter((s) => inScope(s.cat) && s.type === 'zapas' && s.date >= t)
    .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const nx = sess[0];
  const matchWeek = nx && nx.date <= addDays(ws, 6);
  if (!nx) return html`<div class="mbar"><${Icon} n="cal" /><div><span class="mbar-l">Další zápas</span><b>Zatím není v kalendáři</b></div></div>`;
  const days = Math.round((fromISO(nx.date) - fromISO(t)) / 864e5);
  return html`<button type="button" class=${cls('mbar', matchWeek && 'is-mw')} onClick=${() => go('t-' + nx.id)}>
    ${matchWeek && html`<span class="mw-badge">MATCH WEEK</span>`}
    <div class="grow"><span class="mbar-l">Další zápas</span>
      <b>${sessionTitle(nx)}</b>
      <span class="small">${fmtDate(nx.date, { weekday: true })}${nx.start ? ' · ' + nx.start : ''}${nx.location ? ' · ' + nx.location : ''} · ${catById(nx.cat).short}</span></div>
    <div class="mbar-n"><b class="tnum">${days === 0 ? 'DNES' : days}</b><span class="small">${days === 0 ? '' : days === 1 ? 'den' : days < 5 ? 'dny' : 'dní'}</span></div>
  </button>`;
}

/* „Dnes“ – dnešní jednotky hned nahoře; když nic není, ukáže nejbližší další */
function TodayCard({ t, sess }) {
  const row = (s) => html`<button type="button" class="srow" key=${s.id} onClick=${() => go('t-' + s.id)}>
    <span class="srow-d"><b>${s.start || 'celý den'}</b><span>${s.duration ? s.duration + ' min' : ''}</span></span><${TypeTag} type=${s.type} small />
    <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).short}${s.location ? ' · ' + s.location : ''}</span></span><${Icon} n="chevR" size=${15} cls="muted" /></button>`;
  const today = sess.filter((s) => s.date === t).sort(byKey('start'));
  const next = today.length ? null : sess.filter((s) => s.date > t).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')))[0];
  return html`<${Card} title="Dnes" eyebrow=${fmtDate(t, { weekday: true })} pad=${false}>
    <div>${today.map(row)}
      ${!today.length && html`<div class="srow-empty"><b>Dnes volno</b>${next ? html`<span class="muted small">Další: ${relDay(next.date)}</span>` : ''}</div>${next ? row(next) : ''}`}</div>
  <//>`;
}
function Dashboard() {
  const t = today();
  const ws = weekStart(t);
  const sess = sessionsList().filter((s) => inScope(s.cat));
  const week = sess.filter((s) => s.date >= ws && s.date <= addDays(ws, 6));
  const pending = canManage() ? accessPendingCount() : 0;
  const role = roles()[myRole()] || ROLES.pending;
  return html`<div class="page">
    <header class="hero">
      <${Logo} size=${96} cls="hero-logo" />
      <div class="hero-t">
        <div class="eyebrow eyebrow-inv">${fmtDate(t, { weekday: true })} · ${role.label}</div>
        <h1>${cfg().name || 'FBC Strakonice'}<span>Trenérské centrum</span></h1>
        <div class="row gap-s wrap"><${NewSessionMenu} kind="inv" /><${Btn} kind="inv-ghost" icon="cal" onClick=${() => go('kalendar')}>Kalendář<//></div>
      </div>
    </header>
    ${pending > 0 && html`<button type="button" class="alert alert-warn alert-btn" onClick=${() => { pref.set('settab', 'players'); go('nastaveni'); }}><${Icon} n="users" /><div><b>${pending} ${pending === 1 ? 'žádost o přístup čeká' : 'žádosti o přístup čekají'} na schválení.</b> Otevřít přístupy.</div></button>`}
    <${TodayCard} t=${t} sess=${sess} />
    <${MatchBanner} t=${t} ws=${ws} />
    <${PendingBanner} />
    <${CoachCardNudge} />
    <${NewsNudge} />
    <${CoachWellNudge} />
    <${AdjustSuggest} />
    <${MissedToday} />
    <${GoalsPending} />
    <${StagnationCard} />
    <${AnonFeedback} />
    <${Card} title="Tento týden" eyebrow=${`${isoWeek(ws)}. týden · Po–Ne`} pad=${false}>
      <div class="wstrip">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(ws, i); const it = week.filter((s) => s.date === d).sort(byKey('start')); return html`<div class=${cls('wsd', d === t && 'is-today', it.some((s) => s.type === 'zapas') && 'is-match')}><div class="wsd-h">${DAYS[i]} <b>${fromISO(d).getDate()}.</b></div>${indivGroup(it).map((s) => html`<${CalChip} s=${s} />`)}</div>`; })}</div>
    <//>

    <button type="button" class="pa-tile" onClick=${() => go('statistiky')}><${Icon} n="trophy" /><div class="grow"><b>Statistiky a žebříčky</b><span class="muted small">Týdenní report, liga, statistiky hráčů, rekordy, odznaky</span></div><${Icon} n="chevR" /></button>
  </div>`;
};

/* samostatná stránka: vše, co dřív zahlcovalo Přehled */
function StatsPage() {
  return html`<div class="page">
    <${PageHead} eyebrow="Přehled" title="Statistiky a žebříčky" />
    <${WeekReport} />

    <div class="grid2 grid-dash dash-duo">
      <${LeagueTable} />
      <${PlayerStats} />
    </div>
    <${Card} title="Rekordy" eyebrow="Lower body · Upper body"><${DashRecords} /><//>
    <${BadgesCard} priv />
    <${Leaderboards} />
  </div>`;
};

/* aplikace se poprvé vykreslí už v souboru 33 → po přepsání Přehledu překreslit */
if (typeof notify === "function") notify();
