"use strict";
/* ============================================================
   71 · MLADŠÍ KATEGORIE (Přípravka, Elévové, Mladší žáci a žákyně)
   Jednoduchý režim bez kondice, RPE a reportů: evidence všech tréninků, dvouměsíční zaměření,
   docházka na jedno klepnutí a vložení tréninku, který trenér poslal přes WhatsApp.
   Děti se do skupin (výkonnostní, rozvojová, hobíci) neznačkují, skupiny jsou jen v plánu.
   ============================================================ */

/* kategorie, pro kterou má trenér právě jednoduchý režim; jinak null */
function youngCat() {
  if (S.ui.cat !== 'all') return isYoung(S.ui.cat) ? S.ui.cat : null;
  const c = myCats();
  return c.length && c.every(isYoung) ? defaultCat() : null;
}
const YOUNG_GROUPS = [['vyk', 'Výkonnostní'], ['roz', 'Rozvojová'], ['hob', 'Hobíci']];
/* tři skupiny mají jen přípravka a elévové, mladší žáci ne */
const hasGroups = (cat) => isYoung(cat) && !/\bza[ck]/.test(normTxt(catById(cat).name));
const YOUNG_POHYB = [
  { title: 'Rozcvička hrou', mode: 'warmup', minutes: 10, focus: 'Honičky, reakce, orientace v prostoru' },
  { title: 'Obratnost a gymnastika', mode: 'pohyb', minutes: 15, focus: 'Kotouly, rovnováha, lezení, opičí dráha' },
  { title: 'Rychlost a koordinace', mode: 'pohyb', minutes: 10, focus: 'Starty, změny směru, žebřík' },
  { title: 'Míčová hra (jiný sport)', mode: 'game', minutes: 20, focus: 'Házená, basketbal, fotbal, vybíjená' },
  { title: 'Zklidnění', mode: 'other', minutes: 5, focus: 'Protažení, dech, co se povedlo' },
];

