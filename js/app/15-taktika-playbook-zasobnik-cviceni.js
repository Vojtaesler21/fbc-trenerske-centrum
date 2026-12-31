"use strict";
/* ============================================================
   15 · TAKTIKA (playbook) + ZÁSOBNÍK CVIČENÍ ve stylu XPS
   ============================================================ */
const TACTIC_CATS = {
  principy: { label: 'Herní principy', color: 'var(--t-jin)' },
  rozehravka: { label: 'Rozehrávka', color: 'var(--t-gym)' },
  utok: { label: 'Útok v postavení', color: 'var(--t-flo)' },
  prechod: { label: 'Přechod do útoku', color: 'var(--t-kon)' },
  obrana: { label: 'Obrana', color: 'var(--t-zap)' },
  presink: { label: 'Presink', color: 'var(--t-fyz)' },
  presilovka: { label: 'Přesilovka', color: 'var(--t-poh)' },
  oslabeni: { label: 'Oslabení', color: 'var(--t-reg)' },
  standard: { label: 'Standardní situace', color: 'var(--warn)' },
};
const DRILL_PHASES = ['Rozcvičení', 'Technika', 'Přihrávky', 'Zakončení', 'Útok', 'Obrana', 'Přechod', 'Presink', 'Rozehrávka', 'Brankář', 'Hra', 'Kondice'];
const INTENSITY = [['low', 'Nízká'], ['mid', 'Střední'], ['high', 'Vysoká']];
const favs = () => pref.get('fav-drills', []);
const toggleFav = (id) => { const f = favs(); pref.set('fav-drills', f.includes(id) ? f.filter((x) => x !== id) : [...f, id]); notify(); };

/* ---------- publikace taktiky hráčům ---------- */
function syncTacticPub(id) {
  const t = S.d.tactics[id];
  const pid = 'tac_' + id;
  if (!t || !t.published) { if (S.d.pub[pid]) del('pub', pid); return; }
  const v = { kind: 'tactic', title: t.title || '', category: t.category || '', cat: t.cat || '', system: t.system || '', description: t.description || '', principles: t.principles || '', roles: t.roles || '', videoUrl: safeUrl(t.videoUrl) || '', board: t.board || null };
  const prev = S.d.pub[pid];
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(jsonClean(v))) return; }
  put('pub', pid, v);
}

