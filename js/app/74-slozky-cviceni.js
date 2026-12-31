"use strict";
/* ============================================================
   74 · SLOŽKY CVIČENÍ DOROSTU — strom složek nad zásobníkem (vytvořit, přejmenovat, přesunout), koš, videa u cvičení
   Složky: cfg/cvslozky.nodes[id] = { n: název, p: nadřazená ('' = hlavní), o: pořadí, del: 1 = smazaná }.
   Cvičení: drills/<id>.fid = složka, drills/<id>.trash = kdy šlo do koše.
   Dokud cfg/cvslozky neexistuje, platí FLD_DEFAULT; první úprava ho celý uloží.
   ============================================================ */
const FLD_DEFAULT = (() => {
  const out = {}; let o = 0;
  const add = (id, n, p = '', kids = []) => { out[id] = { n, p, o: ++o }; kids.forEach(([k, kn, kk]) => add(id + '-' + k, kn, id, kk)); };
  const utokZ = [['oz', 'Útok v obranné zóně'], ['sz', 'Útok ve střední zóně'], ['uz', 'Útok v útočné zóně']];
  const obranaZ = [['uz', 'Obrana v útočné zóně'], ['sz', 'Obrana ve střední zóně'], ['oz', 'Obrana v obranné zóně']];
  add('uvod', 'Úvodní blok', '', [['warmup', 'Warmup'], ['baga', 'Přelévané - baga'], ['rozchyt', 'Rozchyt']]);
  add('hlavni', 'Hlavní blok', '', [['male', 'Malé hry'], ['velka', 'Velká hra', [['start', 'Startovací akce'], ['rhs', 'Reálné herní situace (RHS)'], ['scenare', 'Scénáře']]]]);
  add('zaver', 'Závěrečný blok', '', [['cooldown', 'Cooldown']]);
  add('videa', 'Videa');
  add('skills', 'Skills');
  add('spec', 'Speciální situace', '', [['presil', 'Přesilovky'], ['oslab', 'Oslabení'], ['standard', 'Standardní situace']]);
  add('herni', 'Herní rozestavění', '', [
    ['utok', 'Útok', [['131', '1-3-1', utokZ], ['rotace', 'Rotace + Proběhy', utokZ], ['plus1', 'Početní výhoda + 1', utokZ]]],
    ['poz', 'Pozitivní přepínání'],
    ['obrana', 'Obrana', [['w212', 'W 2-1-2 - druhá lajna', obranaZ], ['122', '1-2-2 - první lajna', obranaZ], ['pressing', 'Pressing', obranaZ]]],
    ['neg', 'Negativní přepínání'],
  ]);
  return out;
})();
const FLD_ICON = { uvod: 'flag', hlavni: 'users', zaver: 'heart', videa: 'play', skills: 'target', spec: 'star', herni: 'board' };
const FLD_COLORS = ['var(--t-flo)', 'var(--t-kon)', 'var(--t-reg)', 'var(--t-gym)', 'var(--t-poh)'];
const fldNodes = () => (S.d.cfg.cvslozky && S.d.cfg.cvslozky.nodes) || FLD_DEFAULT;
const fldGet = (id) => { const n = id && fldNodes()[id]; return n && !n.del ? n : null; };
const fldKids = (p) => Object.entries(fldNodes()).filter(([, n]) => !n.del && (n.p || '') === (p || '')).sort((a, b) => (a[1].o || 0) - (b[1].o || 0)).map(([id, n]) => ({ ...n, id }));
/* celý strom popořadě: [{ id, n, depth, path }] */
function fldTree(p = '', depth = 0, pre = '') {
  return depth > 12 ? [] : fldKids(p).flatMap((f) => { const path = pre ? pre + ' › ' + f.n : f.n; return [{ ...f, depth, path }, ...fldTree(f.id, depth + 1, path)]; });
}
const fldUnder = (id) => [id, ...fldTree(id).map((f) => f.id)];
function fldCrumbs(id) { const out = []; let n = fldGet(id); for (let i = 0; n && i < 13; i++) { out.unshift({ ...n, id }); id = n.p; n = fldGet(id); } return out; }
const fldRootOf = (id) => (fldCrumbs(id)[0] || {}).id;
const fldOptions = () => fldTree().map((f) => [f.id, '\u2003'.repeat(f.depth) + f.n]);
function fldSave(changes) {
  if (S.d.cfg.cvslozky && S.d.cfg.cvslozky.nodes) patch('cfg', 'cvslozky', { nodes: changes });
  else put('cfg', 'cvslozky', { nodes: deepMerge(clone(FLD_DEFAULT), clone(changes)) });
}
function fldCreate(name, p) { const id = 'f' + uid().slice(0, 8); fldSave({ [id]: { n: name, p: p || '', o: Date.now() } }); return id; }
/* smazání složky nic neztratí: cvičení i podsložky se posunou o úroveň výš */
function fldRemove(id) {
  const up = (fldGet(id) || {}).p || '';
  quiet(() => Object.entries(S.d.drills).filter(([, d]) => d.fid === id).forEach(([k]) => patch('drills', k, { fid: up })));
  fldSave({ ...Object.fromEntries(fldKids(id).map((f) => [f.id, { p: up }])), [id]: { del: 1 } });
}

