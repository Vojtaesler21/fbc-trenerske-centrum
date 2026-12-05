"use strict";
/* ============================================================
   51 · BOD B — automatické vyhodnocení, jestli je hráč v cílovém stavu
   Silově     : relativní síla Lower body ≥ 1,5 × BW (≥ 2,0 = výborně); Upper body se neřeší
   Rychlostně : při zátěži 50 % z 2,0 × BW (= 1,0 × BW) pohne Lower body cvikem ≥ 1,0 m/s (DE záznamy)
   Klouby     : žádná bolest + pohybové vyšetření zelené / nejvýš lehce žluté („Ok“)
   Reaktivně  : v každém vyšetřeném kloubu cítí protažení (bez bloku / pinch / bolesti)
                a žádné otevřené zranění pojivové tkáně (vazy, klouby, šlachy)
   Jakákoli bolest (wellness 7 dní, vyšetření) shodí Klouby a Reaktivně; aktivní zranění shodí všechny čtyři oblasti.
   ============================================================ */
const BODB_STR = { b: 1.5, top: 2.0, near: 1.3 };
const BODB_SPEED = { load: 1.0, ms: 1.0, near: 0.9, weeks: 16 };
const BODB_PILLARS = [['str', 'Silově'], ['speed', 'Rychlostně'], ['joint', 'Klouby'], ['reactive', 'Reaktivně']];
const BODB_ICON = { yes: '✓', near: '~', no: '✕', none: '?' };
const BODB_TONE = { yes: 'ok', near: 'warn', no: 'bad', none: 'mute' };
const CONNECTIVE = ['Vazivové/kloubní', 'Šlachové'];

function bodbPain(pid) {
  const t = today(); const out = [];
  for (let i = 0; i < 7; i++) { const w = wellnessFor(pid, addDays(t, -i)); if (w && w.pain && (w.pain.areas || []).length) { out.push('bolest: ' + w.pain.areas.join(', ') + (i ? ` (${relDay(addDays(t, -i))})` : ' (dnes)')); break; } }
  return out;
}
function bodbMoves(pid) { const mv = ((S.d.cards[pid] || {}).movement) || {}; return Object.entries(mv).filter(([, m]) => m && (m.range || (m.sensations || []).length)); }

