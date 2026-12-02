"use strict";
/* ============================================================
   17 · BALÍK A+B — opakování, chybějící data, šablony týdne,
        varování rizikových cviků, grafy vývoje, kontrolní vyšetření
   ============================================================ */

/* ---------- A1 · opakované tréninky ---------- */
function cloneSessionTo(src, date) {
  const s = clone(src);
  ['attendance', 'rpe', 'feedback', 'updatedAt', 'updatedBy', 'id', 'tpl', 'self', 'selfT', 'selfBy', 'tplId'].forEach((k) => delete s[k]);
  s.date = date; s.status = 'planned'; s.createdBy = S.me.id; s.createdAt = Date.now();
  (s.items || []).forEach((i) => { i.id = uid(); delete i.actualMinutes; });
  (s.blocks || []).forEach((b) => { b.id = uid(); (b.exercises || []).forEach((e) => { e.id = uid(); (e.sets || []).forEach((x) => (x.id = uid())); }); });
  return s;
}
function RepeatBox({ id }) {
  const s = S.d.sessions[id];
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(() => (s && s.date ? [wdIdx(s.date)] : [1]));
  const [until, setUntil] = useState(addDays(today(), 56));
  if (!s) return null;
  const dates = () => { const out = []; let d = addDays(s.date || today(), 1); while (d <= until && out.length < 60) { if (days.includes(wdIdx(d))) out.push(d); d = addDays(d, 1); } return out; };
  const run = () => { const ds = dates(); const series = s.seriesId || uid(); if (!s.seriesId) patch('sessions', id, { seriesId: series }); quiet(() => ds.forEach((d) => put('sessions', uid(), { ...cloneSessionTo(s, d), seriesId: series }))); logEvent({ topic: 'training', cat: s.cat, title: `Opakovaný trénink · ${sessionTitle(s)}`, text: `${ds.length} jednotek do ${fmtShort(until)}`, link: 't-' + id }); toast(`Vytvořeno ${ds.length} opakování`); setOpen(false); };
  const series = s.seriesId ? sessionsList().filter((x) => x.seriesId === s.seriesId && x.id !== id && x.date > (s.date || '') && x.status !== 'done') : [];
  return html`<div class="menu-w">
    <${Btn} icon="cal" onClick=${() => setOpen(!open)}>Opakovat<//>
    ${open && html`<div class="menu menu-up rep">
      <div class="field-l">Opakovat ve dnech</div>
      <div class="chips">${DAYS.map((d, i) => html`<button type="button" class=${cls('chip chip-s', days.includes(i) && 'on')} onClick=${() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}>${d}</button>`)}</div>
      <${Field} label="Až do"><input type="date" class="inp" value=${until} onChange=${(e) => setUntil(e.target.value)} /><//>
      <div class="muted small">${dates().length} nových jednotek se stejným obsahem</div>
      <${Btn} kind="primary" disabled=${!dates().length || !days.length} onClick=${run}>Vytvořit opakování<//>
      ${series.length > 0 && html`<${ConfirmBtn} small confirm=${`Smazat ${series.length} budoucích?`} onConfirm=${() => { quiet(() => series.forEach((x) => del('sessions', x.id))); logEvent({ topic: 'training', cat: s.cat, title: `Smazána budoucí opakování · ${sessionTitle(s)}`, text: `${series.length} jednotek` }); toast('Budoucí opakování smazána'); setOpen(false); }}>Smazat budoucí opakování (${series.length})<//>`}
    </div>`}
  </div>`;
}

