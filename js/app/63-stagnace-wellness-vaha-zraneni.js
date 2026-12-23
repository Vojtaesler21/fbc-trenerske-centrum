/* 63 · Stagnace síly, vývoj wellness metrik, hmotnost v čase, týmová heat mapa, přehled zranění, zátěžová progrese po zranění */

/* ---------- stagnace: hlavní cvik (lower/upper) se 14 dní nezlepšil, i když hráč zvedal ---------- */
function stagnation(pid) {
  const cut = addDays(today(), -14), out = [];
  for (const [body, l] of [['lower', 'Lower body'], ['upper', 'Upper body']]) {
    const ev = meEvents(pid).filter((x) => x.body === body && x.date && x.date > addDays(today(), -120));
    const recent = ev.filter((x) => x.date >= cut), before = ev.filter((x) => x.date < cut);
    if (recent.length < 2 || !before.length) continue; // málo dat: nic netvrdíme
    if (Math.max(...recent.map((x) => x.rm)) <= Math.max(...before.map((x) => x.rm))) out.push(l);
  }
  return out;
}
function StagnationCard({ pid }) {
  const portal = S.mode === 'portal';
  const rows = (pid ? [S.d.players[pid] || { id: pid }] : playersInScope()).map((p) => ({ p, s: stagnation(p.id) })).filter((x) => x.s.length);
  if (!rows.length) return null;
  return html`<${Card} fold=${!pid && !portal} title=${portal ? 'Síla stojí' : 'Bez zlepšení 2 týdny'} eyebrow=${portal ? 'Poslední 2 týdny bez nového maxima' : rows.length + ' hráčů'}>
    ${portal ? html`<p class="small">${rows[0].s.join(' a ')}: 2 týdny bez zlepšení. Zkus změnit cvik, opakování nebo se poraď s trenérem – a hlídej spánek.</p>`
      : html`<div class="adj-l">${rows.map((x) => html`<button type="button" class="adj-i link-row" onClick=${() => go('h-' + x.p.id)}><b class="grow">${x.p.name}</b><span class="muted small">${x.s.join(', ')}</span></button>`)}</div>`}
  <//>`;
}

/* ---------- vývoj wellness: každá metrika zvlášť, 12 týdnů po týdenních průměrech ---------- */
function WellTrendCard({ pid }) {
  const ws = weekStart(today());
  const wk = [...Array(12)].map((_, i) => addDays(ws, (i - 11) * 7));
  const avg = (w, q) => avgOf([0, 1, 2, 3, 4, 5, 6].map((d) => { const e = wellnessFor(pid, addDays(w, d)); return e ? num(e[q]) : null; }));
  const rows = WELLNESS_Q.map((q) => ({ q, v: wk.map((w) => avg(w, q.id)) }));
  if (!rows.some((r) => r.v.some((x) => x != null))) return null;
  return html`<${Card} title="Vývoj wellness" eyebrow="12 týdnů · týdenní průměry">
    <div class="wt">${rows.map(({ q, v }) => { const r = v.filter((x) => x != null), last = r[r.length - 1], first = r[0], d = r.length > 1 ? last - first : 0;
      return html`<div class="wt-r"><span class="wt-l">${q.label}</span><${Spark} values=${v} w=${140} hgt=${28} max=${5} /><b class="tnum">${last == null ? '—' : fmtNum(last, 1)}</b><span class=${cls('small tnum', d > 0.2 && 'tone-ok', d < -0.2 && 'tone-bad')}>${d > 0.2 ? '↑' : d < -0.2 ? '↓' : '→'}</span></div>`; })}</div>
  <//>`;
}

/* ---------- hmotnost: zápisy hráče (px.in.bw) + upozornění na rychlý úbytek ---------- */
const bwHist = (pid) => { const px = S.mode === 'portal' ? S.d.px[S.me.id] : S.d.px[pxOf(pid)]; return Object.entries(((px || {}).in || {}).bw || {}).filter(([, v]) => num(v)).map(([d, v]) => ({ d, v: num(v) })).sort((a, b) => a.d.localeCompare(b.d)); };
function bwDrop(pid) {
  const h = bwHist(pid); if (h.length < 2) return null;
  const last = h[h.length - 1], prev = h.filter((x) => x.d >= addDays(last.d, -21) && x.d < last.d);
  if (!prev.length) return null;
  const mx = Math.max(...prev.map((x) => x.v)), pct = (1 - last.v / mx) * 100;
  return pct >= 3 ? { pct, from: mx, to: last.v } : null; // ≥ 3 % za 3 týdny
}
function WeightCard({ pid }) {
  const h = bwHist(pid); if (h.length < 2) return null;
  const dr = bwDrop(pid);
  return html`<${Card} title="Hmotnost" eyebrow=${`${fmtNum(h[h.length - 1].v, 1)} kg · ${h.length} zápisů`}>
    ${dr && html`<div class="alert alert-warn"><${Icon} n="alert" /><div>Úbytek ${fmtNum(dr.pct, 1)} % za 3 týdny (${fmtNum(dr.from, 1)} → ${fmtNum(dr.to, 1)} kg)</div></div>`}
    <div class="rdy-ch"><${Spark} values=${h.slice(-30).map((x) => x.v)} w=${320} hgt=${60} dots /></div>
    <div class="row between muted small"><span>${fmtShort(h[Math.max(0, h.length - 30)].d)}</span><span>${fmtShort(h[h.length - 1].d)}</span></div>
  <//>`;
}
function WeightAlerts() {
  const rows = playersInScope().map((p) => ({ p, dr: bwDrop(p.id) })).filter((x) => x.dr);
  if (!rows.length) return null;
  return html`<${Card} title="Rychlý úbytek hmotnosti" eyebrow="≥ 3 % za 3 týdny">
    <div class="adj-l">${rows.map((x) => html`<button type="button" class="adj-i link-row" onClick=${() => go('h-' + x.p.id)}><b class="grow">${x.p.name}</b><span class="tone-bad small">−${fmtNum(x.dr.pct, 1)} %</span></button>`)}</div>
  <//>`;
}