/* ---------- TAKTIKA ---------- */
function TacticsView() {
  const [catF, setCatF] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const list = Object.entries(S.d.tactics).map(([id, t]) => ({ ...t, id }))
    .filter((t) => (!t.cat || inScope(t.cat)) && (!catF || t.category === catF) && (!q || `${t.title} ${t.principles} ${t.description}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => czSort(TACTIC_CATS[a.category] ? TACTIC_CATS[a.category].label : '', TACTIC_CATS[b.category] ? TACTIC_CATS[b.category].label : '') || czSort(a.title || '', b.title || ''));
  const create = () => { const id = uid(); put('tactics', id, { title: '', category: catF || 'rozehravka', cat: S.ui.cat !== 'all' ? S.ui.cat : '', system: '', description: '', principles: '', roles: '', videoUrl: '', drillIds: [], board: emptyBoard(), published: false, createdBy: S.me.id, createdAt: Date.now() }); setOpen({ id, edit: true }); };
  const counts = {}; Object.values(S.d.tactics).forEach((t) => (counts[t.category] = (counts[t.category] || 0) + 1));
  return html`<div class="page">
    <${PageHead} eyebrow="Herní model klubu" title="Taktika" sub="Rozehrávky, přesilovky, oslabení, presink a standardky – animovaně." actions=${html`<${Btn} kind="primary" icon="plus" onClick=${create}>Nová situace<//>`} />
    <div class="row gap-s wrap"><input class="inp grow" placeholder="Hledat situaci, princip…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat taktiku" /></div>
    <div class="chips"><button type="button" class=${cls('chip', !catF && 'on')} onClick=${() => setCatF('')}>Vše<span class="chip-n">${Object.keys(S.d.tactics).length}</span></button>
      ${Object.entries(TACTIC_CATS).map(([k, c]) => html`<button type="button" class=${cls('chip chip-type', catF === k && 'on')} style=${`--tc:${c.color}`} onClick=${() => setCatF(catF === k ? '' : k)}><span class="ttag-dot"></span>${c.label}${counts[k] ? html`<span class="chip-n">${counts[k]}</span>` : ''}</button>`)}</div>
    <div class="tgrid">${list.map((t) => { const c = TACTIC_CATS[t.category] || TACTIC_CATS.principy; return html`<button type="button" class="tcard" style=${`--tc:${c.color}`} onClick=${() => setOpen({ id: t.id })}>
      ${t.board && t.board.steps && t.board.steps.length ? html`<${BoardView} board=${t.board} compact />` : html`<div class="board-empty">Bez diagramu</div>`}
      <div class="tcard-b"><span class="ttag ttag-sm">${c.label}</span><b>${t.title || 'Bez názvu'}</b>
        <span class="muted small">${(t.principles || t.description || '').split('\n').filter((l) => l.trim())[0] || 'Doplň principy'}</span>
        <span class="tcard-f">${t.system && html`<span>${t.system}</span>`}<span>${t.cat ? catById(t.cat).short : 'Celý klub'}</span>${t.board && t.board.steps && t.board.steps.length > 1 ? html`<span>${t.board.steps.length} kroků</span>` : ''}${t.published && html`<span class="tone-ok">● hráči vidí</span>`}</span></div>
    </button>`; })}</div>
    ${!list.length && html`<${Empty} icon="board" title="Playbook je zatím prázdný">Začni rozehrávkou nebo přesilovkou: postavení, pohyb a principy.<//>`}
    ${open && S.d.tactics[open.id] && html`<${TacticModal} id=${open.id} startEdit=${open.edit} onClose=${() => setOpen(null)} />`}
  </div>`;
}
function TacticModal({ id, startEdit, onClose }) {
  const t = S.d.tactics[id];
  const [edit, setEdit] = useState(!!startEdit);
  const P = (k) => (v) => patch('tactics', id, { [k]: v });
  const c = TACTIC_CATS[t.category] || TACTIC_CATS.principy;
  const drills = (t.drillIds || []).map((d) => ({ ...(S.d.drills[d] || {}), id: d })).filter((d) => d.title !== undefined);
  const [pick, setPick] = useState(false);
  return html`<${Modal} full title=${t.title || 'Nová situace'} onClose=${onClose} footer=${html`
    <${ConfirmBtn} onConfirm=${() => { if (S.d.pub['tac_' + id]) del('pub', 'tac_' + id); del('tactics', id); onClose(); }}>Smazat<//>
    <label class="switch"><input type="checkbox" checked=${!!t.published} onChange=${(e) => P('published')(e.target.checked)} /><span class="switch-t"></span><span>Zveřejnit hráčům</span></label>
    <span class="grow"></span>
    <${Seg} value=${edit ? 'edit' : 'view'} onChange=${(v) => setEdit(v === 'edit')} options=${[['view', 'Prezentace'], ['edit', 'Upravit']]} />
    <${Btn} kind="primary" onClick=${onClose}>Hotovo<//>`}>
    ${!edit ? html`<div class="tview" style=${`--tc:${c.color}`}>
      <div class="tview-board">${t.board ? html`<${BoardView} board=${t.board} />` : html`<div class="board-empty">Bez diagramu</div>`}</div>
      <aside class="tview-side">
        <span class="ttag">${c.label}</span>${t.system && html`<span class="muted"> · systém ${t.system}</span>`}
        ${t.description && html`<p class="lead">${t.description}</p>`}
        ${t.principles && html`<div><div class="field-l">Principy</div><ul class="bul">${t.principles.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean).map((l) => html`<li>${l}</li>`)}</ul></div>`}
        ${t.roles && html`<div><div class="field-l">Úkoly hráčů</div><ul class="bul">${t.roles.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean).map((l) => html`<li>${l}</li>`)}</ul></div>`}
        ${safeUrl(t.videoUrl) && html`<a class="btn btn-ghost" href=${safeUrl(t.videoUrl)} target="_blank" rel="noopener"><${Icon} n="play" size=${15} /><span>Video ukázka</span></a>`}
        ${drills.length > 0 && html`<div><div class="field-l">Cvičení pro nácvik</div><div class="list">${drills.map((d) => html`<div class="list-row"><${Icon} n="book" size=${15} /><span class="grow">${d.title}</span><span class="muted small">${d.duration ? d.duration + ' min' : ''}</span></div>`)}</div></div>`}
        ${!t.description && !t.principles && !t.roles && html`<p class="muted">Přepni na Upravit a doplň popis situace, principy a úkoly hráčů.</p>`}
      </aside>
    </div>` : html`<div class="drill-ed">
      <div class="drill-form">
        <${Field} label="Název"><${TF} value=${t.title} placeholder="Např. Přesilovka 5 na 4 · deštník" onCommit=${P('title')} /><//>
        <div class="form-grid">
          <${Field} label="Kategorie"><${Sel} value=${t.category} onChange=${P('category')} options=${Object.entries(TACTIC_CATS).map(([k, v]) => [k, v.label])} /><//>
          <${Field} label="Systém / formace"><${TF} value=${t.system} placeholder="2-1-2, 2-2, 1-3-1…" onCommit=${P('system')} /><//>
          <${Field} label="Pro"><${CatSelect} allowClub value=${t.cat} onChange=${P('cat')} /><//>
        </div>
        <${Field} label="Popis situace" wide><${TF} multiline rows=${3} value=${t.description} placeholder="Kdy situace nastává a co chceme dosáhnout" onCommit=${P('description')} /><//>
        <${Field} label="Principy (jeden na řádek)" wide><${TF} multiline rows=${5} value=${t.principles} placeholder=${'Šířka hřiště\nPodpora hráče s míčkem\nNáběh do hloubky'} onCommit=${P('principles')} /><//>
        <${Field} label="Úkoly hráčů (jeden na řádek)" wide><${TF} multiline rows=${5} value=${t.roles} placeholder=${'C: první podpora pod míčem\nLO: posun do šířky…'} onCommit=${P('roles')} /><//>
        <${Field} label="Video (https://)" wide><${TF} value=${t.videoUrl} onCommit=${P('videoUrl')} /><//>
        <div class="stack-s"><div class="field-l">Cvičení pro nácvik</div>
          <div class="chips">${drills.map((d) => html`<button type="button" class="chip on" onClick=${() => P('drillIds')((t.drillIds || []).filter((x) => x !== d.id))}>${d.title} ✕</button>`)}<button type="button" class="chip" onClick=${() => setPick(true)}>+ Přidat ze zásobníku</button></div></div>
      </div>
      <div class="drill-board"><${BoardEditor} board=${t.board} onChange=${(b) => patch('tactics', id, { board: b })} /></div>
    </div>`}
    ${pick && html`<${DrillPicker} cat=${t.cat} onClose=${() => setPick(false)} onPick=${(d, did) => { if (!(t.drillIds || []).includes(did)) P('drillIds')([...(t.drillIds || []), did]); setPick(false); }} />`}
  <//>`;
}

