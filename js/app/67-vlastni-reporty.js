/* 67 · Vlastní reporty: trenér si z hotových týmových karet poskládá stránku. Dokument cfg/reporty = { list: [{ id, name, w: [klíče] }] }.
   Karty se počítají živě a hlídají si oprávnění (zdraví) samy. */
const rAvg = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const rTable = (title, eyebrow, head, rows, empty) => html`<${Card} title=${title} eyebrow=${eyebrow}>${rows.length ? html`<div class="tbl-w"><table class="tbl"><thead><tr>${head.map((h) => html`<th>${h}</th>`)}</tr></thead><tbody>${rows.map((r) => html`<tr>${r.map((c) => html`<td class="tnum">${c}</td>`)}</tr>`)}</tbody></table></div>` : html`<p class="muted small">${empty}</p>`}<//>`;
const rName = (p) => html`<button type="button" class="link" onClick=${() => go('h-' + p.id)}>${p.name}</button>`;

function AcwrRisk() {
  const t = today();
  const rows = playersInScope().map((p) => ({ p, ls: loadSummary(p.id) })).filter((x) => x.ls.acwr > 1.3).sort((a, b) => b.ls.acwr - a.ls.acwr).map(({ p, ls }) => {
    const weeks = [5, 4, 3, 2, 1, 0].map((i) => ls.entries.filter((e) => e.date > addDays(t, -7 * (i + 1)) && e.date <= addDays(t, -7 * i)).reduce((a, e) => a + e.min * e.rpe, 0));
    return [rName(p), html`<span class=${'pill pill-' + acwrTone(ls.acwr)}>${fmtNum(ls.acwr, 2)}</span>`, html`<${Spark} values=${weeks} w=${110} hgt=${24} />`];
  });
  return rTable('Výkyvy v zátěži', 'ACWR nad 1,3 · zátěž za 6 týdnů', ['Hráč', 'ACWR', '6 týdnů'], rows, 'Nikdo teď nemá ACWR nad 1,3.');
}
function SquadAvail() {
  const med = canMed();
  const back = (pid) => activeInjuries(pid).map((m) => m.expectedReturn).filter(Boolean).sort().pop();
  const order = ['out', 'limited', 'ok'];
  const ps = [...playersInScope()].sort((a, b) => order.indexOf(availability(a.id)) - order.indexOf(availability(b.id)));
  const n = (k) => ps.filter((p) => availability(p.id) === k).length;
  return rTable('Dostupnost před nominací', `${n('ok')} k dispozici · ${n('limited')} omezeně · ${n('out')} mimo`, ['Hráč', 'Stav', 'Poznámka', ...(med ? ['Návrat'] : [])],
    ps.map((p) => { const a = AVAIL[availability(p.id)]; const d = med && back(p.id); return [rName(p), html`<${Pill} tone=${a.tone} dot>${a.label}<//>`, (p.avail && p.avail.note) || '', ...(med ? [d ? fmtShort(d) : '—'] : [])]; }), 'Žádní hráči.');
}
function ByPosition() {
  const ps = playersInScope(); const test = (p, id) => { const l = latestTest(p.id, id); return l ? num(l.value) : null; };
  const rows = [...POSITIONS, ''].map((pos) => ({ pos, g: ps.filter((p) => (p.position || '') === pos) })).filter((x) => x.g.length).map(({ pos, g }) => [pos || 'Bez pozice', g.length,
    fmtNum(rAvg(g.map((p) => loadSummary(p.id).acute || null)), 0), fmtNum(rAvg(g.map((p) => wellScore(latestWellness(p.id, 6)))), 1),
    fmtNum(rAvg(g.map((p) => test(p, 'cmj'))), 1), fmtNum(rAvg(g.map((p) => test(p, 'sp20'))), 2)]);
  return rTable('Kádr podle postů', 'Průměry skupin · zátěž a wellness za posledních 7 dní', ['Post', 'Hráčů', 'Zátěž 7 d', 'Wellness', 'CMJ cm', 'Sprint 20 m'], rows, 'Žádní hráči.');
}
function MatchWeek() {
  const t = today(); const ps = playersInScope();
  const m = sessionsList().filter((x) => x.type === 'zapas' && inScope(x.cat) && x.date <= t).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!m) return rTable('Zápasový týden', 'MD-4 až zápas', [], [], 'Zatím žádný odehraný zápas.');
  const entries = ps.map((p) => loadEntries(p.id));
  const load = (d) => rAvg(entries.map((es) => es.filter((e) => e.date === d).reduce((a, e) => a + e.min * e.rpe, 0) || null));
  const well = (d) => rAvg(ps.map((p) => wellScore(wellnessFor(p.id, d))));
  const month = Array.from({ length: 28 }, (_, i) => addDays(m.date, -i));
  const rows = [4, 3, 2, 1, 0].map((i) => { const d = addDays(m.date, -i); return [i ? 'MD-' + i : 'Zápas', fmtShort(d), fmtNum(load(d), 0), fmtNum(well(d), 1)]; });
  rows.push(['Průměr 28 dní', '', fmtNum(rAvg(month.map(load)), 0), fmtNum(rAvg(month.map(well)), 1)]);
  return rTable('Zápasový týden', `Poslední zápas ${fmtShort(m.date)}`, ['Den', 'Datum', 'Zátěž AU', 'Wellness'], rows, '');
}
function PainMap() {
  if (!canMed()) return rTable('Kde to bolí', 'Zdravotní údaj', [], [], 'Vidí jen zdravotní role.');
  const by = {};
  for (const p of playersInScope()) { const w = latestWellness(p.id, 6); for (const a of (w && w.pain && w.pain.areas) || []) (by[a] = by[a] || []).push(p); }
  const rows = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([a, g]) => [a, g.length, g.map((p, i) => html`${i ? ', ' : ''}${rName(p)}`)]);
  return rTable('Kde to bolí', 'Hlášená bolest z wellness za 7 dní', ['Oblast', 'Hráčů', 'Kdo'], rows, 'Nikdo za posledních 7 dní nehlásil bolest.');
}
function DevPlan() {
  const ps = playersInScope(); const [sel, setSel] = useState('');
  const pid = ps.some((p) => p.id === sel) ? sel : ps[0] && ps[0].id;
  if (!pid) return rTable('Rozvoj hráče', '', [], [], 'Žádní hráči.');
  return html`<div class="stack"><select class="inp" aria-label="Hráč" value=${pid} onChange=${(e) => setSel(e.target.value)}>${ps.map((p) => html`<option value=${p.id}>${p.name}</option>`)}</select>
    <div class="stack" key=${pid}>${isReportCat(S.d.players[pid].cat) && html`<${DevSummary} p=${S.d.players[pid]} onOpen=${() => { pref.set('ptab', 'dev'); go('h-' + pid); }} />`}<${StagnationCard} pid=${pid} /><${VolumeCard} pid=${pid} /><${ReadinessCard} pid=${pid} /><${WellTrendCard} pid=${pid} /><${CoachNotes} pid=${pid} /></div></div>`;
}

