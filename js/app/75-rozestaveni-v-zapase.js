"use strict";
/* ============================================================
   75 · ROZESTAVENÍ V ZÁPASE (dorost) — útok 1-3-1, obrana 1-2-2 (1. lajna) a W 2-1-2 (2. lajna): kdo kde hraje a co má dělat
   Situace, pozice a úkoly jsou v 76 (PLAYBOOK_DOR). Post = místo v lajně (LINE_SLOTS).
   Lajny nahoře (lines.slots), útok a obrana jsou tři samostatná obsazení, změna jednoho nemění ostatní.
   lineups/<id>.forms[<id lajny>] = { def: '122' | 'w212', a: útok { místo: hráč | '' }, d: obrana { místo: hráč | '' } }.
   Starší zápasy a/d nemají: ukazují se podle lajny (a starých odchylek u/o) a první změna sestavy je takhle uloží (formFreeze).
   Náhradníci: lineups/<id>.subs = [hráč]. Individuální úkol hráče (dovednost na připomenutí): lineups/<id>.focus[hráč], píše se v 77 a hráč dostane jen svůj.
   Videa z našich zápasů: úložiště `assets` pod náhodným názvem, cfg/rozestaveni.v[situace] = ten název; odkaz vidí jen přihlášení, do repa nepatří.
   Upravené texty úkolů platí pro všechny zápasy: cfg/rozestaveni.t[situace][místo].
   ============================================================ */
const FORM_SLOTS = ['lw', 'c', 'rw', 'ld', 'rd']; // pořadí postů v 76
const FORM_DEF = { 122: 'Obrana 1-2-2', w212: 'Obrana W 2-1-2' };
const FORM_ROLES = {
  131: ['Hloubka', 'Point', 'Slot', 'Levá kapsa', 'Pravá kapsa'],
  122: ['Levý hrot', 'Levý podhrot', 'Pravý hrot', 'Safety', 'Pravý podhrot'],
  w212: ['Druhé křídlo', 'Centr', 'Top', 'Vystupuje u mantinelu', 'Poslední, u branky'],
};
const hasFormations = (cat) => cat === 'dor' || /\bdorost/.test(normTxt(catById(cat).name));
/* dorost hraje na dvě lajny; 3. se ukáže, až když ji trenér přidá nebo v ní někdo je */
const newLineNos = (cat) => (hasFormations(cat) ? [1, 2] : [1, 2, 3]);
const linesOf = (l) => (l.lines || []).filter((x, i) => i < 2 || !hasFormations(l.cat) || x.add || Object.values(x.slots || {}).some(Boolean));
const formOf = (l, ln) => (l.forms || {})[ln.id] || {};
const defOfLine = (l, ln, i) => { const d = formOf(l, ln).def; return FORM_DEF[d] ? d : i === 1 ? 'w212' : '122'; };
const formOver = (l, ln, ph) => Object.fromEntries(Object.entries(formOf(l, ln)[ph] || {}).filter(([, v]) => v != null));
const FORM_KEY = { u: 'a', o: 'd' };
const formPlayers = (l, ln, ph) => formOf(l, ln)[FORM_KEY[ph]] || { ...(ln.slots || {}), ...formOver(l, ln, ph) };
const formFull = (w) => Object.fromEntries(FORM_SLOTS.map((k) => [k, w[k] || '']));
/* co ještě není uložené samostatně, uloží se tak, jak je to teď vidět; patří ke každému zápisu do lajn i rozestavení */
function formFreeze(l) {
  const out = {};
  for (const ln of l.lines || []) for (const ph of ['u', 'o']) if (!formOf(l, ln)[FORM_KEY[ph]]) (out[ln.id] = out[ln.id] || {})[FORM_KEY[ph]] = formFull(formPlayers(l, ln, ph));
  return out;
}
const formTask = (sit, i, t = (S.d.cfg.rozestaveni || {}).t) => ((t || {})[sit.id] || {})[FORM_SLOTS[i]] || sit.r[i];
function saveFormTask(sit, i, v) {
  const t = { [sit.id]: { [FORM_SLOTS[i]]: v.trim() === sit.r[i] ? '' : v.trim() } };
  if (S.d.cfg.rozestaveni) patch('cfg', 'rozestaveni', { t }); else put('cfg', 'rozestaveni', { t });
}
const subsOf = (l) => (l.subs || []).filter(Boolean);
/* kdo jde do lajny nahoře, přestává být náhradníkem; koho vystřídal, jde na jeho místo */
const subsSwap = (l, pid, old) => (pid && subsOf(l).includes(pid) ? { subs: subsOf(l).map((x) => (x === pid ? old : x)).filter(Boolean) } : {});
const slotLabel = (k) => (LINE_SLOTS.find(([x]) => x === k) || ['', k])[1];
const formSurname = (pid) => { const n = pid ? playerName(pid).trim() : ''; return n.endsWith('.') ? n : n.split(/\s+/).pop(); }; // hráči vidí spoluhráče zkráceně (Jan N.)
function formBoard(sit, who, me) {
  const goals = emptyBoard().steps[0].equipment;
  const pos = sit.p.map((x) => x); let ball = sit.b;
  const frame = (name, n) => ({
    id: sit.id + n, name, drawings: [], equipment: goals,
    players: [
      ...pos.slice(5).map(([x, y], k) => ({ id: 'o' + k, team: 'B', x, y })),
      ...FORM_SLOTS.map((k, j) => ({ id: k, team: me === k ? 'C' : 'A', number: slotLabel(k), name: formSurname(who[k]), x: pos[j][0], y: pos[j][1] })),
      { id: 'ball', team: 'ball', x: ball[0], y: ball[1] },
    ],
  });
  const steps = [frame('Výchozí postavení', 0)];
  sit.f.forEach(([c, ch], n) => { Object.entries(ch).forEach(([k, v]) => { if (k === 'b') ball = v; else pos[+k] = v; }); steps.push(frame('Krok ' + (c + 1), n + 1)); });
  return { version: 1, goalsInEquipment: true, up: 1, half: sit.v || undefined, steps };
}

