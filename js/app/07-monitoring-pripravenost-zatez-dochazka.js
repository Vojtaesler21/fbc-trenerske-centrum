"use strict";
/* ============================================================
   07 · MONITORING (připravenost, zátěž, docházka, testy) + FYZIO
   ============================================================ */
/* pruh dní: tým průměr za den, posun zpět po týdnech */
function DayStrip({ value, onChange, ps }) {
  const [end, setEnd] = useState(() => today());
  const days = Array.from({ length: 14 }, (_, i) => addDays(end, i - 13));
  const avgOf = (d) => { const v = ps.map((p) => readinessFlag(p.id, d).score).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const ref = useRef(null);
  useEffect(() => { const el = ref.current && ref.current.querySelector('.on'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [end, value]);
  return html`<div class="rday">
    <button type="button" class="btn btn-ghost btn-icon" aria-label="O týden zpět" onClick=${() => setEnd(addDays(end, -7))}><${Icon} n="chevL" /></button>
    <div class="rday-d" ref=${ref}>${days.map((d) => { const a = avgOf(d); return html`<button type="button" class=${cls('rday-b', 'tone-' + readinessTone(a), d === value && 'on', d === today() && 'is-today')} aria-pressed=${d === value} aria-label=${fmtDate(d, { weekday: true })} onClick=${() => onChange(d)}><span>${DAYS[wdIdx(d)]}</span><b class="tnum">${fromISO(d).getDate()}.</b><i class="tnum">${a != null ? fmtNum(a, 1) : '·'}</i></button>`; })}</div>
    <button type="button" class="btn btn-ghost btn-icon" aria-label="O týden dopředu" disabled=${end >= today()} onClick=${() => setEnd(addDays(end, 7) > today() ? today() : addDays(end, 7))}><${Icon} n="chevR" /></button>
  </div>`;
}
function ReadinessBoard({ ps }) {
  const [day, setDay] = useState(() => today());
  const isToday = day === today();
  const rows = ps.map((p) => { const f = readinessFlag(p.id, day); const w = f.w; const sc = f.score; const ls = loadSummary(p.id, day); return { p, w, sc, f, ls, pain: w && w.pain && w.pain.areas && w.pain.areas.length }; });
  const rank = (r) => (availability(r.p.id) === 'out' ? 0 : r.pain ? 1 : r.f.tone === 'bad' ? 2 : acwrTone(r.ls.acwr) === 'bad' ? 3 : !r.w ? 5 : r.f.tone === 'warn' ? 4 : 6);
  rows.sort((a, b) => rank(a) - rank(b) || czSort(a.p.name, b.p.name));
  const done = rows.filter((r) => r.w).length;
  const avg = rows.filter((r) => r.sc).reduce((a, r, _, arr) => a + r.sc / arr.length, 0);
  return html`<div class="stack">
    <${DayStrip} value=${day} onChange=${setDay} ps=${ps} />
    ${!isToday && html`<p class="small"><b>${fmtDate(day, { weekday: true, year: true })}</b> <button type="button" class="link" onClick=${() => setDay(today())}>zpět na dnes</button></p>`}
    <div class="stats">
      <${Stat} label=${isToday ? 'Vyplnilo dnes' : 'Vyplnilo'} value=${`${done}/${rows.length}`} />
      <${Stat} label="Průměr týmu" info="readiness" value=${done ? fmtNum(avg, 1) : '—'} tone=${done ? readinessTone(avg) : null} sub="wellness 1–5" />
      <${Stat} label="Hlášená bolest" value=${rows.filter((r) => r.pain).length} tone=${rows.some((r) => r.pain) ? 'warn' : null} />
      <${Stat} label="Mimo trénink" value=${rows.filter((r) => availability(r.p.id) === 'out').length} tone=${rows.some((r) => availability(r.p.id) === 'out') ? 'bad' : null} />
    </div>
    <div class="rtiles">${rows.map(({ p, w, sc, f, ls, pain }) => html`<button type="button" class=${cls('rtile', 'rt-' + (availability(p.id) === 'out' ? 'bad' : f.tone))} onClick=${() => go('h-' + p.id)}>
      <div class="rtile-h"><b>${p.name}</b><${AvailDot} pid=${p.id} /></div>
      <div class="rtile-v tnum">${sc ? fmtNum(sc, 1) : '—'}${f.z != null && html`<span class=${'rtile-z tone-' + f.tone} title=${`Normál hráče ${fmtNum(f.mean, 1)} (z ${f.n} dní)`}>z ${zTxt(f.z)}</span>`}</div>
      ${w ? html`<div class="rtile-q">${WELLNESS_Q.map((q) => html`<span class=${'q tone-' + readinessTone(num(w[q.id]))} title=${q.label}>${w[q.id] ?? '·'}</span>`)}</div>` : html`<div class="muted small">bez hlášení</div>`}
      ${pain ? html`<div class="rtile-pain"><${Icon} n="alert" size=${13} />${w.pain.areas.join(', ')}</div>` : null}
      <div class="rtile-f"><span>ACWR <b class=${'tone-' + acwrTone(ls.acwr)}>${ls.acwr ? fmtNum(ls.acwr, 2) : '—'}</b></span><span>7 d <b>${fmtNum(ls.acute, 0)}</b></span></div>
    </button>`)}</div>
    ${!rows.length && html`<${Empty} icon="pulse" title="Žádní hráči v rozsahu">Vyberte kategorii nebo přidejte hráče.<//>`}
    <p class="muted small">Připravenost je průměr pěti odpovědí hráče (5 = nejlepší). Barva se řídí <b>odchylkou od normálu konkrétního hráče</b> (z-skóre vůči posledním 28 dnům, potřeba aspoň 7 vyplnění): z ≤ −1 sledovat, z ≤ −1,5 řešit. Dokud hráč nemá normál, platí pevné hranice. Slouží k rozhovoru a úpravě plánu, neurčuje zdravotní způsobilost. Otázky: ${WELLNESS_Q.map((q) => q.label).join(', ')}.</p>
  </div>`;
}

function LoadTable({ ps }) {
  const [range, setRange] = useState('week');
  const [ref, setRef] = useState(today());
  const [add, setAdd] = useState(false);
  const days = range === 'week' ? 7 : 28;
  const start = range === 'week' ? weekStart(ref) : addDays(ref, -27);
  const end = addDays(start, days - 1);
  const rows = ps.map((p) => {
    const es = loadEntries(p.id).filter((e) => e.date >= start && e.date <= end);
    const load = es.reduce((a, e) => a + e.min * e.rpe, 0);
    const mins = es.reduce((a, e) => a + e.min, 0);
    const ls = loadSummary(p.id, end > today() ? today() : end);
    const daily = dailyLoads(p.id, addDays(end, -27), end).map((d) => d.load);
    return { p, n: es.length, load, mins, avg: es.length ? es.reduce((a, e) => a + e.rpe, 0) / es.length : null, ls, daily };
  });
  const teamDaily = Array.from({ length: days }, (_, i) => { const d = addDays(start, i); const v = ps.reduce((a, p) => a + loadEntries(p.id).filter((e) => e.date === d).reduce((x, e) => x + e.min * e.rpe, 0), 0); const withData = ps.filter((p) => loadEntries(p.id).some((e) => e.date === d)).length; return { label: range === 'week' ? DAYS[i] : fromISO(d).getDate(), v: withData ? v / withData : 0, title: fmtDate(d) }; });
  const csv = () => {
    const head = ['Hráč', 'Kategorie', 'Záznamy', 'Průměrné RPE', 'Zátěž AU', 'Akutní 7d', 'Chronická 28d/4', 'ACWR'];
    const lines = rows.map((r) => [r.p.name, catById(r.p.cat).name, r.n, r.avg == null ? '' : round(r.avg, 1), Math.round(r.load), Math.round(r.ls.acute), Math.round(r.ls.chronic), r.ls.acwr == null ? '' : round(r.ls.acwr, 2)]);
    offerDownload(`zatez-${start}-${end}.csv`, [head, ...lines].map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv');
  };
  return html`<div class="stack">
    <div class="row between wrap gap-s">
      <div class="row gap-s"><${Btn} icon="chevL" title="Předchozí" onClick=${() => setRef(addDays(ref, -days))} /><b>${fmtShort(start)} – ${fmtShort(end)}</b><${Btn} icon="chevR" title="Další" onClick=${() => setRef(addDays(ref, days))} /></div>
      <div class="row gap-s wrap"><${Seg} small value=${range} onChange=${setRange} options=${[['week', 'Týden'], ['month', '28 dní']]} /><${Btn} small icon="plus" onClick=${() => setAdd(true)}>Samostatná zátěž<//><${Btn} small icon="download" onClick=${csv}>CSV<//></div>
    </div>
    <${Card} title="Průměrná denní zátěž hráče" eyebrow="AU = délka tréninku nebo zápasu × RPE"><${Bars} data=${teamDaily} hgt=${100} labelEvery=${range === 'week' ? 1 : 3} /><//>
    <div class="tbl-w"><table class="tbl"><thead><tr><th>Hráč</th><th>Záznamy</th><th>Ø RPE</th><th>Zátěž · AU</th><th>ACWR</th><th>28 dní</th></tr></thead><tbody>
      ${rows.map((r) => html`<tr><td><button type="button" class="link" onClick=${() => go('h-' + r.p.id)}>${r.p.name}</button></td><td class="tnum">${r.n || '—'}</td><td class="tnum">${fmtNum(r.avg, 1)}</td><td class="tnum"><b>${r.load ? fmtNum(r.load, 0) : '—'}</b></td>
        <td><span class=${'pill pill-' + acwrTone(r.ls.acwr)}>${r.ls.acwr ? fmtNum(r.ls.acwr, 2) : '—'}</span></td><td><${Spark} values=${r.daily} w=${110} hgt=${24} /></td></tr>`)}
    </tbody></table></div>
    <p class="muted small">ACWR = akutní zátěž (7 dní) ÷ průměrná týdenní zátěž za 28 dní. Počítá se od 6 záznamů. Nad 1,5 roste riziko přetížení, pod 0,8 hráč nemusí být připravený na nárůst.</p>
    ${add && html`<${LoadForm} ps=${ps} onClose=${() => setAdd(false)} />`}
  </div>`;
}
function LoadForm({ ps, onClose, pid: fixed }) {
  const [f, setF] = useState({ pid: fixed || (ps[0] && ps[0].id) || '', date: today(), min: 60, rpe: 5, kind: 'jine', note: '' });
  const u = (k) => (e) => setF({ ...f, [k]: e && e.target ? e.target.value : e });
  return html`<${Modal} title="Samostatná zátěž" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" onClick=${() => { put('loads', uid(), { ...f, min: num(f.min), rpe: num(f.rpe), uid: S.me.id }); toast('Zátěž zapsána'); onClose(); }}>Uložit<//>`}>
    <p class="muted small">Individuální trénink, zápas za jiný tým, škola… Vše, co se má započítat do zátěže.</p>
    <div class="form-grid">
      ${!fixed && html`<${Field} label="Hráč"><${Sel} value=${f.pid} onChange=${u('pid')} options=${ps.map((p) => [p.id, p.name])} /><//>`}
      <${Field} label="Datum"><input type="date" class="inp" value=${f.date} onChange=${u('date')} /><//>
      <${Field} label="Druh"><${Sel} value=${f.kind} onChange=${u('kind')} options=${Object.entries(SESSION_TYPES).map(([k, t]) => [k, t.label])} /><//>
      <${Field} label="Minuty"><input class="inp" inputMode="numeric" value=${f.min} onInput=${u('min')} /><//>
      <${Field} label="RPE 0–10"><input class="inp" inputMode="numeric" value=${f.rpe} onInput=${u('rpe')} /><//>
    </div>
    <${Field} label="Poznámka" wide><input class="inp" value=${f.note} onInput=${u('note')} /><//>
  <//>`;
}

function AttendanceTable({ ps }) {
  const cats = [...new Set(ps.map((p) => p.cat))];
  const sess = sessionsList().filter((s) => cats.includes(s.cat) && s.date && s.date <= today() && s.attendance && Object.keys(s.attendance).length).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14).reverse();
  return html`<div class="stack">
    ${sess.length ? html`<div class="tbl-w"><table class="tbl tbl-att"><thead><tr><th>Hráč</th><th>%</th>${sess.map((s) => html`<th title=${sessionTitle(s)}><span class="vert">${fmtShort(s.date)}</span><${TypeTag} type=${s.type} small /></th>`)}</tr></thead><tbody>
      ${ps.map((p) => { const st = attendanceStats(p.id, sess[0] ? sess[0].date : today()); return html`<tr><td>${p.name}</td><td class="tnum"><b>${st.pct != null ? Math.round(st.pct * 100) : '—'}</b></td>${sess.map((s) => { const a = s.attendance[p.id]; return html`<td class=${'att-c att-' + (a ? ATTENDANCE[a].tone : 'none')}>${a ? ATTENDANCE[a].short : ''}</td>`; })}</tr>`; })}
    </tbody></table></div>` : html`<${Empty} icon="check" title="Zatím bez docházky">Docházku zapíšete v detailu tréninku na kartě Hráči a docházka.<//>`}
  </div>`;
}

function TeamTests({ ps }) {
  const defs = testDefs();
  const [tid, setTid] = useState('rel-lower');
  const [bulk, setBulk] = useState(false);
  const opts = [['rel-lower', 'Relativní síla · spodní'], ['rel-upper', 'Relativní síla · horní'], ...defs.map((d) => [d.id, d.name])];
  const def = defs.find((d) => d.id === tid);
  const rows = ps.map((p) => {
    if (tid.startsWith('rel-')) { const r = relStrength(p.id, tid.slice(4)); return { p, v: r.rel, sub: r.rm ? `${fmtNum(r.rm, 1)} kg` : '', date: r.entry && r.entry.date }; }
    const l = latestTest(p.id, tid); return { p, v: l ? num(l.value) : null, best: bestTest(p.id, def), date: l && l.date };
  });
  const vals = rows.map((r) => r.v).filter((v) => v != null);
  const lowerBetter = def && def.better === 'lower';
  const sorted = [...rows].sort((a, b) => (a.v == null) - (b.v == null) || (lowerBetter ? a.v - b.v : b.v - a.v));
  const mx = vals.length ? Math.max(...vals) : 1, mn = vals.length ? Math.min(...vals) : 0;
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  return html`<div class="stack">
    <div class="row between wrap gap-s"><${Sel} value=${tid} onChange=${setTid} options=${opts} ariaLabel="Test" /><${Btn} icon="edit" onClick=${() => setBulk(true)}>Hromadný zápis<//></div>
    <div class="stats"><${Stat} label="Otestováno" value=${`${vals.length}/${rows.length}`} /><${Stat} label="Průměr" value=${fmtNum(avg, 2)} /><${Stat} label=${lowerBetter ? 'Nejrychlejší' : 'Nejlepší'} value=${vals.length ? fmtNum(lowerBetter ? mn : mx, 2) : '—'} /></div>
    <${Card} title="Pořadí" eyebrow=${def ? def.unit : '× vlastní váha'} pad=${false}>
      <div class="lb">${sorted.map((r, i) => html`<div class="lb-r"><span class="lb-i tnum">${r.v != null ? i + 1 : '–'}</span><button type="button" class="link lb-n" onClick=${() => go('h-' + r.p.id)}>${r.p.name}</button>
        <span class="lb-bar"><i style=${`width:${r.v == null ? 0 : lowerBetter ? (mn / r.v) * 100 : (r.v / mx) * 100}%`} class=${tid.startsWith('rel-') && r.v != null ? 'tb-' + relBand(r.v).tone : ''}></i></span>
        <b class="tnum lb-v">${r.v != null ? fmtNum(r.v, 2) : '—'}</b><span class="muted small lb-d">${r.date ? fmtShort(r.date) : ''}</span></div>`)}</div>
    <//>
    ${bulk && def && html`<${BulkTestForm} ps=${ps} def=${def} onClose=${() => setBulk(false)} />`}
    ${bulk && !def && html`<${BulkStrengthForm} ps=${ps} body=${tid.slice(4)} onClose=${() => setBulk(false)} />`}
  </div>`;
}
function BulkTestForm({ ps, def, onClose }) {
  const [date, setDate] = useState(today());
  const [vals, setVals] = useState({});
  const save = () => {
    let n = 0;
    muteDepth++; try {
    for (const p of ps) { const v = num(vals[p.id]); if (v == null) continue; saveTestEntry(p.id, { id: uid(), date, mode: 'field', testId: def.id, value: v, uid: S.me.id }); if (def.id === 'bw') patch('players', p.id, { weight: v }); n++; }
    } finally { muteDepth--; }
    logEvent({ topic: 'tests', cat: (ps[0] || {}).cat, title: `Hromadný test · ${def.name}`, text: `${n} hráčů`, link: 'kondice-maxima' });
    toast(`Uloženo ${n} výsledků`); onClose();
  };
  return html`<${Modal} title=${'Hromadný zápis · ' + def.name} onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" onClick=${save}>Uložit výsledky<//>`}>
    <${Field} label="Datum testování"><input type="date" class="inp" value=${date} onChange=${(e) => setDate(e.target.value)} /><//>
    <div class="bulk">${ps.map((p) => html`<label class="bulk-r"><span>${p.name}</span><input class="inp" inputMode="decimal" placeholder=${def.unit} value=${vals[p.id] || ''} onInput=${(e) => setVals({ ...vals, [p.id]: e.target.value })} /></label>`)}</div>
  <//>`;
}

/* ---------- FYZIO ---------- */
function stageAvail(stage) { return stage >= 6 ? 'ok' : stage >= 4 ? 'limited' : 'out'; }
function saveCase(id, data, { syncAvail = true } = {}) {
  const prev = S.d.med[id];
  prev ? patch('med', id, data) : put('med', id, data);
  const c = { ...(prev || {}), ...data };
  if (c.pid) {
    const pc = (S.d.players[c.pid] || {}).cat; const nm = playerName(c.pid);
    const area = `${c.area || ''}${c.side ? ' ' + c.side : ''}`;
    if (!prev) logEvent({ topic: 'health', med: true, pid: c.pid, cat: pc, title: `Nové zranění · ${nm}`, text: `${area} — ${c.diagnosis || c.type || ''} · fáze ${c.stage || 1}/6`, link: 'fyzio', level: 'high' });
    else if (c.status === 'closed' && prev.status !== 'closed') logEvent({ topic: 'health', med: true, pid: c.pid, cat: pc, title: `Návrat do hry · ${nm}`, text: `${area} — případ uzavřen po ${caseDaysLost(c)} dnech`, link: 'fyzio', level: 'high' });
    else if ((c.stage || 1) !== (prev.stage || 1)) logEvent({ topic: 'health', med: true, pid: c.pid, cat: pc, title: `Fáze návratu ${prev.stage || 1} → ${c.stage || 1} · ${nm}`, text: `${area} — ${RTP_STAGES[(c.stage || 1) - 1].label}`, link: 'fyzio' });
  }
  if (syncAvail && c.pid) {
    const others = activeInjuries(c.pid).filter((m) => m.id !== id);
    const st = c.status === 'closed' ? 'ok' : stageAvail(c.stage || 1);
    const worst = [st, ...others.map((m) => stageAvail(m.stage || 1))].sort((a, b) => ['out', 'limited', 'ok'].indexOf(a) - ['out', 'limited', 'ok'].indexOf(b))[0];
    const p = S.d.players[c.pid];
    if (!p) return;
    const note = worst === 'ok' ? '' : (c.status !== 'closed' && c.availNote) || (p.avail && p.avail.note) || '';
    if (!p.avail || p.avail.status !== worst || (worst === 'ok' && p.avail.note)) patch('players', c.pid, { avail: { status: worst, note, updatedAt: Date.now(), by: S.me.id } });
  }
}
function PhysioCases({ tabs, embedded }) {
  const [form, setForm] = useState(null);
  const [showClosed, setShowClosed] = useState(false);
  if (!canMed()) return html`<div class="page"><${Empty} icon="lock" title="Zdravotní záznamy vidí fyzio, šéftrenér a kondiční trenér">Stav hráčů (k dispozici / omezeně / mimo trénink) vidíte na soupisce a v tréninku.<//></div>`;
  const ps = olderInScope();
  const pids = new Set(ps.map((p) => p.id));
  const cases = Object.entries(S.d.med).map(([id, m]) => ({ ...m, id })).filter((m) => pids.has(m.pid) && m.kind !== 'nemoc');
  const active = cases.filter((m) => m.status !== 'closed').sort((a, b) => (a.stage || 1) - (b.stage || 1));
  const closed = cases.filter((m) => m.status === 'closed').sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
  const acts = html`<${Btn} icon="download" onClick=${() => exportPhysioPdf(addDays(today(), -6), today())}>Týdenní zpráva PDF<//><${Btn} kind="primary" icon="plus" onClick=${() => setForm({ pid: ps[0] && ps[0].id, date: today(), status: 'active', stage: 1, side: '', area: BODY_AREAS[0], type: INJURY_TYPES[0], notes: [] })}>Nový případ<//>`;
  return html`<div class=${embedded ? 'stack' : 'page'}>
    ${embedded ? html`<div class="row gap-s wrap end">${acts}</div>` : html`<${PageHead} eyebrow="Zdraví hráčů" title="Fyzio" sub="Zranění, návrat do hry a dostupnost hráčů pro trenéry." actions=${acts} />`}
    ${tabs}
    <p class="muted small"><${Icon} n="lock" size=${13} /> Detail vidí jen fyzio, šéftrenér a kondiční trenér. Ostatní trenéři vidí pouze stav dostupnosti a krátkou poznámku pro trenéry.</p>
    <div class="stats"><${Stat} label="Aktivní případy" value=${active.length} tone=${active.length ? 'warn' : null} /><${Stat} label="Mimo trénink" value=${ps.filter((p) => availability(p.id) === 'out').length} tone="bad" /><${Stat} label="Omezeně" value=${ps.filter((p) => availability(p.id) === 'limited').length} tone="warn" /></div>
    <div class="cases">${active.map((m) => html`<${CaseCard} m=${m} onOpen=${() => setForm(clone(m))} />`)}</div>
    ${!active.length && html`<${Empty} icon="heart" title="Všichni zdraví">Žádný aktivní případ. Nový případ založíte tlačítkem nahoře.<//>`}
    <${Card} title="Dostupnost hráčů" eyebrow="Rychlé nastavení · vidí všichni trenéři">
      <div class="avl">${ps.map((p) => html`<div class="avl-r"><span>${p.name}</span><div class="seg seg-sm">${Object.entries(AVAIL).map(([k, a]) => html`<button type="button" class=${cls('seg-b', availability(p.id) === k && 'on', 'av-' + a.tone)} onClick=${() => patch('players', p.id, { avail: { status: k, note: k === 'ok' ? '' : (p.avail && p.avail.note) || '', updatedAt: Date.now(), by: S.me.id } })}>${a.short}</button>`)}</div>
        <${TF} cls="avl-note" value=${p.avail && p.avail.note} placeholder="Poznámka pro trenéry" onCommit=${(v) => patch('players', p.id, { avail: { note: v } })} /></div>`)}</div>
    <//>
    <button type="button" class="link" onClick=${() => setShowClosed(!showClosed)}>${showClosed ? 'Skrýt' : 'Zobrazit'} uzavřené případy (${closed.length})</button>
    ${showClosed && html`<div class="cases">${closed.map((m) => html`<${CaseCard} m=${m} onOpen=${() => setForm(clone(m))} />`)}</div>`}
    ${form && html`<${CaseForm} init=${form} onClose=${() => setForm(null)} />`}
  </div>`;
}
function CaseCard({ m, onOpen }) {
  const days = m.date ? diffDays(today(), m.date) : null;
  return html`<button type="button" class=${cls('case', m.status === 'closed' && 'is-closed')} onClick=${onOpen}>
    <div class="case-h"><b>${playerName(m.pid)}</b><${Pill} tone="mute" dot>${m.status === 'closed' ? 'Uzavřeno' : AVAIL[stageAvail(m.stage || 1)].label}<//></div>
    <div class="case-t">${m.area}${m.side ? ' · ' + (m.side === 'L' ? 'levá' : m.side === 'P' ? 'pravá' : 'obě') : ''} — ${m.diagnosis || m.type}</div>
    <div class="rtp">${RTP_STAGES.map((s) => html`<span class=${cls('rtp-s', (m.stage || 1) >= s.n && 'on')} title=${s.label}></span>`)}</div>
    <div class="case-f muted small"><span>Fáze ${m.stage || 1}/6 · ${RTP_STAGES[(m.stage || 1) - 1].label}${m.status !== 'closed' && (m.stage || 1) < 6 ? (() => { const pg = stageProgress(m); return ` · kritéria ${pg.done}/${pg.total}`; })() : ''}</span><span>${days != null ? days + '. den' : ''}${m.expectedReturn ? ' · návrat ~' + fmtShort(m.expectedReturn) : ''}</span></div>
  </button>`;
}
/* ---------- RTP podle kritérií ---------- */
const RTP_CRITERIA = {
  1: [['pain', 'Bolest v klidu ≤ 2/10', 'nrs', 2], ['swelling', 'Otok ustupuje, bez výpotku'], ['walk', 'Chůze bez kulhání a bez bolesti']],
  2: [['rom', 'Rozsah pohybu ≥ 90 % zdravé strany', 'lsi', 90], ['run', 'Běh v přímém směru 10 min bez bolesti'], ['balance', 'Stoj na jedné noze 30 s / kontrola pohybu']],
  3: [['str', 'Síla ≥ 80 % zdravé strany (LSI)', 'lsi', 80], ['hop', 'Hop test ≥ 80 % (LSI)', 'lsi', 80], ['loadpain', 'Bolest při zátěži ≤ 2/10 a do 24 h odezní', 'nrs', 2]],
  4: [['str90', 'Síla i hop testy ≥ 90 % (LSI)', 'lsi', 90], ['sprint', 'Sprint ≥ 95 % osobního maxima bez bolesti', 'pct', 95], ['cod', 'Změny směru a brzdění v plné intenzitě bez bolesti'], ['skill', 'Individuální florbal v plné intenzitě']],
  5: [['team', 'Alespoň 2 plné týmové tréninky bez reakce'], ['contact', 'Kontakt a souboje bez obav'], ['psych', 'Psychická připravenost hráče ≥ 8/10', 'nrs10', 8], ['signoff', 'Souhlas fyzia a trenéra (u těžkých zranění i lékaře)']],
};
const INJ_CONTEXT = [['training', 'Trénink'], ['match', 'Zápas'], ['other', 'Mimo klub / jiné']];
const INJ_CONTACT = [['direct', 'Přímý kontakt'], ['indirect', 'Nepřímý kontakt'], ['non', 'Bezkontaktní']];
const INJ_ONSET = [['acute', 'Akutní (náhlý vznik)'], ['overuse', 'Z přetížení (postupný)']];
const INJ_REC = [['new', 'Nové zranění'], ['recurrence', 'Recidiva (stejné místo i typ)'], ['exacerbation', 'Zhoršení předchozího']];
const critList = (c, stage) => [...(RTP_CRITERIA[stage] || []).map(([id, label, kind, thr]) => ({ id, label, kind, thr })), ...(((c.customCrit || {})[stage]) || []).map((x) => ({ id: x.id, label: x.text, custom: true }))];
function critMet(kind, thr, v) {
  if (v == null || v === '') return null;
  const n = num(v); if (n == null) return null;
  if (kind === 'nrs') return n <= thr;
  return n >= thr;
}
function stageProgress(c, stage = c.stage || 1) {
  const list = critList(c, stage); const st = (c.criteria || {})[stage] || {};
  return { list, done: list.filter((x) => st[x.id] && st[x.id].ok).length, total: list.length };
}
const caseDaysLost = (m) => (m.date ? Math.max(0, diffDays(m.status === 'closed' ? m.closedAt || today() : today(), m.date)) : 0);

function CritRow({ c, stage, cr, onSet }) {
  const v = ((c.criteria || {})[stage] || {})[cr.id] || {};
  const [a, setA] = useState(v.healthy ?? ''); const [b, setB] = useState(v.injured ?? '');
  const lsi = num(a) && num(b) ? (num(b) / num(a)) * 100 : null;
  const commitLsi = (na, nb) => { const l = num(na) && num(nb) ? round((num(nb) / num(na)) * 100, 1) : null; const met = l != null ? l >= cr.thr : null; onSet(cr.id, { healthy: na, injured: nb, value: l, ok: met == null ? !!v.ok : met }); };
  return html`<div class=${cls('crit', v.ok && 'crit-ok')}>
    <button type="button" class=${cls('chk', v.ok && 'on')} aria-label=${cr.label} aria-pressed=${!!v.ok} onClick=${() => onSet(cr.id, { ok: !v.ok })}><${Icon} n="check" size=${14} /></button>
    <span class="grow">${cr.label}${v.ok && v.date ? html`<span class="muted small"> · ${fmtShort(v.date)} ${staffName(v.by)}</span>` : ''}</span>
    ${cr.kind === 'lsi' && html`<span class="crit-in"><input class="inp inp-xs" inputMode="decimal" placeholder="zdravá" aria-label="Zdravá strana" value=${a} onInput=${(e) => setA(e.target.value)} onChange=${(e) => commitLsi(e.target.value, b)} /><input class="inp inp-xs" inputMode="decimal" placeholder="zraněná" aria-label="Zraněná strana" value=${b} onInput=${(e) => setB(e.target.value)} onChange=${(e) => commitLsi(a, e.target.value)} /><b class=${'tnum tone-' + (lsi == null ? 'mute' : lsi >= cr.thr ? 'ok' : 'warn')}>${lsi != null ? fmtNum(lsi, 0) + ' %' : 'LSI'}</b></span>`}
    ${(cr.kind === 'nrs' || cr.kind === 'nrs10' || cr.kind === 'pct') && html`<span class="crit-in"><input class="inp inp-xs" inputMode="decimal" placeholder=${cr.kind === 'pct' ? '%' : '0–10'} aria-label=${cr.label} value=${v.value ?? ''} onChange=${(e) => { const met = critMet(cr.kind, cr.thr, e.target.value); onSet(cr.id, { value: num(e.target.value), ok: met == null ? !!v.ok : met }); }} /></span>`}
  </div>`;
}

function CaseForm({ init, onClose }) {
  const [id] = useState(init.id || uid());
  const [f, setF] = useState(() => ({ context: 'training', contact: 'non', onset: 'acute', recurrence: 'new', ...init }));
  const [note, setNote] = useState('');
  const [pain, setPain] = useState('');
  const [over, setOver] = useState(null);
  const [newCrit, setNewCrit] = useState('');
  const u = (k) => (e) => setF({ ...f, [k]: e && e.target ? e.target.value : e });
  const ps = olderInScope();
  const stage = f.stage || 1;
  const save = (extra = {}) => { const data = { ...f, ...extra }; delete data.id; saveCase(id, data, { prev: S.d.med[id] }); setF({ ...f, ...extra }); };
  const addNote = () => { if (!note.trim() && pain === '') return; const notes = [...(f.notes || []), { id: uid(), date: today(), text: note.trim(), pain: num(pain), uid: S.me.id }]; save({ notes }); setNote(''); setPain(''); };
  const setCrit = (cid, val) => {
    const cur = ((f.criteria || {})[stage] || {})[cid] || {};
    const nv = { ...cur, ...val }; if (val.ok !== undefined) { nv.date = val.ok ? today() : null; nv.by = val.ok ? S.me.id : null; }
    const criteria = { ...(f.criteria || {}), [stage]: { ...((f.criteria || {})[stage] || {}), [cid]: nv } };
    init.id ? save({ criteria }) : setF({ ...f, criteria });
  };
  const prog = stageProgress(f);
  const allMet = prog.total > 0 && prog.done === prog.total;
  const advance = (reason) => {
    const next = Math.min(6, stage + 1);
    const log = [...(f.stageLog || []), { stage: next, date: today(), by: S.me.id, override: reason || null }];
    const notes = reason ? [...(f.notes || []), { id: uid(), date: today(), text: `Postup do fáze ${next} bez splnění všech kritérií: ${reason}`, uid: S.me.id }] : f.notes;
    const extra = { stage: next, stageLog: log, notes };
    if (next === 6) Object.assign(extra, { status: 'closed', closedAt: today() });
    init.id ? save(extra) : setF({ ...f, ...extra });
    setOver(null);
    toast(next === 6 ? 'Hráč uvolněn do zápasu, případ uzavřen' : `Postup do fáze ${next}: ${RTP_STAGES[next - 1].label}`);
  };
  const painPts = (f.notes || []).filter((n) => n.pain != null).map((n) => n.pain);
  const stageDays = (() => { const log = f.stageLog || []; const last = log.filter((x) => x.stage === stage).pop(); return last ? diffDays(today(), last.date) : f.date ? diffDays(today(), f.date) : null; })();
  return html`<${Modal} wide title=${init.id ? 'Případ · ' + playerName(f.pid) : 'Nový případ'} onClose=${onClose} footer=${html`
    ${init.id && f.status !== 'closed' && html`<${Btn} icon="check" onClick=${() => { save({ status: 'closed', stage: 6, closedAt: today(), stageLog: [...(f.stageLog || []), { stage: 6, date: today(), by: S.me.id }] }); onClose(); toast('Případ uzavřen, hráč je k dispozici'); }}>Uzavřít · návrat do hry<//>`}
    ${init.id && html`<${ConfirmBtn} onConfirm=${() => { del('med', id); onClose(); }}>Smazat<//>`}
    ${init.id && html`<${Btn} icon="download" onClick=${() => exportCasePdf(id)}>PDF pro lékaře<//>`}
    <span class="grow"></span><${Btn} kind="primary" onClick=${() => { save(); toast('Uloženo'); onClose(); }}>Uložit<//>`}>
    <div class="form-grid">
      <${Field} label="Hráč"><${Sel} value=${f.pid} onChange=${u('pid')} options=${ps.map((p) => [p.id, p.name])} /><//>
      <${Field} label="Datum vzniku"><input type="date" class="inp" value=${f.date || ''} onChange=${u('date')} /><//>
      <${Field} label="Oblast"><${Sel} value=${f.area} onChange=${u('area')} options=${BODY_AREAS} /><//>
      <${Field} label="Strana"><${Sel} value=${f.side} onChange=${u('side')} placeholder="—" options=${[['L', 'Levá'], ['P', 'Pravá'], ['O', 'Obě']]} /><//>
      <${Field} label="Typ tkáně"><${Sel} value=${f.type} onChange=${u('type')} options=${INJURY_TYPES} /><//>
      <${Field} label="Závažnost"><${Sel} value=${f.severity} onChange=${u('severity')} placeholder="—" options=${['Lehká', 'Střední', 'Těžká']} /><//>
      <${Field} label="Kde vzniklo"><${Sel} value=${f.context} onChange=${u('context')} options=${INJ_CONTEXT} /><//>
      <${Field} label="Mechanismus"><${Sel} value=${f.contact} onChange=${u('contact')} options=${INJ_CONTACT} /><//>
      <${Field} label="Vznik"><${Sel} value=${f.onset} onChange=${u('onset')} options=${INJ_ONSET} /><//>
      <${Field} label="Nové / recidiva"><${Sel} value=${f.recurrence} onChange=${u('recurrence')} options=${INJ_REC} /><//>
      <${Field} label="Situace" hint="Sprint, souboj, dopad…"><input class="inp" value=${f.mechanism || ''} onInput=${u('mechanism')} /><//>
      <${Field} label="Kód OSIICS" hint="Volitelné, např. TMM (sval stehna)"><input class="inp" value=${f.osiics || ''} onInput=${u('osiics')} /><//>
      <${Field} label="Očekávaný návrat"><input type="date" class="inp" value=${f.expectedReturn || ''} onChange=${u('expectedReturn')} /><//>
    </div>
    <${Field} label="Diagnóza / nález" wide><input class="inp" value=${f.diagnosis || ''} onInput=${u('diagnosis')} /><//>
    <div class="rtp-pick"><div class="field-l">Fáze návratu do hry · ${f.date ? caseDaysLost(f) + '. den absence' : ''}${stageDays != null ? ` · ve fázi ${stage} ${stageDays} dní` : ''}</div>
      ${RTP_STAGES.map((s) => { const p2 = stageProgress(f, s.n); return html`<button type="button" class=${cls('rtp-b', stage === s.n && 'on', stage > s.n && 'past')} disabled=${s.n > stage} title=${s.n > stage ? 'Do vyšší fáze se postupuje splněním kritérií' : 'Vrátit do této fáze'} onClick=${() => s.n < stage && setF({ ...f, stage: s.n, stageLog: [...(f.stageLog || []), { stage: s.n, date: today(), by: S.me.id, regress: true }] })}><b>${s.n}</b><span>${s.label}</span><small>${s.desc}${s.n < 6 && p2.total ? ` · kritéria ${p2.done}/${p2.total}` : ''}</small></button>`; })}</div>
    ${init.id && html`<${LoadLadder} f=${f} onSet=${save} />`}
    ${stage < 6 && f.status !== 'closed' && html`<div class="crits">
      <div class="row between wrap gap-s"><b>Kritéria pro postup z fáze ${stage} do fáze ${stage + 1}</b><span class=${'pill pill-' + (allMet ? 'ok' : 'warn')}>${prog.done}/${prog.total} splněno</span></div>
      ${prog.list.map((cr) => html`<${CritRow} key=${stage + cr.id} c=${f} stage=${stage} cr=${cr} onSet=${setCrit} />`)}
      <div class="compose"><input class="inp" value=${newCrit} placeholder="Vlastní kritérium pro tohoto hráče" aria-label="Vlastní kritérium" onInput=${(e) => setNewCrit(e.target.value)} /><${Btn} small disabled=${!newCrit.trim()} onClick=${() => { const cc = { ...(f.customCrit || {}), [stage]: [...(((f.customCrit || {})[stage]) || []), { id: 'c' + uid().slice(0, 6), text: newCrit.trim() }] }; init.id ? save({ customCrit: cc }) : setF({ ...f, customCrit: cc }); setNewCrit(''); }}>Přidat<//></div>
      <div class="row gap-s wrap">
        <${Btn} kind="primary" icon="check" disabled=${!allMet} onClick=${() => advance()}>Postoupit do fáze ${stage + 1}${stage + 1 === 6 ? ' · uvolnit do zápasu' : ''}<//>
        ${!allMet && (over == null ? html`<button type="button" class="link small" onClick=${() => setOver('')}>Postoupit i bez splnění…</button>` : html`<input class="inp grow" value=${over} placeholder="Zdůvodnění (uloží se do průběhu)" aria-label="Zdůvodnění" onInput=${(e) => setOver(e.target.value)} /><${Btn} small kind="danger" disabled=${!over.trim()} onClick=${() => advance(over.trim())}>Postoupit<//>`)}
      </div>
      <p class="muted small">LSI = výkon zraněné strany ÷ zdravé × 100. Zadejte obě hodnoty (síla v N nebo kg, skok v cm) a kritérium se vyhodnotí samo.</p>
    </div>`}
    ${f.pid && html`<${CaseJointScreen} pid=${f.pid} area=${f.area} />`}
    ${f.pid && painHistory(f.pid).length > 0 && html`<div class="muted small">Hlášená bolest (wellness): ${painHistory(f.pid).slice(0, 5).map((p) => `${fmtShort(p.date)} ${p.areas.join(', ')}`).join(' · ')}</div>`}
    <p class="muted small">Dostupnost pro trenéry se nastaví podle fáze: 1–3 mimo trénink, 4–5 omezeně, 6 k dispozici.</p>
    <${Field} label="Poznámka pro trenéry (vidí všichni)" wide><input class="inp" value=${f.availNote || ''} placeholder="Např. bez kontaktu, jen individuálně" onInput=${u('availNote')} /><//>
    <${Field} label="Rehabilitační plán" wide><textarea class="inp" rows="4" value=${f.plan || ''} onInput=${u('plan')} placeholder="Cviky, dávkování…"></textarea><//>
    ${init.id && html`<div class="stack-s"><div class="row between"><div class="field-l">Průběh</div>${painPts.length > 1 && html`<span class="row gap-s small muted">Bolest 0–10 <${Spark} values=${painPts} max=${10} w=${140} hgt=${26} dots /></span>`}</div>
      ${(f.notes || []).map((n) => html`<div class="msg"><div class="msg-b"><div class="msg-h"><b>${fmtShort(n.date)}</b><span class="muted small">${staffName(n.uid)}</span>${n.pain != null && html`<span class=${'pill pill-' + (n.pain <= 2 ? 'ok' : n.pain <= 5 ? 'warn' : 'bad')}>bolest ${n.pain}/10</span>`}</div>${n.text && html`<div class="msg-t">${n.text}</div>`}</div></div>`)}
      <div class="compose"><select class="inp sel" value=${pain} aria-label="Bolest 0–10" onChange=${(e) => setPain(e.target.value)}><option value="">Bolest —</option>${Array.from({ length: 11 }, (_, i) => html`<option value=${i}>${i}/10</option>`)}</select><input class="inp" value=${note} placeholder="Zápis z ošetření, změna stavu…" onInput=${(e) => setNote(e.target.value)} aria-label="Nový zápis" /><${Btn} onClick=${addNote} disabled=${!note.trim() && pain === ''}>Zapsat<//></div>
      <${Btn} small icon="dumbbell" onClick=${() => { const sid = uid(); put('sessions', sid, { type: 'fyzio', cat: S.d.players[f.pid] && S.d.players[f.pid].cat, date: today(), start: '', duration: 45, title: 'Rehab · ' + playerName(f.pid), focus: f.diagnosis || f.area, status: 'planned', published: false, playerIds: [f.pid], blocks: GYM_TEMPLATE().slice(0, 3), items: [], createdBy: S.me.id }); onClose(); go('t-' + sid); }}>Vytvořit rehab jednotku<//>
    </div>`}
  <//>`;
}
function PlayerPhysio({ id }) {
  const [form, setForm] = useState(null);
  const cases = Object.entries(S.d.med).map(([cid, m]) => ({ ...m, id: cid })).filter((m) => m.pid === id && m.kind !== 'nemoc').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return html`<div class="stack">
    <div class="row between"><span class="muted small"><${Icon} n="lock" size=${13} /> Vidí jen fyzio, šéftrenér a kondiční trenér.</span><${Btn} kind="primary" icon="plus" onClick=${() => setForm({ pid: id, date: today(), status: 'active', stage: 1, area: BODY_AREAS[0], type: INJURY_TYPES[0], notes: [] })}>Nový případ<//></div>
    <${HealthLinks} pid=${id} onCase=${(area) => setForm({ pid: id, date: today(), status: 'active', stage: 1, area, type: INJURY_TYPES[0], notes: [] })} />
    <div class="cases">${cases.map((m) => html`<${CaseCard} m=${m} onOpen=${() => setForm(clone(m))} />`)}</div>
    ${!cases.length && html`<${Empty} icon="heart" title="Bez zdravotních záznamů" />`}
    ${form && html`<${CaseForm} init=${form} onClose=${() => setForm(null)} />`}
  </div>`;
}
