"use strict";
/* ============================================================
   01 · CORE — konstanty, číselníky, utility
   ============================================================ */
const { html, render, h, useState, useEffect, useMemo, useRef, useCallback } = window.htmPreact;

const LOGO_SRC = 'data:image/webp;base64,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';
function Logo({ size = 40, cls: c }) { return html`<img class=${cls('logo', c)} src=${LOGO_SRC} width=${Math.round(size * 349 / 300)} height=${size} alt="FBC Strakonice" decoding="async" />`; }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Math.random().toString(36).slice(2) + Date.now().toString(36));
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const num = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const round = (v, d = 1) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d);
const fmtNum = (v, d = 1) => (v == null || !Number.isFinite(v) ? '—' : round(v, d).toLocaleString('cs-CZ'));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const byKey = (k, dir = 1) => (a, b) => ((a[k] ?? '') > (b[k] ?? '') ? dir : (a[k] ?? '') < (b[k] ?? '') ? -dir : 0);
const czSort = (a, b) => String(a).localeCompare(String(b), 'cs');
const initials = (name = '') => name.trim().split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase() || '?';
const cls = (...a) => a.filter(Boolean).join(' ');
const plural = (n, a, b, c) => `${n} ${n === 1 ? a : n >= 2 && n <= 4 ? b : c}`;
const safeUrl = (u) => (typeof u === 'string' && /^(https:\/\/|\/_blob\/)/i.test(u.trim()) ? u.trim() : null);