/* rozebraná videa z našich zápasů: odkaz je jen v datech aplikace, kdo ho má, video přehraje */
const FORM_VIDS = () => PLAYBOOK_DOR.filter((x) => x.vid);
const FormVideo = ({ id }) => html`<video class="vid-f" key=${id} src=${'/_blob/' + id + '#t=0.1'} controls playsinline preload="metadata"></video>`;
/* trenér vybere všechny soubory najednou, přiřadí se podle názvu */
function FormVideoUpload() {
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState('');
  const have = (S.d.cfg.rozestaveni || {}).v || {}, all = FORM_VIDS();
  const run = async (e) => {
    const files = [...e.target.files]; e.target.value = ''; let ok = 0, why = ''; const bad = []; setMsg('');
    for (const f of files) {
      const x = all.find((q) => f.name.toLowerCase().includes(q.vid));
      if (!x) { bad.push(f.name); why = why || `Název souboru musí obsahovat jedno z: ${all.map((q) => q.vid).join(', ')}.`; continue; }
      setBusy(x.t);
      try { const old = ((S.d.cfg.rozestaveni || {}).v || {})[x.id], up = await ASSETS.upload(f); ok++; const v = { [x.id]: up.id }; if (S.d.cfg.rozestaveni) patch('cfg', 'rozestaveni', { v }); else put('cfg', 'rozestaveni', { v }); if (old) ASSETS.delete(old).catch(() => {}); } catch (e2) { const m = String((e2 && e2.message) || ''); bad.push(f.name); why = e2.code === 'permission_denied' ? 'Na nahrání nemáš práva, nebo jsi odhlášený.' : e2.code === 'unavailable' ? 'Nepodařilo se spojit s úložištěm, zkus to znovu.' : m; }
    }
    setBusy('');
    if (bad.length) setMsg(`Nepovedlo se: ${bad.join(', ')}. ${why}`); toast(`Nahráno: ${ok} z ${files.length}`, bad.length ? 'bad' : undefined);
  };
  return html`<div class="row gap-s wrap"><label class="btn btn-ghost btn-sm"><${Icon} n="upload" size=${14} /><span>${busy ? `Nahrávám: ${busy}…` : 'Nahrát videa'}</span><input type="file" accept="video/mp4,.mp4" multiple hidden disabled=${!!busy || !ASSETS} onChange=${run} /></label><span class="muted small">Nahráno ${all.filter((x) => have[x.id]).length} z ${all.length}. Přiřadí se podle názvu souboru, hráči je uvidí v aplikaci.</span>${msg && html`<div class="alert alert-info"><div>${msg}</div></div>`}</div>`;
}

