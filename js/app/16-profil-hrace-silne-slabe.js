"use strict";
/* ============================================================
   16 · PROFIL HRÁČE (silné/slabé stránky), TĚLESNÁ HMOTNOST,
        KLUBOVÝ ZÁSOBNÍK CVIKŮ (FRS · Westside · kulturistika),
        FYZIO DIAGNOSTIKA A TRÉNINKY NA OMEZENÍ
   ============================================================ */

/* ---------- tělesná hmotnost ---------- */
function playerBW(pid) {
  const p = S.d.players[pid] || {};
  let best = { date: '', v: num(p.weight) };
  for (const e of (S.d.tests[pid] && S.d.tests[pid].entries) || []) {
    const v = e.testId === 'bw' ? num(e.value) : num(e.bodyWeightKg);
    if (v && (e.date || '') >= best.date && (e.date || '') > '') best = { date: e.date, v };
  }
  return best.v || num(p.weight) || null;
}
function setTargetKg(pid, exName, x) {
  if (num(x.pct)) { const rm = best1RM(pid, exName); return rm ? roundPlate((rm * num(x.pct)) / 100) : null; }
  if (num(x.bwx)) { const bw = playerBW(pid); return bw ? roundPlate(bw * num(x.bwx)) : null; }
  return num(x.weightKg);
}

/* ---------- stav kloubů z pohybového vyšetření ---------- */
const GOOD_RANGE = ['Super', 'Dobrý', 'Ok'];
function jointStatus(mv, j) {
  const ks = moveKeys(j).filter((k) => mv[k] && (mv[k].range || (mv[k].sensations || []).length));
  if (!ks.length) return { status: 'none', limited: [], pain: [] };
  const pain = ks.filter((k) => (mv[k].sensations || []).includes('Bolest'));
  const limited = ks.filter((k) => ['Horší', 'Špatná'].includes(mv[k].range) || (mv[k].sensations || []).some((s) => s === 'Blok' || s === 'Pinch') || mv[k].activePassive === 'Ne');
  return { status: pain.length ? 'pain' : limited.length ? 'limited' : 'ok', limited, pain, recorded: ks.length };
}
const JSTATUS = { ok: ['ok', 'Optimální'], limited: ['warn', 'Omezení'], pain: ['bad', 'Bolest'], none: ['mute', 'Nevyšetřeno'] };
const goalOptimal = (v) => v === 'Ano' || v === 'Spíše ano';
const goalTone = (v) => (!v ? 'mute' : goalOptimal(v) ? 'ok' : v === 'Mezi' ? 'warn' : 'bad');

