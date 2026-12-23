/* 67 · Vlastní reporty: trenér si z hotových týmových karet poskládá stránku. Dokument cfg/reporty = { list: [{ id, name, w: [klíče] }] }.
   Karty se počítají živě a hlídají si oprávnění (zdraví) samy. */
const REPORT_WIDGETS = [
  ['pozor', 'Pozor dnes', () => html`<${AttentionCard} />`],
  ['pripravenost', 'Připravenost dnes', () => html`<${ReadinessBoard} ps=${playersInScope()} />`],
  ['heat', 'Heat mapa připravenosti (7 dní)', () => html`<${TeamHeat} ps=${playersInScope()} />`],
  ['zatez', 'Zátěž a ACWR', () => html`<${LoadTable} ps=${playersInScope()} />`],
  ['dochazka', 'Docházka', () => html`<${AttendanceTable} ps=${playersInScope()} />`],
  ['testy', 'Testy týmu', () => html`<${TeamTests} ps=${playersInScope()} />`],
  ['porovnani', 'Porovnání hráčů', () => html`<${CompareCard} />`],
  ['vaha', 'Úbytek hmotnosti', () => html`<${WeightAlerts} />`],
  ['chybi', 'Chybí od hráčů', () => html`<${MissingCard} />`],
];

function ReportsPage() {
  const list = (S.d.cfg.reporty && S.d.cfg.reporty.list) || [];
  const [sel, setSel] = useState(null);
  const [edit, setEdit] = useState(null);
  const cur = list.find((r) => r.id === sel) || list[0];
  // shortcut: celý seznam v jednom dokumentu (poslední zápis vyhrává), rozdělit, kdyby reporty upravovalo víc trenérů naráz
  const store = (next) => put('cfg', 'reporty', { list: next });
  const save = () => {
    const name = edit.name.trim(); if (!name || !edit.w.length) return toast('Doplň název a aspoň jednu kartu.', 'warn');
    const r = { id: edit.id || uid(), name, w: edit.w };
    store(edit.id ? list.map((x) => (x.id === r.id ? r : x)) : [...list, r]); setSel(r.id); setEdit(null);
  };
  const toggle = (k) => setEdit({ ...edit, w: edit.w.includes(k) ? edit.w.filter((x) => x !== k) : [...edit.w, k] });
  return html`<div class="page">
    <${PageHead} eyebrow="Tým" title="Reporty" sub="Poskládej si vlastní přehled z karet aplikace." />
    <div class="row gap-s wrap">${list.map((r) => html`<${Btn} small kind=${!edit && cur && r.id === cur.id ? 'primary' : undefined} onClick=${() => { setSel(r.id); setEdit(null); }}>${r.name}<//>`)}<${Btn} small icon="plus" onClick=${() => setEdit({ name: '', w: [] })}>Nový report<//></div>
    ${edit ? html`<${Card} title=${edit.id ? 'Upravit report' : 'Nový report'} eyebrow="Karty se ukážou v pořadí, v jakém je vybereš">
        <div class="stack"><input class="inp" placeholder="Název, např. Pondělní porada" aria-label="Název reportu" value=${edit.name} onInput=${(e) => setEdit({ ...edit, name: e.target.value })} />
        <div class="row gap-s wrap">${REPORT_WIDGETS.map(([k, label]) => html`<${Btn} small kind=${edit.w.includes(k) ? 'primary' : undefined} onClick=${() => toggle(k)}>${edit.w.includes(k) ? `${edit.w.indexOf(k) + 1}. ` : ''}${label}<//>`)}</div>
        <div class="row gap-s wrap"><${Btn} kind="primary" icon="check" onClick=${save}>Uložit<//><${Btn} onClick=${() => setEdit(null)}>Zrušit<//>${edit.id && html`<${Btn} onClick=${() => { if (confirm(`Smazat report „${edit.name}“?`)) { store(list.filter((x) => x.id !== edit.id)); setEdit(null); } }}>Smazat report<//>`}</div></div>
      <//>`
      : cur ? html`<div class="stack"><div class="row"><button type="button" class="link" onClick=${() => setEdit({ ...cur, w: [...cur.w] })}>Upravit „${cur.name}“</button></div>${cur.w.map((k) => { const w = REPORT_WIDGETS.find((x) => x[0] === k); return w ? w[2]() : null; })}</div>`
      : html`<${Empty} icon="flag" title="Zatím žádný report">Založ první tlačítkem Nový report.<//>`}
  </div>`;
}