/* ---------- ZÁSOBNÍK CVIČENÍ (XPS styl: fáze, intenzita, věk, oblíbené) ---------- */
function DrillEditor({ id, onClose, onOpen }) {
  const d = S.d.drills[id];
  const [toSess, setToSess] = useState(false);
  const [edit, setEdit] = useState(!d.title);
  const P = (k) => (v) => patch('drills', id, { [k]: v });
  const upcoming = sessionsList().filter((s) => s.date >= today() && inScope(s.cat) && !hasStrength(s)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 12);
  const addTo = (sid) => { const s = S.d.sessions[sid]; patch('sessions', sid, { items: [...(s.items || []), { id: uid(), title: d.title, mode: d.mode || 'game', minutes: num(d.duration), focus: d.focus || '', description: d.description || '', drillId: id }] }); toast('Přidáno do tréninku ' + fmtShort(s.date)); setToSess(false); };
  const dup = () => { const nid = uid(); const c = clone(d); delete c.updatedAt; delete c.updatedBy; delete c.trash; put('drills', nid, { ...c, title: (d.title || 'Cvičení') + ' (kopie)', createdBy: S.me.id, createdAt: Date.now() }); onOpen(nid); toast('Vytvořena kopie'); };
  const bullets = (txt) => (txt || '').split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  return html`<${Modal} full title=${d.title || 'Nové cvičení'} onClose=${onClose} footer=${html`
    ${d.trash ? html`<${ConfirmBtn} confirm="Smazat natrvalo?" onConfirm=${() => { onClose(); del('drills', id); }}>Smazat<//>` : html`<${ConfirmBtn} confirm="Přesunout do koše?" onConfirm=${() => { onClose(); trashDrill(id); }}>Smazat<//>`}
    <${Btn} icon="copy" onClick=${dup}>Duplikovat<//>
    <${Btn} icon="download" onClick=${() => offerDownload(`cviceni-${(d.title || 'bez-nazvu').replace(/[^\w-]+/g, '-')}.json`, JSON.stringify({ kind: 'fbc-drill', drill: d }, null, 2))}>Export<//>
    <span class="grow"></span>
    <${Seg} value=${edit ? 'edit' : 'view'} onChange=${(v) => setEdit(v === 'edit')} options=${[['view', 'Náhled'], ['edit', 'Upravit']]} />
    <div class="menu-w"><${Btn} icon="cal" onClick=${() => setToSess(!toSess)}>Do tréninku<//>${toSess && html`<div class="menu menu-up">${upcoming.map((s) => html`<button type="button" class="menu-i" onClick=${() => addTo(s.id)}>${relDay(s.date)} · ${catById(s.cat).short} · ${sessionTitle(s)}</button>`)}${!upcoming.length && html`<span class="menu-i muted">Žádný naplánovaný trénink</span>`}</div>`}</div>
    <${Btn} kind="primary" onClick=${onClose}>Hotovo<//>`}>
    ${!edit ? html`<div class="tview">
      <div class="tview-board">${hasDiagram(d) ? html`<${BoardView} board=${d.board} />${drillVideo(d) && html`<${DrillVideo} d=${d} />`}` : drillVideo(d) ? html`<${DrillVideo} d=${d} />` : html`<div class="board-empty board-empty-big">${d.hasXpsImage ? html`<span><b>Diagram je zatím jen v XPS jako obrázek.</b><br />Upravit → nakresli rozestavení a přidej kroky.</span>` : 'Bez diagramu'}</div>`}</div>
      <aside class="tview-side">
        <span class="eyebrow">${(sectionsFor(drillDomain(d))[drillSection(d)] || { label: 'Nezařazené' }).label}${drillTopic(d) ? ' · ' + drillTopic(d) : ''}${d.duration ? ' · ' + d.duration + ' min' : ''}</span>
        <span class="dtags">${d.phase && html`<span class="dtag">${d.phase}</span>`}${d.players && html`<span class="dtag">${d.players}</span>`}${d.intensity && html`<span class=${'dtag int-' + d.intensity}>${(INTENSITY.find((x) => x[0] === d.intensity) || [])[1]} intenzita</span>`}${d.area && html`<span class="dtag">${d.area}</span>`}</span>
        ${d.focus && html`<p class="lead">${d.focus}</p>`}
        ${d.description && html`<div class="pre">${d.description}</div>`}
        ${bullets(d.coachingPoints).length > 0 && html`<div><div class="field-l">Trenérské body</div><ul class="bul">${bullets(d.coachingPoints).map((l) => html`<li>${l}</li>`)}</ul></div>`}
        ${d.variations && html`<div><div class="field-l">Varianty a progrese</div><div class="pre">${d.variations}</div></div>`}
        ${d.equipment && html`<div class="kv"><span>Pomůcky</span><b>${d.equipment}</b></div>`}
        ${(d.sourceName || d.sourceUrl) && html`<div class="kv"><span>Zdroj</span>${safeUrl(d.sourceUrl) ? html`<a class="link" href=${safeUrl(d.sourceUrl)} target="_blank" rel="noopener">${d.sourceName || 'odkaz'} ↗</a>` : html`<b>${d.sourceName}</b>`}</div>`}
      </aside>
    </div>` : html`<div class="drill-ed">
      <div class="drill-form">
        <${Field} label="Název"><${TF} value=${d.title} placeholder="Např. Rozehrávka 2–1–2" onCommit=${P('title')} /><//>
        <div class="form-grid">
          <${DrillSectionFields} id=${id} d=${d} />
          <${Field} label="Fáze hry"><${Sel} value=${d.phase} onChange=${P('phase')} placeholder="—" options=${DRILL_PHASES} /><//>
          <${Field} label="Typ bloku"><${Sel} value=${d.mode || 'game'} onChange=${P('mode')} options=${Object.entries(ITEM_MODES)} /><//>
          <${Field} label="Délka · min"><${TF} value=${d.duration} inputMode="numeric" onCommit=${(v) => P('duration')(num(v))} /><//>
          <${Field} label="Počet hráčů"><${TF} value=${d.players} placeholder="4 na 4 + 2" onCommit=${P('players')} /><//>
          <${Field} label="Intenzita"><${Sel} value=${d.intensity} onChange=${P('intensity')} placeholder="—" options=${INTENSITY} /><//>
          <${Field} label="Prostor"><${TF} value=${d.area} placeholder="Celé hřiště, třetina…" onCommit=${P('area')} /><//>
          <${Field} label="Dostupnost"><${CatSelect} allowClub value=${d.scope === 'club' ? '' : d.scope} onChange=${(v) => P('scope')(v || 'club')} /><//>
        </div>
        <${Field} label="Zaměření" wide><${TF} value=${d.focus} onCommit=${P('focus')} /><//>
        <${Field} label="Organizace a pravidla" wide><${TF} multiline rows=${5} value=${d.description} onCommit=${P('description')} /><//>
        <${Field} label="Trenérské body (jeden na řádek)" wide><${TF} multiline rows=${4} value=${d.coachingPoints} onCommit=${P('coachingPoints')} /><//>
        <${Field} label="Varianty, progrese a regrese" wide><${TF} multiline rows=${3} value=${d.variations} onCommit=${P('variations')} /><//>
        <div class="form-grid"><${Field} label="Pomůcky"><${TF} value=${d.equipment} onCommit=${P('equipment')} /><//><${Field} label="Zdroj / odkaz"><${TF} value=${d.sourceUrl || d.sourceName} onCommit=${(v) => (safeUrl(v) ? P('sourceUrl')(v) : P('sourceName')(v))} /><//></div>
      </div>
      <div class="drill-board"><${BoardEditor} board=${d.board} onChange=${(b) => patch('drills', id, { board: b })} /></div>
    </div>`}
  <//>`;
}