/* 1 · Silově */
function bodbStrength(pid) {
  const r = relStrength(pid, 'lower');
  if (!r.rel) return { st: 'none', why: r.entry ? 'chybí tělesná hmotnost' : 'zatím bez silového testu' };
  const txt = `${fmtNum(r.rel, 2)} × BW · ${r.entry.exercise}`;
  return { st: r.rel >= BODB_STR.b ? 'yes' : r.rel >= BODB_STR.near ? 'near' : 'no', val: r.rel, why: txt + (r.rel >= BODB_STR.top ? ' · výborně' : r.rel < BODB_STR.b ? ` · chybí ${fmtNum(BODB_STR.b - r.rel, 2)} × BW` : '') };
}
/* 2 · Rychlostně: rychlost při 1,0 × BW (přímo, nebo odhad z profilu zátěž–rychlost) */
function bodbSpeed(pid) {
  const bw = playerBW(pid);
  const es = testEntries(pid).filter((e) => e.mode === 'de' && (e.body || 'lower') === 'lower' && num(e.loadKg) && num(e.speedMps) && (e.date || '') >= addDays(today(), -BODB_SPEED.weeks * 7));
  if (!es.length) return { st: 'none', why: 'zatím bez DE rychlosti' };
  if (!bw) return { st: 'none', why: 'chybí tělesná hmotnost' };
  const target = BODB_SPEED.load * bw;
  const at = es.filter((e) => num(e.loadKg) >= target * 0.97).sort((a, b) => num(b.speedMps) - num(a.speedMps))[0];
  let v = null, est = false;
  if (at) v = num(at.speedMps);
  else if (es.length >= 2) {
    const xs = es.map((e) => num(e.loadKg)), ys = es.map((e) => num(e.speedMps)); const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0); const k = sxx ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx : 0;
    if (k < 0) { v = my + k * (target - mx); est = true; }
  }
  if (v == null) return { st: 'none', why: `chybí DE při ${fmtNum(target, 0)} kg (1,0 × BW)` };
  return { st: v >= BODB_SPEED.ms ? 'yes' : v >= BODB_SPEED.near ? 'near' : 'no', val: v, why: `${fmtNum(v, 2)} m/s při ${fmtNum(target, 0)} kg${est ? ' · odhad z profilu' : ''}` };
}
/* 3 · Klouby (Joint function) */
function bodbJoint(pid) {
  const pain = bodbPain(pid); const inj = activeInjuries(pid); const mv = bodbMoves(pid);
  const painMv = mv.filter(([, m]) => (m.sensations || []).includes('Bolest'));
  if (inj.length) return { st: 'no', why: 'zranění: ' + inj.map((m) => m.area || m.diagnosis || 'aktivní').join(', ') };
  if (pain.length || painMv.length) return { st: 'no', why: pain[0] || 'bolest při vyšetření: ' + painMv.map(([k]) => moveLabel(k)).slice(0, 2).join(', ') };
  if (!mv.length) return { st: 'none', why: 'chybí pohybové vyšetření' };
  const red = mv.filter(([, m]) => m.range === 'Špatná'); const yellow = mv.filter(([, m]) => m.range === 'Horší');
  if (red.length) return { st: 'no', why: 'červená: ' + red.map(([k]) => moveLabel(k)).slice(0, 2).join(', ') };
  if (yellow.length) return { st: yellow.length === 1 ? 'near' : 'no', why: 'žlutá: ' + yellow.map(([k]) => moveLabel(k)).slice(0, 2).join(', ') + (yellow.length > 2 ? ` +${yellow.length - 2}` : '') };
  return { st: 'yes', why: 'bez bolesti · vyšetření zelené' };
}
/* 4 · Reaktivně: protažení v každém kloubu + vyřešená zranění pojivové tkáně */
function bodbReactive(pid) {
  const conn = activeInjuries(pid).filter((m) => CONNECTIVE.includes(m.type));
  if (conn.length) return { st: 'no', why: 'pojivová tkáň nevyřešená: ' + conn.map((m) => m.area || m.diagnosis).join(', ') };
  if (bodbPain(pid).length) return { st: 'no', why: 'hlásí bolest' };
  const mv = ((S.d.cards[pid] || {}).movement) || {};
  const joints = JOINTS.map((j) => ({ j, ms: moveKeys(j).map((k) => mv[k]).filter((m) => m && (m.sensations || []).length) })).filter((x) => x.ms.length);
  if (!joints.length) return { st: 'none', why: 'chybí pocity z vyšetření' };
  const bad = joints.filter((x) => x.ms.some((m) => m.sensations.some((s) => ['Blok', 'Pinch', 'Bolest'].includes(s))) || !x.ms.some((m) => m.sensations.includes('Protažení')));
  if (!bad.length) return { st: 'yes', why: `protažení ve všech ${joints.length} kloubech` };
  return { st: bad.length === 1 ? 'near' : 'no', why: 'bez protažení: ' + bad.map((x) => x.j.label).slice(0, 3).join(', ') + (bad.length > 3 ? ` +${bad.length - 3}` : '') };
}
function bodB(pid) {
  const r = { str: bodbStrength(pid), speed: bodbSpeed(pid), joint: bodbJoint(pid), reactive: bodbReactive(pid) };
  /* aktivní zranění se propíše i do síly a rychlosti (dokud se nevyřeší, bod B neplatí) */
  const inj = activeInjuries(pid);
  if (inj.length) for (const k of ['str', 'speed']) if (r[k].st !== 'none') r[k] = { ...r[k], st: 'no', why: `zranění (${inj[0].area || 'aktivní'}) · jinak ${r[k].why}` };
  const sts = BODB_PILLARS.map(([k]) => r[k].st);
  r.all = sts.every((s) => s === 'yes'); r.count = sts.filter((s) => s === 'yes').length;
  return r;
}