/* ---------- dvouměsíční zaměření (dokument v období, id podle kategorie a začátku) ---------- */
function dmBlock(date, shift = 0) {
  const d = fromISO(date); const a = new Date(d.getFullYear(), d.getMonth() - (d.getMonth() % 2) + shift * 2, 1);
  const b = new Date(a.getFullYear(), a.getMonth() + 2, 0);
  return { start: toISO(a), end: toISO(b), title: `${MONTHS[a.getMonth()]} – ${MONTHS[b.getMonth()]} ${a.getFullYear()}` };
}
const dmId = (cat, b) => `dm-${cat}-${b.start}`;
function dmSave(cat, b, f) {
  const id = dmId(cat, b);
  if (S.d.periods[id]) patch('periods', id, f);
  else put('periods', id, { cat, title: b.title, start: b.start, end: b.end, principles: '', successCriteria: '', evaluations: [], createdBy: S.me.id, ...f });
}
function DmFocus({ cat, b }) {
  const p = S.d.periods[dmId(cat, b)] || {}; const g = p.groups || {};
  const [edit, setEdit] = useState(false);
  const P = (k) => (v) => dmSave(cat, b, { [k]: v });
  const fields = [['principles', 'Florbal', 'Např. vedení míčku, 1 na 1, střelba v pohybu'], ['pohyb', 'Všesportovní příprava', 'Např. kotouly, rovnováha, starty, míčové hry']];
  const empty = !p.principles && !p.pohyb && !YOUNG_GROUPS.some(([k]) => g[k]);
  return html`<${Card} title="Zaměření na dva měsíce" eyebrow=${b.title} actions=${html`<${Btn} small icon=${edit ? 'check' : 'edit'} onClick=${() => setEdit(!edit)}>${edit ? 'Hotovo' : 'Upravit'}<//>`}>
    ${edit ? html`<div class="stack">
      <div class="dm-2">${fields.map(([k, l, ph]) => html`<${Field} key=${k} label=${l} wide><${TF} multiline rows=${4} value=${p[k]} placeholder=${ph} onCommit=${P(k)} /><//>`)}</div>
      ${hasGroups(cat) && html`<div class="dm-3">${YOUNG_GROUPS.map(([k, l]) => html`<${Field} key=${k} label=${l} wide><${TF} multiline rows=${3} value=${g[k]} placeholder="Co je pro skupinu jiné" onCommit=${(v) => dmSave(cat, b, { groups: { [k]: v } })} /><//>`)}</div>
      <p class="muted small">Děti se do skupin nikde nezapisují, skupiny můžeš měnit na každém tréninku.</p>`}
    </div>` : empty ? html`<p class="muted">Zatím bez zaměření. Doplníš ho tlačítkem Upravit a trenéři ho pak uvidí u každého tréninku.</p>` : html`<div class="stack">
      <div class="dm-2">${fields.filter(([k]) => p[k]).map(([k, l]) => html`<div key=${k}><h3 class="dm-h">${l}</h3><div class="pre-l">${p[k]}</div></div>`)}</div>
      ${hasGroups(cat) && YOUNG_GROUPS.some(([k]) => g[k]) && html`<div class="dm-3">${YOUNG_GROUPS.filter(([k]) => g[k]).map(([k, l]) => html`<div class="dm-g" key=${k}><b>${l}</b><div class="pre-l">${g[k]}</div></div>`)}</div>`}
    </div>`}
  <//>`;
}

/* ---------- přehled kategorie: zaměření a evidence všech tréninků ---------- */
const hasPlan = (s) => (s.items || []).length > 0 || (s.blocks || []).length > 0 || s.type === 'zapas';
const attOf = (s) => { const v = Object.values(s.attendance || {}).filter(Boolean); return v.length ? v.filter((x) => x === 'present' || x === 'late').length : null; };
function YoungHome({ cat }) {
  const [shift, setShift] = useState(0);
  const [paste, setPaste] = useState(false);
  const b = dmBlock(today(), shift); const t = today();
  const all = sessionsList().filter((s) => s.cat === cat && s.date && s.date >= b.start && s.date <= b.end).sort((x, y) => (y.date + (y.start || '')).localeCompare(x.date + (x.start || '')));
  const done = all.filter((s) => s.date <= t); const next = all.filter((s) => s.date > t).reverse();
  const count = (k) => done.filter((s) => s.type === k).length;
  const att = done.map(attOf).filter((x) => x != null);
  const min = done.reduce((a, s) => a + (num(s.duration) || 0), 0);
  const noAtt = done.filter((s) => attOf(s) == null).length;
  const kids = playersList(cat).map((p) => ({ p, n: done.filter((s) => ['present', 'late'].includes((s.attendance || {})[p.id])).length }));
  const row = (s) => html`<button type="button" class="srow" key=${s.id} onClick=${() => go('t-' + s.id)}>
    <span class="srow-d"><b>${fmtShort(s.date)}</b><span>${DAYS[wdIdx(s.date)]}${s.start ? ' ' + s.start : ''}</span></span>
    <${TypeTag} type=${s.type} small />
    <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${[s.coach, num(s.duration) && s.duration + ' min', s.focus].filter(Boolean).join(' · ')}</span></span>
    <span class="yg-st">${!hasPlan(s) && html`<${Pill} tone="warn">bez obsahu<//>`}${s.date <= t && (attOf(s) == null ? html`<${Pill} tone="warn">bez docházky<//>` : html`<${Pill} tone="ok">${plural(attOf(s), 'dítě', 'děti', 'dětí')}<//>`)}</span>
  </button>`;
  return html`<div class="page">
    <${PageHead} eyebrow="Přehled kategorie" title=${catById(cat).name} sub="Zaměření, tréninky a docházka na jednom místě." actions=${html`<${Btn} icon="chat" onClick=${() => setPaste(true)}>Vložit z WhatsAppu<//><${NewSessionMenu} cat=${cat} />`} />
    <div class="row gap-s wrap"><${Btn} icon="chevL" title="Předchozí dva měsíce" onClick=${() => setShift(shift - 1)} /><h2 class="calbar-t">${b.title}</h2><${Btn} icon="chevR" title="Další dva měsíce" onClick=${() => setShift(shift + 1)} />${shift !== 0 && html`<${Btn} small onClick=${() => setShift(0)}>Teď<//>`}</div>
    <${DmFocus} cat=${cat} b=${b} key=${dmId(cat, b)} />
    <div class="stats">
      <${Stat} label="Florbal" value=${count('florbal')} sub="tréninků" />
      <${Stat} label="Pohybovka" value=${count('pohyb')} sub="všesportovní příprava" />
      <${Stat} label="Celkem" value=${done.length} sub=${`${fmtNum(min / 60, 1)} hodin`} />
      <${Stat} label="Průměrně dětí" value=${att.length ? Math.round(att.reduce((x, y) => x + y, 0) / att.length) : '—'} sub=${noAtt ? `${noAtt}× chybí docházka` : 'docházka je úplná'} tone=${noAtt ? 'warn' : null} />
    </div>
    ${next.length > 0 && html`<${Card} title="Naplánováno" eyebrow=${plural(next.length, 'trénink', 'tréninky', 'tréninků')} pad=${false}><div class="slist">${next.map(row)}</div><//>`}
    <${Card} title="Evidence tréninků" eyebrow=${b.title} pad=${false}>${done.length ? html`<div class="slist">${done.map(row)}</div>` : html`<${Empty} icon="cal" title="Zatím žádný trénink">Vlož trénink z WhatsAppu nebo vytvoř nový.<//>`}<//>
    ${kids.length > 0 && done.length > 0 && html`<${Card} title="Docházka dětí" eyebrow=${`z ${plural(done.length, 'tréninku', 'tréninků', 'tréninků')} v období`}><div class="yg-kids">${kids.map(({ p, n }) => html`<button type="button" key=${p.id} onClick=${() => go('h-' + p.id)}><span>${p.name}</span><b class="tnum">${n}</b></button>`)}</div><//>`}
    ${paste && html`<${YoungPaste} cat=${cat} onClose=${() => setPaste(false)} />`}
  </div>`;
}

/* ---------- docházka na jedno klepnutí ---------- */
function YoungAttendance({ s, id }) {
  const ps = sessionPlayers(s); const att = s.attendance || {};
  const here = (p) => att[p.id] === 'present' || att[p.id] === 'late';
  const any = ps.some((p) => att[p.id]);
  const save = (f) => patch('sessions', id, { attendance: f });
  /* první klepnutí založí docházku: ostatní jsou zatím „nebyl“ */
  const tap = (p) => save(any ? { [p.id]: here(p) ? 'absent' : 'present' } : Object.fromEntries(ps.map((x) => [x.id, x.id === p.id ? 'present' : 'absent'])));
  return html`<${Card} title=${any ? `Přišlo ${ps.filter(here).length} z ${ps.length}` : 'Kdo přišel?'} eyebrow="Docházka" actions=${html`<${Btn} small icon="check" onClick=${() => save(Object.fromEntries(ps.map((p) => [p.id, 'present'])))}>Všichni<//>${any && html`<${Btn} small onClick=${() => save(Object.fromEntries(ps.map((p) => [p.id, null])))}>Vymazat<//>`}`}>
    <div class="yg-att">${ps.map((p) => html`<button type="button" key=${p.id} class=${cls(here(p) && 'on')} aria-pressed=${here(p)} onClick=${() => tap(p)}><${Icon} n=${here(p) ? 'check' : 'plus'} size=${16} /><span>${p.name}</span></button>`)}</div>
    ${!ps.length && html`<${Empty} icon="users" title="Žádné děti na soupisce">Přidej je v záložce Hráči.<//>`}
  <//>`;
}
/* profil dítěte: jen docházka a poslední tréninky */
function YoungPlayer({ id, p }) {
  const b = dmBlock(today()); const t = today();
  const list = sessionsList().filter((s) => s.date && s.date <= t && s.attendance && s.attendance[id]).sort((x, y) => y.date.localeCompare(x.date));
  const was = (s) => ['present', 'late'].includes(s.attendance[id]);
  const cur = list.filter((s) => s.date >= b.start);
  return html`<div class="stack"><div class="stats"><${Stat} label=${b.title} value=${`${cur.filter(was).length} / ${cur.length}`} sub="tréninků" /><${Stat} label="Celkem" value=${`${list.filter(was).length} / ${list.length}`} sub="tréninků s docházkou" /></div>
    <${Card} title="Poslední tréninky">${list.length ? html`<div class="slist">${list.slice(0, 10).map((s) => html`<button type="button" class="srow" key=${s.id} onClick=${() => go('t-' + s.id)}><span class="srow-d"><b>${fmtShort(s.date)}</b></span><${TypeTag} type=${s.type} small /><span class="srow-t"><b>${sessionTitle(s)}</b></span><${Pill} tone=${was(s) ? 'ok' : 'mute'}>${was(s) ? 'byl/a' : 'chyběl/a'}<//></button>`)}</div>` : html`<p class="muted">Zatím bez zapsané docházky.</p>`}<//>
    <${CoachNotes} pid=${id} /></div>`;
}

/* ---------- trénink z WhatsAppu ---------- */
/* hlavička zprávy při kopírování více zpráv: „[17:05, 26. 12. 2026] Jan Novák: …“ nebo „26.12.2026 17:05 - Jan Novák: …“ */
const WA_HEAD = [/^[\u200e\u200f\s]*\[[^\]]{5,30}\]\s*([^:]{2,40}):\s*(.*)$/, /^\d{1,2}[./]\s?\d{1,2}[./]\s?\d{2,4},?\s+\d{1,2}:\d{2}\s+[-–]\s+([^:]{2,40}):\s*(.*)$/];
const WA_META = [['coach', /^(trener|treneri|vede|vedl)$/], ['location', /^(misto|hala|kde)$/], ['focus', /^(tema( tj)?|zamereni|cil|(hlavni )?fokus|hlavni tema)$/]];
const RE_WDAY = /(?<![\p{L}])(pondělí|úterý|středa|středu|čtvrtek|pátek|sobota|sobotu|neděle|neděli|po|út|st|čt|pá|so|ne)(?![\p{L}])\.?/giu;
const RE_TYPEW = /(?<![\p{L}])(tréninkov[áé] jednotka|trénink|florbal(ov[ýáé])?|pohybov(ka|ky|á)|všesportovní( příprava)?|příprava|tj)(?![\p{L}])/giu;
function waDate(t) {
  const m = t.match(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})(?!\d|:))?/);
  if (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) return null;
  const mk = (y) => { const d = new Date(y, +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 ? toISO(d) : null; };
  if (m[3]) { const d = mk(m[3].length === 2 ? 2000 + +m[3] : +m[3]); return d && { d, raw: m[0] }; }
  const y = fromISO(today()).getFullYear(); // bez roku: nejbližší k dnešku
  const c = [y - 1, y, y + 1].map(mk).filter(Boolean).sort((a, b) => Math.abs(diffDays(a, today())) - Math.abs(diffDays(b, today())));
  return c.length ? { d: c[0], raw: m[0] } : null;
}
/* text zprávy → { meta: údaje tréninku, body: řádky s cvičeními } */
function waParse(text, cats = []) {
  const meta = {}; const body = [];
  String(text || '').replace(/\r/g, '').split('\n').forEach((raw) => {
    let line = raw.replace(/[\u200e\u200f]/g, '');
    for (const re of WA_HEAD) { const m = line.match(re); if (m) { meta.sender = meta.sender || m[1].trim(); line = m[2]; break; } }
    line = line.replace(/(^|\s)[*_~](\S(?:.*?\S)?)[*_~](?=\s|$|[:.,])/g, '$1$2'); // tučné a kurzíva z WhatsAppu
    if (/^<.*(vynechán|omitted|příloh).*>$/i.test(line.trim())) return;
    if (body.some((x) => x.trim()) || !line.trim()) { body.push(line); return; } // údaje se hledají jen před prvním cvičením
    const lab = line.match(/^\s*([^:]{2,20}):\s*(.+)$/); const hit = lab && WA_META.find(([, re]) => re.test(normTxt(lab[1])));
    if (hit) { meta[hit[0]] = lab[2].trim(); return; }
    let rest = line; const n = normTxt(line);
    const d = waDate(rest); if (d) rest = rest.replace(d.raw, ' ');
    const tm = rest.match(/(\d{1,2})[:.](\d{2})\s*(?:[-–]|do)\s*(\d{1,2})[:.](\d{2})(?:\s*h(od)?\.?)?/) || (d && rest.match(/(?:od|v|ve)?\s*(\d{1,2})[:.](\d{2})/)); if (tm) rest = rest.replace(tm[0], ' ');
    const c = cats.filter((x) => n.includes(normTxt(x.name))).sort((a, b) => b.name.length - a.name.length)[0];
    if (c) rest = rest.replace(new RegExp(c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
    const type = /pohybov|vsesport/.test(n) ? 'pohyb' : /florbal/.test(n) ? 'florbal' : null;
    const left = trimSep(rest.replace(RE_WDAY, ' ').replace(RE_TYPEW, ' ').replace(/[,·|/()]+/g, ' ').replace(/\s+/g, ' ').trim()).replace(/^[-–:.\s]+$/, '');
    if (!d && left) { body.push(line); return; }
    if (d) meta.date = d.d;
    if (tm) { const [h, m] = [+tm[1], +tm[2]]; if (h < 24 && m < 60) { meta.start = `${pad(h)}:${pad(m)}`; const len = tm[3] != null && tm[4] != null ? +tm[3] * 60 + +tm[4] - h * 60 - m : 0; if (len > 0 && len <= 300) meta.duration = len; } }
    if (c) meta.cat = c.id; if (type) meta.type = type;
    if (left && left.length > 2) meta.title = left;
  });
  return { meta, body: body.join('\n') };
}
const YOUNG_HINT = 'Elévové, úterý 5. 1., 16:30–17:30\nTéma: vedení míčku\nHonička s míčkem 10\nSlalom a střelba 15\n- dvě řady, po střele na konec\nHra 3 na 3 25';
function YoungPaste({ cat, onClose }) {
  const [text, setText] = usePaperText('wa');
  const [over, setOver] = useState({});
  const cats = categories().filter((c) => myCats().includes(c.id) && isYoung(c.id));
  const { meta, body } = waParse(text, cats);
  const v = { cat, type: 'florbal', date: today(), start: '', duration: '', title: '', focus: '', location: '', ...meta, coach: meta.coach || meta.sender || '', ...over };
  const rows = paperParse(body, { drills: drillsFor(v.cat), base: paperBase(v.type), start: v.start, duration: v.duration }).filter((x) => !x.head);
  const total = rows.reduce((a, x) => a + (num(x.minutes) || 0), 0);
  const F = (k) => (e) => setOver({ ...over, [k]: e.target.value });
  const save = () => {
    const items = rows.map((x) => paperItem(x)); setText(''); onClose();
    newSession(v.type, v.date || today(), v.cat, { title: v.title || (v.focus && v.focus.length <= 60 ? v.focus : SESSION_TYPES[v.type].label), focus: v.focus, location: v.location, coach: v.coach, items, src: 'whatsapp', ...(v.start ? { start: v.start } : {}), duration: num(v.duration) || total || 60, status: v.date && v.date < today() ? 'done' : 'planned' });
    toast(`Trénink uložen: ${catById(v.cat).name}, ${fmtShort(v.date || today())}`);
  };
  const staff = Object.values(S.d.staff).map((x) => x.displayName).filter(Boolean);
  return html`<${PaperModal} title="Vložit trénink z WhatsAppu" text=${text} setText=${setText} hint=${YOUNG_HINT} count=${rows.length} unit=${['cvičení', 'cvičení', 'cvičení']} has=${false} onSave=${save} onClose=${onClose}
    help=${['Ve WhatsAppu zprávu podrž, dej Kopírovat a vlož ji sem. Datum, čas, kategorie i trenér se doplní samy, když ve zprávě jsou.', 'Co řádek, to cvičení. Minuty stačí napsat za název, řádek s „-“ je popis cvičení nad ním.', 'Z fotky papíru: na iPhonu podrž text na fotce, dej Kopírovat a vlož ho sem.']}
    preview=${html`<div class="yg-meta">
        <${Field} label="Kategorie"><${Sel} value=${v.cat} onChange=${(x) => setOver({ ...over, cat: x })} options=${cats.map((c) => [c.id, c.name])} /><//>
        <${Field} label="Typ"><${Sel} value=${v.type} onChange=${(x) => setOver({ ...over, type: x })} options=${[['florbal', 'Florbal'], ['pohyb', 'Pohybovka']]} /><//>
        <${Field} label="Datum"><input type="date" class="inp" value=${v.date} onInput=${F('date')} /><//>
        <${Field} label="Začátek"><input type="time" class="inp" value=${v.start} onInput=${F('start')} /><//>
        <${Field} label="Trenér"><input class="inp" list="yg-staff" value=${v.coach} placeholder="Kdo trénink vede" onInput=${F('coach')} /><//>
        <${Field} label="Název"><input class="inp" value=${v.title} placeholder="Nepovinné" onInput=${F('title')} /><//>
        <datalist id="yg-staff">${[...new Set(staff)].map((n) => html`<option value=${n} />`)}</datalist>
      </div>
      ${v.focus && html`<p class="small"><b>Zaměření:</b> ${v.focus}</p>`}
      <div class="paper-sum"><b class="tnum">${total} min</b></div>
      ${rows.map((x) => html`<div class=${'paper-r pit-' + x.mode} key=${x.key}><div class="grow"><b>${x.title}</b>${x.description && html`<div class="muted small pre">${x.description}</div>`}${itemNotes(v.cat).filter(([k]) => x[k]).map(([k, l]) => html`<div class="muted small pre"><b>${l}:</b> ${x[k]}</div>`)}</div><span class=${cls('tnum', 'paper-min', x.minutes == null && 'tone-warn')}>${x.minutes != null ? x.minutes + ' min' : 'bez minut'}</span></div>`)}`} />`;
}

/* ---------- reporty jen pro Starší žáky a Dorostence ---------- */
const isReportCat = (cat) => ['sz', 'dor'].includes(cat) || /\bstarsi za[ck]|\bdorost/.test(normTxt(catById(cat).name));