/* ---------- silné a slabé stránky ---------- */
function autoProfile(pid) {
  const st = [], wk = [];
  const c = S.d.cards[pid] || {};
  const mv = c.movement || {};
  for (const j of JOINTS) {
    const s = jointStatus(mv, j);
    if (s.status === 'pain') wk.push(`${j.label}: bolest (${s.pain.map(moveLabel).map((x) => x.replace(j.label + ' ', '')).join(', ')})`);
    else if (s.status === 'limited') wk.push(`${j.label}: omezený rozsah (${s.limited.map(moveLabel).map((x) => x.replace(j.label + ' ', '')).slice(0, 3).join(', ')})`);
    else if (s.status === 'ok' && moveKeys(j).filter((k) => mv[k] && mv[k].range === 'Super').length >= 2) st.push(`${j.label}: výborný rozsah`);
  }
  for (const f of GOAL_STATUS_FIELDS) { const v = (c.goalStatus || {})[f.id]; if (goalOptimal(v)) st.push(`${f.label}: odpovídá cíli`); else if (v === 'Ne' || v === 'Spíše ne') wk.push(`${f.label}: pod cílem`); }
  for (const body of ['lower', 'upper']) {
    const r = relStrength(pid, body); const lab = body === 'lower' ? 'dolní' : 'horní';
    if (r.rel != null) { if (r.rel >= 2) st.push(`Relativní síla ${lab} ${fmtNum(r.rel, 2)}× BW`); else if (r.rel < 1.5) wk.push(`Relativní síla ${lab} ${fmtNum(r.rel, 2)}× BW`); }
  }
  const team = playersList(S.d.players[pid] && S.d.players[pid].cat);
  for (const d of testDefs()) {
    if (d.better === 'none') continue;
    const vals = team.map((p) => ({ id: p.id, v: bestTest(p.id, d) })).filter((x) => x.v != null);
    const me = vals.find((x) => x.id === pid);
    if (!me || vals.length < 4) continue;
    const sorted = vals.map((x) => x.v).sort((a, b) => (d.better === 'lower' ? a - b : b - a));
    const rank = sorted.indexOf(me.v);
    if (rank < Math.ceil(vals.length / 4)) st.push(`${d.name}: top týmu (${fmtNum(me.v, 2)} ${d.unit})`);
    else if (rank >= vals.length - Math.ceil(vals.length / 4)) wk.push(`${d.name}: spodní čtvrtina týmu`);
  }
  return { strengths: st, weaknesses: wk };
}
function StrengthsCard({ pid, compact }) {
  const p = S.d.players[pid];
  const [tS, setTS] = useState('');
  const [tW, setTW] = useState('');
  if (!p) return null;
  const auto = autoProfile(pid);
  const st = p.strengths || [], wk = p.weaknesses || [];
  const add = (key, text, set) => { if (!text.trim()) return; patch('players', pid, { [key]: [...(p[key] || []), { id: uid(), text: text.trim(), date: today() }] }); set(''); };
  const rm = (key, id) => patch('players', pid, { [key]: (p[key] || []).filter((x) => x.id !== id) });
  const col = (title, key, list, autos, tone, val, setVal) => html`<div class=${'sw sw-' + tone}>
    <div class="sw-h"><span class="sw-ic">${tone === 'ok' ? '+' : '−'}</span><b>${title}</b></div>
    <ul class="sw-l">${list.map((x) => html`<li><span class="grow">${x.text}</span><button type="button" class="sw-x" aria-label="Odebrat" onClick=${() => rm(key, x.id)}>×</button></li>`)}
      ${autos.map((x) => html`<li class="sw-auto"><span class="grow">${x}</span><span class="sw-tag">z dat</span></li>`)}
      ${!list.length && !autos.length && html`<li class="muted">Zatím nic. Doplňte vlastní postřeh.</li>`}</ul>
    ${!compact && html`<div class="compose"><input class="inp" value=${val} placeholder=${tone === 'ok' ? 'Např. čtení hry, první krok' : 'Např. hra slabší rukou, stabilita trupu'} aria-label=${title} onInput=${(e) => setVal(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add(key, val, setVal)} /><${Btn} small disabled=${!val.trim()} onClick=${() => add(key, val, setVal)}>Přidat<//></div>`}
  </div>`;
  return html`<${Card} title="Silné a slabé stránky" eyebrow="Trenérský postřeh + automaticky z testů, karty a vyšetření">
    <div class="swg">${col('Silné stránky', 'strengths', st, auto.strengths, 'ok', tS, setTS)}${col('Slabé stránky', 'weaknesses', wk, auto.weaknesses, 'bad', tW, setTW)}</div>
  <//>`;
}

/* ---------- hromadný silový test (vše přes BW) ---------- */
function BulkStrengthForm({ ps, body, onClose }) {
  const lifts = STRENGTH_LIFTS[body] || STRENGTH_LIFTS.lower;
  const [date, setDate] = useState(today());
  const [ex, setEx] = useState(lifts[0]);
  const [rows, setRows] = useState(() => Object.fromEntries(ps.map((p) => [p.id, { kg: '', reps: '1', bw: playerBW(p.id) || '' }])));
  const upd = (pid, f) => setRows({ ...rows, [pid]: { ...rows[pid], ...f } });
  const save = () => {
    let n = 0;
    muteDepth++; try {
    for (const p of ps) {
      const r = rows[p.id]; const kg = num(r.kg); if (!kg) continue;
      const bw = num(r.bw);
      saveTestEntry(p.id, { id: uid(), date, mode: 'strength', body, exercise: ex, loadKg: kg, reps: num(r.reps) || 1, bodyWeightKg: bw, uid: S.me.id });
      if (bw && bw !== num(p.weight)) patch('players', p.id, { weight: bw });
      n++;
    }
    } finally { muteDepth--; }
    logEvent({ topic: 'tests', cat: (ps[0] || {}).cat, title: `Hromadný silový test · ${ex}`, text: `${n} hráčů`, link: 'kondice-maxima' });
    toast(`Uloženo ${n} testů · relativní síla přepočtena podle BW`); onClose();
  };
  return html`<${Modal} wide title="Hromadný silový test" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" onClick=${save}>Uložit<//>`}>
    <div class="form-grid"><${Field} label="Datum"><input type="date" class="inp" value=${date} onChange=${(e) => setDate(e.target.value)} /><//>
      <${Field} label="Cvik"><input class="inp" list="lifts-bulk" value=${ex} onChange=${(e) => setEx(e.target.value)} /><datalist id="lifts-bulk">${[...STRENGTH_LIFTS.lower, ...STRENGTH_LIFTS.upper].map((x) => html`<option value=${x} />`)}</datalist><//></div>
    <div class="tbl-w"><table class="tbl tbl-s"><thead><tr><th>Hráč</th><th>BW · kg</th><th>Zátěž · kg</th><th>Opak.</th><th>≈1RM</th><th>× BW</th></tr></thead><tbody>
      ${ps.map((p) => { const r = rows[p.id]; const rm = e1rm(r.kg, r.reps || 1); const rel = rm && num(r.bw) ? rm / num(r.bw) : null; const band = relBand(rel); return html`<tr><td>${p.name}</td>
        <td><input class="inp inp-xs" inputMode="decimal" value=${r.bw} aria-label=${p.name + ' hmotnost'} onInput=${(e) => upd(p.id, { bw: e.target.value })} /></td>
        <td><input class="inp inp-xs" inputMode="decimal" value=${r.kg} aria-label=${p.name + ' zátěž'} onInput=${(e) => upd(p.id, { kg: e.target.value })} /></td>
        <td><input class="inp inp-xs" inputMode="numeric" value=${r.reps} aria-label=${p.name + ' opakování'} onInput=${(e) => upd(p.id, { reps: e.target.value })} /></td>
        <td class="tnum">${rm ? fmtNum(rm, 1) : '—'}</td><td>${rel ? html`<span class=${'pill pill-' + band.tone}>${fmtNum(rel, 2)}×</span>` : '—'}</td></tr>`; })}
    </tbody></table></div>
    <p class="muted small">BW se předvyplní z posledního vážení. Když ho změníte, uloží se jako nová hmotnost hráče a všechny poměry a zátěže „× BW“ se přepočítají.</p>
  <//>`;
}