/* ---------- datumy ---------- */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => toISO(new Date());
const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const diffDays = (a, b) => Math.round((fromISO(a) - fromISO(b)) / 864e5);
const weekStart = (iso) => { const d = fromISO(iso); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return toISO(d); };
const isoWeek = (iso) => { const d = fromISO(iso); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); };
const DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const DAYS_LONG = ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'];
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MONTHS_GEN = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const wdIdx = (iso) => (fromISO(iso).getDay() + 6) % 7;
const fmtDate = (iso, opt = {}) => {
  if (!iso) return 'Bez data';
  const d = fromISO(iso);
  const base = `${d.getDate()}. ${MONTHS_GEN[d.getMonth()]}`;
  const yr = opt.year || d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '';
  return (opt.weekday ? DAYS_LONG[wdIdx(iso)] + ' ' : '') + base + yr;
};
const fmtShort = (iso) => { if (!iso) return '—'; const d = fromISO(iso); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
const relDay = (iso) => {
  const n = diffDays(iso, today());
  if (n === 0) return 'Dnes'; if (n === 1) return 'Zítra'; if (n === -1) return 'Včera';
  if (n > 1 && n < 7) return DAYS_LONG[wdIdx(iso)].replace(/^./, (c) => c.toUpperCase());
  return fmtShort(iso);
};
const fmtTs = (ts) => { if (!ts) return ''; const d = new Date(ts); return `${d.getDate()}. ${d.getMonth() + 1}. ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* ---------- klubové číselníky ---------- */
const DEFAULT_CATEGORIES = [
  { id: 'mele', name: 'Mladší elévové', short: 'ME', motto: 'První herní zkušenosti', accounts: false },
  { id: 'sele', name: 'Starší elévové', short: 'SE', motto: 'Radost ze hry a dovednosti', accounts: false },
  { id: 'mz', name: 'Mladší žáci', short: 'MŽ', motto: 'Dovednosti v herním kontextu', accounts: true },
  { id: 'mzky', name: 'Mladší žákyně', short: 'MŽky', motto: 'Dovednosti v herním kontextu', accounts: true },
  { id: 'sz', name: 'Starší žáci', short: 'SŽ', motto: 'Rozhodování a spolupráce', accounts: true },
  { id: 'dor', name: 'Dorostenci', short: 'DOR', motto: 'Nápad pod kontrolou', accounts: true },
];

const SESSION_TYPES = {
  florbal: { label: 'Florbal', short: 'FLO', color: 'var(--t-flo)' },
  gym: { label: 'Gym', short: 'GYM', color: 'var(--t-gym)' },
  pohyb: { label: 'Pohybovka', short: 'POH', color: 'var(--t-poh)' },
  kondice: { label: 'Kondice', short: 'KON', color: 'var(--t-kon)' },
  regen: { label: 'Regenerace', short: 'REG', color: 'var(--t-reg)' },
  fyzio: { label: 'Fyzio / rehab', short: 'FYZ', color: 'var(--t-fyz)' },
  zapas: { label: 'Zápas', short: 'ZÁP', color: 'var(--t-zap)' },
  jine: { label: 'Jiné', short: 'JIN', color: 'var(--t-jin)' },
};
const SESSION_STATUS = { draft: 'Návrh', planned: 'Naplánováno', done: 'Odtrénováno' };

const ITEM_MODES = {
  game: 'Hra', skill: 'Dovednosti', pohyb: 'Pohybovka', kondice: 'Kondice', warmup: 'Rozcvičení', other: 'Jiné',
};

const ROLES = {
  head: { label: 'Šéftrenér', med: true, manage: true },
  cathead: { label: 'Hlavní trenér kategorie', med: true, manage: false },
  coach: { label: 'Trenér', med: false, manage: false },
  assistant: { label: 'Asistent trenéra', med: false, manage: false },
  sc: { label: 'Silově-kondiční trenér', med: true, manage: false },
  physio: { label: 'Fyzioterapeut', med: true, manage: false },
  pending: { label: 'Čeká na přidělení role', med: false, manage: false },
};
/* role lze přejmenovat, měnit jim oprávnění a přidávat vlastní (cfg.club.roles) */
function roles() {
  const custom = (S.d.cfg.club && S.d.cfg.club.roles) || {};
  const out = {};
  for (const [k, r] of Object.entries(ROLES)) out[k] = { ...r, ...(custom[k] || {}), builtin: true, ...(k === 'head' ? { med: true, manage: true } : {}), ...(k === 'pending' ? { med: false, manage: false } : {}) };
  for (const [k, r] of Object.entries(custom)) if (!out[k] && r && !r.deleted && r.label) out[k] = { label: r.label, med: !!r.med, manage: !!r.manage };
  return out;
}
const roleDef = (k) => roles()[k] || ROLES.pending;
/* člověk může mít více rolí (st.roles); st.role zůstává jako hlavní (první) kvůli zpětné kompatibilitě */
const staffRoles = (st) => (!st ? [] : Array.isArray(st.roles) && st.roles.length ? st.roles.filter((k) => k && k !== 'pending') : st.role && st.role !== 'pending' ? [st.role] : []);
const hasStaffRole = (st, k) => staffRoles(st).includes(k);
const rolesLabel = (st) => staffRoles(st).map((k) => roleDef(k).label).join(' · ') || ROLES.pending.label;
const rolesPatch = (arr) => ({ roles: arr, role: arr[0] || 'pending' });

const POSITIONS = ['Centr', 'Křídlo', 'Obránce', 'Brankář', 'Univerzál'];

const AVAIL = {
  ok: { label: 'K dispozici', short: 'Plně', tone: 'ok' },
  limited: { label: 'Omezeně', short: 'Omezeně', tone: 'warn' },
  out: { label: 'Mimo trénink', short: 'Nemůže', tone: 'bad' },
};

const ATTENDANCE = {
  present: { label: 'Přítomen', short: '✓', tone: 'ok' },
  late: { label: 'Pozdě', short: 'P', tone: 'warn' },
  excused: { label: 'Omluven', short: 'O', tone: 'mute' },
  injured: { label: 'Zraněný', short: 'Z', tone: 'bad' },
  absent: { label: 'Neomluven', short: '✕', tone: 'bad' },
};

/* Wellness / readiness — 5 otázek, 5 = nejlepší stav */
const WELLNESS_Q = [
  { id: 'sleep', label: 'Spánek', lo: 'Velmi špatný', hi: 'Výborný' },
  { id: 'fatigue', label: 'Energie', lo: 'Úplně vyčerpaný', hi: 'Plný energie' },
  { id: 'soreness', label: 'Svaly', lo: 'Velmi bolavé', hi: 'Úplně v pohodě' },
  { id: 'stress', label: 'Hlava a stres', lo: 'Hodně ve stresu', hi: 'V klidu' },
  { id: 'mood', label: 'Nálada', lo: 'Mizerná', hi: 'Skvělá' },
];
const BODY_AREAS = ['Hlava/krk', 'Rameno', 'Loket/předloktí', 'Zápěstí/ruka', 'Hrudník/žebra', 'Záda – horní', 'Záda – bederní', 'Kyčel/tříslo', 'Hýždě', 'Stehno – přední', 'Stehno – zadní', 'Koleno', 'Lýtko/holeň', 'Achillova šlacha', 'Kotník', 'Chodidlo'];

/* RPE — Fosterova CR-10 */
const RPE_SCALE = [
  [0, 'Klid'], [1, 'Velmi, velmi lehké'], [2, 'Lehké'], [3, 'Střední'], [4, 'Trochu těžké'], [5, 'Těžké'],
  [6, 'Těžké+'], [7, 'Velmi těžké'], [8, 'Velmi těžké+'], [9, 'Skoro maximum'], [10, 'Maximum'],
];

/* RTP — návrat do hry */
const RTP_STAGES = [
  { n: 1, label: 'Ochrana a klid', desc: 'Kontrola bolesti a otoku, šetrný pohyb.' },
  { n: 2, label: 'Obnova pohybu', desc: 'Rozsah pohybu, aktivace, chůze/běh bez bolesti.' },
  { n: 3, label: 'Posilování', desc: 'Progresivní síla, rovnováha, izolovaná zátěž.' },
  { n: 4, label: 'Sportovní zátěž', desc: 'Běh, změny směru, individuální práce s míčkem.' },
  { n: 5, label: 'Trénink s týmem', desc: 'Plný trénink včetně kontaktu.' },
  { n: 6, label: 'Návrat do zápasu', desc: 'Uvolněn do utkání.' },
];
const INJURY_TYPES = ['Svalové', 'Vazivové/kloubní', 'Šlachové', 'Kostní', 'Kontuze', 'Přetížení', 'Otřes mozku', 'Jiné'];

/* Pohybové vyšetření — klíče kompatibilní s původní aplikací */
const MOVE_RANGE = ['Super', 'Dobrý', 'Ok', 'Horší', 'Špatná'];
const MOVE_SENS = ['Protažení', 'Blok', 'Pinch', 'Bolest', 'Bez projevů'];
const MOVE_LABEL = {
  ir: 'Vnitřní rotace', er: 'Zevní rotace', flexion: 'Flexe', bent_flexion: 'Flexe s pokrčeným kolenem', extension: 'Extenze',
  pronation: 'Pronace', supination: 'Supinace', radial_deviation: 'Radiální dukce', ulnar_deviation: 'Ulnární dukce',
  dorsiflexion: 'Dorzální flexe', plantarflexion: 'Plantární flexe', inversion: 'Inverze', eversion: 'Everze',
  rotation: 'Rotace', segmentation: 'Segmentace', rotation_left: 'Rotace vlevo', rotation_right: 'Rotace vpravo',
  lateral_left: 'Úklon vlevo', lateral_right: 'Úklon vpravo',
};
const JOINTS = [
  { id: 'shoulder', label: 'Rameno', region: 'Horní končetina', sided: true, moves: ['ir', 'er', 'flexion'], loc: ['Přední strana', 'Zadní strana', 'Horní strana', 'Lopatka'] },
  { id: 'elbow', label: 'Loket', region: 'Horní končetina', sided: true, moves: ['flexion', 'extension', 'pronation', 'supination'], loc: ['Vnitřní strana', 'Zevní strana', 'Zadní strana'] },
  { id: 'wrist', label: 'Zápěstí', region: 'Horní končetina', sided: true, moves: ['flexion', 'extension', 'radial_deviation', 'ulnar_deviation'], loc: ['Dlaňová strana', 'Hřbetní strana', 'Palcová strana', 'Malíková strana'] },
  { id: 'hip', label: 'Kyčel', region: 'Dolní končetina', sided: true, moves: ['ir', 'er', 'flexion', 'bent_flexion'], loc: ['Tříslo', 'Přední strana kyčle', 'Zevní strana kyčle', 'Hýžďová oblast'] },
  { id: 'knee', label: 'Koleno', region: 'Dolní končetina', sided: true, moves: ['ir', 'er', 'flexion'], loc: ['Přední strana', 'Vnitřní strana', 'Zevní strana', 'Podkolení'] },
  { id: 'ankle', label: 'Kotník', region: 'Dolní končetina', sided: true, moves: ['dorsiflexion', 'plantarflexion', 'inversion', 'eversion'], loc: ['Přední strana', 'Vnitřní kotník', 'Zevní kotník', 'Achillova šlacha'] },
  { id: 'cervical', label: 'Krční páteř', region: 'Páteř', sided: false, moves: ['flexion', 'extension', 'rotation_left', 'rotation_right', 'lateral_left', 'lateral_right', 'segmentation'], loc: ['Šíje', 'Boční strana krku', 'Mezi lopatkami'] },
  { id: 'thoracic', label: 'Hrudní páteř', region: 'Páteř', sided: false, moves: ['flexion', 'extension', 'rotation_left', 'rotation_right', 'lateral_left', 'lateral_right', 'segmentation'], loc: ['Mezi lopatkami', 'Žebra', 'Hrudní páteř'] },
  { id: 'spine', label: 'Páteř celkově', region: 'Páteř', sided: false, moves: ['flexion', 'extension', 'rotation', 'segmentation'], loc: ['Bedra', 'Křížová kost', 'Hrudní páteř'] },
];
const moveKeys = (j) => (j.sided ? ['left', 'right'].flatMap((s) => j.moves.map((m) => `${j.id}_${s}_${m}`)) : j.moves.map((m) => `${j.id}_${m}`));
const ALL_MOVE_KEYS = JOINTS.flatMap(moveKeys);

const GOAL_STATUS_FIELDS = [
  { id: 'abs', label: 'Absolutní síla', en: 'Absolute Strength' },
  { id: 'speed', label: 'Rychlostní síla', en: 'Speed Strength' },
  { id: 'reactive', label: 'Reaktivní síla', en: 'Reactive Strength' },
  { id: 'joint', label: 'Funkce kloubů', en: 'Joint Function' },
];
const GOAL_STATUS_VALUES = ['Ano', 'Spíše ano', 'Mezi', 'Spíše ne', 'Ne'];

const POINT_B = [
  { group: 'Typologie sportovce', qs: [
    ['F120', 'Je to sportovec typu absolutní síly?'], ['F121', 'Je to sportovec typu rychlostní síly?'], ['F122', 'Je to sportovec typu relativní síly?'],
    ['F123', 'Probíhají v soutěži téměř maximální úsilí?'], ['F124', 'Probíhají dynamické nebo explozivní pohyby?']] },
  { group: 'Absolutní síla', qs: [['F127', 'Jaký je Point B absolutní síly pro tohoto hráče?'], ['F128', 'Jaké tréninkové prostředky jsi zvolil?']] },
  { group: 'Rychlostní síla', qs: [
    ['F132', 'Jaké rychlosti mají elitní hráči v této fázi vývoje? (např. časy sprintu)'], ['F133', 'Používáš akomodační odpor?'], ['F134', 'Jaké prostředky volíš pro rychlostní sílu?']] },
  { group: 'Funkce kloubů', qs: [
    ['F137', 'Které klouby jsou pro úspěch hráče nejdůležitější?'], ['F138', 'Jaké rozsahy pohybu výkon vyžaduje?'], ['F139', 'Kde vznikají zranění z reaktivní síly? Které klouby?']] },
  { group: 'Reaktivní síla', qs: [
    ['F142', 'Tři nejzávažnější zranění pro sport a typ hráče'], ['F143', 'Které tkáně musí program připravit?'], ['F144', 'Jak velká síla se absorbuje?'],
    ['F145', 'Jakou rychlostí k tomu dochází?'], ['F146', 'Ve které části rozsahu k tomu dochází?']] },
];

/* Testy — výchozí baterie (lze upravit v nastavení) */
const DEFAULT_TESTS = [
  { id: 'cmj', name: 'Výskok CMJ', unit: 'cm', better: 'higher', group: 'Výbušnost' },
  { id: 'broad', name: 'Skok z místa', unit: 'cm', better: 'higher', group: 'Výbušnost' },
  { id: 'sp5', name: 'Sprint 5 m', unit: 's', better: 'lower', group: 'Rychlost' },
  { id: 'sp10', name: 'Sprint 10 m', unit: 's', better: 'lower', group: 'Rychlost' },
  { id: 'sp20', name: 'Sprint 20 m', unit: 's', better: 'lower', group: 'Rychlost' },
  { id: 'cod505', name: 'Agilita 505', unit: 's', better: 'lower', group: 'Rychlost' },
  { id: 'yoyo', name: 'Yo-Yo IR1', unit: 'm', better: 'higher', group: 'Vytrvalost' },
  { id: 'bw', name: 'Tělesná hmotnost', unit: 'kg', better: 'none', group: 'Antropometrie' },
];
const STRENGTH_LIFTS = { lower: ['Deadlift', 'Trap Bar Deadlift', 'Back Squat', 'Front Squat', 'Rack Pull'], upper: ['Bench Press', 'Shoulder Press', 'Pull-up (+kg)', 'Bench Row'] };
const REL_BANDS = [{ max: 1.5, label: '0 až < 1,5', tone: 'bad' }, { max: 2, label: '1,5 až < 2', tone: 'warn' }, { max: Infinity, label: '2 a více', tone: 'ok' }];
const relBand = (v) => (v == null ? null : REL_BANDS.find((b) => v < b.max));

/* Taktická tabule — vybavení, kresby */
const BOARD_W = 1000, BOARD_H = 500;
const EQUIPMENT = {
  standardGoal: { label: 'Velká brána', color: '#ffafa5' },
  miniGoal: { label: 'Malá branka', color: '#f05555' },
  coneTall: { label: 'Velký kužel', color: '#ff9c3b' },
  coneSmall: { label: 'Malý kužel', color: '#ffd15c' },
  marker: { label: 'Plochá meta', color: '#f7ca52' },
  foamBox: { label: 'Pěnový box', color: '#9678e8' },
  hurdle: { label: 'Nízká překážka', color: '#7ddba9' },
  hoop: { label: 'Obruč', color: '#ff838f' },
  pole: { label: 'Tréninková tyč', color: '#b8e866' },
};
const DRAW_TOOLS = {
  pass: { label: 'Přihrávka', dash: '10 8', head: true },
  movement: { label: 'Pohyb hráče', dash: '', head: true, wave: false },
  arrow: { label: 'Vedení míčku', dash: '', head: true, wave: true },
  shot: { label: 'Střela', dash: '', head: true, double: true },
  line: { label: 'Čára', dash: '', head: false },
  area: { label: 'Zóna', dash: '6 6', head: false, area: true },
  text: { label: 'Text', text: true },
};

/* sRPE / zátěž */
const acwrTone = (v) => (v == null ? 'mute' : v > 1.5 ? 'bad' : v > 1.3 || v < 0.8 ? 'warn' : 'ok');
const readinessTone = (v) => (v == null ? 'mute' : v < 2.6 ? 'bad' : v < 3.4 ? 'warn' : 'ok');
const e1rm = (kg, reps) => { kg = num(kg); reps = num(reps); if (!kg || !reps || reps < 1) return null; if (reps === 1) return kg; if (reps > 12) return null; return kg * (1 + reps / 30); };
const roundPlate = (kg) => Math.round(kg / 2.5) * 2.5;
