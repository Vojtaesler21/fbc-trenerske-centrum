"use strict";
/* ============================================================
   21 · RYCHLÝ ZÁPIS — jeden řádek = test do karty, grafu i maxim
   ============================================================ */
const LIFT_ALIAS = [[/^(dl|deadlift|mrtv)/, 'Deadlift'], [/^(tbdl|trap|tb)/, 'Trap Bar Deadlift'], [/^(bs|squat|drep|back)/, 'Back Squat'], [/^(fs|front)/, 'Front Squat'], [/^(bp|bench|benc|tlak)/, 'Bench Press'], [/^(rp|rack)/, 'Rack Pull'], [/^(sp|ohp|shoulder|military)/, 'Shoulder Press'], [/^(pu|pull|shyb|prit)/, 'Pull-up (+kg)'], [/^(row|vesl)/, 'Bench Row']];
function quickParse(line, ps) {
  const raw = line.trim(); if (!raw) return null;
  const toks = raw.split(/\s+/); const nt = toks.map(normTxt);
  let p = null, used = 0;
  for (const n of [2, 1]) {
    if (toks.length <= n) continue;
    const key = nt.slice(0, n).join(' ');
    const hits = ps.filter((q) => { const nm = normTxt(q.name); const parts = nm.split(/\s+/); return nm === key || nm.startsWith(key + ' ') || parts.some((x) => x === key) || (n === 1 && parts[parts.length - 1].startsWith(key) && key.length >= 3); });
    if (hits.length === 1) { p = hits[0]; used = n; break; }
  }
  if (!p) return { raw, err: 'Nepoznám hráče' };
  let rest = toks.slice(used); let date = today();
  const di = rest.findIndex((x) => /^\d{1,2}\.\d{1,2}\.?(\d{2,4})?$/.test(x));
  if (di >= 0) { const [d, m, y] = rest[di].split('.'); const yy = y ? (y.length === 2 ? '20' + y : y) : today().slice(0, 4); date = `${yy}-${pad(+m)}-${pad(+d)}`; rest = rest.filter((_, i) => i !== di); }
  const m = rest.join(' ').match(/^(.*?)\s*(\d+(?:[.,]\d+)?)\s*(?:kg)?\s*(?:[x×*]\s*(\d+))?\s*(?:@\s*rpe\s*(\d+))?$/i);
  if (!m) return { raw, p, err: 'Chybí hodnota (např. DL 140x3)' };
  const what = normTxt(m[1]); const val = num(m[2].replace(',', '.')); const reps = m[3] ? num(m[3]) : null;
  if (/^(vaha|bw|hmotnost)/.test(what)) return { raw, p, date, kind: 'test', testId: 'bw', label: 'Tělesná hmotnost', value: val };
  const td = testDefs().find((d) => normTxt(d.name).startsWith(what) || normTxt(d.id) === what);
  if (td && what) return { raw, p, date, kind: 'test', testId: td.id, label: td.name, value: val };
  let ex = (LIFT_ALIAS.find(([re]) => re.test(what)) || [])[1];
  if (!ex && what) { const g = Object.values(S.d.gymex).find((x) => normTxt(x.name).includes(what)); ex = g && g.name; }
  if (!ex) return { raw, p, err: 'Nepoznám cvik' };
  const r = reps || 1; const rm = e1rm(val, r);
  if (!rm) return { raw, p, err: 'Max. 12 opakování' };
  return { raw, p, date, kind: 'lift', ex, body: STRENGTH_LIFTS.upper.includes(ex) ? 'upper' : 'lower', kg: val, reps: r, rm: round(rm, 1), prev: best1RM(p.id, ex) };
}
function QuickLog({ onClose }) {
  const [txt, setTxt] = useState('');
  const ps = playersList();
  const rows = txt.split('\n').map((l) => quickParse(l, ps)).filter(Boolean);
  const ok = rows.filter((r) => !r.err);
  const save = () => {
    for (const r of ok) {
      if (r.kind === 'lift') {
        saveTestEntry(r.p.id, { id: uid(), date: r.date, mode: 'strength', body: r.body, exercise: r.ex, loadKg: r.kg, reps: r.reps, oneRmKg: r.rm, bodyWeightKg: playerBW(r.p.id), note: 'rychlý zápis' });
        if (r.prev && r.rm > r.prev + 0.1) logEvent({ topic: 'tests', pid: r.p.id, cat: r.p.cat, title: `Osobní rekord · ${r.p.name}`, text: `${r.ex}: ≈1RM ${fmtNum(r.rm, 1)} kg (dosud ${fmtNum(r.prev, 1)} kg)`, link: 'h-' + r.p.id });
      } else { saveTestEntry(r.p.id, { id: uid(), date: r.date, mode: 'field', testId: r.testId, value: r.value, note: 'rychlý zápis', uid: S.me.id }); if (r.testId === 'bw' && r.value) patch('players', r.p.id, { weight: r.value }); }
    }
    const prs = ok.filter((r) => r.kind === 'lift' && r.prev && r.rm > r.prev + 0.1).length;
    toast(`Uloženo ${ok.length} zápisů${prs ? ` · ${prs}× osobní rekord` : ''}`); onClose();
  };
  return html`<${Modal} wide title="Rychlý zápis" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" disabled=${!ok.length} onClick=${save}>Uložit ${ok.length || ''}<//>`}>
    <p class="muted small">Jeden řádek = jeden zápis. Uloží se do testů hráče, grafu vývoje, maxim i do výpočtu vah v gymu.<br />Např. <code>Kříž DL 140x3</code> · <code>Matějka bench 80x5 12.11.</code> · <code>Duda váha 74</code> · <code>Holý cmj 52</code></p>
    <textarea class="inp mono" rows="6" autofocus value=${txt} placeholder="Příjmení  cvik  kg x opakování" onInput=${(e) => setTxt(e.target.value)} aria-label="Zápisy"></textarea>
    ${rows.length > 0 && html`<div class="list">${rows.map((r) => html`<div class="list-row">${r.err ? html`<${Pill} tone="bad">${r.err}<//>` : html`<${Icon} n="check" cls="tone-ok" />`}
      <span class="grow"><b>${r.p ? r.p.name : r.raw}</b>${!r.err && html` · ${r.kind === 'lift' ? `${r.ex} ${fmtNum(r.kg, 1)} kg × ${r.reps}` : `${r.label} ${fmtNum(r.value, 2)}`}<span class="muted small"> · ${fmtShort(r.date)}</span>`}</span>
      ${r.kind === 'lift' && html`<span class="tnum">≈1RM <b>${fmtNum(r.rm, 1)}</b>${r.prev && r.rm > r.prev + 0.1 ? html` <${Pill} tone="ok">PR<//>` : ''}</span>`}</div>`)}</div>`}
  <//>`;
}