/* ---------- klubový zásobník cviků ---------- */
const S3 = (reps, extra = {}) => [1, 2, 3].map(() => ({ reps, ...extra }));
const S4 = (reps, extra = {}) => [1, 2, 3, 4].map(() => ({ reps, ...extra }));
const EX = (name, category, sets, notes, tags = {}) => ({ name, category, defaultSets: sets, notes, ...tags });
const EXERCISE_SEED = [
  // FRS · CARs
  ...[['cervical', 'Krk'], ['shoulder', 'Rameno'], ['elbow', 'Loket'], ['wrist', 'Zápěstí'], ['thoracic', 'Hrudní páteř'], ['spine', 'Páteř (segmentální kočka–kráva)'], ['hip', 'Kyčel'], ['knee', 'Koleno'], ['ankle', 'Kotník']].map(([j, l]) =>
    EX(`CARs – ${l}`, 'FRS · CARs', [{ reps: '3/směr' }], 'Pomalá, maximálně velká rotace na hraně rozsahu. Celé tělo zpevněné (irradiace), pohybuje se jen cílový kloub. Denně.', { joint: j, kind: 'cars' })),
  // FRS · PAILs/RAILs
  ...[['hip', 'ir', 'Kyčel – vnitřní rotace (90/90)'], ['hip', 'er', 'Kyčel – zevní rotace (90/90)'], ['hip', 'flexion', 'Kyčel – flexe / hamstring'], ['hip', 'bent_flexion', 'Kyčel – flexe s pokrčeným kolenem'], ['hip', 'add', 'Třísla – abdukce (žába)'],
    ['shoulder', 'ir', 'Rameno – vnitřní rotace'], ['shoulder', 'er', 'Rameno – zevní rotace'], ['shoulder', 'flexion', 'Rameno – flexe'],
    ['ankle', 'dorsiflexion', 'Kotník – dorzální flexe'], ['ankle', 'plantarflexion', 'Kotník – plantární flexe'], ['knee', 'flexion', 'Koleno – flexe'],
    ['spine', 'flexion', 'Páteř – flexe'], ['spine', 'extension', 'Páteř – extenze'], ['thoracic', 'rotation', 'Hrudní páteř – rotace'], ['cervical', 'rotation', 'Krk – rotace'], ['wrist', 'extension', 'Zápěstí – extenze']].map(([j, m, l]) =>
    EX(`PAILs/RAILs – ${l}`, 'FRS · PAILs/RAILs', [{ reps: '2 min + 2×10 s' }, { reps: '2×10 s' }], '2 min pasivní pozice → PAILs: tlak do podložky 10 s (20→50→80 %) → RAILs: aktivní tah hlouběji do rozsahu 10 s. 1–3× týdně, ne před zápasem.', { joint: j, move: m, kind: 'pails' })),
  // FRS · aktivní rozsah
  EX('Hip lift-offs 90/90 (vnitřní rotace)', 'FRS · aktivní rozsah', S3('5 s × 5'), 'Z pozice 90/90 zvedni zadní holeň a podrž. Bez kompenzace trupem.', { joint: 'hip', move: 'ir', kind: 'liftoff' }),
  EX('Hip lift-offs 90/90 (zevní rotace)', 'FRS · aktivní rozsah', S3('5 s × 5'), 'Přední noha 90/90, zvedni koleno/holeň od země.', { joint: 'hip', move: 'er', kind: 'liftoff' }),
  EX('Hip flexion hovers (sed)', 'FRS · aktivní rozsah', S3('5 × 5 s'), 'V sedu zvedni propnutou nohu nad podložku, pánev neutrální.', { joint: 'hip', move: 'flexion', kind: 'liftoff' }),
  EX('Hamstring lift-offs (seated pike)', 'FRS · aktivní rozsah', S3('5 × 5 s'), 'Sed v předklonu, zvedni paty od země bez ztráty pozice.', { joint: 'hip', move: 'flexion', kind: 'liftoff' }),
  EX('Shoulder lift-offs (vleže na břiše)', 'FRS · aktivní rozsah', S3('5 × 5 s'), 'Paže ve flexi, zvedni od podložky bez prohnutí beder.', { joint: 'shoulder', move: 'flexion', kind: 'liftoff' }),
  EX('Shoulder ER lift-offs', 'FRS · aktivní rozsah', S3('5 × 5 s'), 'Vleže na zádech/bříše, rotace na hranu rozsahu a odlehčení.', { joint: 'shoulder', move: 'er', kind: 'liftoff' }),
  EX('Ankle dorsiflexion lift-offs', 'FRS · aktivní rozsah', S3('8 × 3 s'), 'Klek u zdi, koleno vpřed, aktivně přitahuj špičku.', { joint: 'ankle', move: 'dorsiflexion', kind: 'liftoff' }),
  EX('Segmentace páteře ve stoje', 'FRS · aktivní rozsah', S3('3 pomalé'), 'Obratel po obratli do flexe a zpět.', { joint: 'spine', move: 'segmentation', kind: 'liftoff' }),
  EX('Segmentace pánve (HIMAs v horní pozici)', 'FRS · aktivní rozsah', S3('10'), 'Most, 4 s izometrie nahoře, kontrola pánve.', { joint: 'spine', move: 'segmentation', kind: 'liftoff' }),
  EX('Kinstretch – žába (frog) rocks', 'FRS · aktivní rozsah', S3('8'), 'Aktivní přesuny vpřed–vzad v abdukci kyčlí.', { joint: 'hip', move: 'add', kind: 'liftoff' }),
  // Izometrie / šlachy / reaktivní tkáně
  EX('PIMAs – kotník', 'Izometrie a šlachy', [{ reps: '120 s', weightKg: 'RPE 8–9' }], 'Progresivní izometrie: tlak proti odporu na hraně rozsahu.', { joint: 'ankle', kind: 'iso' }),
  EX('HIMAs – kotník', 'Izometrie a šlachy', [{ reps: '120 s', weightKg: 'RPE 8–9' }], 'Držení na hraně rozsahu proti zátěži.', { joint: 'ankle', kind: 'iso' }),
  EX('PIMAs – kyčel 90/90', 'Izometrie a šlachy', [{ reps: '90 s' }], 'Izometrie v rotaci kyčle na hraně rozsahu.', { joint: 'hip', kind: 'iso' }),
  EX('HIMAs – extenze páteře', 'Izometrie a šlachy', S3('30 s'), 'Multifidus: držení extenze na hraně rozsahu.', { joint: 'spine', kind: 'iso' }),
  EX('Spanish squat – izometrie', 'Izometrie a šlachy', S4('45 s'), 'Šlacha čéšky: holeně kolmo, guma za koleny.', { joint: 'knee', kind: 'iso', reactive: true }),
  EX('Calf raise izometrie (koleno propnuté)', 'Izometrie a šlachy', S4('45 s'), 'Achillova šlacha, vysoká zátěž, plný rozsah.', { joint: 'ankle', kind: 'iso', reactive: true }),
  EX('Copenhagen plank', 'Izometrie a šlachy', S3('20 s/strana'), 'Adduktory, prevence třísel.', { joint: 'hip', kind: 'iso', reactive: true }),
  EX('Nordic hamstring curl', 'Izometrie a šlachy', S3('5'), 'Excentrická kontrola 3–5 s, prevence zadního stehna.', { joint: 'knee', kind: 'ecc', reactive: true }),
  EX('Tibialis raise', 'Izometrie a šlachy', S3('15'), 'Přední holeň, kotník.', { joint: 'ankle', kind: 'ecc', reactive: true }),
  EX('Excentrický dřep na šikmé desce', 'Izometrie a šlachy', S3('8 (4 s dolů)'), 'Šlacha čéšky, pomalá excentrika.', { joint: 'knee', kind: 'ecc', reactive: true }),
  EX('Excentrická fáze na kotník', 'Izometrie a šlachy', S3('60 s'), 'Pomalé spouštění paty z vyvýšení.', { joint: 'ankle', kind: 'ecc', reactive: true }),
  // Westside · Max Effort
  EX('Box Squat', 'Westside · Max Effort', [{ reps: '3' }, { reps: '2' }, { reps: '1' }], 'ME den: práce do 1–3RM, varianty střídat každé 1–3 týdny.'),
  EX('Safety Bar Squat', 'Westside · Max Effort', [{ reps: '3' }, { reps: '2' }, { reps: '1' }], 'ME varianta dřepu, šetří ramena.'),
  EX('Good Morning', 'Westside · Max Effort', S3('5'), 'Zadní řetězec, neutrální páteř.'),
  EX('Deficit Deadlift', 'Westside · Max Effort', S3('3'), 'Start z vyvýšení 3–5 cm.'),
  EX('Rack Pull', 'Westside · Max Effort', S4('5'), 'Tah z výšky kolen.'),
  EX('Trap Bar Deadlift', 'Westside · Max Effort', S4('5', { pct: '75' }), 'Hlavní kyčelní tah pro mládež.'),
  EX('Back Squat', 'Westside · Max Effort', S4('5', { pct: '75' }), ''),
  EX('Front Squat', 'Westside · Max Effort', S4('5', { pct: '70' }), ''),
  EX('Floor Press', 'Westside · Max Effort', S3('3'), 'ME tlak, zamčení loktů.'),
  EX('Close-grip Bench Press', 'Westside · Max Effort', S3('5'), 'Triceps, lockout.'),
  EX('Board Press', 'Westside · Max Effort', S3('3'), 'Částečný rozsah, lockout.'),
  EX('Bench Press', 'Westside · Max Effort', S4('5', { pct: '75' }), ''),
  // Westside · Dynamic Effort
  EX('DE Box Squat (s gumou)', 'Westside · Dynamic Effort', Array.from({ length: 8 }, () => ({ reps: '2', pct: '50' })), 'DE den: 50–60 % 1RM + odpor gum, max. rychlost, pauza 45–60 s. Cíl ≥ 1 m/s.'),
  EX('Speed Pulls (DE Deadlift)', 'Westside · Dynamic Effort', Array.from({ length: 6 }, () => ({ reps: '1', pct: '60' })), 'Explozivní tah, reset mezi opakováními.'),
  EX('DE Bench Press (s gumou)', 'Westside · Dynamic Effort', Array.from({ length: 8 }, () => ({ reps: '3', pct: '50' })), 'Rychlost tlaku, 3 šířky úchopu.'),
  EX('Trap Bar Jump', 'Westside · Dynamic Effort', S4('3', { bwx: '0.3' }), 'Výskok s trap barem 20–40 % BW.'),
  // Westside · doplňky
  EX('Reverse Hyper', 'Westside · doplňky', S3('15'), 'Dekomprese a síla zadního řetězce.'),
  EX('Glute-Ham Raise (GHR)', 'Westside · doplňky', S3('8'), 'Hamstringy v obou funkcích.'),
  EX('Back Extension (45°)', 'Westside · doplňky', S3('12'), ''),
  EX('Sled Drag', 'Westside · doplňky', S4('20 m'), 'GPP, regenerace, bez excentriky.'),
  EX('Band Pull-apart', 'Westside · doplňky', S3('20'), 'Zdraví ramen, mezi sériemi tlaků.'),
  EX('Face Pull', 'Westside · doplňky', S3('15'), ''),
  EX('JM Press', 'Westside · doplňky', S3('10'), 'Triceps.'),
  EX('Belt Squat', 'Westside · doplňky', S3('10'), 'Nohy bez zatížení páteře.'),
  EX('Kettlebell Swing', 'Westside · doplňky', S3('15'), 'Kyčelní záškub.'),
  EX("Farmer's Walk", 'Westside · doplňky', S3('30 m', { bwx: '0.5' }), 'Úchop, trup. Zátěž v každé ruce.'),
  EX('Suitcase Carry', 'Westside · doplňky', S3('20 m/strana'), 'Antilaterální flexe.'),
  EX('Pallof Press', 'Westside · doplňky', S3('10/strana'), 'Antirotace.'),
  EX('Ab Wheel', 'Westside · doplňky', S3('10'), ''),
  EX('Hanging Leg Raise', 'Westside · doplňky', S3('10'), ''),
  // Kulturistika
  ...[['Biceps curl (jednoruč)', 'Paže'], ['Hammer curl', 'Paže'], ['Triceps extenze nad hlavou', 'Paže'], ['Triceps pushdown (kladka)', 'Paže'], ['Upažování s jednoručkami', 'Ramena'], ['Zadní delty – rozpažování v předklonu', 'Ramena'], ['Rozpažky na lavici', 'Hrudník'], ['Tlak jednoručkami na šikmé lavici', 'Hrudník'], ['Stahování kladky (lat pulldown)', 'Záda'], ['Veslování na kladce vsedě', 'Záda'], ['Přítah jednoručky v předklonu', 'Záda'], ['Shyby', 'Záda'], ['Předkopávání (leg extension)', 'Nohy'], ['Zakopávání (leg curl)', 'Nohy'], ['Leg press', 'Nohy'], ['Hip thrust', 'Hýždě'], ['Bulharský dřep', 'Nohy'], ['Výpady v chůzi', 'Nohy'], ['Výstupy na bednu', 'Nohy'], ['Výpony na lýtka', 'Lýtka']].map(([n, g]) =>
    EX(n, `Kulturistika · ${g}`, S3('10–12'), 'Hypertrofie: 8–15 opakování, 1–2 opakování v rezervě, kontrolovaná excentrika.')),
  // Plyometrie a rychlost
  ...[['Pogo jumps', '3 × 20', 'Krátký kontakt, tuhý kotník.'], ['Snap down (depth drop)', '3 × 5', 'Doskok – absorpce, tichá stopa.'], ['Box Jump', '4 × 3', 'Výbušnost, měkký doskok.'], ['Skok z místa (broad jump)', '4 × 3', ''], ['Depth Jump', '3 × 4', 'Pokročilí: kontakt < 0,25 s.'], ['Lateral bound se stabilizací', '3 × 5/strana', 'Doskok na 1 nohu, 2 s výdrž.'], ['Skater bound', '3 × 8', 'Florbalový bruslařský odraz.'], ['Hurdle hops', '4 × 5', 'Reaktivní skoky přes překážky.'], ['Medicinbal – rotační hod o zeď', '3 × 6/strana', 'Přenos síly z kyčlí – střela.'], ['Medicinbal – hod nad hlavu vzad', '4 × 3', ''], ['Sprint 10 m', '6 × 10 m', 'Akcelerace, plná pauza.'], ['Letmá 20 m', '4 × 20 m', 'Maximální rychlost.'], ['Brzdění (deceleration)', '4 × 3', 'Zastavení do 3 kroků, nízké těžiště.'], ['Změna směru 5-10-5', '4 × 1', '']].map(([n, r, t]) =>
    EX(n, 'Plyometrie a rychlost', [{ reps: r }], t, ['Pogo jumps', 'Snap down (depth drop)', 'Hurdle hops', 'Lateral bound se stabilizací', 'Depth Jump'].includes(n) ? { kind: 'plyo', reactive: true } : {})),
  // Trup
  EX('Dead bug', 'Trup', S3('8/strana'), ''), EX('Bird dog', 'Trup', S3('8/strana'), ''), EX('Boční plank', 'Trup', S3('30 s/strana'), ''), EX('Kočka–kráva', 'Trup', [{ reps: '10' }], '', { joint: 'spine', kind: 'cars' }),
];
function SeedLibraryBtn() {
  const existing = new Set(Object.values(S.d.gymex).map((g) => (g.name || '').trim().toLowerCase()));
  const missing = EXERCISE_SEED.filter((e) => !existing.has(e.name.toLowerCase()));
  const [busy, setBusy] = useState(false);
  if (!missing.length) return null;
  return html`<div class="alert alert-info"><${Icon} n="dumbbell" /><div class="grow"><b>Klubový zásobník: ${missing.length} cviků</b><div class="small">FRS (CARs, PAILs/RAILs, lift-offs), izometrie a šlachy, Westside (Max Effort, Dynamic Effort, doplňky), kulturistika, plyometrie a rychlost, trup — s výchozím dávkováním a koučovacími body.${missing.some((e) => e.kat) ? html`<br /><b>Nově ${missing.filter((e) => e.kat).length} cviků</b> Max Effort, Dynamic Effort a doplňků — u každého je rovnou nastavené, co se zapisuje (ME: váha a opakování · DE: rychlost a guma · doplňky: RIR).` : ''}</div></div>
    <${Btn} kind="primary" disabled=${busy} onClick=${async () => { setBusy(true); await bulkPut(missing.map((e) => ['gymex', uid(), { ...e, videoUrl: '', createdBy: S.me.id, createdAt: Date.now(), seed: true }])); toast(`Přidáno ${missing.length} cviků`); setBusy(false); }}>${busy ? 'Načítám…' : 'Načíst do zásobníku'}<//></div>`;
}
function gymexBy(pred) { return Object.values(S.d.gymex).filter(pred); }
function seedOrLib(pred) { const lib = gymexBy(pred); return lib.length ? lib : EXERCISE_SEED.filter(pred); }