const drillLive = (d) => !d.trash;
const drillDorost = (d) => d.fid != null || d.team === 'Dorost A' || d.scope === 'dor';
const hasDiagram = (d) => !!(d && d.board && d.board.steps && d.board.steps.length);
/* odkaz na video u cvičení: přehratelné v aplikaci, nebo ručně přidané video (třeba Sportfie) */
const canPlay = (u) => !!u && (!!ytId(u) || /\/_blob\/|\.(mp4|webm|mov|m4v)(\?|$)/i.test(u));
const drillVideo = (d) => { const u = d && safeUrl(d.sourceUrl); return u && (canPlay(u) || d.kind === 'video') ? u : null; };
const trashDrill = (id) => { quiet(() => patch('drills', id, { trash: Date.now() })); toast('Přesunuto do koše'); };

function DrillVideo({ d }) {
  const u = drillVideo(d); if (!u) return null;
  const y = ytId(u);
  if (y) return html`<div class="vid-w"><iframe src=${`https://www.youtube-nocookie.com/embed/${y}?rel=0&playsinline=1`} title=${d.title || 'Video'} allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen=${true} referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  if (canPlay(u)) return html`<video class="vid-f" key=${u} src=${u} controls loop muted playsinline preload="metadata"></video>`;
  return html`<div class="board-empty board-empty-big"><a class="btn btn-primary" href=${u} target="_blank" rel="noopener"><${Icon} n="play" size=${16} /><span>Otevřít video</span></a></div>`;
}
/* náhled v kartě: diagram, jinak značka videa */
const DrillThumb = ({ d }) => (hasDiagram(d) ? html`<${BoardView} board=${d.board} compact />`
  : drillVideo(d) ? html`<div class="board-empty dv-thumb"><span class="dv-play"><${Icon} n="play" size=${20} /></span><span>Video</span></div>`
  : html`<div class="board-empty">${d.hasXpsImage ? 'Diagram zatím jen v XPS' : drillDomain(d) === 'pohyb' ? 'Popis bez diagramu' : 'Bez diagramu'}</div>`);