/* pid = hráčský pohled (77): jen čtení, otevře se na jeho lajně a postu, texty úkolů z l.t */
function LineFormations({ l, id, pid: viewer }) {
  const ro = viewer !== undefined;
  const lines = linesOf(l);
  const [cur, setCur] = useState(() => (viewer && (lines.find((x) => ['u', 'o'].some((ph) => Object.values(formPlayers(l, x, ph)).includes(viewer))) || lines.find((x) => Object.values(x.slots || {}).includes(viewer)) || {}).id) || null);
  const [phase, setPhase] = useState('u');
  const [pickSit, setSit] = useState({}); // systém → situace
  const [mePick, setMe] = useState(null); // null = nevybráno (hráč vidí svůj post)
  const [fi, setFi] = useState(0);
  const [edit, setEdit] = useState(false);
  const [swap, setSwap] = useState(null); // místo, na které se vybírá hráč
  const i = Math.max(0, lines.findIndex((x) => x.id === cur));
  const ln = lines[i];
  if (!ln) return null;
  const def = defOfLine(l, ln, i);
  const sys = phase === 'u' ? '131' : def;
  const vids = (ro ? l.v : (S.d.cfg.rozestaveni || {}).v) || {};
  const sits = PLAYBOOK_DOR.filter((x) => x.ph === sys && (!x.line || x.line === i + 1) && (!x.vid || !ro || vids[x.id])); // hráč vidí jen nahraná videa
  const sit = sits.find((x) => x.id === pickSit[sys]) || sits[0];
  const choose = (x) => { setSit({ ...pickSit, [sys]: x.id }); setFi(0); };
  const groups = [...new Set(sits.map((x) => x.g))];
  const inGroup = sits.filter((x) => x.g === sit.g);
  const who = formPlayers(l, ln, phase);
  const me = mePick != null ? mePick : (viewer && FORM_SLOTS.find((k) => who[k] === viewer)) || '';
  const task = (j) => formTask(sit, j, ro ? l.t || {} : undefined);
  const phName = phase === 'u' ? 'útoku' : 'obraně';
  const saveForm = (x) => patch('lineups', id, { forms: { [ln.id]: x } });
  const savePhase = (w) => { const fz = formFreeze(l); patch('lineups', id, { forms: { ...fz, [ln.id]: { ...fz[ln.id], [FORM_KEY[phase]]: formFull(w) } } }); };
  /* v jedné lajně stojí hráč jen na jednom postu, proto se v ní prohodí; jiných lajn, druhé fáze ani sestavy nahoře se to netýká */
  const assign = (pid) => {
    const next = formFull(who), from = pid && FORM_SLOTS.find((k) => next[k] === pid);
    if (from) next[from] = next[swap];
    next[swap] = pid;
    savePhase(next); setSwap(null);
  };
  const inOther = (pid) => { for (const x of lines) if (x.id !== ln.id) { const w = formPlayers(l, x, phase), k = FORM_SLOTS.find((q) => w[q] === pid); if (k) return `hraje i ${x.name || 'jiná lajna'} ${slotLabel(k)}`; } return ''; };
  const canCopy = !ro && !FORM_SLOTS.some((k) => who[k]) && FORM_SLOTS.some((k) => (ln.slots || {})[k]);
  const step = (sit.f[fi - 1] || [-1])[0]; // po přepnutí lajny může mít nová situace míň kroků
  const roles = sit.id === 's1' || !sit.g ? FORM_ROLES[sys] : null; // jinde se role v akci mění, ukazuje se jen post
  const shown = FORM_SLOTS.map((k, j) => [k, j]).filter(([k]) => !me || me === k);
  const inLine = FORM_SLOTS.map((k) => who[k]).filter(Boolean);
  const rest = playersList(l.cat).filter((p) => !inLine.includes(p.id));
  const row = (pid, note) => html`<button type="button" class="list-i list-row" onClick=${() => assign(pid)}><b class="grow">${playerName(pid)}</b><span class="muted small">${note}</span><${AvailDot} pid=${pid} /></button>`;
  /* proběhy a rotace jsou příklady: hrát je může kdokoli, proto bez jmen a úkolů jednotlivých postů */
  const posts = sit.x ? null : html`<div class="row gap-s wrap"><span class="muted small">Můj post:</span><${Seg} small value=${me} onChange=${setMe} options=${[['', 'Všichni'], ...FORM_SLOTS.map((k) => [k, slotLabel(k)])]} /></div>
          <div class="form-posts">${shown.map(([k, j]) => html`<div key=${sit.id + k} class=${cls('form-post', me === k && 'on')}>
            <span class="form-p">${slotLabel(k)}</span>
            <div class="grow"><b>${who[k] ? playerName(who[k]) : 'Neobsazeno'}</b>${roles && html`<span class="muted">${' · ' + roles[j]}</span>`}
              ${edit ? html`<${TF} multiline rows=${2} ariaLabel=${'Úkol: ' + slotLabel(k)} value=${task(j)} onCommit=${(v) => saveFormTask(sit, j, v)} />` : html`<p class="form-task">${task(j)}</p>`}</div>
            ${!ro && html`<${Btn} small onClick=${() => { setSwap(k); }}>${who[k] ? 'Změnit' : 'Vybrat'}<//>`}
          </div>`)}</div>`;
  return html`<${Card} title="Rozestavení" eyebrow="Kdo kde hraje a co má dělat" actions=${!ro && html`<${Btn} small icon=${edit ? 'check' : 'edit'} onClick=${() => setEdit(!edit)}>${edit ? 'Hotovo' : 'Upravit úkoly'}<//>`}>
    <div class="stack">
      <div class="row gap-s wrap">
        <${Seg} value=${ln.id} onChange=${setCur} options=${lines.map((x) => [x.id, x.name || 'Lajna'])} />
        <${Seg} value=${phase} onChange=${(v) => { setPhase(v); setFi(0); }} options=${[['u', 'Útok 1-3-1'], ['o', FORM_DEF[def]]]} />
      </div>
      ${phase === 'o' && edit && html`<div class="row gap-s wrap"><span class="muted small">Jak tahle lajna brání:</span><${Seg} small value=${def} onChange=${(v) => saveForm({ def: v })} options=${Object.entries(FORM_DEF)} /></div>`}
      ${groups.length > 1 && html`<div class="chips form-chips">${groups.map((g) => html`<button type="button" class=${cls('chip', g === sit.g && 'on')} onClick=${() => choose(sits.find((x) => x.g === g))}>${g}</button>`)}</div>`}
      ${inGroup.length > 1 && html`<div class="chips form-chips">${inGroup.map((x) => html`<button type="button" class=${cls('chip chip-s', x === sit && 'on')} onClick=${() => choose(x)}>${x.t}</button>`)}</div>`}
      <div><h3>${sit.t}</h3><p class="form-slogan">${sit.s}</p>${sit.k && html`<p class="muted small"><b>Kdy:</b> ${sit.k}</p>`}</div>
      ${ro && posts}
      <div class=${cls('form-wrap', sit.vid && 'form-vid')}>
        ${sit.vid ? html`<div class="stack">${vids[sit.id] ? html`<${FormVideo} id=${vids[sit.id]} />` : html`<div class="board-empty board-empty-big">Video ještě není nahrané, hráči tuhle ukázku nevidí.</div>`}${!ro && (edit || !vids[sit.id]) && html`<${FormVideoUpload} />`}</div>` : html`<div><${BoardView} key=${sit.id} board=${formBoard(sit, sit.x ? {} : who, sit.x ? '' : me)} onStep=${setFi} /><p class="muted small">Naše brána je dole, útočíme nahoru. Bílí jsou soupeř.</p></div>`}
        <div class="stack">
          ${!ro && posts}
          ${canCopy && html`<div class="row gap-s wrap"><span class="muted small">V ${phName} zatím nikdo není.</span><${Btn} small onClick=${() => savePhase(ln.slots)}>Převzít hráče z lajny nahoře<//></div>`}
          ${sit.z && html`<div class="alert alert-info"><div><b>V rozehrávce vždycky</b><ul class="bul">${sit.z.map((x) => html`<li>${x}</li>`)}</ul></div></div>`}
          ${sit.x && !sit.vid && html`<p class="muted small">Je to příklad. Posty na hřišti jsou jen pro orientaci, zahrát to může kdokoli.</p>`}
          <div><b>${sit.vid ? 'Na co se dívat' : 'Postup'}</b><ol class="form-steps">${sit.c.map((c, n) => html`<li class=${n === step ? 'on' : ''}>${c}</li>`)}</ol></div>
          ${sit.w && html`<p class="small"><b>Zapamatuj si:</b> ${sit.w}</p>`}
          ${edit && html`<p class="muted small">Texty úkolů jsou společné pro všechny zápasy dorostu, prázdný text vrátí původní z playbooku.</p>`}
        </div>
      </div>
    </div>
    ${swap && html`<${Modal} title=${`${slotLabel(swap)} · kdo tu hraje`} onClose=${() => setSwap(null)}>
      <div class="stack">
        <p class="muted small">Změní se jen ${phase === 'u' ? 'útok' : 'obrana'} téhle lajny. Sestava nahoře ani ${phase === 'u' ? 'obrana' : 'útok'} se nezmění.</p>
        <div class="list">
          ${FORM_SLOTS.filter((k) => k !== swap && who[k]).map((k) => row(who[k], `hraje ${slotLabel(k)}, prohodí se`))}
          ${rest.map((p) => row(p.id, inOther(p.id) || (subsOf(l).includes(p.id) ? 'náhradník' : p.position || '')))}
          ${who[swap] && html`<button type="button" class="list-i" onClick=${() => assign('')}><span class="muted">Uvolnit místo</span></button>`}
        </div>
      </div>
    <//>`}
  <//>`;
}
