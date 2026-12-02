"use strict";
/* ============================================================
   10 · ZÁPIS HRÁČE (hráčská aplikace) — wellness, gym, RPE
   ============================================================ */
function KioskWellness({ pid, onSaved }) {
  const p = S.d.players[pid] || {};
  const prev = wellnessFor(pid, today()) || {};
  const [v, setV] = useState(() => ({ ...Object.fromEntries(WELLNESS_Q.map((q) => [q.id, prev[q.id] ?? null])), sleepH: prev.sleepH ?? '', pain: prev.pain || { areas: [], note: '' } }));
  const ready = WELLNESS_Q.every((q) => v[q.id] != null);
  const save = () => {
    const docId = `${today()}_${p.cat}`;
    const entry = { ...v, sleepH: num(v.sleepH), at: Date.now() };
    if (S.d.wellness[docId]) patch('wellness', docId, { entries: { [pid]: entry } });
    else put('wellness', docId, { date: today(), cat: p.cat, entries: { [pid]: entry } });
    if (entry.pain && entry.pain.areas && entry.pain.areas.length) logEvent({ topic: 'wellness', pid, cat: p.cat, title: `Bolest · ${p.name}`, text: entry.pain.areas.join(', ') + (entry.pain.note ? ' — ' + entry.pain.note : ''), link: 'h-' + pid, level: 'high' }, 'pain/' + pid + today());
    const rf = readinessFlag(pid);
    if (rf.tone === 'bad') logEvent({ topic: 'wellness', pid, cat: p.cat, title: `Připravenost pod normálem · ${p.name}`, text: `${fmtNum(rf.score, 1)} / 5${rf.z != null ? ` (normál ${fmtNum(rf.mean, 1)}, z ${zTxt(rf.z)})` : ''}`, link: 'h-' + pid }, 'ready/' + pid + today());
    toast('Díky! Uloženo.');
    onSaved();
  };
  const togglePain = (a) => { const areas = v.pain.areas.includes(a) ? v.pain.areas.filter((x) => x !== a) : [...v.pain.areas, a]; setV({ ...v, pain: { ...v.pain, areas } }); };
  return html`<div class="k-form">
    <p class="muted small">Odpověz podle toho, jak se cítíš teď ráno. 1 = nejhorší, 5 = nejlepší. <${Info} k="wellness" /></p>
    ${WELLNESS_Q.map((q) => html`<div class="k-q-r"><div class="k-q-l"><b>${q.label}</b><span class="muted">${q.lo} → ${q.hi}</span></div>
      <div class="k-scale">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" class=${cls('k-sb', 'ks-' + n, v[q.id] === n && 'on')} aria-label=${`${q.label} ${n}`} onClick=${() => setV({ ...v, [q.id]: n })}>${n}</button>`)}</div></div>`)}
    <div class="k-q-r"><div class="k-q-l"><b>Kolik hodin jsi spal?</b><span class="muted">nepovinné</span></div><input class="inp k-inp" inputMode="decimal" value=${v.sleepH} onInput=${(e) => setV({ ...v, sleepH: e.target.value })} aria-label="Hodiny spánku" /></div>
    <div class="k-q-r k-q-col"><div class="k-q-l"><b>Bolí tě něco?</b><span class="muted">Vyber místa, nebo nech prázdné</span></div>
      <div class="chips">${BODY_AREAS.map((a) => html`<button type="button" class=${cls('chip chip-lg', v.pain.areas.includes(a) && 'on chip-bad')} onClick=${() => togglePain(a)}>${a}</button>`)}</div>
      ${v.pain.areas.length > 0 && html`<input class="inp" placeholder="Jak to bolí? (např. při sprintu, od včera)" value=${v.pain.note} onInput=${(e) => setV({ ...v, pain: { ...v.pain, note: e.target.value } })} aria-label="Popis bolesti" />`}
    </div>
    <${Btn} kind="primary" full onClick=${save} disabled=${!ready}>${ready ? 'Uložit' : 'Vyplň všech 5 otázek'}<//>
  </div>`;
}
function KioskGym({ pid, s, sid, onFinish }) {
  const rid = `${sid}_${pid}`;
  const existing = S.d.results[rid];
  const exs = (s.blocks || []).flatMap((b, bi) => (b.exercises || []).map((e0, ei) => { const e = effectiveEx(e0, pid); return e ? { ...e, code: 'ABCDEFGHIJ'[bi] + (ei + 1), block: b.title, modNote: exMod(e0, pid) ? exMod(e0, pid).note || 'upraveno pro tebe' : '' } : null; }).filter(Boolean));
  const rms = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, best1RM(pid, e.name)])), [pid]);
  const hists = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, perfHistory(pid, e.name, sid)])), [pid]);
  const tgts = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, progressTarget(e, hists[e.id])])), [pid]);
  const [log, setLog] = useState(() => {
    const base = Object.fromEntries(exs.map((e) => [e.id, (e.sets && e.sets.length ? e.sets : [{}]).map((x) => { const o = initLog(pid, e, x); const t = tgts[e.id]; if (t && t.kg != null && trackOf(e).includes('kg') && (o.kg === '' || o.kg == null)) o.kg = t.kg; if (t && t.sec != null && trackOf(e).includes('sec') && !o.sec) o.sec = String(t.sec); return o; })]));
    return existing && existing.log ? { ...base, ...clone(existing.log) } : base;
  });
  const [prs, setPrs] = useState({});
  const timer = useRef(null);
  const persist = (next, status = 'started') => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { const base = { sessionId: sid, pid, date: s.date, status: (S.d.results[rid] || {}).status === 'done' ? 'done' : status, log: next }; S.d.results[rid] ? patch('results', rid, { log: next, status: base.status }) : put('results', rid, base); }, 800);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const upd = (eid, k, f) => {
    const e = exs.find((x) => x.id === eid);
    const arr = log[eid].map((x, i) => (i === k ? { ...x, ...f } : x));
    applyFeedback(e, arr, k, f);
    const next = { ...log, [eid]: arr };
    setLog(next); persist(next);
    const st = arr[k];
    if (f.done && st.done) {
      const est = e1rmLog(st);
      if (est && rms[eid] && est > rms[eid] + 0.1 && !prs[eid]) { setPrs({ ...prs, [eid]: est }); toast('Nový osobní rekord! ≈1RM ' + fmtNum(est, 1) + ' kg', 'ok'); logEvent({ topic: 'tests', pid, cat: (S.d.players[pid] || {}).cat, title: `Osobní rekord · ${playerName(pid)}`, text: `${e ? e.name : ''}: ≈1RM ${fmtNum(est, 1)} kg (dosud ${fmtNum(rms[eid], 1)} kg)`, link: 'h-' + pid }); }
      const left = exs.reduce((a, x) => a + (next[x.id] || []).filter((y) => !y.done).length, 0);
      if (left) startRest(restFor(e), arr[k + 1] ? `${e.name} · série ${k + 2}` : 'další cvik');
    }
  };
  const total = exs.reduce((a, e) => a + (log[e.id] || []).length, 0);
  const done = exs.reduce((a, e) => a + (log[e.id] || []).filter((x) => x.done).length, 0);
  return html`<div class="k-form">
    <div class="k-prog"><span>${done} / ${total} sérií</span><span class="meter meter-accent"><i style=${`width:${total ? (done / total) * 100 : 0}%`}></i></span></div>
    ${s.focus && html`<div class="alert alert-info">${s.focus}</div>`}
    ${exs.map((e) => html`<section class="k-ex">
      <header><span class="gex-code">${e.code}</span><div class="grow"><b>${e.name}</b><span class="muted small">${[e.block, e.tempo && 'tempo ' + e.tempo, 'pauza ' + restFor(e) + ' s', e.targetRpe && 'cíl RPE ' + e.targetRpe, e.targetRir != null && e.targetRir !== '' && 'cíl RIR ' + e.targetRir, e.targetVel && 'cíl ' + fmtNum(e.targetVel, 2) + ' m/s'].filter(Boolean).join(' · ')}${methodLabel(e) && html` · ${methodLabel(e)} <${Info} k=${'m_' + methodOf(e)} />`}${e.tempo && html` <${Info} k="tempo" />`}</span></div>
        ${e.modded && html`<${Pill} tone="info">Jen pro tebe<//>`}
        ${prs[e.id] && html`<${Pill} tone="ok"><${Icon} n="trophy" size=${13} /> Osobák<//>`}
        <${VideoBtn} e=${e} /></header>
      <${ProgressHint} hist=${hists[e.id]} tgt=${tgts[e.id]} />
      ${e.notes && html`<p class="muted small">${e.notes}</p>`}
      ${e.modded && e.modNote && html`<div class="alert alert-info small">${e.modNote}</div>`}
      <div class="k-sets">${(log[e.id] || []).map((x, k) => html`<${SetLog} e=${e} x=${x} plan=${(e.sets || [])[k]} k=${k} rm=${rms[e.id]} prev=${hists[e.id][0] && hists[e.id][0].sets[k]} tgt=${tgts[e.id]} onChange=${(f) => upd(e.id, k, f)} />`)}</div>
      ${rms[e.id] ? html`<p class="muted small">Tvoje maximum (1RM): ${fmtNum(rms[e.id], 1)} kg <${Info} k="onerm" /></p>` : null}
    </section>`)}
    <${Btn} kind="primary" full onClick=${() => { clearTimeout(timer.current); stopRest(); S.d.results[rid] ? patch('results', rid, { log, status: 'done', doneAt: Date.now() }) : put('results', rid, { sessionId: sid, pid, date: s.date, status: 'done', log, doneAt: Date.now() }); onFinish(); }}>Hotovo · zapsat náročnost<//>
  </div>`;
}
function KioskRpe({ pid, s, sid, onSaved }) {
  const cur = (s.rpe && s.rpe[pid]) || {};
  const [v, setV] = useState(cur.rpe ?? null);
  const [min, setMin] = useState(cur.min ?? s.duration ?? 60);
  const save = () => {
    patch('sessions', sid, { rpe: { [pid]: { rpe: v, min: num(min), at: Date.now(), self: true } } });
    const rid = `${sid}_${pid}`; if (S.d.results[rid]) patch('results', rid, { rpe: v, min: num(min) });
    toast('Uloženo. Dobrá práce!'); onSaved();
  };
  return html`<div class="k-form">
    <h3 class="k-q">Jak náročný byl celý trénink? <${Info} k="srpe" /></h3>
    <div class="k-rpe">${RPE_SCALE.map(([n, l]) => html`<button type="button" class=${cls('k-rpe-b', 'rpe-' + n, v === n && 'on')} onClick=${() => setV(n)}><b>${n}</b><span>${l}</span></button>`)}</div>
    <div class="k-q-r"><div class="k-q-l"><b>Kolik minut jsi trénoval?</b></div><input class="inp k-inp" inputMode="numeric" value=${min} onInput=${(e) => setMin(e.target.value)} aria-label="Minuty" /></div>
    <${Btn} kind="primary" full disabled=${v == null} onClick=${save}>Uložit<//>
  </div>`;
}
