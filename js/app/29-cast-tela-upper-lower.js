"use strict";
/* ============================================================
   29 · ČÁST TĚLA (upper / lower / trup) + METODY DÁVKOVÁNÍ
   ============================================================ */
const BODY_LBL = { upper: 'Upper body', lower: 'Lower body', core: 'Trup', mob: 'Mobilita' };
const RE_LOWER = /squat|dřep|drep|deadlift|rdl|rack|trap|lunge|výpad|vypad|step|bulhar|hip|kyč|kyc|koleno|knee|kotník|kotnik|ankle|nordic|calf|lýtk|lytk|výpon|leg |leg$|leg press|jump|skok|bound|hop|pogo|sprint|hamstring|glute|ghr|swing|good morning|sled|tibialis|stehn|hýžď|hyzd|třísl|trisl|adduk|copenhagen|belt|achill|chodid/i;
const RE_UPPER = /bench|press|tlak|row|přítah|pritah|veslo|pull|shyb|chin|curl|biceps|triceps|rameno|shoulder|face|dip|klik|push|zápěst|zapest|wrist|loket|elbow|lat |delt|upaž|rozpaž|krk|cervical|neck/i;
const RE_CORE = /plank|dead bug|bird dog|pallof|ab wheel|leg raise|trup|core|carry|farmer|suitcase|páteř|pater|spine|segment|kočka|hrudní|thoracic|anti/i;
/* cviky zásobníku podle jména (malá písmena) – místo procházení celého zásobníku u každého cviku */
const gymexByName = memo(() => { const m = new Map(); for (const x of Object.values(S.d.gymex || {})) { const k = (x && x.name || '').toLowerCase(); if (!m.has(k)) m.set(k, x); } return m; });
function exBody(e) {
  if (!e) return 'lower';
  if (e.body && BODY_LBL[e.body]) return e.body;
  const g = gymexByName().get((e.name || '').toLowerCase());
  if (g && g.body && BODY_LBL[g.body]) return g.body;
  const n = (e.name || '') + ' ' + ((g && g.category) || '');
  const j = (g && g.joint) || e.joint;
  if (j) return ['shoulder', 'elbow', 'wrist', 'cervical'].includes(j) ? 'upper' : ['spine', 'thoracic'].includes(j) ? 'core' : 'lower';
  const nm = e.name || '';
  if (/nordic|hamstring|leg curl|zakop|copenhagen|hip thrust|calf|lýtk|lytk|tibialis/i.test(nm)) return 'lower';
  // „pull“ / „press“ u tahů a nohou neznamená horní část těla (Rack Pull, Block Pull, Leg Press…)
  if (/squat|dřep|drep|deadlift|rdl|(rack|block|deficit|sumo|conventional|trap bar|clean|snatch|sled|mid-thigh|hang clean)\s*pull|pull-through|leg press|hack|lunge|výpad|vypad|step-?up|good morning|glute|hip/i.test(nm) && !/high pull|pull-?up|pulldown|face pull/i.test(nm)) return 'lower';
  if (/pallof|plank|dead bug|bird dog|ab wheel|leg raise|farmer|suitcase|carry|anti.?rot/i.test(nm)) return 'core';
  if (RE_CORE.test(n) && !RE_LOWER.test(nm) && !RE_UPPER.test(nm)) return 'core';
  if (RE_UPPER.test(e.name || '')) return 'upper';
  if (RE_LOWER.test(n)) return 'lower';
  if (RE_UPPER.test(n)) return 'upper';
  if (RE_CORE.test(n)) return 'core';
  return 'lower';
}
function BodyChips({ value, onChange, counts }) {
  return html`<div class="chips">${[['', 'Vše'], ['upper', 'Upper body'], ['lower', 'Lower body'], ['core', 'Trup'], ['mob', 'Mobilita']].map(([k, l]) => (k && counts && !counts[k] ? null : html`<button type="button" class=${cls('chip', value === k && 'on')} onClick=${() => onChange(k)}>${l}${counts && k ? html`<span class="chip-n">${counts[k]}</span>` : ''}</button>`))}</div>`;
}
function BodyTag({ e, onChange }) {
  const b = exBody(e);
  return html`<select class="inp sel body-sel" value=${b} aria-label="Část těla" title="Část těla" onChange=${(ev) => onChange({ body: ev.target.value })}>${Object.entries(BODY_LBL).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>`;
}