/* ---------- generátor tréninku na omezení ---------- */
function limitationPlan(pid) {
  const c = S.d.cards[pid] || {};
  const mv = c.movement || {};
  const gs = c.goalStatus || {};
  const issues = JOINTS.map((j) => ({ j, ...jointStatus(mv, j) })).filter((x) => x.status === 'limited' || x.status === 'pain');
  const reactiveNeeded = !goalOptimal(gs.reactive);
  const jointNeeded = !goalOptimal(gs.joint) || issues.length > 0;
  const mk = (e, extra = {}) => ({ id: uid(), name: e.name, notes: e.notes || '', videoUrl: e.videoUrl || '', tempo: '', restSeconds: null, targetRpe: null, sets: (e.defaultSets || [{ reps: '' }]).map((x) => ({ id: uid(), reps: x.reps || '', weightKg: x.weightKg || '', pct: x.pct || '', bwx: x.bwx || '', seconds: '', distanceM: '' })), ...extra });
  const blocks = [];
  const cars = []; const pails = []; const lifts = []; const seen = new Set();
  const add = (arr, e, note) => { if (!e || seen.has(e.name)) return; seen.add(e.name); arr.push(mk(e, note ? { notes: (note + ' · ' + (e.notes || '')).trim() } : {})); };
  for (const it of issues) {
    add(cars, seedOrLib((e) => e.kind === 'cars' && e.joint === it.j.id)[0]);
    const movesHit = [...new Set([...it.limited, ...it.pain].map((k) => { const parts = k.split('_'); return it.j.sided ? parts.slice(2).join('_') : parts.slice(1).join('_'); }))];
    for (const m of movesHit) {
      const side = [...it.limited, ...it.pain].filter((k) => k.includes('_' + m) || k.endsWith(m)).map((k) => (k.includes('_left_') ? 'L' : k.includes('_right_') ? 'P' : '')).filter(Boolean);
      const sideNote = side.length === 1 ? `Hlavně ${side[0] === 'L' ? 'levá' : 'pravá'} strana` : '';
      const painNote = it.pain.some((k) => k.endsWith(m)) ? 'Pozor bolest: pracovat jen v bezbolestném rozsahu, nízká intenzita' : '';
      const mm = m.replace(/_left|_right/, '').replace(/^rotation_(left|right)$/, 'rotation').replace(/^lateral_(left|right)$/, 'lateral');
      add(pails, seedOrLib((e) => e.kind === 'pails' && e.joint === it.j.id && e.move === mm)[0] || seedOrLib((e) => e.kind === 'pails' && e.joint === it.j.id)[0], [sideNote, painNote].filter(Boolean).join('. '));
      add(lifts, seedOrLib((e) => e.kind === 'liftoff' && e.joint === it.j.id && e.move === mm)[0] || seedOrLib((e) => e.kind === 'liftoff' && e.joint === it.j.id)[0]);
    }
  }
  if (jointNeeded && !cars.length) ['hip', 'spine', 'shoulder', 'ankle'].forEach((jid) => add(cars, seedOrLib((e) => e.kind === 'cars' && e.joint === jid)[0]));
  if (cars.length) blocks.push({ id: uid(), title: 'A · Mobilita – CARs', notes: 'Každý den, i jako ranní rutina. Pomalu, celé tělo zpevněné.', exercises: cars });
  if (pails.length) blocks.push({ id: uid(), title: 'B · Rozšíření rozsahu – PAILs/RAILs', notes: 'Na omezených pohybech. 2 min pasivně, pak PAILs 10 s a RAILs 10 s, 2–3 kola.', exercises: pails });
  if (lifts.length) blocks.push({ id: uid(), title: 'C · Aktivní kontrola nového rozsahu', notes: 'Lift-offs/hovers hned po PAILs/RAILs — „ukotvit“ rozsah.', exercises: lifts });
  if (reactiveNeeded) {
    const iso = seedOrLib((e) => e.reactive && (e.kind === 'iso' || e.kind === 'ecc'));
    const painJoints = new Set(issues.filter((x) => x.status === 'pain').map((x) => x.j.id));
    const r = [];
    iso.filter((e) => !painJoints.size || !painJoints.has(e.joint)).slice(0, 3).forEach((e) => add(r, e));
    const plyo = seedOrLib((e) => e.kind === 'plyo');
    plyo.slice(0, painJoints.size ? 1 : 2).forEach((e) => add(r, e, 'Nízká úroveň, kvalita kontaktu'));
    blocks.push({ id: uid(), title: 'D · Reaktivní síla – příprava tkání', notes: 'Progrese: izometrie → excentrika → nízké plyometrie → doskoky. Postup až při bezbolestném provedení.', exercises: r });
  }
  blocks.push({ id: uid(), title: 'E · Zklidnění', notes: 'Dech 90/90, 2–3 min.', exercises: [] });
  return { blocks, issues, reactiveNeeded, jointNeeded };
}
function createLimitationSession(pid) {
  const p = S.d.players[pid]; const plan = limitationPlan(pid);
  const id = uid();
  put('sessions', id, { type: 'fyzio', cat: p.cat, date: today(), start: '', duration: 45, title: 'Trénink na omezení · ' + p.name, focus: plan.issues.length ? 'Omezení: ' + plan.issues.map((x) => x.j.label).join(', ') : 'Funkce kloubů a reaktivní síla', status: 'planned', published: true, playerIds: [pid], blocks: plan.blocks, items: [], limitation: true, createdBy: S.me.id, createdAt: Date.now() });
  go('t-' + id);
}
function createLimitationProgram(pid) {
  const p = S.d.players[pid]; const plan = limitationPlan(pid);
  const id = uid();
  const b2 = clone(plan.blocks).map((b) => ({ ...b, id: uid(), exercises: b.exercises.map((e) => ({ ...e, id: uid() })) }));
  put('programs', id, { title: 'Omezení · ' + p.name, cat: p.cat, weeks: 4, start: weekStart(addDays(today(), 7)), goal: plan.issues.length ? 'Odstranit omezení: ' + plan.issues.map((x) => x.j.label).join(', ') : 'Funkce kloubů a reaktivní síla', playerIds: [pid],
    days: [{ id: uid(), name: 'Den A · omezení', weekday: 2, start: '', blocks: plan.blocks }, { id: uid(), name: 'Den B · omezení', weekday: 4, start: '', blocks: b2 }],
    progression: [{ week: 1, pct: 0, note: 'Nízká intenzita PAILs 20–50 %' }, { week: 2, pct: 0, note: 'PAILs 50–80 %' }, { week: 3, pct: 0, note: 'Přidat zátěž do lift-offs' }, { week: 4, pct: 0, note: 'Kontrolní vyšetření' }], createdBy: S.me.id, createdAt: Date.now() });
  go('kondice-programy'); toast('Program vytvořen — upravte ho a nasaďte do kalendáře');
}

