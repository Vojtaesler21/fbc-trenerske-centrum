"use strict";
/* ============================================================
   75 · ROZESTAVENÍ V ZÁPASE (dorost) — útok 1-3-1, obrana 1-2-2 (1. lajna) a W 2-1-2 (2. lajna): kdo kde má být
   Sestava: lineups/<id>.forms[<id lajny>] = { def: '122' | 'w212', m131 | m122 | mw212: { role: místo v lajně } } — jen odchylky od výchozího.
   Upravené texty úkolů platí pro všechny zápasy: cfg/rozestaveni.t[systém][role].
   1-3-1 a 1-2-2 vychází z Playbooku Dorost A, W 2-1-2 je návrh.
   Souřadnice: hřiště 1000 × 500, útočíme doprava, levá strana je nahoře.
   ============================================================ */
/* role: [klíč, název, výchozí místo v lajně, úkol]; kroky: n název, p pozice rolí, o soupeři, b míček */
const FORMATIONS = {
  131: {
    name: '1-3-1', phase: 'utok', slogan: 'Navaž soupeře → najdi volného. Zavřeno? Nahoru, nebo změna strany.',
    roles: [
      ['P', 'Point', 'c', 'Zadní opora a poslední pojistka. Rozehrává, čte tlak, vybírá stranu a mění ji, když je zavřeno.'],
      ['KL', 'Levá kapsa', 'ld', 'Drží šířku u levého mantinelu za přední dvojicí soupeře. Přijímá, střílí, přihrává do slotu. Na slabé straně útočí na zadní tyč.'],
      ['S', 'Slot', 'rw', 'Uprostřed mezi soupeři. Pořád se rozhlíží, spojuje strany a doplňuje trojúhelníky.'],
      ['KP', 'Pravá kapsa', 'rd', 'Drží šířku u pravého mantinelu a váže soupeře. Přijímá, střílí, přihrává do slotu. Na slabé straně útočí na zadní tyč.'],
      ['H', 'Hloubka', 'lw', 'Nejvýš u soupeřovy branky: zadní tyč, clona, dorážka. Odskakuje za obránce nebo do rohu.'],
    ],
    steps: [
      { n: 'Základní postavení: 4 na 3', b: [360, 268], p: { P: [337, 250], KL: [587, 65], S: [612, 250], KP: [587, 435], H: [857, 300] }, o: [[495, 155], [495, 345], [695, 165], [705, 340], [800, 225]] },
      { n: 'Míček v pravé kapse: zakončení', b: [752, 458], p: { P: [537, 262], KL: [795, 115], S: [715, 265], KP: [775, 440], H: [880, 185] }, o: [[835, 130], [725, 385], [800, 300], [625, 157], [620, 365]] },
      { n: 'Hloubka do rohu: 2 na 1', b: [950, 452], p: { P: [537, 350], KL: [687, 100], S: [732, 352], KP: [762, 450], H: [930, 430] }, o: [[825, 200], [815, 385], [770, 280], [612, 145], [612, 290]] },
    ],
  },
  122: {
    name: '1-2-2', phase: 'obrana', slogan: 'Jeden hrot na míček, druhý do středu. Na spouštěč všichni najednou.',
    roles: [
      ['HL', 'Levý hrot', 'lw', 'Podle strany míčku jde na míček, nebo zavírá střed. Při napadání vystoupí za bránu a hlídá mezeru. Na vlastní polovině doplňuje střed.'],
      ['HP', 'Pravý hrot', 'rw', 'Podle strany míčku jde na míček, nebo zavírá střed. Při napadání odřízne hru za bránou a tlačí soupeře k mantinelu. Na vlastní polovině zůstává výš jen při dobrém tlaku v rohu.'],
      ['PL', 'Levý podhrot', 'c', 'Chrání osu. U míčku výš, na slabé straně dovnitř. Před vlastní bránou zajišťuje slot.'],
      ['PP', 'Pravý podhrot', 'rd', 'U míčku výš, na slabé straně dovnitř. Zavírá příjem po straně už s přihrávkou.'],
      ['SF', 'Safety', 'ld', 'Poslední před brankou. Jistí osu a řídí společný tlak. Při pokračování do rohu jde do rohu.'],
    ],
    steps: [
      { n: 'Výchozí postavení', b: [862, 375], p: { HL: [750, 170], HP: [750, 330], PL: [625, 187], PP: [625, 320], SF: [520, 250] }, o: [[870, 155], [870, 350], [705, 438], [680, 70], [575, 250]] },
      { n: 'Napadání: míček na naší pravé straně', b: [705, 462], p: { HL: [930, 180], HP: [838, 315], PL: [635, 205], PP: [675, 385], SF: [520, 260] }, o: [[870, 130], [885, 355], [715, 438], [680, 70], [578, 255]] },
      { n: 'Střed hřiště: míček na naší pravé straně', b: [612, 425], p: { HL: [510, 212], HP: [585, 388], PL: [405, 195], PP: [415, 330], SF: [287, 250] }, o: [[635, 435], [680, 100], [462, 250], [400, 458], [180, 250]] },
      { n: 'Vlastní polovina: míček v rohu', b: [58, 462], p: { HL: [295, 175], HP: [325, 312], PL: [170, 250], PP: [238, 380], SF: [105, 390] }, o: [[72, 440], [125, 290], [175, 137], [388, 375], [400, 187]] },
    ],
  },
  w212: {
    name: 'W 2-1-2', phase: 'obrana', draft: 1, slogan: 'Dva napadají, střed čte hru, dva jistí.',
    roles: [
      ['WL', 'Levý útočník', 'lw', 'Na své straně jde na míček a tlačí soupeře k mantinelu. Na slabé straně se stáhne dovnitř a zavírá přenesení. Na vlastní polovině padá níž a pomáhá před slotem.'],
      ['WP', 'Pravý útočník', 'rw', 'Na své straně jde na míček a tlačí soupeře k mantinelu. Na slabé straně se stáhne dovnitř a zavírá přenesení. Na vlastní polovině padá níž a pomáhá před slotem.'],
      ['WS', 'Střed', 'c', 'Spojuje obě dvojice. Posouvá se za míčkem, zavírá přihrávku středem a před vlastní bránou hlídá slot.'],
      ['OL', 'Levý obránce', 'ld', 'Na straně míčku vystupuje na pas podél mantinelu a jde do rohu. Na slabé straně se stáhne doprostřed a jistí.'],
      ['OP', 'Pravý obránce', 'rd', 'Na straně míčku vystupuje na pas podél mantinelu a jde do rohu. Na slabé straně se stáhne doprostřed a jistí.'],
    ],
    steps: [
      { n: 'Výchozí postavení: písmeno W', b: [862, 375], p: { WL: [735, 110], WP: [735, 390], WS: [645, 250], OL: [510, 165], OP: [510, 335] }, o: [[870, 155], [870, 350], [705, 458], [680, 50], [575, 250]] },
      { n: 'Napadání: míček na naší pravé straně', b: [862, 430], p: { WL: [795, 235], WP: [812, 385], WS: [685, 315], OL: [520, 220], OP: [630, 405] }, o: [[870, 155], [875, 408], [700, 445], [680, 70], [585, 260]] },
      { n: 'Střed hřiště: míček na naší pravé straně', b: [612, 425], p: { WL: [515, 185], WP: [585, 388], WS: [460, 295], OL: [330, 215], OP: [378, 385] }, o: [[635, 435], [680, 100], [525, 265], [420, 455], [270, 250]] },
      { n: 'Vlastní polovina: míček v rohu', b: [58, 462], p: { WL: [285, 190], WP: [290, 360], WS: [190, 275], OL: [135, 225], OP: [105, 390] }, o: [[72, 440], [140, 285], [175, 137], [388, 395], [400, 187]] },
    ],
  },
};
const hasFormations = (cat) => cat === 'dor' || /\bdorost/.test(normTxt(catById(cat).name));
const defOfLine = (l, ln, i) => { const f = (l.forms || {})[ln.id] || {}; return FORMATIONS[f.def] ? f.def : i === 1 ? 'w212' : '122'; };
/* role → místo v lajně (výchozí + úpravy z téhle sestavy) */
const formMap = (l, ln, sys) => ({ ...Object.fromEntries(FORMATIONS[sys].roles.map(([k, , slot]) => [k, slot])), ...((((l.forms || {})[ln.id]) || {})['m' + sys] || {}) });
const formTask = (sys, k, def) => { const t = ((S.d.cfg.rozestaveni || {}).t || {})[sys] || {}; return t[k] || def; };
function saveFormTask(sys, k, v) {
  const t = { [sys]: { [k]: v.trim() } };
  if (S.d.cfg.rozestaveni) patch('cfg', 'rozestaveni', { t }); else put('cfg', 'rozestaveni', { t });
}
const slotLabel = (k) => (LINE_SLOTS.find(([x]) => x === k) || ['', k])[1];
const formSurname = (pid) => (pid ? playerName(pid).trim().split(/\s+/).pop() : '');
function formBoard(sys, ln, map) {
  const goals = emptyBoard().steps[0].equipment;
  return { version: 1, goalsInEquipment: true, steps: FORMATIONS[sys].steps.map((st, i) => ({
    id: sys + i, name: st.n, drawings: [], equipment: goals,
    players: [
      ...st.o.map(([x, y], n) => ({ id: 'o' + n, team: 'B', x, y })),
      ...FORMATIONS[sys].roles.map(([k]) => ({ id: k, team: 'A', number: slotLabel(map[k]), name: formSurname((ln.slots || {})[map[k]]), x: st.p[k][0], y: st.p[k][1] })),
      { id: 'ball', team: 'ball', x: st.b[0], y: st.b[1] },
    ],
  })) };
}