/* ---------- týmová heat mapa: připravenost za 7 dní (hráči × dny) ---------- */
function TeamHeat({ ps }) {
  const days = [...Array(7)].map((_, i) => addDays(today(), i - 6));
  const tone = (s) => (s == null ? 'na' : s >= 4 ? 'ok' : s >= 3 ? 'mid' : s >= 2 ? 'warn' : 'bad');
  return html`<${Card} title="Heat mapa připravenosti" eyebrow="Posledních 7 dní · wellness skóre">
    <div class="hm-w"><table class="hm"><thead><tr><th></th>${days.map((d) => html`<th>${fmtShort(d)}</th>`)}</tr></thead>
      <tbody>${ps.map((p) => html`<tr><td class="hm-n"><button type="button" class="link" onClick=${() => go('h-' + p.id)}>${shortName(p.name)}</button></td>${days.map((d) => { const s = wellScore(wellnessFor(p.id, d)); return html`<td class=${'hm-c hm-' + tone(s)} title=${s == null ? 'nevyplněno' : fmtNum(s, 1)}>${s == null ? '' : fmtNum(s, 1)}</td>`; })}</tr>`)}</tbody></table></div>
  <//>`;
}

/* ---------- přehled zranění: dny mimo / omezeně / plně ze záznamu fází (stageLog) ---------- */
function caseSpans(m) {
  const log = [{ stage: 1, date: m.date }, ...(m.stageLog || [])].filter((x) => x.date).sort((a, b) => a.date.localeCompare(b.date));
  const end = m.status === 'closed' ? m.closedAt || today() : today(), o = { out: 0, limited: 0 };
  log.forEach((x, i) => { const to = i + 1 < log.length ? log[i + 1].date : end; const a = stageAvail(x.stage || 1); if (a !== 'ok') o[a] += Math.max(0, diffDays(to, x.date)); });
  return o;
}
function InjurySeason({ pid }) {
  if (!canMed()) return null;
  const from = seasonStart();
  const cases = Object.entries(S.d.med).map(([id, m]) => ({ ...m, id })).filter((m) => m.kind !== 'nemoc' && m.date && (m.date >= from || m.status !== 'closed') && (pid ? m.pid === pid : S.d.players[m.pid] && inScope(S.d.players[m.pid].cat)));
  if (!cases.length) return pid ? null : html`<${Card} title="Zranění za sezónu"><div class="muted small">Tuto sezónu žádné zranění.</div><//>`;
  const per = {}; cases.forEach((m) => { const s = caseSpans(m), x = (per[m.pid] = per[m.pid] || { out: 0, limited: 0, n: 0, cases: [] }); x.out += s.out; x.limited += s.limited; x.n++; x.cases.push({ m, s }); });
  return html`<${Card} title="Zranění za sezónu" eyebrow="Dny mimo trénink · omezeně · pak plně">
    ${Object.entries(per).sort((a, b) => b[1].out - a[1].out).map(([p, x]) => html`<div class="mt-p">
      <div class="row between"><b>${playerName(p)}</b><span class="small"><span class="tone-bad">${x.out} d mimo</span> · <span class="tone-warn">${x.limited} d omezeně</span></span></div>
      ${x.cases.map(({ m, s }) => html`<div class="muted small">${fmtShort(m.date)} · ${m.area}${m.diagnosis ? ' – ' + m.diagnosis : ''}: ${s.out} d mimo, ${s.limited} d omezeně · ${m.status === 'closed' ? 'plně od ' + fmtShort(m.closedAt || today()) : 'probíhá'}</div>`)}
    </div>`)}
  <//>`;
}

/* ---------- zátěžová progrese po zranění: fyzio potvrzuje krok za krokem (m.lp = počet hotových kroků) ---------- */
const LOAD_LADDER = ['Isometric ramping', 'HIMAs', 'OIMAs', 'Slow eccentric through length', 'Faster eccentrics through length', 'Eccentric quasi-isometric', 'Ballistic isometric at tissue length', 'Overspeed eccentric'];
function LoadLadder({ f, onSet }) {
  const n = f.lp || 0;
  return html`<div class="crits"><div class="row between"><b>Zátěžová progrese</b><span class="pill pill-${n >= LOAD_LADDER.length ? 'ok' : 'warn'}">${n}/${LOAD_LADDER.length}</span></div>
    <ol class="ll">${LOAD_LADDER.map((t, i) => html`<li class=${cls(i < n && 'done', i === n && 'cur')}><span>${t}</span>
      ${i === n && canMed() && html`<${Btn} small kind="primary" onClick=${() => onSet({ lp: n + 1, lpLog: [...(f.lpLog || []), { step: i + 1, date: today(), by: S.me.id }] })}>Potvrdit<//>`}
      ${i === n - 1 && canMed() && html`<button type="button" class="link small" onClick=${() => onSet({ lp: n - 1 })}>Vrátit</button>`}</li>`)}</ol></div>`;
}
stagnation = memoPid(stagnation);