/* ---------- A4 · chybějící data na přehledu ---------- */
function DataGaps() {
  const ps = olderInScope();
  if (!ps.length) return null;
  const noBW = ps.filter((p) => !playerBW(p.id));
  const noMv = ps.filter((p) => !Object.keys((S.d.cards[p.id] || {}).movement || {}).length);
  const noGoal = ps.filter((p) => { const g = (S.d.cards[p.id] || {}).goalStatus || {}; return !g.joint || !g.reactive; });
  const items = [
    noBW.length && ['Tělesná hmotnost', noBW, 'Bez BW nejde relativní síla ani zátěž „× BW“.', () => { pref.set('montab', 'tests'); go('kondice-maxima'); }, 'Zapsat hromadně'],
    noMv.length && ['Pohybové vyšetření', noMv, 'Bez vyšetření je diagnostika a trénink na omezení obecný.', () => go('kondice-karty'), 'Otevřít karty'],
    canMed() && noGoal.length && ['Funkce kloubů / reaktivní síla', noGoal, 'Hodnocení pro fyzio diagnostiku.', () => { pref.set('fyztab', 'diag'); go('fyzio'); }, 'Zhodnotit'],
  ].filter(Boolean);
  if (!items.length) return null;
  return html`<div class="gapbar"><${Icon} n="alert" size=${16} /><b>Doplňte data:</b>
    ${items.map(([t, list, why, fn]) => html`<button type="button" class="gapchip" title=${why + ' Chybí: ' + list.map((p) => p.name).join(', ')} onClick=${fn}>${t} <span>chybí ${list.length}/${ps.length}</span></button>`)}
  </div>`;
}

/* ---------- B3 · šablony týdne ---------- */
const WEEK_TEMPLATES = {
  match: { label: 'Zápasový týden', desc: 'Zápas v sobotu: MD-4 síla, MD-3 florbal objem, MD-2 rychlost + taktika, MD-1 aktivace.', match: 5, days: [
    [-4, 'gym', 'MD-4 · Síla', 'Hlavní silový den, plný objem'], [-3, 'florbal', 'MD-3 · Objemový trénink', 'Velké hry, vyšší objem'], [-2, 'florbal', 'MD-2 · Rychlost a taktika', 'Krátké intenzivní úseky, standardky'],
    [-1, 'pohyb', 'MD-1 · Aktivace', 'Krátké, svižné, nízký objem'], [0, 'zapas', 'Zápas', ''], [1, 'regen', 'MD+1 · Regenerace', 'Mobilita, CARs, lehký pohyb']] },
  double: { label: 'Dva zápasy (So + Ne)', desc: 'Dvojkolo: méně zátěže, víc regenerace.', match: 5, days: [
    [-4, 'gym', 'MD-4 · Síla (zkrácená)', 'Nižší objem'], [-3, 'florbal', 'MD-3 · Florbal', ''], [-2, 'florbal', 'MD-2 · Taktika a rychlost', ''], [-1, 'pohyb', 'MD-1 · Aktivace', ''],
    [0, 'zapas', 'Zápas 1', ''], [1, 'zapas', 'Zápas 2', '']] },
  prep: { label: 'Přípravný týden', desc: 'Bez zápasu: 2× gym, 3× florbal, pohybovka.', match: null, days: [
    [0, 'gym', 'Síla · spodní polovina', ''], [1, 'florbal', 'Florbal · technika a hra', ''], [2, 'pohyb', 'Pohybovka · SAQ', ''], [3, 'gym', 'Síla · horní polovina + výbušnost', ''], [4, 'florbal', 'Florbal · herní trénink', '']] },
  regen: { label: 'Odlehčovací týden', desc: 'Snížení objemu o ~40 %, důraz na mobilitu a FRS.', match: null, days: [
    [0, 'regen', 'Mobilita · CARs a PAILs/RAILs', ''], [1, 'florbal', 'Florbal · lehká hra', ''], [3, 'gym', 'Síla · udržovací (−40 % objemu)', ''], [4, 'florbal', 'Florbal · technika', '']] },
};
function WeekTemplateBtn({ anchor }) {
  const [open, setOpen] = useState(false);
  const [tpl, setTpl] = useState('match');
  const [cat, setCat] = useState(defaultCat());
  const [ws, setWs] = useState(weekStart(anchor || today()));
  const [matchDay, setMatchDay] = useState(5);
  const [start, setStart] = useState('17:30');
  const T = WEEK_TEMPLATES[tpl];
  const plan = T.days.map(([off, type, title, focus]) => ({ date: addDays(ws, (T.match != null ? matchDay : 0) + off), type, title, focus }));
  const run = () => {
    logEvent({ topic: 'training', cat, title: `Šablona týdne · ${T.label}`, text: `${plan.length} jednotek od ${fmtShort(plan[0].date)}`, link: 'kalendar' });
    quiet(() => plan.forEach((x) => put('sessions', uid(), { type: x.type, cat, date: x.date, start: x.type === 'zapas' ? '' : start, duration: x.type === 'gym' ? 60 : x.type === 'zapas' ? 90 : 75, title: x.title, focus: x.focus, location: '', status: 'planned', published: true, playerIds: [], items: x.type === 'pohyb' ? POHYB_TEMPLATE.map((i) => ({ ...i, id: uid() })) : [], blocks: x.type === 'gym' ? GYM_TEMPLATE() : undefined, createdBy: S.me.id, createdAt: Date.now() })));
    toast(`Vloženo ${plan.length} jednotek`); setOpen(false);
  };
  return html`<${Btn} icon="layers" onClick=${() => setOpen(true)}>Šablona týdne<//>
    ${open && html`<${Modal} title="Šablona týdne" onClose=${() => setOpen(false)} footer=${html`<${Btn} onClick=${() => setOpen(false)}>Zrušit<//><${Btn} kind="primary" onClick=${run}>Vložit ${plan.length} jednotek<//>`}>
      <div class="tpls">${Object.entries(WEEK_TEMPLATES).map(([k, t]) => html`<button type="button" class=${cls('tpl', tpl === k && 'on')} onClick=${() => setTpl(k)}><b>${t.label}</b><span class="muted small">${t.desc}</span></button>`)}</div>
      <div class="form-grid">
        <${Field} label="Kategorie"><${CatSelect} value=${cat} onChange=${setCat} /><//>
        <${Field} label="Týden od (pondělí)"><input type="date" class="inp" value=${ws} onChange=${(e) => setWs(weekStart(e.target.value))} /><//>
        ${T.match != null && html`<${Field} label="Den zápasu"><${Sel} value=${String(matchDay)} onChange=${(v) => setMatchDay(Number(v))} options=${DAYS_LONG.map((d, i) => [String(i), d])} /><//>`}
        <${Field} label="Čas tréninků"><input type="time" class="inp" value=${start} onChange=${(e) => setStart(e.target.value)} /><//>
      </div>
      <div class="list">${plan.map((x) => html`<div class="list-row"><span class="tnum muted" style="min-width:70px">${DAYS[wdIdx(x.date)]} ${fmtShort(x.date)}</span><${TypeTag} type=${x.type} small /><b class="grow">${x.title}</b></div>`)}</div>
    <//>`}`;
}