function FolderDialog({ title, name = '', ok, hint, onOk, onClose }) {
  const [v, setV] = useState(name);
  const go1 = (e) => { e.preventDefault(); if (v.trim()) { onOk(v.trim()); onClose(); } };
  return html`<${Modal} title=${title} onClose=${onClose} footer=${html`<span class="grow"></span><${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" disabled=${!v.trim()} onClick=${go1}>${ok}<//>`}>
    <form onSubmit=${go1}><${Field} label="Název složky" hint=${hint}><input class="inp" autofocus value=${v} onInput=${(e) => setV(e.target.value)} /><//></form>
  <//>`;
}
function VideoDialog({ fid, onClose, onOpen }) {
  const [t, setT] = useState(''); const [u, setU] = useState('');
  const url = safeUrl(u.trim());
  const save = (e) => {
    e.preventDefault(); if (!t.trim() || !url) return;
    const id = uid();
    put('drills', id, { kind: 'video', title: t.trim(), sourceUrl: url, sourceName: 'Video', domain: 'florbal', section: 'herni', topic: '', folder: '', focus: '', description: '', mode: 'game', scope: 'club', team: 'Dorost A', fid, board: null, createdBy: S.me.id, createdAt: Date.now() });
    onClose(); onOpen(id);
  };
  return html`<${Modal} title="Přidat video" onClose=${onClose} footer=${html`<span class="grow"></span><${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" disabled=${!t.trim() || !url} onClick=${save}>Přidat<//>`}>
    <form class="stack" onSubmit=${save}><${Field} label="Název"><input class="inp" autofocus value=${t} placeholder="Např. 1. třetina, gól na 2:1" onInput=${(e) => setT(e.target.value)} /><//>
      <${Field} label="Odkaz na video" hint="YouTube a soubory mp4 se přehrají přímo tady, ostatní odkazy (třeba Sportfie) se otevřou v novém okně."><input class="inp" type="url" value=${u} placeholder="https://…" onInput=${(e) => setU(e.target.value)} /><//><button type="submit" hidden></button></form>
  <//>`;
}
/* výběr cílové složky pro cvičení i pro složku */
function MoveDialog({ title, current, skip = [], root, onPick, onClose }) {
  const list = fldTree().filter((f) => !skip.includes(f.id));
  const row = (id, n, depth) => html`<button type="button" key=${id || 'root'} class=${cls('fld-pick', current === id && 'on')} style=${`padding-left:${12 + depth * 20}px`} onClick=${() => { onPick(id); onClose(); }}><${Icon} n=${current === id ? 'check' : 'folder'} size=${16} /><span>${n}</span></button>`;
  return html`<${Modal} title=${title} onClose=${onClose}><div class="fld-picks">${root && row('', root, 0)}${list.map((f) => row(f.id, f.n, f.depth))}</div><//>`;
}

function DrillFolders() {
  const [cur, setCurS] = useState(() => pref.get('fld-cur', ''));
  const setCur = (v) => { setCurS(v); pref.set('fld-cur', v); setQ(''); };
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [dlg, setDlg] = useState(null); // new | rename | move | video | {drill}
  const fv = favs();
  const special = cur === '__none' || cur === '__trash';
  const f = special ? null : fldGet(cur);
  const here = special ? cur : f ? cur : '';
  const visible = Object.entries(S.d.drills).map(([id, d]) => ({ ...d, id })).filter((d) => drillDomain(d) === 'florbal' && (!d.scope || d.scope === 'club' || myCats().includes(d.scope)));
  const all = visible.filter((d) => drillLive(d) && drillDorost(d));
  const trash = visible.filter((d) => d.trash).sort((a, b) => b.trash - a.trash);
  const loose = all.filter((d) => !fldGet(d.fid));
  const count = (id) => { const u = fldUnder(id); return all.filter((d) => u.includes(d.fid)).length; };
  const qn = normTxt(q.trim());
  const found = qn.length >= 2 ? all.filter((d) => normTxt(`${d.title} ${d.focus || ''} ${d.description || ''} ${(fldCrumbs(d.fid) || []).map((x) => x.n).join(' ')}`).includes(qn)) : null;
  const list = (found || (here === '__trash' ? trash : here === '__none' ? loose : here ? all.filter((d) => d.fid === here) : [])).slice();
  if (here !== '__trash' || found) list.sort((a, b) => czSort(a.title || '', b.title || ''));
  const roots = fldKids('');
  const color = (id) => FLD_COLORS[Math.max(0, roots.findIndex((r) => r.id === fldRootOf(id))) % FLD_COLORS.length];
  const kids = found || special ? [] : fldKids(here);
  const inVideos = here && !special && fldRootOf(here) === 'videa';
  const create = () => {
    const id = uid();
    const root = fldRootOf(here);
    put('drills', id, { title: '', domain: 'florbal', section: root === 'skills' ? 'dovednosti' : root === 'uvod' ? 'prucv' : root === 'hlavni' ? 'pruhry' : 'herni', topic: '', folder: '', focus: '', description: '', duration: 10, mode: root === 'uvod' ? 'warmup' : root === 'skills' ? 'skill' : 'game', scope: 'club', team: 'Dorost A', fid: special ? '' : here, board: emptyBoard(), createdBy: S.me.id, createdAt: Date.now() });
    setOpen(id);
  };
  return html`<div class="stack">
    <div class="row between wrap gap-s">
      <div class="crumbs crumbs-lg">
        <button type="button" class=${cls('link', !here && 'is-here')} onClick=${() => setCur('')}>Dorost</button>
        ${special && html`<span>›</span><b>${here === '__trash' ? 'Koš' : 'Nezařazené'}</b>`}
        ${!special && fldCrumbs(here).map((c, i, a) => html`<span>›</span><button type="button" key=${c.id} class=${cls('link', i === a.length - 1 && 'is-here')} onClick=${() => setCur(c.id)}>${c.n}</button>`)}
      </div>
      <div class="row gap-s wrap">
        <input class="inp" style="max-width:240px" placeholder="Hledat v dorostu…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat cvičení dorostu" />
        ${!special && html`<${Btn} icon="folder" onClick=${() => setDlg('new')}>Nová složka<//>`}
        ${here !== '__trash' && (inVideos ? html`<${Btn} kind="primary" icon="plus" onClick=${() => setDlg('video')}>Přidat video<//>` : html`<${Btn} kind="primary" icon="plus" onClick=${create}>Nové cvičení<//>`)}
      </div>
    </div>
    ${f && !found && html`<div class="row gap-s wrap fld-tools"><${Btn} small icon="edit" onClick=${() => setDlg('rename')}>Přejmenovat<//><${Btn} small icon="layers" onClick=${() => setDlg('move')}>Přesunout složku<//><${ConfirmBtn} small confirm="Smazat? Obsah se posune výš" onConfirm=${() => { const up = f.p || ''; fldRemove(here); setCur(up); toast('Složka smazána, obsah zůstal o úroveň výš'); }}>Smazat složku<//></div>`}
    ${here === '__trash' && !found && html`<p class="muted small">Cvičení z koše se nikde jinde neukazují. Můžeš je obnovit, nebo smazat natrvalo.</p>`}
    ${found && html`<div class="muted small">${found.length} výsledků pro „${q}“</div>`}
    ${(kids.length > 0 || (!here && !found)) && html`<div class=${here ? 'topgrid' : 'secgrid'}>
      ${kids.map((k) => { const n = count(k.id); const sub = fldKids(k.id); return here
        ? html`<button type="button" key=${k.id} class="topcard" style=${`--sc:${color(k.id)}`} onClick=${() => setCur(k.id)}><b>${k.n}</b><span class="muted small">${n} cvičení${sub.length ? ` · ${plural(sub.length, 'podsložka', 'podsložky', 'podsložek')}` : ''}</span></button>`
        : html`<button type="button" key=${k.id} class="seccard" style=${`--sc:${color(k.id)}`} onClick=${() => setCur(k.id)}><span class="seccard-ic"><${Icon} n=${FLD_ICON[k.id] || 'folder'} size=${22} /></span><span class="seccard-n tnum">${n}</span><b>${k.n}</b>${sub.length > 0 && html`<span class="seccard-t">${sub.slice(0, 5).map((x) => html`<span>${x.n}</span>`)}${sub.length > 5 && html`<span>+${sub.length - 5}</span>`}</span>`}</button>`; })}
      ${!here && loose.length > 0 && html`<button type="button" class="seccard seccard-muted" style="--sc:var(--t-jin)" onClick=${() => setCur('__none')}><span class="seccard-ic"><${Icon} n="folder" size=${22} /></span><span class="seccard-n tnum">${loose.length}</span><b>Nezařazené</b><span class="muted small">Cvičení dorostu bez složky</span></button>`}
      ${!here && trash.length > 0 && html`<button type="button" class="seccard seccard-muted" style="--sc:var(--t-jin)" onClick=${() => setCur('__trash')}><span class="seccard-ic"><${Icon} n="trash" size=${22} /></span><span class="seccard-n tnum">${trash.length}</span><b>Koš</b><span class="muted small">Obnovit nebo smazat natrvalo</span></button>`}
    </div>`}
    ${list.length > 0 && html`<div class="dgrid">${list.map((d) => html`<div class="fld-cell" key=${d.id}>
      <${DrillCard} d=${d} fv=${fv} onOpen=${() => setOpen(d.id)} />
      <div class="fld-cell-b">${d.trash
        ? html`<${Btn} small icon="check" onClick=${() => { quiet(() => patch('drills', d.id, { trash: null })); toast('Obnoveno'); }}>Obnovit<//><${ConfirmBtn} small confirm="Opravdu natrvalo?" onConfirm=${() => del('drills', d.id)}>Smazat<//>`
        : html`<${Btn} small icon="folder" onClick=${() => setDlg({ drill: d.id })}>${found && fldGet(d.fid) ? fldGet(d.fid).n : 'Přesunout'}<//><${ConfirmBtn} small confirm="Do koše?" onConfirm=${() => trashDrill(d.id)}>${null}<//>`}</div>
    </div>`)}</div>`}
    ${!list.length && !kids.length && (here || found) && html`<${Empty} icon="folder" title=${found ? 'Nic nenalezeno' : 'Složka je zatím prázdná'}>${found ? 'Zkus jiný výraz.' : inVideos ? 'Přidej video odkazem, nebo založ podsložku.' : 'Přidej cvičení, přesuň sem hotové, nebo založ podsložku.'}<//>`}
    ${dlg === 'new' && html`<${FolderDialog} title=${here ? 'Nová podsložka v „' + f.n + '“' : 'Nová hlavní složka'} ok="Vytvořit" hint=${inVideos ? 'Např. 30. 1. 2027 · Písek' : ''} onClose=${() => setDlg(null)} onOk=${(n) => { setCur(fldCreate(n, here)); toast('Složka vytvořena'); }} />`}
    ${dlg === 'rename' && f && html`<${FolderDialog} title="Přejmenovat složku" name=${f.n} ok="Uložit" onClose=${() => setDlg(null)} onOk=${(n) => fldSave({ [here]: { n } })} />`}
    ${dlg === 'move' && f && html`<${MoveDialog} title=${'Kam přesunout „' + f.n + '“'} root="Mezi hlavní složky" current=${f.p || ''} skip=${fldUnder(here)} onClose=${() => setDlg(null)} onPick=${(p) => fldSave({ [here]: { p } })} />`}
    ${dlg === 'video' && html`<${VideoDialog} fid=${here} onClose=${() => setDlg(null)} onOpen=${setOpen} />`}
    ${dlg && dlg.drill && S.d.drills[dlg.drill] && html`<${MoveDialog} title=${'Kam přesunout „' + (S.d.drills[dlg.drill].title || 'cvičení') + '“'} current=${S.d.drills[dlg.drill].fid} onClose=${() => setDlg(null)} onPick=${(p) => { quiet(() => patch('drills', dlg.drill, { fid: p })); toast('Přesunuto: ' + fldGet(p).n); }} />`}
    ${open && S.d.drills[open] && html`<${DrillEditor} id=${open} onClose=${() => setOpen(null)} onOpen=${setOpen} />`}
  </div>`;
}

/* Florbalová cvičení: Složky dorostu | Celý klub */
function DrillHome() {
  const [v, setV] = useState(() => pref.get('dl-view', '') || (myCats().includes('dor') && inScope('dor') ? 'slozky' : 'karty'));
  return html`<div class="stack"><${Seg} value=${v} onChange=${(x) => { setV(x); pref.set('dl-view', x); }} options=${[['slozky', 'Složky dorostu'], ['karty', 'Celý klub']]} />${v === 'slozky' ? html`<${DrillFolders} />` : html`<${DrillLibrary} />`}</div>`;
}
