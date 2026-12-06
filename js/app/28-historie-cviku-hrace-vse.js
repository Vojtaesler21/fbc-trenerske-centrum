"use strict";
/* ============================================================
   28 · HISTORIE CVIKŮ HRÁČE — vše, co kdy odcvičil (gym + testy)
   ============================================================ */
function exerciseHistory(pid) {
  const map = {};
  const add = (name, row) => { const n = (name || '').trim(); if (!n) return; const k = n.toLowerCase(); (map[k] = map[k] || { name: n, rows: [] }).rows.push(row); };
  for (const r of Object.values(S.d.results)) {
    if (r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const sets = (r.log[e0.id] || []).filter((x) => x && (x.done || num(x.kg) || num(x.reps)) && (num(x.kg) != null || num(x.reps) != null));
      if (!sets.length) continue;
      const e = effectiveEx(e0, pid) || e0;
      const rm = Math.max(0, ...sets.map((x) => e1rmLog(x) || 0)) || null;
      const kg = Math.max(0, ...sets.map((x) => num(x.kg) || 0)) || null;
      const reps = Math.max(0, ...sets.map((x) => num(x.reps) || 0)) || null;
      const vol = sets.reduce((a, x) => a + (num(x.kg) || 0) * (num(x.reps) || 0), 0);
      add(e.name, { date: r.date || s.date, src: 'gym', sid: r.sessionId, title: sessionTitle(s), sets: sets.map((x) => ({ kg: num(x.kg), reps: num(x.reps) })), rm, kg, reps, vol });
    }
  }
  for (const t of testEntries(pid)) {
    if (t.mode !== 'strength' || !t.exercise) continue;
    const rm = num(t.oneRmKg) || e1rm(t.loadKg, t.reps || 1);
    add(t.exercise, { date: t.date, src: 'test', title: 'Test', sets: [{ kg: num(t.loadKg), reps: num(t.reps) || 1 }], rm, kg: num(t.loadKg), reps: num(t.reps) || 1, vol: (num(t.loadKg) || 0) * (num(t.reps) || 1) });
  }
  return Object.values(map).map((x) => ({ ...x, rows: x.rows.filter((r) => r.date).sort((a, b) => (b.date || '').localeCompare(a.date || '')) })).filter((x) => x.rows.length);
}
const HIST_RANGES = [['1', 'Měsíc'], ['3', '3 měsíce'], ['6', '6 měsíců'], ['season', 'Sezóna'], ['all', 'Celá doba']];
function histFrom(r) { if (r === 'all') return ''; if (r === 'season') return seasonStart(); return addDays(today(), -Math.round(num(r) * 30.4)); }
function ExerciseHistory({ pid }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const all = useMemo(() => exerciseHistory(pid), [pid, Object.keys(S.d.results).length, ((S.d.tests[pid] || {}).entries || []).length]);
  const [bodyF, setBodyF] = useState('');
  const list = all.filter((x) => !bodyF || exBody({ name: x.name }) === bodyF).filter((x) => !q || normTxt(x.name).includes(normTxt(q))).sort((a, b) => (b.rows[0].date || '').localeCompare(a.rows[0].date || ''));
  const cur = open && all.find((x) => x.name.toLowerCase() === open);
  if (cur) return html`<${ExerciseDetail} pid=${pid} ex=${cur} onBack=${() => setOpen(null)} />`;
  return html`<div class="stack">
    <${BodyChips} value=${bodyF} onChange=${setBodyF} counts=${all.reduce((a, x) => { const b = exBody({ name: x.name }); a[b] = (a[b] || 0) + 1; return a; }, {})} />
    <div class="row gap-s wrap"><input class="inp grow" placeholder="Hledat cvik (bench, deadlift…)" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat cvik" /><span class="muted small">${all.length} cviků · ${all.reduce((a, x) => a + x.rows.length, 0)} záznamů</span></div>
    <div class="list">${list.map((x) => { const best = Math.max(0, ...x.rows.map((r) => r.rm || 0)); const bestKg = Math.max(0, ...x.rows.map((r) => r.kg || 0)); return html`<button type="button" class="list-i list-row" onClick=${() => setOpen(x.name.toLowerCase())}>
      <${Icon} n="dumbbell" /><span class="grow"><b>${x.name}</b><span class="muted small"> · ${x.rows.length}× · naposledy ${fmtShort(x.rows[0].date)}</span></span>
      <span class="tnum small">${best ? html`≈1RM <b>${fmtNum(best, 1)}</b> kg` : bestKg ? html`max <b>${fmtNum(bestKg, 1)}</b> kg` : html`max <b>${Math.max(0, ...x.rows.map((r) => r.reps || 0))}</b> op.`}</span><${Icon} n="chevR" /></button>`; })}</div>
    ${!list.length && html`<${Empty} icon="dumbbell" title=${all.length ? 'Nic nenalezeno' : 'Zatím žádné zapsané cviky'}>Cviky se objeví, jakmile hráč zapíše váhy v gymu nebo test.<//>`}
  </div>`;
}
function ExerciseDetail({ pid, ex, onBack }) {
  const [range, setRange] = useState(pref.get('hist-range', 'all'));
  const from = histFrom(range);
  const rows = ex.rows.filter((r) => !from || r.date >= from);
  const hasRm = ex.rows.some((r) => r.rm), hasKg = ex.rows.some((r) => r.kg);
  const metric = hasRm ? 'rm' : hasKg ? 'kg' : 'reps';
  const unit = metric === 'reps' ? 'op.' : 'kg';
  const byDay = {}; rows.forEach((r) => { const v = r[metric]; if (v && (!byDay[r.date] || v > byDay[r.date])) byDay[r.date] = v; });
  const pts = Object.entries(byDay).map(([date, v]) => ({ date, v }));
  const vals = pts.map((p) => p.v);
  const first = pts.slice().sort(byKey('date'))[0], last = pts.slice().sort(byKey('date')).pop();
  const best = vals.length ? Math.max(...vals) : null;
  const allBest = Math.max(0, ...ex.rows.map((r) => r[metric] || 0));
  return html`<div class="stack">
    <div class="crumbs"><button type="button" class="link" onClick=${onBack}><${Icon} n="chevL" size=${14} /> Všechny cviky</button></div>
    <div class="row between wrap gap-s"><h2 class="card-t" style="font-size:26px">${ex.name}</h2><${Seg} small value=${range} onChange=${(v) => { setRange(v); pref.set('hist-range', v); }} options=${HIST_RANGES} /></div>
    <div class="stats">
      <${Stat} label=${metric === 'rm' ? 'Nejlepší ≈1RM' : metric === 'kg' ? 'Nejvyšší váha' : 'Nejvíc opakování'} value=${best ? fmtNum(best, 1) + ' ' + unit : '—'} sub=${allBest && best !== allBest ? `celkově ${fmtNum(allBest, 1)} ${unit}` : 'osobní maximum'} />
      <${Stat} label="Změna v období" value=${first && last && first !== last ? (last.v - first.v > 0 ? '+' : '') + fmtNum(last.v - first.v, 1) + ' ' + unit : '—'} tone=${first && last && first !== last ? (last.v >= first.v ? 'ok' : 'bad') : null} sub=${first ? `${fmtShort(first.date)} → ${fmtShort(last.date)}` : ''} />
      <${Stat} label="Záznamů" value=${rows.length} sub=${`z celkem ${ex.rows.length}`} />
    </div>
    <${Card} title="Progres" eyebrow=${metric === 'rm' ? 'Nejlepší odhad 1RM za den (Epley)' : metric === 'kg' ? 'Nejvyšší váha za den' : 'Nejvíc opakování za den'}>
      <${LineChart} series=${[{ name: ex.name, pts }]} unit=${unit} />
    <//>
    <${Card} title="Všechny záznamy" pad=${false}>
      <div class="tbl-w tbl-w-flat"><table class="tbl tbl-s"><thead><tr><th>Datum</th><th>Trénink</th><th>Série</th><th>${metric === 'reps' ? 'Max op.' : 'Max kg'}</th><th>≈1RM</th><th>Objem</th></tr></thead><tbody>
        ${rows.map((r) => html`<tr><td class="tnum">${fmtDate(r.date, { year: true })}</td><td>${r.sid ? html`<button type="button" class="link" onClick=${() => go('t-' + r.sid)}>${r.title}</button>` : html`<${Pill} tone="info">test<//>`}</td>
          <td class="small">${r.sets.map((x) => (x.kg != null ? fmtNum(x.kg, 1) + '×' : '') + (x.reps ?? '–')).join(' · ')}</td>
          <td class="tnum">${metric === 'reps' ? r.reps || '—' : r.kg ? fmtNum(r.kg, 1) : '—'}</td><td class="tnum">${r.rm ? html`<b>${fmtNum(r.rm, 1)}</b>` : '—'}${r.rm && r.rm === allBest && metric === 'rm' ? html` <${Pill} tone="ok">PR<//>` : ''}</td><td class="tnum muted">${r.vol ? fmtNum(r.vol, 0) : '—'}</td></tr>`)}
      </tbody></table></div>
      ${!rows.length && html`<p class="muted" style="padding:12px 16px">V tomto období žádný záznam. Zkuste delší období.</p>`}
    <//>
  </div>`;
}
