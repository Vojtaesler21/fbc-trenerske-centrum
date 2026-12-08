/* 59 · PDF: vývoj metrik hráče po týdnech za sezónu + přehled tréninků za období */
const PDF_PERIODS = [['7', 'Týden'], ['30', 'Měsíc'], ['91', '3 měsíce'], ['season', 'Sezóna']];
const periodFrom = (per) => (per === 'season' ? seasonStart() : addDays(today(), 1 - Number(per)));
const avgOf = (v) => { v = v.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

function SeasonReport({ pid }) {
  const ws0 = weekStart(seasonStart()), rows = [];
  for (let w = weekStart(today()); w >= ws0; w = addDays(w, -7)) {
    const we = addDays(w, 6), v = weekVol(pid, w);
    const ss = sessionsList(true).filter((s) => s.date >= w && s.date <= we && (S.d.results[`${s.id}_${pid}`] || {}).status === 'done').length;
    const rpe = avgOf(sessionsList(true).filter((s) => s.date >= w && s.date <= we && s.rpe && s.rpe[pid]).map((s) => num(s.rpe[pid].rpe)));
    rows.push({ w, ss, ...v, well: avgOf([0, 1, 2, 3, 4, 5, 6].map((i) => wellScore(wellnessFor(pid, addDays(w, i))))), rpe, acwr: loadSummary(pid, we > today() ? today() : we).acwr });
  }
  const f = (v, d) => (v == null ? '—' : fmtNum(v, d));
  const lo = relStrength(pid, 'lower'), up = relStrength(pid, 'upper');
  return html`<${PdfHead} title=${'Vývoj za sezónu · ' + playerName(pid)} sub=${`Od ${fmtDate(seasonStart(), { year: true })} po týdnech`} />
    <${PSec} title="Síla teď"><p>Spodní ×BW: <b>${f(lo.rel, 2)}</b> · Horní ×BW: <b>${f(up.rel, 2)}</b></p><//>
    <${PSec} title="Týdny"><table class="pdf-t"><thead><tr><th>Týden</th><th>Odcvičeno</th><th>Série</th><th>Objem t</th><th>Wellness</th><th>RPE</th><th>ACWR</th></tr></thead>
      <tbody>${rows.map((r) => html`<tr><td>${fmtShort(r.w)}</td><td>${r.ss}</td><td>${r.sets}</td><td>${f(r.kg / 1000, 1)}</td><td>${f(r.well, 1)}</td><td>${f(r.rpe, 1)}</td><td>${f(r.acwr, 2)}</td></tr>`)}</tbody></table><//>`;
}

function TrainingsReport({ pid, per }) {
  const from = periodFrom(per), t = today();
  const list = sessionsList(true).filter((s) => s.date >= from && s.date <= t && (sessionPlayers(s).some((p) => p.id === pid))).sort((a, b) => a.date.localeCompare(b.date));
  const ex = (s) => { const r = S.d.results[`${s.id}_${pid}`]; if (!r || !r.log) return ''; return s.blocks ? s.blocks.flatMap((b) => b.exercises || []).map((e) => { const d = (r.log[e.id] || []).filter((x) => x && x.done); if (!d.length) return null; const b = d.reduce((m, x) => ((num(x.kg) || 0) > (num(m.kg) || 0) ? x : m), d[0]); return `${e.name} ${d.length}× (${b.kg ? b.kg + ' kg × ' : ''}${b.reps || '?'})`; }).filter(Boolean).join(', ') : ''; };
  return html`<${PdfHead} title=${'Tréninky · ' + playerName(pid)} sub=${`${fmtDate(from, { year: true })} – ${fmtDate(t, { year: true })} · ${list.length} tréninků`} />
    <${PSec} title="Přehled"><table class="pdf-t"><thead><tr><th>Datum</th><th>Trénink</th><th>Stav</th><th>RPE</th><th>Cviky</th></tr></thead>
      <tbody>${list.map((s) => { const r = S.d.results[`${s.id}_${pid}`] || {}, rp = (s.rpe && s.rpe[pid]) || {}; return html`<tr><td>${fmtShort(s.date)}</td><td>${sessionTitle(s)}</td><td>${r.status === 'done' ? 'odcvičeno' : (s.attendance || {})[pid] === 'present' ? 'přítomen' : '—'}</td><td>${rp.rpe ?? '—'}</td><td class="small">${ex(s)}</td></tr>`; })}</tbody></table><//>`;
}