/* hotové reporty z článku XPS (GPS z Catapultu aplikace nemá, denní přehled je ze zátěže z RPE) */
const REPORT_TEMPLATES = [
  ['Ranní připravenost', ['pozor', 'pripravenost']], ['Denní přehled zátěže', ['zatez', 'pripravenost']], ['Týdenní zátěž (kondice)', ['rizika', 'zatez']],
  ['Zdravotní tým', ['pripravenost', 'bolest', 'heat', 'dostupnost']], ['Rozvoj kádru', ['porovnani', 'testy']], ['Plán rozvoje hráče', ['rozvoj']],
  ['Zápasový týden', ['mikrocyklus']], ['Kádr podle postů', ['posty']], ['Před nominací', ['dostupnost']],
].map(([name, w], i) => ({ id: 'tpl' + i, name, w, tpl: true }));

const REPORT_WIDGETS = [
  ['rizika', 'Výkyvy v zátěži (ACWR > 1,3)', () => html`<${AcwrRisk} />`],
  ['dostupnost', 'Dostupnost před nominací', () => html`<${SquadAvail} />`],
  ['mikrocyklus', 'Zápasový týden (MD-4 až zápas)', () => html`<${MatchWeek} />`],
  ['posty', 'Kádr podle postů', () => html`<${ByPosition} />`],
  ['bolest', 'Kde to bolí', () => html`<${PainMap} />`],
  ['rozvoj', 'Rozvoj hráče', () => html`<${DevPlan} />`],
  ['pozor', 'Pozor dnes', () => html`<${AttentionCard} />`],
  ['pripravenost', 'Připravenost dnes', () => html`<${ReadinessBoard} ps=${playersInScope()} />`],
  ['heat', 'Heat mapa připravenosti (7 dní)', () => html`<${TeamHeat} ps=${playersInScope()} />`],
  ['zatez', 'Zátěž a ACWR', () => html`<${LoadTable} ps=${playersInScope()} />`],
  ['dochazka', 'Docházka', () => html`<${AttendanceTable} ps=${playersInScope()} />`],
  ['testy', 'Testy týmu', () => html`<${TeamTests} ps=${playersInScope()} />`],
  ['porovnani', 'Porovnání hráčů', () => html`<${CompareCard} />`],
  ['vaha', 'Úbytek hmotnosti', () => html`<${WeightAlerts} />`],
  ['chybi', 'Chybí od hráčů', () => html`<${MissingCard} />`],
];

