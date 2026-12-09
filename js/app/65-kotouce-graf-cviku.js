/* 65 · Kotoučová kalkulačka (interaktivní nakládání osy) + graf maxima u cviku přímo v tréninku */

/* ---------- kotouče: osa + kotouče na jedné straně; součet = osa + 2 × strana ---------- */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const PLATE_CLR = { 25: '#e3122f', 20: '#2f6fe4', 15: '#f2c230', 10: '#2fa55a', 5: '#e8e8e8', 2.5: '#555', 1.25: '#999' };
/* nejméně kotoučů na jednu stranu pro cílovou váhu (hladově od nejtěžšího) */
function platesFor(total, bar) {
  let side = Math.max(0, (num(total) || 0) - bar) / 2; const out = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return out;
}
function PlateCalc({ init, onUse, onClose }) {
  const [bar, setBar] = useState(() => num(pref.get('plate-bar', 20)) ?? 20);
  const [side, setSide] = useState(() => platesFor(init, num(pref.get('plate-bar', 20)) ?? 20));
  const total = bar + 2 * side.reduce((a, b) => a + b, 0);
  const setB = (b) => { setBar(b); pref.set('plate-bar', b); };
  const sorted = side.slice().sort((a, b) => b - a);
  return html`<${Modal} title="Kotouče" onClose=${onClose} footer=${html`<${Btn} onClick=${() => setSide([])}>Vyprázdnit<//><span class="grow"></span>${onUse && html`<${Btn} kind="primary" icon="check" onClick=${() => onUse(total)}>Použít ${fmtNum(total, 2)} kg<//>`}`}>
    <div class="pc">
      <div class="pc-total"><b key=${total}>${fmtNum(total, 2)}</b> kg</div>
      <div class="pc-bar" aria-label=${'Na každé straně: ' + (sorted.join(' + ') || 'nic')}>
        <div class="pc-side pc-l">${sorted.slice().reverse().map((p) => html`<i class="pc-p" style=${`--h:${30 + p * 2.6}px;--c:${PLATE_CLR[p]}`}></i>`)}</div>
        <div class="pc-axle"></div>
        <div class="pc-side">${sorted.map((p, i) => html`<button type="button" class="pc-p" title="Sundat" aria-label=${'Sundat ' + p + ' kg'} style=${`--h:${30 + p * 2.6}px;--c:${PLATE_CLR[p]}`} onClick=${() => { const k = side.indexOf(p); setSide(side.filter((_, j) => j !== k)); }}></button>`)}</div>
      </div>
      <div class="muted small pc-hint">${sorted.length ? 'Na každé straně: ' + sorted.map((p) => fmtNum(p, 2)).join(' + ') + ' kg · ťukni na kotouč na ose = sundat' : 'Přidej kotouče – počítá se na obě strany'}</div>
      <div class="pc-add">${PLATES.map((p) => html`<button type="button" class="pc-b" style=${`--c:${PLATE_CLR[p]}`} onClick=${() => setSide([...side, p])}>+${fmtNum(p, 2)}</button>`)}</div>
      <div class="row gap-s wrap"><span class="field-l">Osa</span><${Seg} small value=${String(bar)} onChange=${(v) => setB(num(v))} options=${[['20', '20 kg'], ['15', '15 kg'], ['10', '10 kg'], ['0', 'bez osy']]} /></div>
    </div>
  <//>`;
}

/* ---------- graf maxima: nejtěžší série v každém tréninku daného cviku ---------- */
function ExMaxSpark({ pid, name }) {
  const key = (name || '').trim().toLowerCase();
  const by = {};
  for (const e of liftEvents(pid)) if (e.key === key && e.m !== 'de' && e.date) by[e.date] = Math.max(by[e.date] || 0, e.kg);
  const pts = Object.entries(by).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  if (pts.length < 2) return null;
  const best = Math.max(...pts.map((x) => x[1])), last = pts[pts.length - 1];
  const min = Math.min(...pts.map((x) => x[1])), lo = min - Math.max((best - min) * 0.25, 2.5); // osa od kousku pod minimem, ať je vidět rozdíl
  return html`<div class="exs"><div class="row between small"><span class="muted">Maximum · posledních ${pts.length} tréninků</span><span>nejvíc <b>${fmtNum(best, 1)} kg</b> · minule ${fmtNum(last[1], 1)} kg</span></div>
    <${Spark} values=${pts.map((x) => x[1] - lo)} max=${best - lo} w=${300} hgt=${44} area=${false} dots /></div>`;
}