function LineFormations({ l, id }) {
  const lines = l.lines || [];
  const [cur, setCur] = useState(null);
  const [phase, setPhase] = useState('utok');
  const [edit, setEdit] = useState(false);
  const i = Math.max(0, lines.findIndex((x) => x.id === cur));
  const ln = lines[i];
  if (!ln) return null;
  const def = defOfLine(l, ln, i);
  const sys = phase === 'utok' ? '131' : def;
  const f = FORMATIONS[sys];
  const map = formMap(l, ln, sys);
  const save = (x) => patch('lineups', id, { forms: { [ln.id]: x } });
  /* vybrané místo si s původním prohodí roli, ať nikdo nechybí ani není dvakrát */
  const assign = (role, slot) => {
    const other = Object.keys(map).find((k) => map[k] === slot);
    save({ ['m' + sys]: { ...map, [other]: map[role], [role]: slot } });
  };
  const opts = LINE_SLOTS.map(([k, lab]) => [k, lab + ((ln.slots || {})[k] ? ' · ' + playerName(ln.slots[k]) : '')]);
  return html`<${Card} title="Rozestavení" eyebrow="Kdo kde má být" actions=${html`<${Btn} small icon=${edit ? 'check' : 'edit'} onClick=${() => setEdit(!edit)}>${edit ? 'Hotovo' : 'Upravit'}<//>`}>
    <div class="stack">
      <div class="row gap-s wrap">
        <${Seg} value=${ln.id} onChange=${setCur} options=${lines.map((x) => [x.id, x.name || 'Lajna'])} />
        <${Seg} value=${phase} onChange=${setPhase} options=${[['utok', 'Útok 1-3-1'], ['obrana', 'Obrana ' + FORMATIONS[def].name]]} />
      </div>
      ${phase === 'obrana' && edit && html`<div class="row gap-s wrap"><span class="muted small">Obrana této lajny:</span><${Seg} small value=${def} onChange=${(v) => save({ def: v })} options=${['122', 'w212'].map((k) => [k, FORMATIONS[k].name])} /></div>`}
      <p class="form-slogan">${f.slogan} ${f.draft && html`<${Pill} tone="warn">Návrh ke kontrole<//>`}</p>
      <div class="form-wrap">
        <div><${BoardView} key=${sys} board=${formBoard(sys, ln, map)} /><p class="muted small">Útočíme doprava (na telefonu dolů). Popisek v kroužku je místo v lajně, bílí jsou soupeř.</p></div>
        <ul class="form-roles">${f.roles.map(([k, name, , task]) => { const pid = (ln.slots || {})[map[k]]; return html`<li key=${sys + k}>
          <span class="form-p">${slotLabel(map[k])}</span>
          <div class="grow"><b>${name}</b><span class="muted">${' · ' + (pid ? playerName(pid) : 'neobsazeno')}</span>
            ${edit ? html`<${Sel} value=${map[k]} options=${opts} onChange=${(v) => v && v !== map[k] && assign(k, v)} /><${TF} multiline rows=${3} ariaLabel=${'Úkol: ' + name} value=${formTask(sys, k, task)} onCommit=${(v) => saveFormTask(sys, k, v)} />` : html`<p>${formTask(sys, k, task)}</p>`}
          </div></li>`; })}</ul>
      </div>
      ${edit && html`<p class="muted small">Obsazení rolí platí jen pro tento zápas a lajnu. Texty úkolů jsou společné pro všechny zápasy, prázdný text vrátí původní.</p>`}
    </div>
  <//>`;
}