function ReportsPage() {
  const list = (S.d.cfg.reporty && S.d.cfg.reporty.list) || [];
  const [sel, setSel] = useState(null);
  const [edit, setEdit] = useState(null);
  const all = [...list, ...REPORT_TEMPLATES];
  const cur = all.find((r) => r.id === sel) || all[0];
  // shortcut: celý seznam v jednom dokumentu (poslední zápis vyhrává), rozdělit, kdyby reporty upravovalo víc trenérů naráz
  const store = (next) => put('cfg', 'reporty', { list: next });
  const save = () => {
    const name = edit.name.trim(); if (!name || !edit.w.length) return toast('Doplň název a aspoň jednu kartu.', 'warn');
    const r = { id: edit.id || uid(), name, w: edit.w };
    store(edit.id ? list.map((x) => (x.id === r.id ? r : x)) : [...list, r]); setSel(r.id); setEdit(null);
  };
  if (!scopeCats().length || !scopeCats().every(isReportCat)) return html`<div class="page"><${PageHead} eyebrow="Tým" title="Reporty" sub="Reporty vedeme jen pro Starší žáky a Dorostence." /><div class="row gap-s wrap">${categories().filter((c) => myCats().includes(c.id) && isReportCat(c.id)).map((c) => html`<${Btn} onClick=${() => { S.ui.cat = c.id; notify(); }}>${c.name}<//>`)}</div></div>`;
  const toggle = (k) => setEdit({ ...edit, w: edit.w.includes(k) ? edit.w.filter((x) => x !== k) : [...edit.w, k] });
  return html`<div class="page">
    <${PageHead} eyebrow="Tým" title="Reporty" sub="Poskládej si vlastní přehled z karet aplikace." />
    <div class="row gap-s wrap">${list.map((r) => html`<${Btn} small kind=${!edit && cur && r.id === cur.id ? 'primary' : undefined} onClick=${() => { setSel(r.id); setEdit(null); }}>${r.name}<//>`)}<${Btn} small icon="plus" onClick=${() => setEdit({ name: '', w: [] })}>Nový report<//></div>
    <div class="eyebrow">Hotové reporty</div>
    <div class="row gap-s wrap">${REPORT_TEMPLATES.map((r) => html`<${Btn} small kind=${!edit && r.id === cur.id ? 'primary' : undefined} onClick=${() => { setSel(r.id); setEdit(null); }}>${r.name}<//>`)}</div>
    ${edit ? html`<${Card} title=${edit.id ? 'Upravit report' : 'Nový report'} eyebrow="Karty se ukážou v pořadí, v jakém je vybereš">
        <div class="stack"><input class="inp" placeholder="Název, např. Pondělní porada" aria-label="Název reportu" value=${edit.name} onInput=${(e) => setEdit({ ...edit, name: e.target.value })} />
        <div class="row gap-s wrap">${REPORT_WIDGETS.map(([k, label]) => html`<${Btn} small kind=${edit.w.includes(k) ? 'primary' : undefined} onClick=${() => toggle(k)}>${edit.w.includes(k) ? `${edit.w.indexOf(k) + 1}. ` : ''}${label}<//>`)}</div>
        <div class="row gap-s wrap"><${Btn} kind="primary" icon="check" onClick=${save}>Uložit<//><${Btn} onClick=${() => setEdit(null)}>Zrušit<//>${edit.id && html`<${Btn} onClick=${() => { if (confirm(`Smazat report „${edit.name}“?`)) { store(list.filter((x) => x.id !== edit.id)); setEdit(null); } }}>Smazat report<//>`}</div></div>
      <//>`
      : html`<div class="stack"><div class="row"><button type="button" class="link" onClick=${() => setEdit({ id: cur.tpl ? undefined : cur.id, name: cur.name, w: [...cur.w] })}>${cur.tpl ? 'Upravit jako vlastní' : 'Upravit'} „${cur.name}“</button></div>${cur.w.map((k) => { const w = REPORT_WIDGETS.find((x) => x[0] === k); return w ? html`<div class="stack" key=${cur.id + k}>${w[2]()}</div>` : null; })}</div>`}
  </div>`;
}
