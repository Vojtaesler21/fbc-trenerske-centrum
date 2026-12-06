"use strict";
/* ============================================================
   27 · PROPOJENÍ ZDRAVÍ — zranění ↔ pohybové vyšetření ↔ hlášená bolest
   ============================================================ */
const AREA_JOINT = { 'Hlava/krk': ['cervical'], 'Rameno': ['shoulder'], 'Loket/předloktí': ['elbow'], 'Zápěstí/ruka': ['wrist'], 'Hrudník/žebra': ['thoracic'], 'Záda – horní': ['thoracic'], 'Záda – bederní': ['spine'], 'Kyčel/tříslo': ['hip'], 'Hýždě': ['hip'], 'Stehno – přední': ['hip', 'knee'], 'Stehno – zadní': ['hip', 'knee'], 'Koleno': ['knee'], 'Lýtko/holeň': ['ankle'], 'Achillova šlacha': ['ankle'], 'Kotník': ['ankle'], 'Chodidlo': ['ankle'] };
const JOINT_AREA = { cervical: 'Hlava/krk', shoulder: 'Rameno', elbow: 'Loket/předloktí', wrist: 'Zápěstí/ruka', thoracic: 'Záda – horní', spine: 'Záda – bederní', hip: 'Kyčel/tříslo', knee: 'Koleno', ankle: 'Kotník' };
const casesForJoint = (pid, jid) => activeInjuries(pid).filter((m) => (AREA_JOINT[m.area] || []).includes(jid));
function painHistory(pid, days = 28) {
  return wellnessHistory(pid, days).filter((h) => h.w && h.w.pain && (h.w.pain.areas || []).length).map((h) => ({ date: h.date, areas: h.w.pain.areas, note: h.w.pain.note || '' })).reverse();
}
function newCaseFrom(pid, area, extra = {}) {
  const id = uid();
  saveCase(id, { pid, date: today(), status: 'active', stage: 1, side: '', area, type: INJURY_TYPES[0], notes: [], ...extra });
  return id;
}
/* vyšetření kloubů přímo v případu zranění */
function CaseJointScreen({ pid, area }) {
  const [c, save] = useCard(pid);
  const js = (AREA_JOINT[area] || []).map((id) => JOINTS.find((j) => j.id === id)).filter(Boolean);
  if (!pid || !js.length) return null;
  const mv = c.movement || {};
  const setM = (key, f) => save({ movement: { [key]: { ...(mv[key] || {}), ...f } } });
  return html`<div class="crits">
    <div class="row between wrap gap-s"><b>Pohybové vyšetření · ${js.map((j) => j.label).join(' + ')}</b><span class="muted small">propojeno s kondiční kartou hráče</span></div>
    ${js.map((j) => { const st = jointStatus(mv, j); return html`<div class="stack-s">
      <div class="row gap-s"><b>${j.label}</b><${Pill} tone=${JSTATUS[st.status][0]} dot>${JSTATUS[st.status][1]}<//></div>
      <datalist id=${'loc-' + j.id}>${j.loc.map((l) => html`<option value=${l} />`)}</datalist>
      <div class=${cls('mtable', j.sided && 'mtable-2')}>
        <div class="mt-h"><span>Pohyb</span>${j.sided ? html`<span>Levá</span><span>Pravá</span>` : html`<span>Hodnocení</span>`}</div>
        ${j.moves.map((m) => html`<div class="mt-r"><span class="mt-l">${MOVE_LABEL[m] || m}</span>
          ${(j.sided ? [`${j.id}_left_${m}`, `${j.id}_right_${m}`] : [`${j.id}_${m}`]).map((k) => html`<${MoveCell} key=${k} k=${k} m=${mv[k] || {}} setM=${setM} j=${j} />`)}</div>`)}
      </div></div>`; })}
    <p class="muted small">Změny se uloží do kondiční karty, diagnostiky i varování v trénincích. Pro porovnání před/po uložte stav v Kontrolním vyšetření.</p>
  </div>`;
}
/* souhrn zdraví hráče: klouby + hlášená bolest + aktivní zranění */
function HealthLinks({ pid, onCase }) {
  const mv = (S.d.cards[pid] || {}).movement || {};
  const js = JOINTS.map((j) => ({ j, ...jointStatus(mv, j), cases: casesForJoint(pid, j.id) })).filter((x) => x.status === 'pain' || x.status === 'limited' || x.cases.length);
  const pains = painHistory(pid);
  const areaCount = {}; pains.forEach((p) => p.areas.forEach((a) => (areaCount[a] = (areaCount[a] || 0) + 1)));
  const hasCase = (a) => activeInjuries(pid).some((m) => m.area === a);
  return html`<div class="grid2">
    <${Card} title="Klouby a zranění" eyebrow="Z pohybového vyšetření + aktivní případy" actions=${html`<${Btn} small icon="edit" onClick=${() => { pref.set('ptab', 'card'); go('h-' + pid); }}>Vyšetření<//>`}>
      <div class="list">${js.map((x) => html`<div class="list-row"><b class="grow">${x.j.label}</b>
        ${x.status !== 'none' && x.status !== 'ok' && html`<${Pill} tone=${JSTATUS[x.status][0]}>${JSTATUS[x.status][1]}<//>`}
        ${x.cases.map((m) => html`<${Pill} tone="bad">zranění · fáze ${m.stage || 1}/6<//>`)}
        ${!x.cases.length && x.status === 'pain' && canMed() && html`<${Btn} small icon="plus" onClick=${() => onCase(JOINT_AREA[x.j.id])}>Případ<//>`}</div>`)}</div>
      ${!js.length && html`<p class="muted small">Bez omezení, bolesti ve vyšetření i aktivních zranění.</p>`}
    <//>
    <${Card} title="Hlášená bolest" eyebrow="Z ranního wellness · 28 dní">
      ${Object.keys(areaCount).length ? html`<div class="list">${Object.entries(areaCount).sort((a, b) => b[1] - a[1]).map(([a, n]) => html`<div class="list-row"><b class="grow">${a}</b><span class="muted small">${n}× · naposledy ${fmtShort((pains.find((p) => p.areas.includes(a)) || {}).date)}</span>
        ${hasCase(a) ? html`<${Pill} tone="bad">řeší se<//>` : canMed() && html`<${Btn} small icon="plus" onClick=${() => onCase(a)}>Případ<//>`}</div>`)}</div>
        ${pains[0] && pains[0].note && html`<p class="muted small">Poslední popis: ${pains[0].note}</p>`}` : html`<p class="muted small">Hráč za posledních 28 dní nehlásil bolest.</p>`}
    <//>
  </div>`;
}