/* ---------- detail: Výkon → Bod B ---------- */
function BodBView() {
  const [open, setOpen] = useState(null);
  const ps = playersInScope();
  const rows = ps.map((p) => ({ p, b: bodB(p.id) })).sort((a, b) => b.b.count - a.b.count || a.p.name.localeCompare(b.p.name));
  const n = (k) => rows.filter((x) => x.b[k].st === 'yes').length;
  const cell = (x) => html`<td class=${'bb-c bb-' + x.st} title=${x.why}><span class="bb-i">${BODB_ICON[x.st]}</span><span class="bb-w">${x.why}</span></td>`;
  return html`<div class="stack">
    <div class="bb-sum">${BODB_PILLARS.map(([k, l]) => html`<div class="bb-s"><b class="tnum">${n(k)}/${ps.length}</b><span>${l}</span></div>`)}<div class="bb-s bb-all"><b class="tnum">${rows.filter((x) => x.b.all).length}/${ps.length}</b><span>Celý bod B</span></div></div>
    <${Card} title="Bod B po hráčích" eyebrow="✓ splněno · ~ blízko · ✕ ne · ? chybí data · klepni na hráče" pad=${false}>
      <div class="liga-wrap"><table class="bb-t">
        <thead><tr><th class="liga-t">Hráč</th>${BODB_PILLARS.map(([, l]) => html`<th>${l}</th>`)}</tr></thead>
        <tbody>${rows.map(({ p, b }) => html`<tr class=${cls(b.all && 'bb-row-all', 'bb-r')} onClick=${() => setOpen(open === p.id ? null : p.id)}><td class="liga-t"><b>${p.name}</b>${b.all ? html` <${Pill} tone="ok">bod B<//>` : ''}</td>${BODB_PILLARS.map(([k]) => cell(b[k]))}</tr>
          ${open === p.id && html`<tr class="bb-x"><td colspan="5"><div class="bb-xl">${BODB_PILLARS.map(([k, l]) => html`<div class=${'bb-c bb-' + b[k].st}><span class="bb-i">${BODB_ICON[b[k].st]}</span><b>${l}</b> · ${b[k].why}</div>`)}<${Btn} small onClick=${(e) => { e.stopPropagation(); go('h-' + p.id); }}>Profil hráče<//></div></td></tr>`}`)}</tbody>
      </table></div>
    <//>
    <${Card} title="Kritéria bodu B" eyebrow="Jak se to počítá">
      <div class="bb-k">
        <p><b>Silově</b> — Lower body ≥ 1,5 × vlastní váhy (2,0+ výborně). Upper body se nehodnotí.</p>
        <p><b>Rychlostně</b> — se zátěží 50 % z 2,0 × BW (tedy 1,0 × BW) pohne Lower body cvikem aspoň 1,0 m/s. Bere se z DE záznamů (poslední 4 měsíce), jinak odhad z profilu zátěž–rychlost.</p>
        <p><b>Klouby</b> — žádná bolest a pohybové vyšetření zelené, nejvýš lehce žluté („Ok“).</p>
        <p><b>Reaktivně</b> — v každém vyšetřeném kloubu cítí protažení a nemá otevřené zranění pojivové tkáně. Jakmile zranění uzavřeš jako vyřešené (isometric continuum zvládnuté), přestane bránit.</p>
        <p class="muted">Bolest z wellness (posledních 7 dní) nebo z vyšetření shodí Klouby a Reaktivně. Aktivní zranění shodí všechny čtyři oblasti, dokud ho neuzavřeš jako vyřešené.</p>
      </div>
    <//>
  </div>`;
}

if (typeof notify === 'function') notify();