/* ---------- B4 · varování rizikových cviků ---------- */
const EX_JOINTS = [
  [/squat|dřep|leg press|výpad|lunge|step|bulhar|belt|předkop|leg ext|nordic|ghr|glute.ham|zakop|leg curl/i, ['knee', 'hip']],
  [/deadlift|rack pull|good morning|swing|hip thrust|rdl|tah|reverse hyper|back ext|speed pull/i, ['hip', 'spine']],
  [/bench|press|tlak|dip|floor|board|jm press|kliky|push/i, ['shoulder', 'elbow', 'wrist']],
  [/pull|shyb|row|veslo|přítah|stahov|face pull|curl/i, ['shoulder', 'elbow']],
  [/jump|skok|pogo|bound|hop|depth|snap|plyo|sprint|letmá|5-10-5|změna směru|deceler|brzd/i, ['ankle', 'knee', 'hip']],
  [/calf|lýtk|výpon|tibialis|kotník/i, ['ankle']],
  [/carry|farmer|suitcase/i, ['spine', 'wrist']],
  [/hod|throw|medicinbal|rotač/i, ['spine', 'shoulder', 'thoracic']],
];
function exerciseJoints(ex) {
  const g = Object.values(S.d.gymex).find((x) => (x.name || '').toLowerCase() === (ex.name || '').toLowerCase());
  if (g && g.kind && ['cars', 'pails', 'liftoff', 'iso'].includes(g.kind)) return []; // terapeutické cviky nevarujeme
  const js = new Set(g && g.joint ? [g.joint] : []);
  for (const [re, j] of EX_JOINTS) if (re.test(ex.name || '')) j.forEach((x) => js.add(x));
  return [...js];
}
function sessionRisks(s) {
  const exs = (s.blocks || []).flatMap((b) => b.exercises || []);
  const out = [];
  const intense = (e) => /jump|skok|pogo|bound|hop|depth|snap|plyo|sprint|letmá|deceler|brzd/i.test(e.name || '') || (e.sets || []).some((x) => num(x.pct) >= 80);
  for (const p of sessionPlayers(s)) {
    const mat = maturity(p.id);
    const phvHits = mat && mat.risk ? exs.filter((e) => intense(e) && !(exMod(e, p.id) || {}).mode).map((e) => ({ exId: e.id, phv: true, ex: e.name, joint: mat.status === 'circa' ? 'období kolem PHV' : 'rychlý růst', tone: 'warn', why: mat.fast ? fmtNum(mat.gv.cmYr, 1) + ' cm/rok' : 'offset ' + fmtNum(mat.mo, 1) })) : [];
    if (isYoung(p.cat)) { if (phvHits.length) out.push({ p, av: availability(p.id), hits: phvHits, painAreas: [] }); continue; }
    const av = availability(p.id);
    const mv = (S.d.cards[p.id] || {}).movement || {};
    const pj = {}; JOINTS.forEach((j) => { const st = jointStatus(mv, j); if (st.status === 'pain' || st.status === 'limited') pj[j.id] = st.status; }); activeInjuries(p.id).forEach((m) => (AREA_JOINT[m.area] || []).forEach((jid) => (pj[jid] = 'pain')));
    const w = wellnessFor(p.id, s.date || today()) || latestWellness(p.id, 1);
    const painAreas = (w && w.pain && w.pain.areas) || [];
    const hits = [];
    hits.push(...phvHits);
    for (const e of exs) {
      if ((exMod(e, p.id) || {}).mode === 'skip') continue;
      for (const jid of exerciseJoints(exMod(e, p.id) && exMod(e, p.id).mode === 'swap' ? { name: exMod(e, p.id).name } : e)) if (pj[jid]) hits.push({ exId: e.id, ex: e.name, joint: JOINTS.find((j) => j.id === jid).label, tone: pj[jid] === 'pain' ? 'bad' : 'warn', why: pj[jid] === 'pain' ? 'bolest ve vyšetření' : 'omezený rozsah' });
    }
    const uniq = []; const seen = new Set(); hits.forEach((h) => { const k = h.ex + h.joint; if (!seen.has(k)) { seen.add(k); uniq.push(h); } });
    if (av !== 'ok' || uniq.length || painAreas.length) out.push({ p, av, hits: uniq, painAreas });
  }
  return out;
}
function RiskWarnings({ s }) {
  const [open, setOpen] = useState(false);
  if (!canMed() && !(s.blocks || []).length) return null;
  const risks = sessionRisks(s);
  if (!risks.length) return null;
  const bad = risks.filter((r) => r.av === 'out' || r.hits.some((h) => h.tone === 'bad')).length;
  const skipFor = (pid, exId) => {
    const blocks = clone(S.d.sessions[s.id].blocks || []);
    blocks.forEach((b) => (b.exercises || []).forEach((e) => { if (e.id === exId) e.mods = { ...(e.mods || {}), [pid]: { mode: 'skip', note: 'Vynecháno kvůli omezení' } }; }));
    patch('sessions', s.id, { blocks }); toast('Cvik pro hráče vynechán — náhradu nastavíte u cviku v Úpravách pro hráče');
  };
  return html`<div class=${cls('alert', bad ? 'alert-bad' : 'alert-warn', 'risk')}>
    <${Icon} n="alert" />
    <div class="grow"><button type="button" class="risk-h" onClick=${() => setOpen(!open)} aria-expanded=${open}><b>Pozor u ${risks.length} ${risks.length === 1 ? 'hráče' : 'hráčů'}</b> — omezení, bolest nebo dostupnost vs. cviky v tréninku <span class="small">${open ? 'skrýt' : 'zobrazit'}</span></button>
      ${open && html`<ul class="risk-l">${risks.map((r) => html`<li><b>${r.p.name}</b>
        ${r.av !== 'ok' && html` <${Pill} tone=${AVAIL[r.av].tone}>${AVAIL[r.av].label}${(S.d.players[r.p.id].avail || {}).note ? ' · ' + S.d.players[r.p.id].avail.note : ''}<//>`}
        ${r.painAreas.length > 0 && html` <${Pill} tone="warn">hlásí bolest: ${r.painAreas.join(', ')}<//>`}
        ${r.hits.filter((h) => canMed() || h.phv).length > 0 && html`<div class="small">${r.hits.filter((h) => canMed() || h.phv).map((h) => html`<span class=${'risk-x tone-' + h.tone}>${h.ex} → ${h.joint.toLowerCase()} (${h.why})${s.id && h.exId && html` <button type="button" class="link small" onClick=${() => skipFor(r.p.id, h.exId)}>vynechat</button>`}</span>`)}</div>`}
      </li>`)}</ul><p class="small">Zvažte náhradu cviku, menší rozsah nebo individuální variantu. ${canMed() ? html`<button type="button" class="link" onClick=${() => { pref.set('fyztab', 'diag'); go('fyzio'); }}>Otevřít diagnostiku</button>` : ''}</p>`}
    </div>
  </div>`;
}

/* ---------- B1 · grafy vývoje (1RM, relativní síla, BW) ---------- */
function LineChart({ series, unit, height = 150 }) {
  const all = series.flatMap((s) => s.pts);
  if (all.length < 1) return html`<p class="muted small">Zatím jen málo dat. Graf se ukáže po dvou a více měřeních.</p>`;
  const dates = [...new Set(all.map((p) => p.date))].sort();
  const t0 = fromISO(dates[0]).getTime(), t1 = Math.max(fromISO(dates[dates.length - 1]).getTime(), t0 + 864e5);
  const vs = all.map((p) => p.v); let lo = Math.min(...vs), hi = Math.max(...vs); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
  const W = 600, H = height, L = 44, B = 22, T = 10, Rr = 10;
  const x = (d) => L + ((fromISO(d).getTime() - t0) / (t1 - t0)) * (W - L - Rr);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15];
  return html`<div class="lc"><svg viewBox=${`0 0 ${W} ${H}`} class="lc-svg" role="img" aria-label="Graf vývoje">
    ${ticks.map((t) => html`<g><line x1=${L} x2=${W - Rr} y1=${y(t)} y2=${y(t)} class="lc-grid" /><text x=${L - 6} y=${y(t) + 4} class="lc-t" text-anchor="end">${fmtNum(t, unit === '×' ? 2 : 0)}</text></g>`)}
    ${(() => { const step = Math.max(1, Math.ceil(dates.length / 8)); return dates.filter((d, i) => i % step === 0 || i === dates.length - 1).map((d, i, arr) => html`<g><line x1=${x(d)} x2=${x(d)} y1=${T} y2=${H - B} class="lc-grid" /><text x=${x(d)} y=${H - 4} class="lc-t" text-anchor=${arr.length === 1 ? 'start' : i === 0 ? 'start' : i === arr.length - 1 ? 'end' : 'middle'}>${fmtShort(d)}</text></g>`); })()}
    ${series.map((s, si) => { const pts = s.pts.slice().sort(byKey('date')); const lab = series.length === 1 && pts.length <= 12; return html`<g class=${'lc-s lc-s' + (si % 4)}>
      ${pts.length > 1 && html`<path d=${pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.v).toFixed(1)}`).join('')} class="lc-l" />`}
      ${pts.map((p, i) => html`<g><circle cx=${x(p.date)} cy=${y(p.v)} r=${i === pts.length - 1 ? 4.5 : 3} class="lc-d"><title>${s.name}: ${fmtNum(p.v, 2)} ${unit} · ${fmtShort(p.date)}</title></circle>${lab && html`<text x=${x(p.date)} y=${y(p.v) - 8} class="lc-t" text-anchor="middle">${fmtNum(p.v, unit === '×' ? 2 : 1)}</text>`}</g>`)}
    </g>`; })}
  </svg>${series.length > 1 && html`<div class="lc-leg">${series.map((s, si) => html`<span class=${'lc-k lc-s' + (si % 4)}><i></i>${s.name}</span>`)}</div>`}</div>`;
}
function ProgressCharts({ pid }) {
  const es = ((S.d.tests[pid] || {}).entries || []).filter((e) => e.date);
  const bwPts = es.map((e) => ({ date: e.date, v: e.testId === 'bw' ? num(e.value) : num(e.bodyWeightKg) })).filter((p) => p.v);
  const lifts = [...new Set(es.filter((e) => e.mode === 'strength').map((e) => e.exercise))];
  const rmSeries = lifts.map((l) => ({ name: l, pts: es.filter((e) => e.mode === 'strength' && e.exercise === l).map((e) => ({ date: e.date, v: num(e.oneRmKg) || e1rm(e.loadKg, e.reps || 1) })).filter((p) => p.v) }));
  // odhady z gymu
  for (const r of Object.values(S.d.results)) {
    if (r.pid !== pid || !r.log || !r.date) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e of b.exercises || []) {
      const best = (r.log[e.id] || []).filter((x) => x.done).map((x) => e1rmLog(x)).filter(Boolean).sort((a, b2) => b2 - a)[0];
      if (!best) continue;
      let ser = rmSeries.find((x) => x.name.toLowerCase() === (e.name || '').toLowerCase());
      if (!ser) { ser = { name: e.name, pts: [] }; rmSeries.push(ser); }
      ser.pts.push({ date: r.date, v: best });
    }
  }
  // jeden bod na den a cvik (nejlepší hodnota)
  rmSeries.forEach((s) => { const m = {}; s.pts.forEach((p) => { if (!m[p.date] || p.v > m[p.date].v) m[p.date] = p; }); s.pts = Object.values(m).sort(byKey('date')); });
  const bw = playerBW(pid);
  const relSeries = rmSeries.map((s) => ({ name: s.name, pts: s.pts.map((p) => { const b = bwPts.filter((x) => x.date <= p.date).sort(byKey('date')).pop(); const w = (b && b.v) || bw; return w ? { date: p.date, v: p.v / w } : null; }).filter(Boolean) })).filter((s) => s.pts.length);
  const [mode, setMode] = useState('rm');
  const avail = rmSeries.filter((s) => s.pts.length).sort((a, b) => b.pts.length - a.pts.length);
  const [lift, setLift] = useState(null);
  const cur = avail.find((s) => s.name === lift) || avail[0];
  const curRel = cur && relSeries.find((s) => s.name === cur.name);
  const hist = mode === 'rel' ? (curRel ? curRel.pts : []) : cur ? cur.pts : [];
  const histTests = cur ? es.filter((e) => e.mode === 'strength' && e.exercise === cur.name).sort(byKey('date')) : [];
  return html`<${Card} title="Vývoj v čase" eyebrow="Testy + odhady z odevzdaných gym tréninků" actions=${html`<${Seg} small value=${mode} onChange=${setMode} options=${[['rm', '1RM kg'], ['rel', '× BW'], ['bw', 'Hmotnost']]} />`}>
    ${mode !== 'bw' && avail.length > 1 && html`<div class="chips">${avail.map((s) => html`<button type="button" class=${cls('chip', 'chip-s', cur && cur.name === s.name && 'on')} onClick=${() => setLift(s.name)}>${s.name}<span class="chip-n">${s.pts.length}</span></button>`)}</div>`}
    ${mode === 'rm' && html`<${LineChart} series=${cur ? [cur] : []} unit="kg" />`}
    ${mode === 'rel' && html`<${LineChart} series=${curRel ? [curRel] : []} unit="×" />`}
    ${mode === 'bw' && html`<${LineChart} series=${[{ name: 'BW', pts: bwPts }]} unit="kg" />`}
    ${mode !== 'bw' && hist.length > 0 && html`<div class="tbl-w"><table class="tbl tbl-s"><thead><tr><th>Datum</th><th>${mode === 'rel' ? '× BW' : '≈1RM kg'}</th><th>Série</th><th>Změna</th></tr></thead><tbody>
      ${hist.slice().reverse().map((p, i, arr) => { const prev = arr[i + 1]; const d = prev ? p.v - prev.v : null; const t = histTests.find((e) => e.date === p.date); return html`<tr><td class="tnum">${fmtShort(p.date)}</td><td class="tnum"><b>${fmtNum(p.v, mode === 'rel' ? 2 : 1)}</b></td><td class="tnum muted">${t ? `${fmtNum(num(t.loadKg), 1)} kg × ${t.reps || 1}` : 'z gymu'}</td><td class=${'tnum ' + (d == null ? '' : d > 0 ? 'tone-ok' : d < 0 ? 'tone-bad' : 'tone-mute')}>${d == null ? '—' : (d > 0 ? '+' : '') + fmtNum(d, mode === 'rel' ? 2 : 1)}</td></tr>`; })}
    </tbody></table></div>`}
  <//>`;
}

/* ---------- B2 · kontrolní vyšetření (před / po) ---------- */
const RANGE_RANK = { 'Špatná': 1, 'Horší': 2, 'Ok': 3, 'Dobrý': 4, 'Super': 5 };
function mvScore(m) { if (!m) return null; let v = RANGE_RANK[m.range] ?? null; if (v == null) return null; if ((m.sensations || []).includes('Bolest')) v -= 1.5; if ((m.sensations || []).some((x) => x === 'Blok' || x === 'Pinch')) v -= 0.5; return v; }
function Reassessment({ pid }) {
  const c = S.d.cards[pid] || {};
  const hist = (c.history || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const [cmp, setCmp] = useState(hist[0] ? hist[0].date : '');
  const base = hist.find((h) => h.date === cmp);
  const snapshot = () => {
    const h = [...(c.history || []).filter((x) => x.date !== today()), { date: today(), movement: clone(c.movement || {}), goalStatus: clone(c.goalStatus || {}) }].slice(-12);
    S.d.cards[pid] ? patch('cards', pid, { history: h }) : put('cards', pid, { pid, movement: {}, history: h });
    toast('Vyšetření uloženo k datu ' + fmtShort(today()));
  };
  const diffs = base ? ALL_MOVE_KEYS.map((k) => ({ k, a: mvScore(base.movement[k]), b: mvScore((c.movement || {})[k]), ma: base.movement[k], mb: (c.movement || {})[k] })).filter((d) => d.a != null && d.b != null && Math.abs(d.b - d.a) >= 0.5) : [];
  const better = diffs.filter((d) => d.b > d.a), worse = diffs.filter((d) => d.b < d.a);
  const fmt = (m) => (m ? [m.range, ...(m.sensations || []).filter((x) => x !== 'Bez projevů')].filter(Boolean).join(' · ') : '—');
  return html`<${Card} title="Kontrolní vyšetření" eyebrow="Uložte stav před programem a po něm porovnejte" actions=${html`<${Btn} small icon="check" onClick=${snapshot}>Uložit dnešní stav<//>`}>
    ${!hist.length ? html`<p class="muted small">Zatím žádný uložený stav. Klikněte na „Uložit dnešní stav“ před začátkem programu na omezení, po 4 týdnech vyšetřete znovu a uvidíte rozdíl.</p>` : html`
      <div class="row gap-s wrap"><span class="muted small">Porovnat současný stav s vyšetřením z</span><${Sel} value=${cmp} onChange=${setCmp} options=${hist.map((h) => [h.date, fmtDate(h.date)])} ariaLabel="Datum vyšetření" /></div>
      ${base && (diffs.length ? html`<div class="grid2">
        <div class="sw sw-ok"><div class="sw-h"><span class="sw-ic">+</span><b>Zlepšení (${better.length})</b></div><ul class="sw-l">${better.map((d) => html`<li><span class="grow">${moveLabel(d.k)}</span><span class="small muted">${fmt(d.ma)} → <b>${fmt(d.mb)}</b></span></li>`)}${!better.length && html`<li class="muted">Žádné</li>`}</ul></div>
        <div class="sw sw-bad"><div class="sw-h"><span class="sw-ic">−</span><b>Zhoršení (${worse.length})</b></div><ul class="sw-l">${worse.map((d) => html`<li><span class="grow">${moveLabel(d.k)}</span><span class="small muted">${fmt(d.ma)} → <b>${fmt(d.mb)}</b></span></li>`)}${!worse.length && html`<li class="muted">Žádné</li>`}</ul></div>
      </div>` : html`<p class="muted small">Od ${fmtDate(cmp)} beze změny v hodnocených pohybech.</p>`)}`}
  <//>`;
}