/* ---------- FYZIO: diagnostika ---------- */
function DiagnosticsView() {
  const ps = olderInScope();
  const [sel, setSel] = useState(null);
  const rows = ps.map((p) => {
    const c = S.d.cards[p.id] || {}; const mv = c.movement || {};
    const js = JOINTS.map((j) => ({ j, ...jointStatus(mv, j) }));
    return { p, c, js, lim: js.filter((x) => x.status === 'limited').length, pain: js.filter((x) => x.status === 'pain').length, rec: js.filter((x) => x.status !== 'none').length };
  }).sort((a, b) => b.pain - a.pain || b.lim - a.lim || czSort(a.p.name, b.p.name));
  const cur = rows.find((r) => r.p.id === sel) || rows[0];
  if (!rows.length) return html`<${Empty} icon="users" title="Žádní hráči v rozsahu" />`;
  const setGoal = (pid, k, v) => { const c = S.d.cards[pid]; const gs = { ...((c && c.goalStatus) || {}), [k]: v }; c ? patch('cards', pid, { goalStatus: { [k]: v } }) : put('cards', pid, { pid, goalStatus: gs, movement: {} }); };
  const sessions = cur ? sessionsList().filter((s) => s.limitation && (s.playerIds || []).includes(cur.p.id)).sort((a, b) => (b.date || '').localeCompare(a.date || '')) : [];
  return html`<div class="diag">
    <div class="diag-l">${rows.map((r) => { const gs = r.c.goalStatus || {}; return html`<button type="button" class=${cls('diag-p', cur && cur.p.id === r.p.id && 'on')} onClick=${() => setSel(r.p.id)}>
      <b>${r.p.name}</b>
      <span class="diag-chips"><span class=${'pill pill-' + goalTone(gs.joint)} title=${'Funkce kloubů: ' + (gs.joint || 'nezaznamenáno')}>JF</span><span class=${'pill pill-' + goalTone(gs.reactive)} title=${'Reaktivní síla: ' + (gs.reactive || 'nezaznamenáno')}>RS</span>
        ${r.pain > 0 && html`<span class="pill pill-bad">${r.pain} bolest</span>`}${r.lim > 0 && html`<span class="pill pill-warn">${r.lim} omez.</span>`}${!r.rec && html`<span class="pill">nevyšetřen</span>`}${activeInjuries(r.p.id).length > 0 && html`<span class="pill pill-bad">zranění</span>`}${painHistory(r.p.id, 7).length > 0 && html`<span class="pill pill-warn">bolest</span>`}</span>
    </button>`; })}</div>
    ${cur && html`<div class="diag-r stack">
      <div class="row between wrap gap-s"><div><div class="eyebrow">Diagnostika</div><h2 class="card-t" style="font-size:26px">${cur.p.name}</h2></div>
        <div class="row gap-s wrap"><${Btn} icon="edit" onClick=${() => { pref.set('ptab', 'card'); go('h-' + cur.p.id); }}>Kondiční karta<//><${Btn} icon="layers" onClick=${() => createLimitationProgram(cur.p.id)}>Program 4 týdny<//><${Btn} kind="primary" icon="dumbbell" onClick=${() => createLimitationSession(cur.p.id)}>Trénink na omezení<//></div></div>
      <div class="grid2">${[['joint', 'Funkce kloubů', 'Joint Function'], ['reactive', 'Reaktivní síla', 'Reactive Strength']].map(([k, l, en]) => { const v = (cur.c.goalStatus || {})[k]; return html`<div class=${'gcard gcard-' + goalTone(v)}>
        <div class="row between"><div><b>${l}</b><span class="muted small"> · ${en}</span></div><${Pill} tone=${goalTone(v)} dot>${!v ? 'Nezhodnoceno' : goalOptimal(v) ? 'Optimální' : 'Není optimální'}<//></div>
        <div class="seg seg-sm">${GOAL_STATUS_VALUES.map((x, i) => html`<button type="button" class=${cls('seg-b', v === x && 'on', 'gs-' + i)} onClick=${() => setGoal(cur.p.id, k, v === x ? '' : x)}>${x}</button>`)}</div>
      </div>`; })}</div>
      <${Card} title="Stav kloubů" eyebrow="Z pohybového vyšetření · klepněte pro detail v kartě" pad=${false}>
        <div class="jmap">${cur.js.map((x) => html`<div class=${'jrow jrow-' + JSTATUS[x.status][0]}>
          <span class="jrow-n">${x.j.label}</span><${Pill} tone=${JSTATUS[x.status][0]} dot>${JSTATUS[x.status][1]}<//>
          <span class="jrow-d">${[...x.pain.map((k) => html`<span class="mv-s mv-pain">${moveLabel(k).replace(x.j.label + ' ', '')} · ${(cur.c.movement[k] || {}).range || 'bolest'}</span>`), ...x.limited.filter((k) => !x.pain.includes(k)).map((k) => html`<span class="mv-s">${moveLabel(k).replace(x.j.label + ' ', '')} · ${(cur.c.movement[k] || {}).range || (cur.c.movement[k].sensations || []).join(', ')}</span>`)]}
            ${x.status === 'ok' && html`<span class="muted small">${x.recorded} pohybů v pořádku</span>`}</span>
        </div>`)}</div>
      <//>
      <${HealthLinks} pid=${cur.p.id} onCase=${(area) => { newCaseFrom(cur.p.id, area); toast('Fyzio případ založen — doplňte ho v Zranění a návrat do hry'); }} />
      <${Reassessment} pid=${cur.p.id} />
      <${StrengthsCard} pid=${cur.p.id} compact />
      ${(() => { const plan = limitationPlan(cur.p.id); return html`<${Card} title="Návrh tréninku na omezení" eyebrow="Vytvoří se jedním klikem · pak jde upravit">
        <div class="plan">${plan.blocks.filter((b) => b.exercises.length).map((b) => html`<div class="plan-b"><b>${b.title}</b><span class="muted small">${b.notes}</span><ul class="bul">${b.exercises.map((e) => html`<li>${e.name}<span class="muted small"> · ${(e.sets || []).map((s) => s.reps).filter(Boolean).slice(0, 2).join(', ')}</span></li>`)}</ul></div>`)}</div>
        ${!Object.keys(S.d.gymex).some((k) => S.d.gymex[k].kind) && html`<p class="muted small">Tip: v Kondice → Zásobník cviků načtěte klubový zásobník, návrhy pak používají vaše uložené cviky a videa.</p>`}
      <//>`; })()}
      ${sessions.length > 0 && html`<${Card} title="Tréninky na omezení"><div class="slist slist-flat">${sessions.map((s) => html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}><span class="srow-d"><b>${s.date ? relDay(s.date) : '—'}</b></span><span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${s.focus || ''}</span></span><${Pill} tone=${s.status === 'done' ? 'ok' : 'mute'}>${SESSION_STATUS[s.status || 'planned']}<//></button>`)}</div><//>`}
    </div>`}
  </div>`;
}
/* ---------- EPIDEMIOLOGIE ZRANĚNÍ (IOC 2020) ---------- */
function seasonStart(ref = today()) { const d = fromISO(ref); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-07-01`; }
function exposureHours(pids, from, to) {
  const set = new Set(pids); const out = { training: 0, match: 0, sessions: 0, withAtt: 0 };
  for (const s of sessionsList()) {
    if (!s.date || s.date < from || s.date > to || s.type === 'regen') continue;
    const pl = sessionPlayers(s).filter((p) => set.has(p.id));
    if (!pl.length) continue;
    out.sessions++;
    const att = s.attendance || {};
    const hasAtt = Object.keys(att).length > 0;
    if (hasAtt) out.withAtt++;
    for (const p of pl) {
      const a = att[p.id];
      if (hasAtt ? !(a === 'present' || a === 'late') : s.status !== 'done') continue;
      const min = num(s.rpe && s.rpe[p.id] && s.rpe[p.id].min) || num(s.duration) || 60;
      out[s.type === 'zapas' ? 'match' : 'training'] += min / 60;
    }
  }
  for (const l of Object.values(S.d.loads)) if (set.has(l.pid) && l.date >= from && l.date <= to) out[l.kind === 'zapas' ? 'match' : 'training'] += (num(l.min) || 0) / 60;
  return out;
}
function PhysioView() {
  const [tab, setTab] = useState(pref.get('fyztab', 'diag') === 'epi' ? 'diag' : pref.get('fyztab', 'diag'));
  const setT = (t) => { setTab(t); pref.set('fyztab', t); };
  if (!canMed()) return html`<div class="page"><${Empty} icon="lock" title="Zdravotní záznamy vidí fyzio, šéftrenér a kondiční trenér">Stav hráčů (k dispozici / omezeně / mimo trénink) vidíte na soupisce a v tréninku.<//></div>`;
  const tabs = html`<${Tabs} value=${tab} onChange=${setT} tabs=${[['diag', 'Diagnostika a omezení'], ['cases', 'Zranění a návrat do hry', activeInjuries().length || null]]} />`;
  if (tab === 'cases') return html`<${PhysioCases} tabs=${tabs} />`;
  return html`<div class="page">
    <${PageHead} eyebrow="Zdraví hráčů" title="Fyzio" sub="Diagnostika kloubů, reaktivní síla a funkce kloubů — a tréninky přímo na zjištěná omezení." />
    ${tabs}
    <${DiagnosticsView} />
  </div>`;
}
