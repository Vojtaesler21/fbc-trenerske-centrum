"use strict";
/* ============================================================
   66 · SJEDNOCENÍ NÁZVŮ CVIKŮ — „Bench Press (Close Grip)“, „DB Bench Press“ (pravidla: canonEx v 46).
   Jednorázové tlačítko v Knihovně: nejdřív stáhne zálohu dotčených dokumentů (JSON), pak přepíše názvy
   v zásobníku, tréninkách, výsledcích a testech najednou, aby historie a rekordy zůstaly spojené.
   ============================================================ */
function unifyPlan() {
  const ch = []; // [kolekce, id, patch]
  const fix = (n) => canonEx(n);
  for (const [id, g] of Object.entries(S.d.gymex || {})) { if (g && g.name && fix(g.name) !== g.name) ch.push(['gymex', id, { name: fix(g.name) }]); }
  for (const [id, s] of Object.entries(S.d.sessions || {})) {
    if (!s || !s.blocks) continue; let hit = false;
    const blocks = s.blocks.map((b) => ({ ...b, exercises: (b.exercises || []).map((e) => { const n = e.name && fix(e.name); if (n && n !== e.name) { hit = true; return { ...e, name: n }; } return e; }) }));
    if (hit) ch.push(['sessions', id, { blocks }]);
  }
  for (const [id, r] of Object.entries(S.d.results || {})) {
    if (!r || !r.extra) continue; let hit = false;
    const extra = r.extra.map((e) => { const n = e.name && fix(e.name); if (n && n !== e.name) { hit = true; return { ...e, name: n }; } return e; });
    if (hit) ch.push(['results', id, { extra }]);
  }
  for (const [id, t] of Object.entries(S.d.tests || {})) {
    if (!t || !t.entries) continue; let hit = false;
    const entries = t.entries.map((e) => { const n = e.exercise && fix(e.exercise); if (n && n !== e.exercise) { hit = true; return { ...e, exercise: n }; } return e; });
    if (hit) ch.push(['tests', id, { entries }]);
  }
  return ch;
}
function UnifyNamesBtn() {
  const [busy, setBusy] = useState(false);
  const ch = unifyPlan(); if (!ch.length || S.mode !== 'cloud') return null;
  const run = () => {
    if (!confirm(`Sjednotit názvy cviků? Změní se ${ch.length} dokumentů (zásobník, tréninky, výsledky, testy). Nejdřív se stáhne záloha.`)) return;
    setBusy(true);
    const backup = ch.map(([c, id]) => ({ c, id, data: S.d[c][id] }));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' })); a.download = `zaloha-nazvy-cviku-${today()}.json`; a.click();
    setTimeout(() => { for (const [c, id, p] of ch) patch(c, id, p); setBusy(false); toast(`Názvy sjednoceny (${ch.length} dokumentů)`, 'ok'); }, 800);
  };
  return html`<${Btn} icon="edit" disabled=${busy} onClick=${run}>Sjednotit názvy cviků (${ch.length})<//>`;
}
{
  const _S = SeedLibraryBtn;
  SeedLibraryBtn = function () { return html`<${_S} /><${UnifyNamesBtn} />`; };
}