/* metody: ME / HE / RM / GPP / DE / CARs / PAILs-RAILs / PIMAs / HIMAs */
const sx = (arr) => arr.map((x) => ({ id: uid(), reps: '', pct: '', weightKg: '', seconds: '', distanceM: '', bwx: '', label: '', ...x }));
const ACCOM = { '': 'Bez gum a řetězů', band: 'Gumy +25 %', chain: 'Řetězy +25 %', both: 'Gumy + řetězy +25 %' };
/* rozsah opakování v sérii: „4–7“ → [4, 7]; obyčejné číslo → [n, n] */
const repsLoHi = (r) => { const m = String(r || '').match(/\d+/g); return m ? [Number(m[0]), Number(m[m.length - 1])] : [NaN, NaN]; };
const METHODS = {
  me: { label: 'Max Effort', hint: '3–5 přípravných sérií → série 90 % → nové maxko', load: true, make: () => sx([[3, 50], [3, 60], [2, 70], [1, 80], [1, 85]].map(([r, p]) => ({ label: 'Příprava', reps: String(r), pct: String(p) })).concat([{ label: '90 %', reps: '1', pct: '90' }, { label: 'Nové max', reps: '1', pct: '100' }])), check: (s) => s.length >= 5 && s.length <= 7 && num(s[s.length - 1].pct) >= 90 },
  he: { label: 'Heavy Effort', hint: '2× 4–7 opakování · 0 RIR / RPE 10', load: true, extra: { targetRir: '0', targetRpe: '10' }, make: () => sx([1, 2].map(() => ({ reps: '4–7' }))), check: (s) => s.length === 2 && s.every((x) => { const [a, b] = repsLoHi(x.reps); return a >= 4 && b <= 7; }) },
  rm: { label: 'Repeated Effort', hint: '1–2× 6–12 opakování · 0–2 RIR', load: true, extra: { targetRir: '0–2', targetRpe: '' }, make: () => sx([1, 2].map(() => ({ reps: '6–12' }))), check: (s) => s.length <= 2 && s.every((x) => { const [a, b] = repsLoHi(x.reps); return a >= 6 && b <= 12; }) },
  gpp: { label: 'GPP', hint: '1–3× 15–50 opakování · 5+ RIR', extra: { targetRir: '5+', targetRpe: '' }, make: () => sx([1, 2, 3].map(() => ({ reps: '15–30' }))), check: (s) => s.length <= 3 && s.every((x) => { const [a, b] = repsLoHi(x.reps); return a >= 15 && b <= 50; }) },
  de: { label: 'Dynamic Effort', hint: '6–9× 2–3 opakování · 40 / 45 / 50 % 1RM · případně gumy nebo řetězy', load: true, make: (o = {}) => sx(Array.from({ length: 6 }, () => ({ reps: '3', pct: String(o.wave || 50) }))), check: (s) => s.length >= 4 && s.length <= 12 && s.every((x) => num(x.reps) >= 2 && num(x.reps) <= 3 && [40, 45, 50, 55].includes(num(x.pct))) },
  cars: { label: 'CARs', hint: '3–6 opakování · udržovací 40–70 % · stimulující 80–100 %', effort: true, make: (o = {}) => sx([1, 2].map(() => ({ reps: '5', pct: String(o.int === 'stim' ? 90 : 60) }))), check: (s) => s.every((x) => num(x.reps) >= 3 && num(x.reps) <= 6 && ((num(x.pct) >= 40 && num(x.pct) <= 70) || (num(x.pct) >= 80 && num(x.pct) <= 100))) },
  pails: { label: 'PAILs / RAILs', hint: 'PAILs (tlak) → RAILs (tah) · % úsilí a čas · 30–70 % = udržení, 80–100 % = zlepšení', effort: true, make: () => sx([{ label: 'PAILs', pct: '30-70', seconds: '10' }, { label: 'RAILs', pct: '30-70', seconds: '10' }]) },
  pimas: { label: 'PIMAs', hint: 'Progresivní izometrie · nastav % úsilí a čas', effort: true, make: () => sx([1, 2].map(() => ({ label: 'PIMAs', pct: '70', seconds: '60' }))) },
  himas: { label: 'HIMAs', hint: 'Izometrie na hraně rozsahu · nastav % úsilí a čas', effort: true, make: () => sx([1, 2].map(() => ({ label: 'HIMAs', pct: '80', seconds: '60' }))) },
};
function guessMethod(e) {
  const n = `${e.name || ''} ${e.category || ''}`;
  if (e.kind === 'cars' || /\bCARs\b/i.test(n)) return 'cars';
  if (e.kind === 'pails' || /pails|rails/i.test(n)) return 'pails';
  if (/pimas/i.test(n)) return 'pimas';
  if (/himas/i.test(n)) return 'himas';
  if (/dynamic effort|\bDE\b|speed pull/i.test(n)) return 'de';
  return '';
}
const methodOf = (e) => e.method || guessMethod(e);
function MethodPicker({ e, onChange }) {
  const m = methodOf(e); const M = METHODS[m];
  const sets = e.sets || [];
  const apply = (key, o) => { const MM = METHODS[key]; if (!MM) { onChange({ method: '' }); return; } onChange({ method: key, sets: MM.make(o), ...(MM.extra || {}), track: METHOD_TRACK[key] || ['kg', 'reps'], ...(key === 'de' ? { accom: e.accom || '' } : {}) }); };
  const ok = !M || !M.check || !sets.length || M.check(sets);
  return html`<div class="method">
    <div class="row gap-s wrap"><span class="field-l">Metoda</span>
      <select class="inp sel" value=${m} aria-label="Metoda" onChange=${(ev) => apply(ev.target.value, {})}><option value="">Vlastní dávkování</option>${Object.entries(METHODS).map(([k, x]) => html`<option value=${k}>${x.label}</option>`)}</select>${m && html`<${Info} k=${'m_' + m} />`}
      ${m === 'de' && html`<${Seg} small value=${String(num((sets[0] || {}).pct) || 50)} onChange=${(v) => onChange({ sets: sets.map((x) => ({ ...x, pct: v })) })} options=${[['40', '40 %'], ['45', '45 %'], ['50', '50 %']]} />
        <${Seg} small value=${e.accom || ''} onChange=${(v) => onChange({ accom: v })} options=${Object.entries(ACCOM)} />`}
      ${m === 'cars' && html`<${Seg} small value=${num((sets[0] || {}).pct) >= 80 ? 'stim' : 'udr'} onChange=${(v) => onChange({ sets: sets.map((x) => ({ ...x, pct: v === 'stim' ? '90' : '60' })) })} options=${[['udr', 'Udržovací 40–70 %'], ['stim', 'Stimulující 80–100 %']]} />`}
      ${M && html`<${Btn} small icon="copy" title="Obnovit výchozí série metody" onClick=${() => apply(m, { wave: num((sets[0] || {}).pct), int: num((sets[0] || {}).pct) >= 80 ? 'stim' : 'udr' })}>Výchozí<//>`}
    </div>
    ${M && html`<p class=${cls('small', ok ? 'muted' : 'tone-warn')}>${M.hint}${M.effort ? ' · % = úsilí, ne % 1RM' : ''}${ok ? '' : ' — série neodpovídají metodě'}</p>`}
  </div>`;
}
const methodLabel = (e) => [METHODS[methodOf(e)] && METHODS[methodOf(e)].label, e.accom && ACCOM[e.accom]].filter(Boolean).join(' · ');

/* typ cviku přímo v řádku tréninku (ME / DE / …): mění zařazení a co hráč zapisuje, série zůstanou (výchozí série jsou v rozbaleném cviku) */
const METHOD_SHORT = { me: 'ME', he: 'HE', rm: 'RE', gpp: 'GPP', de: 'DE', cars: 'CARs', pails: 'PAILs', pimas: 'PIMAs', himas: 'HIMAs' };
function MethodTag({ e, onChange }) {
  const m = methodOf(e);
  const set = (k) => { const MM = METHODS[k]; onChange(MM ? { method: k, ...(MM.extra || {}), track: METHOD_TRACK[k] || ['kg', 'reps'], ...(!(e.sets || []).length || (m !== k && !(MM.check && MM.check(e.sets))) ? { sets: MM.make({}) } : {}) } : { method: '' }); };
  return html`<select class=${cls('inp sel body-sel meth-sel', m && 'on', m && 'mt-' + m)} value=${m} aria-label="Typ cviku" title=${METHODS[m] ? METHODS[m].label : 'Typ cviku'} onChange=${(ev) => set(ev.target.value)}>
    <option value="">Typ…</option>${Object.entries(METHODS).map(([k, x]) => html`<option value=${k} title=${x.label}>${METHOD_SHORT[k] || x.label}</option>`)}</select>`;
}
/* guessMethod je čistě podle textu – výsledek se pamatuje (volá se pro každou sérii) */
{
  const f = guessMethod, m = new Map();
  guessMethod = function (e) {
    const k = (e.kind || '') + '|' + (e.name || '') + '|' + (e.category || '');
    let v = m.get(k); if (v === undefined) { if (m.size > 5000) m.clear(); v = f(e); m.set(k, v); }
    return v;
  };
}
/* barevný štítek typu cviku (ME / DE …) – v tréninku hráče u názvu cviku */
const MethodChip = ({ e }) => { const m = methodOf(e); return m && METHOD_SHORT[m] ? html`<span class=${'mtchip mt-' + m} title=${METHODS[m].label}>${METHOD_SHORT[m]}</span>` : null; };
