"use strict";
/* ============================================================
   05 · KALENDÁŘ A TRÉNINKY (florbal, gym, pohybovka, zápas…)
   ============================================================ */
const POHYB_TEMPLATE = [
  { title: 'A · RAMP rozcvičení', mode: 'warmup', minutes: 15, focus: 'Raise, Activate, Mobilise, Potentiate' },
  { title: 'B · Explozivita a koordinace', mode: 'pohyb', minutes: 15, focus: 'Skoky, odrazy, koordinační žebřík' },
  { title: 'C · SAQ', mode: 'pohyb', minutes: 15, focus: 'Rychlost, agilita, reakce' },
  { title: 'D · Síla', mode: 'kondice', minutes: 10, focus: 'Vlastní váha, stabilita trupu' },
  { title: 'E · Zklidnění', mode: 'other', minutes: 5, focus: 'Dechová cvičení, protažení' },
];
/* kostra gym tréninku A–E; A1 CARs a A2 PAILs/RAILs jsou předvyplněné, ostatní cviky si trenér vybere */
const GYM_SKELETON = [
  ['A · Příprava', 'A1 CARs · A2 PAILs/RAILs 30–70 % udržení, 80–100 % zlepšení · A3 rotační svaly 1–2× 19–25, 3+ RIR'],
  ['B · Hlavní cvik', 'B1 hlavní cvik ME / DE · B1b plyometrie · B2 CARs 1:1'],
  ['C · Heavy Effort', '2× 4–7, 0 RIR · lze přidat další cviky'],
  ['D · Doplňkové cviky', '1–2× 6–12, 1–2 RIR'],
  ['E · Reaktivní síla', 'OIMAs / HIMAs'],
];
const skelEx = (name, method, sets, extra) => ({ id: uid(), name, notes: '', videoUrl: '', tempo: '', restSeconds: null, targetRpe: null, body: '', method, track: METHOD_TRACK[method] || ['kg', 'reps'], ...(method && METHODS[method] && METHODS[method].extra || {}), ...(extra || {}), sets: sets || (METHODS[method] ? METHODS[method].make() : sx([{ reps: '' }])) });
const GYM_TEMPLATE = () => GYM_SKELETON.map(([title, notes], i) => ({ id: uid(), title, notes, exercises: i ? [] : [skelEx('Fullbody CARs', 'cars', sx([{ reps: '1/kloub' }])), skelEx('PAILs / RAILs', 'pails')] }));

function newSession(type = 'florbal', date = today(), cat, extra = {}) {
  const id = uid();
  const c = cat || (defaultCat());
  const base = { type, cat: c, date, start: type === 'gym' ? '16:00' : '17:30', duration: type === 'zapas' ? 90 : 60, title: '', focus: '', location: '', status: 'planned', published: true, playerIds: [], createdBy: S.me.id, createdAt: Date.now() };
  if (type === 'gym') base.blocks = GYM_TEMPLATE();
  else if (type === 'pohyb') base.items = (isYoung(c) ? YOUNG_POHYB : POHYB_TEMPLATE).map((x) => ({ ...x, id: uid() }));
  else base.items = [];
  if (isYoung(c)) base.coach = staffName(S.me.id);
  // týdenní časy florbalu (po, út, čt); v tréninku jdou kdykoli změnit
  const usual = type === 'florbal' && !isYoung(c) && { 1: ['18:30', 90], 2: ['19:30', 60], 4: ['18:30', 90] }[fromISO(date).getDay()];
  if (usual) [base.start, base.duration] = usual;
  put('sessions', id, { ...base, ...extra });
  go('t-' + id);
  return id;
}
function duplicateSession(id, date) {
  const s = clone(S.d.sessions[id]); if (!s) return;
  const nid = uid();
  delete s.attendance; delete s.rpe; delete s.feedback; delete s.updatedAt; delete s.updatedBy; delete s.tpl; delete s.self; delete s.selfT; delete s.selfBy; delete s.tplId;
  s.date = date || s.date; s.status = 'planned'; s.published = s.published !== false; s.createdBy = S.me.id; s.createdAt = Date.now();
  (s.items || []).forEach((i) => { i.id = uid(); delete i.actualMinutes; });
  (s.blocks || []).forEach((b) => { b.id = uid(); (b.exercises || []).forEach((e) => { e.id = uid(); }); });
  put('sessions', nid, s);
  toast('Trénink zkopírován na ' + fmtDate(s.date));
  go('t-' + nid);
}
/* trénink s volbou „Každou středu 2×“: nejbližší středu se sám zkopíruje na 17:00–18:30 a 18:30–20:00 (dvě skupiny) */
const WED_SLOTS = [['17:00', 'skupina 1'], ['18:30', 'skupina 2']];
function repeatWednesday() {
  if (S.mode === 'portal') return;
  const d = new Date(); d.setDate(d.getDate() + ((3 - d.getDay() + 7) % 7)); const wed = toISO(d);
  for (const [id, src] of Object.entries(S.d.sessions || {})) {
    if (!src || src.rep !== 'wed2' || (src.date || '') >= wed || (src.repDates || []).includes(wed)) continue;
    WED_SLOTS.forEach(([start, tag], i) => {
      const nid = `r_${id}_${wed}_${i + 1}`; if (S.d.sessions[nid]) return;
      const c = clone(src); for (const k of ['attendance', 'rpe', 'feedback', 'updatedAt', 'updatedBy', 'rep', 'repDates', 'tpl', 'grp']) delete c[k];
      (c.items || []).forEach((x) => { x.id = uid(); delete x.actualMinutes; }); (c.blocks || []).forEach((b) => { b.id = uid(); (b.exercises || []).forEach((e) => { e.id = uid(); }); });
      put('sessions', nid, { ...c, date: wed, start, duration: 90, status: 'planned', title: `${sessionTitle(src)} · ${tag}`, repFrom: id, createdBy: S.me.id, createdAt: Date.now() });
    });
    patch('sessions', id, { repDates: [...(src.repDates || []), wed].slice(-20) });
  }
}
setInterval(repeatWednesday, 10 * 60 * 1000); setTimeout(repeatWednesday, 9000);
const sessionTitle = (s) => s.title || (SESSION_TYPES[s.type] || SESSION_TYPES.jine).label;
/* kalendář do telefonu: .ics soubor s tréninky od minulého týdne dál (jednorázový import, ne živé předplatné) */
function icsText(list, name) {
  const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\n/g, '\\n');
  const dt = (d, t) => d.replace(/-/g, '') + (t ? 'T' + t.replace(':', '') + '00' : '');
  const end = (s) => { const [h, m] = s.start.split(':').map(Number), e = h * 60 + m + (num(s.duration) || 90); return e >= 1440 ? '23:59' : String(Math.floor(e / 60)).padStart(2, '0') + ':' + String(e % 60).padStart(2, '0'); };
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = list.filter((s) => s.date && s.date >= addDays(today(), -7)).map((s) => ['BEGIN:VEVENT', `UID:${s.id}@fbc-strakonice`, 'DTSTAMP:' + stamp,
    s.start ? `DTSTART:${dt(s.date, s.start)}` : `DTSTART;VALUE=DATE:${dt(s.date)}`, s.start ? `DTEND:${dt(s.date, end(s))}` : `DTEND;VALUE=DATE:${dt(addDays(s.date, 1))}`,
    'SUMMARY:' + esc(sessionTitle(s)), s.location ? 'LOCATION:' + esc(s.location) : '', s.focus ? 'DESCRIPTION:' + esc(s.focus) : '', 'END:VEVENT'].filter(Boolean).join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FBC Strakonice//Trenerske centrum//CS', 'X-WR-CALNAME:' + esc(name), ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
function icsDownload(list, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsText(list, name)], { type: 'text/calendar' })); a.download = 'fbc-treninky.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  toast('Otevři soubor – tréninky se přidají do kalendáře.');
}
const sessionMinutes = (s) => (s.items || []).reduce((a, i) => a + (num(i.minutes) || 0), 0);


/* tréninky, které právě někdo cvičí (rozepsaný výsledek, poslední zápis do 3 h) */
let RUN_SRC = null, RUN_SET = new Set();
const runningSids = () => { if (RUN_SRC !== S.d.results) { RUN_SRC = S.d.results; RUN_SET = new Set(); const lim = Date.now() - 3 * 3600 * 1000; for (const r of Object.values(S.d.results || {})) if (r && r.status === 'started' && r.sessionId && (r.lastAt || r.updatedAt || r.startedAt || 0) > lim) RUN_SET.add(r.sessionId); } return RUN_SET; };
function SessionChip({ s, showCat = true, onClick }) {
  const t = SESSION_TYPES[s.type] || SESSION_TYPES.jine;
  return html`<button type="button" class=${cls('schip', s.status === 'done' && 'schip-done', s.status === 'draft' && 'schip-draft')} style=${`--tc:${t.color}`} onClick=${onClick || (() => go('t-' + s.id))}>
    <span class="schip-top"><span class="schip-type">${t.short}</span>${s.start && html`<span class="schip-time">${s.start}</span>`}${showCat && s.cat && html`<span class="schip-cat">${catById(s.cat).short}</span>`}${s.published && html`<${Icon} n="eye" size=${12} />`}</span>
    <span class="schip-t">${runningSids().has(s.id) && html`<span class="schip-live" title="Právě se cvičí">● běží </span>`}${sessionTitle(s)}</span>
  </button>`;
}

function CalendarView() {
  const [mode, setMode] = useState(pref.get('calmode', 'week'));
  const [anchor, setAnchor] = useState(today());
  const [types, setTypes] = useState([]);
  const [selDay, setSelDay] = useState(null); // vybraný den týdne (telefon: dole jen on)
  const setM = (m) => { setMode(m); pref.set('calmode', m); };
  const list = sessionsList().filter((s) => inScope(s.cat) && (!types.length || types.includes(s.type)));
  const byDate = {}; list.forEach((s) => { (byDate[s.date || ''] = byDate[s.date || ''] || []).push(s); });
  Object.values(byDate).forEach((a) => a.sort(byKey('start')));
  const ws = weekStart(anchor);
  const shift = (n) => setAnchor(mode === 'month' ? (() => { const d = fromISO(anchor); d.setMonth(d.getMonth() + n, 1); return toISO(d); })() : addDays(anchor, n * 7));
  const d0 = fromISO(anchor);
  const title = mode === 'month' ? `${MONTHS[d0.getMonth()]} ${d0.getFullYear()}` : `${fmtShort(ws)} – ${fmtShort(addDays(ws, 6))} · ${isoWeek(ws)}. týden`;
  const toggleType = (k) => setTypes(types.includes(k) ? types.filter((x) => x !== k) : [...types, k]);
  const undated = byDate[''] || [];

  let body;
  if (mode === 'week') {
    const inWeek = (d) => d && d >= ws && d <= addDays(ws, 6);
    const sel = inWeek(selDay) ? selDay : inWeek(today()) ? today() : ws;
    const jump = (d) => setSelDay(d);
    body = html`<div class="dstrip" role="tablist" aria-label="Dny v týdnu">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(ws, i); const n = indivGroup(byDate[d] || []).length; return html`<button type="button" class=${cls('dstrip-d', d === sel && 'sel', d === today() && 'today')} onClick=${() => jump(d)}><span>${DAYS[i]}</span><b>${fromISO(d).getDate()}</b><i>${Array.from({ length: Math.min(n, 3) }, () => html`<em></em>`)}</i></button>`; })}</div>
    <div class="week">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = addDays(ws, i); const items = byDate[d] || [];
      return html`<div id=${'wd-' + d} class=${cls('wday', d === today() && 'is-today', !items.length && 'is-empty', d !== sel && 'wday-off')}>
        <div class="wday-h"><span class="wday-n">${DAYS[i]}</span><span class="wday-d">${fromISO(d).getDate()}.</span><button type="button" class="wday-add" title=${'Přidat trénink ' + fmtDate(d)} aria-label=${'Přidat trénink ' + fmtDate(d)} onClick=${() => newSession(pref.get('lasttype', 'florbal'), d)}><${Icon} n="plus" size=${14} /></button></div>
        <div class="wday-b">${indivGroup(items).map((s) => html`<${CalChip} s=${s} />`)}${typeof OpenGymDay === 'function' && html`<${OpenGymDay} d=${d} />`}${!items.length && !(typeof isOpenGymDay === 'function' && isOpenGymDay(d)) && html`<span class="wday-empty">Volno</span>`}</div>
      </div>`;
    })}</div>`;
  } else if (mode === 'month') {
    const first = new Date(d0.getFullYear(), d0.getMonth(), 1);
    const start = weekStart(toISO(first));
    const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
    body = html`<div class="month"><div class="month-h">${DAYS.map((d) => html`<span>${d}</span>`)}</div><div class="month-g">${cells.map((d) => {
      const items = byDate[d] || []; const out = fromISO(d).getMonth() !== d0.getMonth();
      return html`<div class=${cls('mday', out && 'is-out', d === today() && 'is-today')}><button type="button" class="mday-n" onClick=${() => { setAnchor(d); setM('week'); }}>${fromISO(d).getDate()}</button>
        ${indivGroup(items).slice(0, 3).map((s) => html`<button type="button" class="mchip" style=${`--tc:${(SESSION_TYPES[s.type] || SESSION_TYPES.jine).color}`} onClick=${() => s.indiv ? openIndiv(s) : go('t-' + s.id)}>${s.start ? s.start + ' ' : ''}${s.indiv ? `Individuální · ${s.list.length}×` : sessionTitle(s)}</button>`)}
        ${indivGroup(items).length > 3 && html`<span class="mmore">+${indivGroup(items).length - 3}</span>`}</div>`;
    })}</div></div>`;
  } else {
    const up = list.filter((s) => !isIndiv(s) && s.date && s.date >= addDays(today(), -14)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    body = html`<div class="slist">${up.map((s) => html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start || ''}</span></span>
      <${TypeTag} type=${s.type} small />
      <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).name}${s.focus ? ' · ' + s.focus : ''}</span></span>
      <${Pill} tone=${s.status === 'done' ? 'ok' : s.status === 'draft' ? 'mute' : 'accent'}>${SESSION_STATUS[s.status || 'planned']}<//>
    </button>`)}${!up.length && html`<${Empty} icon="cal" title="Žádné tréninky v dohledu">Vytvoř první jednotku tlačítkem Nový trénink.<//>`}</div>`;
  }
  const segOpts = [['week', 'Týden'], ['month', 'Měsíc'], ['list', 'Seznam'], ['obdobi', 'Období a rozvoj']];
  if (mode === 'obdobi') return html`<div class="page">
    <${PageHead} eyebrow="Tréninkový proces" title="Kalendář" sub="Tréninky a dlouhodobé zaměření období na jednom místě." actions=${html`<${NewSessionMenu} />`} />
    <div class="calbar"><h2 class="calbar-t" style="text-transform:none">Období a rozvoj</h2><${Seg} value=${mode} onChange=${setM} options=${segOpts} /></div>
    <${PeriodsView} embedded />
  </div>`;
  return html`<div class="page">
    <${PageHead} eyebrow="Tréninkový proces" title="Kalendář" sub="Florbal, gym, pohybovka, regenerace i zápasy na jednom místě." actions=${html`<${Btn} icon="download" title="Tréninky do kalendáře v telefonu (.ics)" onClick=${() => icsDownload(list, 'FBC Strakonice')}>Do telefonu<//><${LiveCalBtn} /><${WeekTemplateBtn} anchor=${anchor} /><${NewSessionMenu} date=${mode === 'week' ? (anchor < ws ? ws : anchor) : today()} />`} />
    <div class="calbar">
      <div class="row gap-s"><${Btn} icon="chevL" title="Předchozí" onClick=${() => shift(-1)} /><${Btn} small onClick=${() => setAnchor(today())}>Dnes<//><${Btn} icon="chevR" title="Další" onClick=${() => shift(1)} /><h2 class="calbar-t">${title}</h2></div>
      <${Seg} value=${mode} onChange=${setM} options=${segOpts} />
    </div>
    <div class="chips">${Object.entries(SESSION_TYPES).map(([k, t]) => html`<button type="button" class=${cls('chip', 'chip-type', types.includes(k) && 'on')} style=${`--tc:${t.color}`} onClick=${() => toggleType(k)}><span class="ttag-dot"></span>${t.label}</button>`)}${types.length > 0 && html`<button type="button" class="chip" onClick=${() => setTypes([])}>Vše</button>`}</div>
    ${body}
    ${undated.length > 0 && html`<${Card} title="Bez data" eyebrow="Rozpracované">${html`<div class="chips">${undated.map((s) => html`<${SessionChip} s=${s} />`)}</div>`}<//>`}
  </div>`;
}

/* ---------- Detail tréninku ---------- */
/* nové rozvržení (souhrn, plán s časy, přepis z papíru) má florbalový trénink a pohybovka mladších kategorií; kondice, gym a zápas zůstávají v původním */
const planLook = (s) => (s.type === 'florbal' || (s.type === 'pohyb' && isYoung(s.cat))) && !((s.blocks || []).length > 0 && !(s.items || []).length);
function PlanHead({ s, id, P }) {
  const [edit, setEdit] = useState(() => !s.title); // nový trénink: údaje rovnou otevřené
  return html`<header class="sess-h" style=${`--tc:${(SESSION_TYPES[s.type] || SESSION_TYPES.jine).color}`}>
    <div class="sess-h-top"><${TypeTag} type=${s.type} /><span class="grow"></span><${Btn} small icon=${edit ? 'check' : 'edit'} aria-expanded=${edit} onClick=${() => setEdit(!edit)}>${edit ? 'Hotovo' : 'Upravit údaje'}<//></div>
    <${TF} cls="sess-title" value=${s.title} placeholder="Název (např. Herní trénink)" onCommit=${P('title')} />
    ${!edit && html`<div class="sess-facts">
      <span><${Icon} n="cal" size=${16} /><b>${s.date ? fmtDate(s.date, { weekday: true }) : 'Bez data'}</b></span>
      ${(s.start || s.duration) && html`<span><${Icon} n="clock" size=${16} /><b class="tnum">${s.start || ''}${s.start && num(s.duration) ? '–' + clockAdd(s.start, num(s.duration)) : ''}</b>${num(s.duration) ? html`<span class="muted">${s.duration} min</span>` : ''}</span>`}
      ${s.location && html`<span><${Icon} n="pin" size=${16} />${s.location}</span>`}
      <span><${Icon} n="users" size=${16} />${catById(s.cat).name}</span>
      ${s.coach && html`<span><${Icon} n="board" size=${16} />${s.coach}</span>`}
    </div>
    ${s.focus && html`<div class="sess-line"><${Icon} n="target" size=${16} /><span class="pre-l"><b>Hlavní fokus:</b> ${s.focus}</span></div>`}
    ${s.focus2 && html`<div class="sess-line"><${Icon} n="flag" size=${16} /><span class="pre-l"><b>Vedlejší fokus:</b> ${s.focus2}</span></div>`}
    ${s.notes && html`<div class="sess-line"><${Icon} n="edit" size=${16} /><span class="pre-l"><b>Trenérské poznámky:</b> ${s.notes}</span></div>`}
    ${s.notesForPlayers && html`<div class="sess-line"><span aria-hidden="true">📣</span><span><b>Vzkaz hráčům:</b> ${s.notesForPlayers}</span></div>`}`}
    ${edit && html`<div class="sess-ed"><div class="sess-meta">
      <${Field} label="Datum"><input type="date" class="inp" value=${s.date || ''} onChange=${(e) => P('date')(e.target.value)} /><//>
      <${Field} label="Začátek"><${TimeSel} value=${s.start || ''} onChange=${(e) => P('start')(e.target.value)} /><//>
      <${Field} label="Délka · min"><${TF} type="number" inputMode="numeric" value=${s.duration ?? ''} onCommit=${(v) => P('duration')(num(v))} /><//>
      <${Field} label="Místo"><${TF} value=${s.location} placeholder="Hala, venku…" onCommit=${P('location')} /><//>
      <${Field} label="Kategorie"><${CatSelect} value=${s.cat} onChange=${P('cat')} /><//>
      <${Field} label="Typ"><${Sel} value=${s.type} onChange=${(v) => { const up = { type: v }; if (v === 'gym' && !s.blocks) up.blocks = GYM_TEMPLATE(); if (v !== 'gym' && !s.items) up.items = []; patch('sessions', id, up); pref.set('lasttype', v); }} options=${typesFor(s.cat).map(([k, t]) => [k, t.label])} /><//>
    </div>
    ${isYoung(s.cat) && html`<${Field} label="Trenér" wide><${TF} value=${s.coach} placeholder="Kdo trénink vede" onCommit=${P('coach')} /><//>`}
    <${Field} label="Hlavní fokus" wide><${TF} multiline rows=${2} value=${s.focus} placeholder="Co chceme dnes dostat do hry?" onCommit=${P('focus')} /><//>
    <${Field} label="Vedlejší fokus" wide><${TF} value=${s.focus2} placeholder="Např. 1v1, rozhodování hráče" onCommit=${P('focus2')} /><//>
    <${Field} label="Trenérské poznámky" hint="Hráčům se v aplikaci neukazují" wide><${TF} multiline rows=${3} value=${s.notes} placeholder="Kdo co vede, jak podávat zpětnou vazbu, na co myslet…" onCommit=${P('notes')} /><//>
    <${Field} label="📣 Vzkaz pro hráče" hint="Hráči ho uvidí nahoře v tréninku a přijde jim oznámení" wide><${TF} multiline rows=${2} value=${s.notesForPlayers} placeholder="Co si přinést, na co se soustředit, změna času…" onCommit=${(v) => patch('sessions', id, { notesForPlayers: v })} /><//>
    ${!isYoung(s.cat) && html`<div class="row gap-s wrap"><label class="switch" title="Nejbližší středu se trénink sám zkopíruje 2×: 17:00–18:30 a 18:30–20:00"><input type="checkbox" checked=${s.rep === 'wed2'} onChange=${(e) => P('rep')(e.target.checked ? 'wed2' : null)} /><span class="switch-t"></span><span>Každou středu 2× (17:00 a 18:30)</span></label></div>`}</div>`}
    <div class="sess-state">
      <${Seg} small value=${s.status || 'planned'} onChange=${P('status')} options=${Object.entries(SESSION_STATUS)} />
      <label class="switch" title="Hráči uvidí trénink ve svém týdenním plánu"><input type="checkbox" checked=${isPublic(s)} disabled=${!s.published && isPublic(s)} onChange=${(e) => P('published')(e.target.checked)} /><span class="switch-t"></span><span>Zpřístupnit hráčům${!s.published && isPublic(s) ? ' (automaticky – trénink je pro vybrané hráče)' : ''}</span></label>
    </div>
  </header>`;
}
function SessHead({ s, id, P, isGym }) {
  return html`<header class="sess-h" style=${`--tc:${(SESSION_TYPES[s.type] || SESSION_TYPES.jine).color}`}>
    <div class="sess-h-top"><${TypeTag} type=${s.type} /><${Pill} tone=${s.status === 'done' ? 'ok' : s.status === 'draft' ? 'mute' : 'accent'}>${SESSION_STATUS[s.status || 'planned']}<//>${s.published && html`<${Pill} tone="info"><${Icon} n="eye" size=${12} /> Vidí hráči<//>`}</div>
    <${TF} cls="sess-title" value=${s.title} placeholder=${`Název (např. ${isGym ? 'Síla · spodní polovina' : 'Herní trénink'})`} onCommit=${P('title')} />
    <div class="sess-meta">
      <${Field} label="Datum"><input type="date" class="inp" value=${s.date || ''} onChange=${(e) => P('date')(e.target.value)} /><//>
      <${Field} label="Začátek"><${TimeSel} value=${s.start || ''} onChange=${(e) => P('start')(e.target.value)} /><//>
      <${Field} label="Délka · min"><${TF} type="number" inputMode="numeric" value=${s.duration ?? ''} onCommit=${(v) => P('duration')(num(v))} /><//>
      ${isGym || (s.blocks || []).length ? html`<${Field} label="Gym"><${GymSelect} value=${s.gymId} onChange=${(v) => patch('sessions', id, { gymId: v || null, ...(v && S.d.gyms[v] && !s.location ? { location: S.d.gyms[v].name } : {}) })} /><//>` : html`<${Field} label="Místo"><${TF} value=${s.location} placeholder="Hala, posilovna…" onCommit=${P('location')} /><//>`}
    </div>
    <details class="sess-more" open=${!!(s.focus || s.notesForPlayers)}><summary>Další nastavení: <b>${catById(s.cat).name} · ${(SESSION_TYPES[s.type] || SESSION_TYPES.jine).label}</b> <span class="link">změnit</span></summary><div class="sess-meta">
      <${Field} label="Kategorie"><${CatSelect} value=${s.cat} onChange=${P('cat')} /><//>
      <${Field} label="Typ"><${Sel} value=${s.type} onChange=${(v) => { const up = { type: v }; if (v === 'gym' && !s.blocks) up.blocks = GYM_TEMPLATE(); if (v !== 'gym' && !s.items) up.items = []; patch('sessions', id, up); pref.set('lasttype', v); }} options=${typesFor(s.cat).map(([k, t]) => [k, t.label])} /><//>
    </div>
    <${Field} label=${isGym ? 'Zaměření pro hráče' : 'Hlavní zaměření'} wide><${TF} value=${s.focus} placeholder=${isGym ? 'Co je dnes cílem a na co si dát pozor' : 'Co chceme dnes dostat do hry?'} onCommit=${P('focus')} /><//>
    <${Field} label="📣 Vzkaz pro hráče" hint="Hráči ho uvidí nahoře v tréninku a přijde jim oznámení" wide><${TF} multiline rows=${2} value=${s.notesForPlayers} placeholder="Co si přinést, na co se soustředit, změna času…" onCommit=${(v) => patch('sessions', id, { notesForPlayers: v })} /><//>
    <div class="row gap-s wrap"><label class="switch" title="Nejbližší středu se trénink sám zkopíruje 2×: 17:00–18:30 a 18:30–20:00"><input type="checkbox" checked=${s.rep === 'wed2'} onChange=${(e) => P('rep')(e.target.checked ? 'wed2' : null)} /><span class="switch-t"></span><span>Každou středu 2× (17:00 a 18:30)</span></label>
      ${(isGym || (s.blocks || []).length > 0) && !s.self && html`<label class="switch" title="Hráči si trénink mohou sami spustit v záložce Trénink"><input type="checkbox" checked=${!!s.tpl} onChange=${(e) => P('tpl')(e.target.checked)} /><span class="switch-t"></span><span>Šablona pro hráče</span></label>`}</div></details>
    <div class="sess-actions">
      <${Seg} value=${s.status || 'planned'} onChange=${P('status')} options=${Object.entries(SESSION_STATUS)} />
      <div class="row gap-s wrap"><label class="switch" title="Hráči uvidí trénink ve svém týdenním plánu"><input type="checkbox" checked=${isPublic(s)} disabled=${!s.published && isPublic(s)} onChange=${(e) => P('published')(e.target.checked)} /><span class="switch-t"></span><span>Zpřístupnit hráčům${!s.published && isPublic(s) ? ' (automaticky – trénink je pro vybrané hráče)' : ''}</span></label>
      </div>
    </div>
  </header>`;
}

function SessionView({ id }) {
  const s = S.d.sessions[id];
  const [tab, setTab] = useState('plan');
  const [dupDate, setDupDate] = useState(addDays(today(), 7));
  if (!s) return html`<div class="page"><${Empty} icon="cal" title="Trénink nenalezen" action=${html`<${Btn} kind="primary" onClick=${() => go('kalendar')}>Zpět do kalendáře<//>`}>Mohl být smazán jiným trenérem.<//></div>`;
  const P = (k) => (v) => patch('sessions', id, { [k]: v });
  const periods = Object.entries(S.d.periods).map(([pid, p]) => ({ ...p, id: pid })).filter((p) => p.cat === s.cat);
  const per = s.periodId ? S.d.periods[s.periodId] : (isYoung(s.cat) && s.date && S.d.periods[dmId(s.cat, dmBlock(s.date))]) || periods.find((p) => s.date && p.start <= s.date && p.end >= s.date);
  const players = sessionPlayers(s);
  const rpeCount = players.filter((p) => s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null).length;
  const attCount = players.filter((p) => s.attendance && s.attendance[p.id]).length;
  const isGym = s.type === 'gym' || ((s.blocks || []).length > 0 && !(s.items || []).length);
  const flo = planLook(s);
  const young = isYoung(s.cat);
  const hasItems = !isGym && ['florbal', 'pohyb', 'kondice', 'regen', 'fyzio', 'jine'].includes(s.type);

  return html`<div class="page page-session">
    <div class="crumbs"><button type="button" class="link" onClick=${() => history.length > 1 ? history.back() : go('kalendar')}><${Icon} n="chevL" size=${14} /> Zpět</button><span>${catById(s.cat).name}</span></div>
    <${flo ? PlanHead : SessHead} s=${s} id=${id} P=${P} isGym=${isGym} />

    ${s.self && html`<div class="alert alert-info"><${Icon} n="dumbbell" /><div><b>Vlastní trénink hráče.</b> Hráč ho odcvičil sám a zapsal v aplikaci${s.tplId && S.d.sessions[s.tplId] ? html` podle šablony <button type="button" class="link" onClick=${() => go('t-' + s.tplId)}>${sessionTitle(S.d.sessions[s.tplId])}</button>` : ''}. Úpravy hráče se sem propíší znovu.</div></div>`}
    ${per && html`<div class="period-ref"><${Icon} n="target" size=${16} /><div><b>${per.title}</b><span class="muted"> · období ${fmtShort(per.start)}–${fmtShort(per.end)}</span>${per.principles && html`<div class="period-ref-p">${per.principles.split('\n').filter((l) => l.trim()).slice(0, 3).join(' · ')}</div>`}</div></div>`}

    ${!young && html`<${RiskWarnings} s=${{ ...s, id }} />`}
    <${Tabs} value=${tab} onChange=${(t) => { if (t === 'live') ensureSelf(); setTab(t); }} tabs=${[
      ['plan', isGym ? 'Program' : 'Obsah'],
      isGym && ['live', 'Živý pohled'],
      ['people', young ? 'Docházka' : 'Hráči a docházka', attCount ? `${young ? attOf(s) || 0 : attCount}/${players.length}` : null],
      (!young || rpeCount > 0) && ['rpe', 'Zátěž (RPE)', rpeCount ? `${rpeCount}/${players.length}` : null],
      isGym && ['results', 'Výsledky z gymu'],
      s.type === 'zapas' && ['match', 'Hodnocení'],
      s.type === 'zapas' && ['wu', 'Rozcvička'],
      ['notes', 'Poznámky', (s.feedback || []).length || null],
    ]} />

    ${tab === 'live' && isGym && html`<div class="stack"><p class="muted small">Tak trénink uvidí hráči. Úpravy (výměna cviku, série, metoda, rozsah) se ukládají rovnou do plánu pro všechny. Zapsané váhy se neukládají.</p><${KioskGym} pid=${selfPidOf()} s=${s} sid=${id} coach key=${id} onFinish=${() => setTab('plan')} /></div>`}
    ${tab === 'plan' && (flo ? html`<${PlanEditor} s=${s} id=${id} />${!young && html`<${ContentPie} s=${s} />`}` : isGym ? html`<${QualityPie} s=${s} /><${GymProgram} s=${s} id=${id} />` : hasItems ? html`<${ContentPie} s=${s} /><${ItemsEditor} s=${s} id=${id} />` : html`<${Card} title="Plán"><${TF} multiline rows=${6} value=${s.notes} placeholder=${s.type === 'zapas' ? 'Soupeř, sraz, herní plán…' : 'Popis jednotky'} onCommit=${P('notes')} /><//>${s.type === 'zapas' ? html`<${MatchLineup} s=${s} id=${id} />` : ''}`)}
    ${tab === 'people' && (young ? html`<${YoungAttendance} s=${s} id=${id} />` : html`<${AttendancePanel} s=${s} id=${id} />`)}
    ${tab === 'rpe' && html`<${RpePanel} s=${s} id=${id} />`}
    ${tab === 'results' && html`<${GymResults} s=${s} id=${id} />`}
    ${tab === 'notes' && html`<${FeedbackPanel} s=${s} id=${id} />`}
    ${tab === 'match' && html`<${MatchPanel} s=${s} id=${id} />`}
    ${tab === 'wu' && html`<${WarmupPanel} s=${s} id=${id} />`}

    <footer class="sess-foot">
      <div class="row gap-s wrap"><input type="date" class="inp" value=${dupDate} aria-label="Datum kopie" onChange=${(e) => setDupDate(e.target.value)} /><${Btn} icon="copy" onClick=${() => duplicateSession(id, dupDate)}>Zkopírovat na datum<//><${RepeatBox} id=${id} /></div>
      <div class="row gap-s wrap">
        <details class="more"><summary class="btn btn-ghost">⋯ Více</summary><div class="more-b">
          <${Btn} icon="download" onClick=${() => offerDownload(`trenink-${s.date || 'bez-data'}.json`, JSON.stringify({ kind: 'fbc-session', session: s }, null, 2))}>Export<//>
          <${ConfirmBtn} onConfirm=${() => { del('sessions', id); go('kalendar'); toast('Trénink smazán'); }}>Smazat trénink<//>
        </div></details>
      </div>
    </footer>
  </div>`;
}

/* ---------- florbalové bloky: plán s časy, vedle něj zásobník cvičení (70), dole rychlé přidání ---------- */
/* '17:30' + 15 min → '17:45' */
function clockAdd(t, min) {
  const [h, m] = String(t || '').split(':').map(Number);
  if (!Number.isFinite(h)) return '';
  const x = (((h * 60 + (m || 0) + Math.round(num(min) || 0)) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}
const txtLines = (t) => (t || '').split('\n').map((l) => l.replace(/^\s*[-–•*]\s*/, '').trim()).filter(Boolean);
/* cvičení ze zásobníku → blok tréninku */
const itemFromDrill = (d, did, extra = {}) => ({ id: uid(), title: d.title || '', mode: d.mode || 'game', minutes: num(d.duration), focus: d.focus || '', description: d.description || '', ...(d.coachingPoints ? { points: d.coachingPoints } : {}), ...(d.variations ? { variations: d.variations } : {}), drillId: did, ...extra });

/* co si k cvičení píšou trenéři; hráčům se neposílá (pubView v 02) */
const ITEM_NOTES = [
  ['points', 'Co jako trenéři sledujeme', 'Volí hráč s míčkem nejlepší variantu?\nCo hráčům říct', 3],
  ['load', 'Zatížení', 'Např. 40 s zatížení, 80 s pauza', 1],
  ['variations', 'Levlování', '1. přidat hráče za bránu\n2. vymezit prostor před bránou', 3],
  ['coach', 'Trenér', 'Kdo cvičení vede', 1],
  ['top', 'TOP skupina', 'Jak cvičení vést s pokročilejšími', 2],
  ['dev', 'Rozvojová skupina', 'Jak cvičení zjednodušit a vysvětlit', 2],
  ['hob', 'Hobíci', 'Jak cvičení udělat hrou pro všechny', 2],
];
/* přípravka a elévové mají tři skupiny (71), ostatní TOP a rozvojovou */
const itemNotes = (cat) => ITEM_NOTES.filter(([k]) => k !== 'hob' || hasGroups(cat)).map((x) => (x[0] === 'top' && hasGroups(cat) ? ['top', 'Výkonnostní skupina', ...x.slice(2)] : x));

function PlanEditor({ s, id }) {
  const [view, setViewS] = useState(() => pref.get('plan-view', 'short'));
  const setView = (v) => { setViewS(v); pref.set('plan-view', v); };
  const [show, setShow] = useState(null);
  const [pick, setPick] = useState(false);
  const [paper, setPaper] = useState(false);
  const [boardFor, setBoardFor] = useState(null);
  const [openIt, setOpenIt] = useState(null);
  const items = s.items || [];
  /* vždy z aktuálních dat: dvě rychlá přidání po sobě se nesmí přepsat */
  const cur = () => (S.d.sessions[id] || {}).items || [];
  const setItems = (next) => patch('sessions', id, { items: next });
  const add = (list) => setItems([...cur(), ...list]);
  const upd = (iid, fields) => setItems(cur().map((i) => (i.id === iid ? { ...i, ...fields } : i)));
  const move = (iid, dir) => { const n = [...cur()]; const k = n.findIndex((x) => x.id === iid); const j = k + dir; if (k < 0 || j < 0 || j >= n.length) return; [n[k], n[j]] = [n[j], n[k]]; setItems(n); };
  const addDrill = (d, did) => { add([itemFromDrill(d, did)]); toast('Přidáno: ' + (d.title || 'cvičení')); };
  const saveToLib = (it) => {
    const did = uid();
    put('drills', did, drillFromItem(it, s));
    upd(it.id, { drillId: did, board: null });
    toast('Uloženo do zásobníku cvičení');
  };
  const total = sessionMinutes(s);
  const dur = num(s.duration) || 0;
  const left = dur - total;
  const actual = items.reduce((a, i) => a + (num(i.actualMinutes) || 0), 0);
  const domain = s.type === 'pohyb' ? 'pohyb' : 'florbal';
  let at = 0;
  const from = items.map((i) => { const x = at; at += num(i.minutes) || 0; return x; });

  return html`<div class="tplan">
    <div class="plan-main">
      <div class="plan-h">
        <div class="plan-sum"><b class="tnum">${total}${dur ? ` / ${dur}` : ''} min</b>
          ${items.length > 0 && dur > 0 && html`<span class=${left < 0 ? 'tone-bad' : left ? 'muted' : 'tone-ok'}>${left < 0 ? `o ${-left} min přes` : left ? `zbývá ${left} min` : 'přesně vychází'}</span>`}
          ${actual > 0 && html`<span class="muted">skutečnost ${actual} min</span>`}</div>
        <div class="row gap-s wrap">${items.length > 0 && html`<${Seg} small value=${view} onChange=${setView} options=${[['short', 'Přehled'], ['full', 'Podrobně']]} />`}<${Btn} small icon="edit" onClick=${() => setPaper(true)}>Přepsat z papíru<//><span class="plan-lib-b"><${Btn} small icon="book" onClick=${() => setPick(true)}>Ze zásobníku<//></span></div>
      </div>
      ${total > 0 && html`<div class="timebar" role="img" aria-label=${`Naplánováno ${total} min${dur ? ' z ' + dur : ''}`}>
        ${items.filter((i) => num(i.minutes) > 0).map((i) => html`<span class=${'tb-seg tb-' + (i.mode || 'other')} style=${`flex:${num(i.minutes)}`} title=${`${i.title || 'Cvičení'}: ${i.minutes} min`}></span>`)}
        ${left > 0 && html`<span style=${`flex:${left}`}></span>`}
      </div>`}

      ${items.map((it, k) => html`<${PlanItem} key=${it.id} it=${it} k=${k} last=${k === items.length - 1} s=${s} from=${from[k]} short=${view === 'short'} onShow=${() => setShow(it.id)}
        open=${openIt === it.id} onOpen=${(v) => setOpenIt(v ? it.id : null)}
        onChange=${(f) => upd(it.id, f)} onMove=${(d) => move(it.id, d)} onBoard=${() => setBoardFor(it.id)} onSave=${() => saveToLib(it)}
        onDup=${() => { const n = [...cur()]; const c = { ...clone(it), id: uid() }; delete c.actualMinutes; n.splice(n.findIndex((x) => x.id === it.id) + 1, 0, c); setItems(n); }}
        onRemove=${() => setItems(cur().filter((x) => x.id !== it.id))} />`)}

      ${!items.length && html`<div class="plan-start">
        <button type="button" onClick=${() => setPaper(true)}><${Icon} n="edit" size=${22} /><b>Přepsat z papíru</b><span>Opiš celý trénink najednou, co řádek, to cvičení</span></button>
        <button type="button" onClick=${() => setPick(true)}><${Icon} n="book" size=${22} /><b>Vybrat ze zásobníku</b><span>Hotová cvičení i s diagramem</span></button>
      </div>`}
      <${QuickItem} s=${s} onAdd=${(it) => add([it])} />
      <div class="row gap-s wrap">
        ${s.type === 'pohyb' && html`<${Btn} small icon="layers" onClick=${() => add(YOUNG_POHYB.map((x) => ({ ...x, id: uid() })))}>Struktura všesportovní přípravy<//>`}
      </div>
    </div>
    <${DrillSide} cat=${s.cat} domain=${domain} used=${items.map((i) => i.drillId).filter(Boolean)} onPick=${addDrill} />

    ${pick && html`<${DrillPicker} cat=${s.cat} domain=${domain} onClose=${() => setPick(false)} onPick=${addDrill} />`}
    ${paper && html`<${PaperItems} s=${s} id=${id} onClose=${() => setPaper(false)} />`}
    ${show && html`<${PlanViewer} s=${s} items=${items} from=${from} at=${show} onAt=${setShow} onClose=${() => setShow(null)} onEdit=${() => { setOpenIt(show); setShow(null); }} />`}
    ${boardFor && (() => {
      const it = items.find((x) => x.id === boardFor); if (!it) return null;
      return html`<${Modal} full title=${'Diagram · ' + (it.title || 'cvičení')} onClose=${() => setBoardFor(null)} footer=${html`<span class="muted small">${it.drillId ? 'Změny se uloží jen do tohoto tréninku, šablona v zásobníku zůstane.' : 'Změny se ukládají průběžně.'}</span><${Btn} kind="primary" onClick=${() => setBoardFor(null)}>Hotovo<//>`}>
        <${BoardEditor} board=${itemBoard(it)} onChange=${(b) => upd(it.id, { board: b })} onDone=${() => setBoardFor(null)} />
      <//>`;
    })()}
  </div>`;
}
/* blok tréninku → nové cvičení v zásobníku */
const drillFromItem = (it, s) => ({ title: it.title || 'Cvičení', domain: s.type === 'pohyb' ? 'pohyb' : 'florbal', folder: ITEM_MODES[it.mode] || 'Vlastní cvičení', focus: it.focus || '', description: it.description || '', ...(it.points ? { coachingPoints: it.points } : {}), ...(it.variations ? { variations: it.variations } : {}), duration: num(it.minutes), mode: it.mode || 'game', board: itemBoard(it), scope: s.cat || 'club', createdBy: S.me.id, createdAt: Date.now() });

/* jedno cvičení v plánu: na čtení čas, náhled diagramu a text; minuty jdou měnit rovnou, zbytek po „Upravit“ */
function PlanItem({ it, k, last, s, from, short, onShow, open, onOpen, onChange, onMove, onBoard, onSave, onDup, onRemove }) {
  const b = itemBoard(it);
  const start = s.start ? clockAdd(s.start, from) : '';
  const done = s.status === 'done' || (s.date && s.date <= today());
  const P = (key) => (v) => onChange({ [key]: v });
  const noteF = ([key, l, ph, rows]) => html`<${Field} key=${key} label=${l} hint=${key === 'points' ? 'Jeden bod na řádek. Hráčům se v aplikaci neukazuje.' : null} wide><${TF} multiline=${rows > 1} rows=${rows} value=${it[key]} placeholder=${ph} onCommit=${P(key)} /><//>`;
  return html`<article class=${cls('pit', 'pit-' + (it.mode || 'other'), open && 'open', short && 'pit-short')}>
    <div class="pit-h">
      <span class="pit-n">${k + 1}</span>
      ${short && start && html`<span class="pit-s tnum">${start}</span>`}
      <div class="pit-t">
        <button type="button" class="pit-name" title="Ukázat cvičení" onClick=${onShow}>${it.title || 'Cvičení bez názvu'}</button>
        <span class="pit-m"><span class=${'legend lg-' + (it.mode || 'other')}>${ITEM_MODES[it.mode] || 'Jiné'}</span>${!short && start && num(it.minutes) > 0 && html`<span class="tnum">${start}–${clockAdd(start, it.minutes)}</span>`}${it.coach && html`<span>vede ${it.coach}</span>`}${short && b && html`<span>diagram</span>`}${num(it.actualMinutes) > 0 && html`<span>skutečně ${it.actualMinutes} min</span>`}</span>
      </div>
      <label class="pit-min"><${TF} type="number" min="0" inputMode="numeric" value=${it.minutes ?? ''} ariaLabel=${`Minuty: ${it.title || 'cvičení'}`} onCommit=${(v) => onChange({ minutes: num(v) })} /><span>min</span></label>
      <div class="pit-a">
        <${Btn} small icon="up" title="Posunout nahoru" onClick=${() => onMove(-1)} disabled=${k === 0} />
        <${Btn} small icon="down" title="Posunout dolů" onClick=${() => onMove(1)} disabled=${last} />
        <${Btn} small icon=${open ? 'check' : 'edit'} title=${open ? 'Hotovo' : 'Upravit cvičení'} onClick=${() => onOpen(!open)} />
      </div>
    </div>
    ${!open && !short && (b || it.focus || it.description || it.points) && html`<div class=${cls('pit-b', !b && 'pit-nob')}>
      ${b && html`<button type="button" class="pit-board" title="Otevřít diagram" onClick=${onBoard}><${BoardView} board=${b} compact /></button>`}
      <div class="pit-x">
        ${it.focus && html`<p class="pit-f">${it.focus}</p>`}
        ${it.description && html`<div class="pit-d">${it.description}</div>`}
        ${txtLines(it.points).length > 0 && html`<div class="pit-p"><b>Co sledujeme</b><ul class="bul">${txtLines(it.points).map((l) => html`<li>${l}</li>`)}</ul></div>`}
      </div>
    </div>`}
    ${open && html`<div class="pit-e">
      <${Field} label="Název" wide><${TF} value=${it.title} placeholder="Název cvičení" onCommit=${P('title')} /><//>
      <div class="field"><span class="field-l">Typ</span><div class="chips">${Object.entries(ITEM_MODES).map(([m, l]) => html`<button type="button" class=${cls('chip', (it.mode || 'other') === m && 'on')} aria-pressed=${(it.mode || 'other') === m} onClick=${() => onChange({ mode: m })}>${l}</button>`)}</div></div>
      <${Field} label="Zaměření" wide><${TF} value=${it.focus} placeholder="Na co se soustředíme" onCommit=${P('focus')} /><//>
      <${Field} label="Organizace a průběh" wide><${TF} multiline rows=${4} value=${it.description} placeholder="Rozestavení, průběh, pravidla…" onCommit=${P('description')} /><//>
      ${noteF(ITEM_NOTES[0])}
      <details class="pit-more" open=${itemNotes(s.cat).slice(1).some(([key]) => it[key])}><summary>Zatížení, levlování, trenér a skupiny</summary><div class="stack-s">${itemNotes(s.cat).slice(1).map(noteF)}</div></details>
      ${done && html`<${Field} label="Skutečně trvalo · min"><${TF} type="number" inputMode="numeric" value=${it.actualMinutes ?? ''} onCommit=${(v) => onChange({ actualMinutes: num(v) })} /><//>`}
      ${b && html`<${BoardView} board=${b} compact=${false} noVert />`}
      <div class="row gap-s wrap">
        <${Btn} small icon="board" onClick=${onBoard}>${b ? 'Upravit diagram' : 'Nakreslit diagram'}<//>
        ${it.drillId && S.d.drills[it.drillId] ? html`<span class="muted small"><${Icon} n="link" size=${12} /> ze zásobníku: ${S.d.drills[it.drillId].title}</span>` : html`<${Btn} small icon="book" onClick=${onSave}>Uložit do zásobníku<//>`}
        <${Btn} small icon="copy" onClick=${onDup}>Duplikovat<//>
        <${ConfirmBtn} small confirm="Opravdu odebrat?" onConfirm=${onRemove}>Odebrat<//>
        <span class="grow"></span><${Btn} small kind="primary" icon="check" onClick=${() => onOpen(false)}>Hotovo<//>
      </div>
    </div>`}
  </article>`;
}

/* jedno cvičení na celé okno, mezi cvičeními se listuje (do haly na tablet nebo telefon) */
function PlanViewer({ s, items, from, at, onAt, onClose, onEdit }) {
  const k = items.findIndex((x) => x.id === at);
  const step = (d) => { const n = items[k + d]; if (n) onAt(n.id); };
  useEffect(() => {
    const f = (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); };
    document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f);
  });
  if (k < 0) return null;
  const it = items[k]; const b = itemBoard(it); const vd = !b && it.drillId && S.d.drills[it.drillId]; const v = vd && drillVideo(vd); const start = s.start ? clockAdd(s.start, from[k]) : '';
  const notes = itemNotes(s.cat).filter(([key]) => it[key]);
  return html`<${Modal} full title=${it.title || 'Cvičení bez názvu'} onClose=${onClose} footer=${html`<${Btn} icon="edit" onClick=${onEdit}>Upravit<//><span class="grow"></span><span class="muted small tnum">${k + 1} / ${items.length}</span><${Btn} icon="chevL" disabled=${k === 0} onClick=${() => step(-1)}>Předchozí<//><${Btn} kind="primary" disabled=${k === items.length - 1} onClick=${() => step(1)}>Další<//>`}>
    <div class=${cls('pv', !b && !v && 'pv-nob')} key=${it.id}>
      <div class="pv-x">
        <p class="pv-t"><span class=${'legend lg-' + (it.mode || 'other')}>${ITEM_MODES[it.mode] || 'Jiné'}</span>${num(it.minutes) > 0 && html`<b class="tnum">${start ? `${start}–${clockAdd(start, it.minutes)} · ` : ''}${it.minutes} min</b>`}</p>
        ${it.focus && html`<p class="lead">${it.focus}</p>`}
        ${it.description && html`<section><h3>Popis</h3><div class="pre-l">${it.description}</div></section>`}
        ${notes.map(([key, l, , rows]) => html`<section key=${key}><h3>${l}</h3>${rows > 1 && txtLines(it[key]).length > 1 && key === 'points' ? html`<ul class="bul">${txtLines(it[key]).map((x) => html`<li>${x}</li>`)}</ul>` : html`<div class="pre-l">${it[key]}</div>`}</section>`)}
        ${!it.focus && !it.description && !notes.length && html`<p class="muted">Cvičení zatím nemá popis. Doplníš ho tlačítkem Upravit.</p>`}
      </div>
      ${b ? html`<div class="pv-b"><${BoardView} board=${b} /></div>` : v && html`<div class="pv-b"><${DrillVideo} d=${vd} /></div>`}
    </div>
  <//>`;
}

/* ---------- bloky ostatních typů (kondice, pohybovka, regenerace…) ---------- */
function ItemsEditor({ s, id }) {
  const [pick, setPick] = useState(false);
  const [boardFor, setBoardFor] = useState(null);
  const [openIt, setOpenIt] = useState({});
  const items = s.items || [];
  const setItems = (next) => patch('sessions', id, { items: next });
  const upd = (iid, fields) => setItems(items.map((i) => (i.id === iid ? { ...i, ...fields } : i)));
  const move = (k, dir) => { const n = [...items]; const j = k + dir; if (j < 0 || j >= n.length) return; [n[k], n[j]] = [n[j], n[k]]; setItems(n); };
  const total = sessionMinutes(s);
  const actual = items.reduce((a, i) => a + (num(i.actualMinutes) || 0), 0);
  const modeTotals = {};
  items.forEach((i) => { modeTotals[i.mode || 'other'] = (modeTotals[i.mode || 'other'] || 0) + (num(i.minutes) || 0); });
  const saveToLib = (it) => {
    const did = uid();
    put('drills', did, { title: it.title || 'Cvičení', folder: ITEM_MODES[it.mode] || 'Vlastní cvičení', focus: it.focus || '', description: it.description || '', duration: num(it.minutes), mode: it.mode || 'game', board: itemBoard(it), scope: s.cat || 'club', createdBy: S.me.id, createdAt: Date.now() });
    upd(it.id, { drillId: did, board: null });
    toast('Uloženo do zásobníku cvičení');
  };
  return html`<div class="stack">
    <div class="timebar" aria-label="Rozložení času">
      ${Object.entries(modeTotals).map(([m, v]) => html`<span class=${'tb-seg tb-' + m} style=${`flex:${v || 0.0001}`} title=${`${ITEM_MODES[m] || m}: ${v} min`}></span>`)}
    </div>
    <div class="row between wrap gap-s">
      <div class="muted small"><b class="tnum">${total}</b> min plán${s.duration ? html` z <b class="tnum">${s.duration}</b>` : ''}${actual ? html` · <b class="tnum">${actual}</b> min skutečnost` : ''} · ${items.length} bloků</div>
      <div class="row gap-s wrap">${Object.entries(modeTotals).map(([m, v]) => html`<span class=${'legend lg-' + m}>${ITEM_MODES[m] || m} ${v}′</span>`)}</div>
    </div>
    ${items.map((it, k) => {
      const b = itemBoard(it);
      const closed = !openIt[it.id] && !!it.title;
      return html`<article class=${cls('item', closed && 'item-closed')} key=${it.id}>
        <div class="item-n">${k + 1}</div>
        <div class="item-b">
          <div class="item-top">
            <${TF} cls="item-title" value=${it.title} placeholder="Název cvičení" onCommit=${(v) => upd(it.id, { title: v })} />
            ${closed && html`<span class="item-sum">${ITEM_MODES[it.mode] || ''}${it.minutes ? ' · ' + it.minutes + ' min' : ''}${itemBoard(it) ? ' · diagram' : ''}</span>`}
            <div class="row gap-xs">
              <${Btn} small icon=${closed ? 'chevD' : 'up'} title=${closed ? 'Rozbalit' : 'Sbalit'} onClick=${() => setOpenIt({ ...openIt, [it.id]: closed })} />
              <${Btn} small icon="up" title="Posunout nahoru" onClick=${() => move(k, -1)} disabled=${k === 0} />
              <${Btn} small icon="down" title="Posunout dolů" onClick=${() => move(k, 1)} disabled=${k === items.length - 1} />
              <${ConfirmBtn} small kind="ghost" confirm="Odebrat?" onConfirm=${() => setItems(items.filter((x) => x.id !== it.id))}>${''}<//>
            </div>
          </div>
          ${closed && b && html`<button type="button" class="item-mini" title="Otevřít diagram" onClick=${() => setBoardFor(it.id)}><${BoardView} board=${b} compact /><span class="item-mini-l"><${Icon} n="board" size=${14} /> Otevřít diagram</span></button>`}
          <div class="item-grid">
            <${Field} label="Typ"><${Sel} value=${it.mode || 'game'} onChange=${(v) => upd(it.id, { mode: v })} options=${Object.entries(ITEM_MODES)} /><//>
            <${Field} label="Plán · min"><${TF} type="number" inputMode="numeric" value=${it.minutes ?? ''} onCommit=${(v) => upd(it.id, { minutes: num(v) })} /><//>
            <${Field} label="Skutečnost · min"><${TF} type="number" inputMode="numeric" value=${it.actualMinutes ?? ''} onCommit=${(v) => upd(it.id, { actualMinutes: num(v) })} /><//>
            <${Field} label="Zaměření" cls="span2"><${TF} value=${it.focus} placeholder="Na co se soustředíme" onCommit=${(v) => upd(it.id, { focus: v })} /><//>
          </div>
          <${TF} multiline rows=${2} value=${it.description} placeholder="Organizace, průběh, pravidla, trenérské body…" onCommit=${(v) => upd(it.id, { description: v })} />
          <div class="item-board">
            ${b ? html`<${BoardView} board=${b} compact=${false} noVert />` : null}
            <div class="row gap-s wrap">
              <${Btn} small icon="board" onClick=${() => setBoardFor(it.id)}>${b ? 'Upravit diagram' : 'Nakreslit diagram'}<//>
              ${it.drillId && S.d.drills[it.drillId] ? html`<span class="muted small"><${Icon} n="link" size=${12} /> ze zásobníku: ${S.d.drills[it.drillId].title}</span>` : html`<${Btn} small icon="book" onClick=${() => saveToLib(it)}>Uložit do zásobníku<//>`}
            </div>
          </div>
        </div>
      </article>`;
    })}
    ${!items.length && html`<${Empty} icon="board" title="Prostor pro dobrý trénink">Přidej cvičení ze zásobníku nebo vlastní blok.<//>`}
    <div class="row gap-s wrap">
      <${Btn} kind="primary" icon="book" onClick=${() => setPick(true)}>Ze zásobníku<//>
      <${Btn} icon="plus" onClick=${() => setItems([...items, { id: uid(), title: '', mode: 'game', minutes: 10, focus: '', description: '' }])}>Vlastní blok<//>
      ${s.type === 'pohyb' && html`<${Btn} icon="layers" onClick=${() => setItems([...items, ...POHYB_TEMPLATE.map((x) => ({ ...x, id: uid() }))])}>Struktura pohybovky A–E<//>`}
      ${['kondice', 'fyzio', 'regen', 'pohyb'].includes(s.type) && !items.length && html`<${Btn} icon="dumbbell" onClick=${() => patch('sessions', id, { blocks: GYM_TEMPLATE(), items: [] })}>Použít silový program (série, váhy)<//>`}
    </div>
    ${pick && html`<${DrillPicker} cat=${s.cat} domain=${s.type === 'pohyb' ? 'pohyb' : 'florbal'} onClose=${() => setPick(false)} onPick=${(d, did) => { setItems([...items, { id: uid(), title: d.title, mode: d.mode || 'game', minutes: num(d.duration), focus: d.focus || '', description: d.description || '', drillId: did }]); toast('Přidáno: ' + (d.title || 'cvičení')); }} />`}
    ${boardFor && (() => {
      const it = items.find((x) => x.id === boardFor); if (!it) return null;
      let latest = itemBoard(it);
      return html`<${Modal} full title=${'Diagram · ' + (it.title || 'cvičení')} onClose=${() => setBoardFor(null)} footer=${html`<span class="muted small">${it.drillId ? 'Změny se uloží jen do tohoto tréninku, šablona v zásobníku zůstane.' : 'Změny se ukládají průběžně.'}</span><${Btn} kind="primary" onClick=${() => setBoardFor(null)}>Hotovo<//>`}>
        <${BoardEditor} board=${latest} onChange=${(b) => upd(it.id, { board: b })} onDone=${() => setBoardFor(null)} />
      <//>`;
    })()}
  </div>`;
}

/* ---------- gym program (blokový) ---------- */
function GymProgram({ s, id }) {
  return html`<${BlocksEditor} blocks=${s.blocks || []} gym=${s.gymId && S.d.gyms[s.gymId]} players=${sessionPlayers(s)} onChange=${(b) => patch('sessions', id, { blocks: b })} />`;
}
function BlocksEditor({ blocks = [], onChange, players = [], gym = null }) {
  const [libFor, setLibFor] = useState(null);
  const setBlocks = onChange;
  const updBlock = (bid, f) => setBlocks(blocks.map((b) => (b.id === bid ? { ...b, ...f } : b)));
  const updEx = (bid, eid, f) => setBlocks(blocks.map((b) => (b.id === bid ? { ...b, exercises: b.exercises.map((e) => (e.id === eid ? { ...e, ...f } : e)) } : b)));
  const addEx = (bid, base = {}) => setBlocks(blocks.map((b) => (b.id === bid ? { ...b, exercises: [...(b.exercises || []), { id: uid(), name: base.name || '', notes: base.notes || '', videoUrl: base.videoUrl || '', tempo: base.tempo || '', restSeconds: base.restSeconds || null, targetRpe: null, body: base.body || '', method: base.method || (base.name ? guessMethod(base) : ''), ...(Array.isArray(base.track) && base.track.length ? { track: base.track } : {}), ...(base.accom ? { accom: base.accom } : {}), sets: base.sets ? clone(base.sets).map((x) => ({ ...x, id: uid() })) : [{ id: uid(), reps: '', weightKg: '', pct: '' }] }] } : b)));
  const letters = 'ABCDEFGHIJKLMNOP';
  const lib = Object.entries(S.d.gymex).map(([gid, g]) => ({ ...g, id: gid }));
  return html`<div class="stack">
    <datalist id="gymex-list">${lib.map((g) => html`<option value=${g.name} />`)}</datalist>
    ${blocks.map((b, bi) => html`<section class="gblock" key=${b.id}>
      <header class="gblock-h"><span class="gblock-l">${letters[bi]}</span><${TF} cls="gblock-t" value=${b.title} placeholder="Název bloku" onCommit=${(v) => updBlock(b.id, { title: v })} />
        <${Info} k="block" /><${ConfirmBtn} small kind="ghost" confirm="Smazat blok?" onConfirm=${() => setBlocks(blocks.filter((x) => x.id !== b.id))}>${''}<//></header>
      <${TF} cls="gblock-n" value=${b.notes} placeholder="Organizace bloku (např. superset, 3 kola, pauza 90 s)" onCommit=${(v) => updBlock(b.id, { notes: v })} />
      <${BlockGymCheck} block=${b} gym=${gym} prefix=${letters[bi]} />
      ${(b.exercises || []).map((e, ei) => html`<${GymExRow} key=${e.id} e=${e} code=${letters[bi] + (ei + 1)} players=${players} conflict=${gym ? blockCheck(b, gym, letters[bi]).bad.filter((r) => r.who.includes(letters[bi] + (ei + 1))).map((r) => r.k) : []}
        onChange=${(f) => updEx(b.id, e.id, f)}
        onRemove=${() => updBlock(b.id, { exercises: b.exercises.filter((x) => x.id !== e.id) })}
        canUp=${ei > 0} canDown=${ei < b.exercises.length - 1}
        onMove=${(d) => { const a = [...b.exercises]; [a[ei], a[ei + d]] = [a[ei + d], a[ei]]; updBlock(b.id, { exercises: a }); }}
        onDup=${() => { const a = [...b.exercises]; a.splice(ei + 1, 0, { ...clone(e), id: uid(), sets: (e.sets || []).map((x) => ({ ...x, id: uid() })) }); updBlock(b.id, { exercises: a }); }}
        onSave=${() => { if (libEx(e.name)) { toast('Cvik už v zásobníku je'); return; } const gid = uid(); put('gymex', gid, { name: e.name, notes: e.notes || '', videoUrl: e.videoUrl || '', tempo: e.tempo || '', method: e.method || '', track: Array.isArray(e.track) ? e.track : null, equip: Array.isArray(e.equip) ? e.equip : null, defaultSets: (e.sets || []).map((x) => ({ reps: x.reps, weightKg: x.weightKg, pct: x.pct, seconds: x.seconds, distanceM: x.distanceM })), createdBy: S.me.id }); toast('Cvik uložen do zásobníku'); }} />`)}
      <div class="row gap-s wrap"><${Btn} small icon="plus" onClick=${() => addEx(b.id)}>Cvik<//><${Btn} small icon="book" onClick=${() => setLibFor(b.id)}>Ze zásobníku cviků<//></div>
    </section>`)}
    <${Btn} icon="plus" onClick=${() => setBlocks([...blocks, { id: uid(), title: '', notes: '', exercises: [] }])}>Přidat blok<//>
    ${libFor && html`<${Modal} title="Zásobník cviků" onClose=${() => setLibFor(null)}>
      ${lib.length ? html`<${LibPick} lib=${lib} onPick=${(g) => { addEx(libFor, { ...g, sets: g.defaultSets }); setLibFor(null); }} />` : null}
      ${!lib.length && html`<${Empty} icon="dumbbell" title="Zásobník cviků je prázdný">Načti zásobník (Knihovna cviků) nebo ulož cvik „Do zásobníku“.<//>`}

    <//>`}
  </div>`;
}
/* rychlý zápis sérií: 4x5@75% · 3x8@60kg · 3x5@1.5bw · 3x30s */
function parseQuick(str) {
  const m = String(str || '').replace(/\s+/g, '').toLowerCase().match(/^(\d+)[x×](\d+s?|\d+-\d+)(?:@?(\d+(?:[.,]\d+)?)(%|kg|xbw|bw)?)?$/);
  if (!m) return null;
  const n = Number(m[1]); const reps = m[2]; const val = m[3] ? m[3].replace(',', '.') : ''; const unit = m[4] || (val ? '%' : '');
  const isSec = reps.endsWith('s');
  return Array.from({ length: Math.min(n, 15) }, () => ({ id: uid(), reps: isSec ? '' : reps, seconds: isSec ? reps.replace('s', '') : '', pct: unit === '%' ? val : '', bwx: /bw/.test(unit) ? val : '', weightKg: unit === 'kg' ? val : '', distanceM: '' }));
}
/* individuální úprava cviku pro hráče ve skupinovém tréninku */
const MOD_MODES = { '': 'Podle plánu', skip: 'Vynechat', swap: 'Náhradní cvik', custom: 'Vlastní dávkování', pct: 'Zátěž ± %' };
const exMod = (e, pid) => (e && e.mods && e.mods[pid] && e.mods[pid].mode ? e.mods[pid] : null);
/* ME/DE: hráč, který podle Bodu B metodu nepotřebuje (síla / rychlost splněna), dostane variantu e.alt = { method, quick } */
// pojistka: Bod B počítá sílu z historie, která sama čte effectiveEx → bez ní nekonečný kruh
let NM_BUSY = false;
const needsMethod = (pid, m) => { if (typeof bodB !== 'function' || NM_BUSY) return true; NM_BUSY = true; try { const b = bodB(pid); return (m === 'me' ? b.str : b.speed).st !== 'yes'; } finally { NM_BUSY = false; } };
function altEx(e, pid) {
  const m = methodOf(e); const a = e.alt;
  if (!a || !a.method || !['me', 'de'].includes(m) || needsMethod(pid, m)) return e;
  const altNote = `Bod B splněn → ${METHODS[a.method] ? METHODS[a.method].label : 'varianta'} místo ${METHODS[m].label}`;
  return { ...e, method: a.method, sets: parseQuick(a.quick) || (METHODS[a.method] ? METHODS[a.method].make() : e.sets), notes: [altNote, e.notes].filter(Boolean).join(' · '), altNote };
}
function effectiveEx(e0, pid) {
  const e = e0 && altEx(e0, pid);
  const m = exMod(e, pid);
  if (!m) return e;
  if (m.mode === 'skip') return null;
  const note = [m.note, e.notes].filter(Boolean).join(' · ');
  if (m.mode === 'swap') return { ...e, name: m.name || e.name, notes: note, sets: parseQuick(m.quick) || e.sets, modded: true };
  if (m.mode === 'custom') return { ...e, notes: note, sets: parseQuick(m.quick) || e.sets, modded: true };
  if (m.mode === 'pct') {
    const d = num(m.pct) || 0;
    return { ...e, notes: note, modded: true, sets: (e.sets || []).map((x) => ({ ...x, pct: num(x.pct) ? String(round(num(x.pct) * (1 + d / 100), 1)) : x.pct, bwx: num(x.bwx) ? String(round(num(x.bwx) * (1 + d / 100), 2)) : x.bwx, weightKg: num(x.weightKg) ? String(roundPlate(num(x.weightKg) * (1 + d / 100))) : x.weightKg })) };
  }
  return e;
}
const modSummary = (m) => (!m ? '' : m.mode === 'skip' ? 'vynechat' : m.mode === 'swap' ? '→ ' + (m.name || '?') + (m.quick ? ' ' + m.quick : '') : m.mode === 'custom' ? m.quick || 'vlastní' : m.mode === 'pct' ? (num(m.pct) > 0 ? '+' : '') + (m.pct || 0) + ' %' : '');
function ModsEditor({ e, players, onChange }) {
  const mods = e.mods || {};
  const set = (pid, f) => { const cur = { ...(mods[pid] || {}), ...f }; const next = { ...mods }; if (!cur.mode) delete next[pid]; else next[pid] = cur; onChange({ mods: next }); };
  const n = Object.values(mods).filter((m) => m && m.mode).length;
  return html`<details class="loads" open=${n > 0}><summary>Úpravy pro jednotlivé hráče${n ? ` (${n})` : ''}</summary>
    <div class="mods">${players.map((p) => { const m = mods[p.id] || {}; const risky = (sessionRiskFor(p.id, e) || []); return html`<div class="mod-r">
      <span class="att-n"><${AvailDot} pid=${p.id} />${p.name}${risky.length ? html` <span class="pill pill-warn" title=${risky.join(', ')}>!</span>` : ''}</span>
      <${Sel} value=${m.mode || ''} onChange=${(v) => set(p.id, { mode: v })} options=${Object.entries(MOD_MODES)} ariaLabel=${p.name + ' úprava'} />
      <div class="mod-x">${m.mode === 'swap' && html`<input class="inp" list="gymex-list" value=${m.name || ''} placeholder="Náhradní cvik" aria-label="Náhradní cvik" onChange=${(ev) => set(p.id, { name: ev.target.value })} />`}
      ${(m.mode === 'swap' || m.mode === 'custom') && html`<input class="inp inp-q" value=${m.quick || ''} placeholder="3x8@60%" aria-label="Dávkování" onChange=${(ev) => { if (ev.target.value && !parseQuick(ev.target.value)) toast('Zápis např. 3x8@60% · 3x10@20kg · 3x30s', 'warn'); set(p.id, { quick: ev.target.value }); }} />`}
      ${m.mode === 'pct' && html`<input class="inp inp-xs" inputMode="decimal" value=${m.pct ?? ''} placeholder="-10" aria-label="Změna %" onChange=${(ev) => set(p.id, { pct: num(ev.target.value) })} />`}
      ${m.mode && html`<input class="inp" value=${m.note || ''} placeholder="Důvod / pokyn pro hráče" aria-label="Poznámka" onChange=${(ev) => set(p.id, { note: ev.target.value })} />`}</div>
    </div>`; })}</div>
    <p class="muted small">Hráč uvidí svou upravenou verzi. ! = cvik zatěžuje omezený či bolavý kloub nebo je rizikový kolem PHV.</p>
  </details>`;
}
function sessionRiskFor(pid, e) {
  const out = [];
  const mv = (S.d.cards[pid] || {}).movement || {};
  for (const jid of exerciseJoints(e)) { const j = JOINTS.find((x) => x.id === jid); const st = j && jointStatus(mv, j); if (st && (st.status === 'pain' || st.status === 'limited')) out.push(j.label + (st.status === 'pain' ? ' – bolest' : ' – omezení')); }
  const mat = maturity(pid);
  if (mat && mat.risk && (/jump|skok|pogo|bound|hop|depth|plyo|sprint/i.test(e.name || '') || (e.sets || []).some((x) => num(x.pct) >= 80))) out.push('kolem PHV / rychlý růst');
  return out;
}
/* VBT — profil zátěž–rychlost */
const MVT = [[/bench|tlak.*lavic/i, 0.17], [/deadlift|trap|rack|mrtv/i, 0.15], [/squat|dřep/i, 0.3], [/press|tlak/i, 0.19], [/row|přítah|veslo|pull/i, 0.45]];
const mvtFor = (name) => (MVT.find(([re]) => re.test(name || '')) || [null, 0.3])[1];
function lvPoints(pid, exName) {
  const key = (exName || '').trim().toLowerCase(); const pts = [];
  for (const r of resultsOf(pid)) {
    if (r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = effectiveEx(e0, pid); if (!e || (e.name || '').trim().toLowerCase() !== key) continue;
      for (const x of r.log[e0.id] || []) if (x.done && num(x.kg) && num(x.ms)) pts.push({ kg: num(x.kg), ms: num(x.ms), date: r.date, src: 'gym' });
    }
  }
  for (const t of testEntries(pid)) if (t.mode === 'de' && (t.exercise || '').trim().toLowerCase() === key && num(t.loadKg) && num(t.speedMps)) pts.push({ kg: num(t.loadKg), ms: num(t.speedMps), date: t.date, src: 'test' });
  return pts;
}
function lvProfile(pts, mvt) {
  const recent = pts.slice().sort(byKey('date', -1)).slice(0, 40);
  if (recent.length < 3 || new Set(recent.map((p) => p.kg)).size < 2) return null;
  const n = recent.length, mx = recent.reduce((a, p) => a + p.kg, 0) / n, my = recent.reduce((a, p) => a + p.ms, 0) / n;
  const sxx = recent.reduce((a, p) => a + (p.kg - mx) ** 2, 0), sxy = recent.reduce((a, p) => a + (p.kg - mx) * (p.ms - my), 0), syy = recent.reduce((a, p) => a + (p.ms - my) ** 2, 0);
  const b = sxy / sxx, a = my - b * mx;
  if (!(b < 0)) return { a, b, r2: null, bad: true, n };
  const r2 = syy ? (sxy * sxy) / (sxx * syy) : null;
  return { a, b, r2, n, e1rm: (mvt - a) / b, loadFor: (v) => (v - a) / b };
}
function VbtCard({ pid }) {
  const names = [...new Set([...testEntries(pid).filter((t) => t.mode === 'de').map((t) => t.exercise), ...resultsOf(pid).filter((r) => r.pid === pid && r.log).flatMap((r) => { const s = S.d.sessions[r.sessionId]; return s ? (s.blocks || []).flatMap((b) => (b.exercises || []).filter((e) => (r.log[e.id] || []).some((x) => num(x.ms))).map((e) => (effectiveEx(e, pid) || e).name)) : []; })].filter(Boolean))];
  const [ex, setEx] = useState(names[0] || '');
  const [mvt, setMvt] = useState(null);
  const [tv, setTv] = useState('0.75');
  if (!names.length) return html`<${Card} title="Profil zátěž–rychlost (VBT)" eyebrow="Rychlost činky"><p class="muted small">Zatím bez rychlosti. Zapni u cviku „Měřit rychlost (VBT)“ (hráči zapisují m/s) nebo zapiš test Dynamic Effort.</p><//>`;
  const cur = names.includes(ex) ? ex : names[0];
  const M = mvt ?? mvtFor(cur);
  const pts = lvPoints(pid, cur);
  const pr = lvProfile(pts, M);
  const rm = best1RM(pid, cur);
  const W = 600, H = 220, L = 46, B = 26, T = 12, R = 12;
  const kgMax = Math.max(...pts.map((p) => p.kg), pr && pr.e1rm > 0 && pr.e1rm < 400 ? pr.e1rm : 0, rm || 0) * 1.08 || 100;
  const msMax = Math.max(...pts.map((p) => p.ms), 1.2);
  const x = (kg) => L + (kg / kgMax) * (W - L - R), y = (v) => T + (1 - v / msMax) * (H - T - B);
  return html`<${Card} title="Profil zátěž–rychlost (VBT)" eyebrow="Lineární regrese · odhad 1RM při minimální rychlosti" actions=${html`<${Sel} value=${cur} onChange=${setEx} options=${names} ariaLabel="Cvik" />`}>
    <svg viewBox=${`0 0 ${W} ${H}`} class="lc-svg" role="img" aria-label="Graf zátěž a rychlost">
      ${[0.25, 0.5, 0.75, 1].map((f) => html`<g><line x1=${L} x2=${W - R} y1=${y(msMax * f)} y2=${y(msMax * f)} class="lc-grid" /><text x=${L - 6} y=${y(msMax * f) + 4} class="lc-t" text-anchor="end">${fmtNum(msMax * f, 2)}</text></g>`)}
      ${[0.25, 0.5, 0.75, 1].map((f) => html`<text x=${x(kgMax * f)} y=${H - 6} class="lc-t" text-anchor="middle">${fmtNum(kgMax * f, 0)} kg</text>`)}
      <line x1=${L} x2=${W - R} y1=${y(M)} y2=${y(M)} class="lv-mvt" />
      ${pr && !pr.bad && html`<line x1=${x(0)} y1=${y(pr.a)} x2=${x(Math.min(pr.e1rm, kgMax))} y2=${y(pr.a + pr.b * Math.min(pr.e1rm, kgMax))} class="lv-line" />`}
      ${pts.map((p) => html`<circle cx=${x(p.kg)} cy=${y(p.ms)} r="4" class=${'lv-pt lv-' + p.src}><title>${fmtNum(p.kg, 1)} kg · ${fmtNum(p.ms, 2)} m/s · ${fmtShort(p.date)}</title></circle>`)}
    </svg>
    <div class="stats">
      <${Stat} label="Odhad 1RM z rychlosti" value=${pr && !pr.bad && pr.e1rm > 0 ? fmtNum(pr.e1rm, 1) + ' kg' : '—'} sub=${pr ? (pr.bad ? 'data nedávají klesající profil' : `${pr.n} sérií · R² ${fmtNum(pr.r2, 2)}`) : 'potřeba ≥ 3 série a 2 různé zátěže'} tone=${pr && pr.r2 != null ? (pr.r2 >= 0.9 ? 'ok' : pr.r2 >= 0.7 ? 'warn' : 'bad') : null} />
      <${Stat} label="1RM z testu / gymu" value=${rm ? fmtNum(rm, 1) + ' kg' : '—'} />
      <${Stat} label=${`Zátěž pro ${tv} m/s`} value=${pr && !pr.bad && num(tv) ? fmtNum(roundPlate(pr.loadFor(num(tv))), 1) + ' kg' : '—'} sub="zaokrouhleno na 2,5 kg" />
    </div>
    <div class="row gap-s wrap">
      <${Field} label="Cílová rychlost m/s"><input class="inp inp-xs" inputMode="decimal" value=${tv} onInput=${(ev) => setTv(ev.target.value.replace(',', '.'))} /><//>
      <${Field} label="Minimální rychlost (MVT) m/s" info="mvt" hint="Rychlost posledního možného opakování"><input class="inp inp-xs" inputMode="decimal" value=${M} onChange=${(ev) => setMvt(num(ev.target.value))} /><//>
    </div>
    <p class="muted small">Zóny: síla do 0,5 m/s · silová rychlost 0,5–0,75 · rychlostní síla 0,75–1,0 · startovní nad 1,0. R² pod 0,9 = nespolehlivé. Plný bod = gym, prázdný = test.</p>
  <//>`;
}
function LibPick({ lib, onPick }) {
  const [q, setQ] = useState('');
  const n = normName(q);
  const list = libSorted(lib).filter((g) => !n || normName(`${g.name} ${g.category || ''}`).includes(n)).slice(0, 120);
  return html`<div class="stack-s"><input class="inp" autoFocus placeholder="Hledat cvik…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat cvik" />
    <div class="list">${list.map((g) => html`<button type="button" class=${cls('list-i', g.parent && 'lib-var')} onClick=${() => onPick(g)}><b>${g.parent ? '↳ ' : ''}${g.name}</b><span class="muted small">${(g.defaultSets || []).length ? `${g.defaultSets.length} × ${g.defaultSets[0].reps || (g.defaultSets[0].seconds ? g.defaultSets[0].seconds + ' s' : '—')}` : ''} ${g.category || ''}${safeUrl(g.videoUrl) ? ' · ▶ video' : ''}</span></button>`)}</div></div>`;
}
function GymExRow({ e, code, players, onChange, onRemove, onSave, onMove, onDup, canUp, canDown, conflict = [] }) {
  const [vp, setVp] = useState(false);
  const [open, setOpen] = useState(false);
  const [quick, setQuick] = useState('');
  const sets = e.sets || [];
  const setSets = (n) => onChange({ sets: n });
  const updSet = (k, f) => setSets(sets.map((x, i) => (i === k ? { ...x, ...f } : x)));
  const applyQuick = () => {
    // "4x5@75%" nebo "3x8 60kg" nebo "3x30s"
    const ns = parseQuick(quick);
    if (!ns) { toast('Zápis např. 4x5@75% · 3x8@60kg · 3x5@1.5bw · 3x30s', 'warn'); return; }
    setSets(ns);
    setQuick('');
  };
  const summary = sets.length ? `${sets.length} × ${sets[0].reps || (sets[0].seconds ? sets[0].seconds + ' s' : '—')}${sets[0].pct ? ' @ ' + sets[0].pct + ' %' : sets[0].bwx ? ' @ ' + sets[0].bwx + '× BW' : sets[0].weightKg ? ' · ' + sets[0].weightKg + ' kg' : ''}` : 'bez sérií';
  const hasPct = !(METHODS[methodOf(e)] && METHODS[methodOf(e)].effort) && sets.some((x) => num(x.pct) || num(x.bwx));
  return html`<div class=${cls('gex', open && 'open')}>
    <div class="gex-h">
      <span class="gex-code">${code}</span>
      <input class="inp gex-name" list="gymex-list" value=${e.name} placeholder="Název cviku" aria-label="Název cviku" onChange=${(ev) => { const nm = ev.target.value; const g = libEx(nm); onChange(g ? { name: nm, ...(Array.isArray(g.track) && g.track.length && !e.track ? { track: g.track } : {}), ...(g.method && !e.method ? { method: g.method } : {}) } : { name: nm }); }} />
      <${Btn} small icon="layers" title="Varianta (gumy, řetězy, úchop, box, deficit, dotahy…)" onClick=${() => setVp(true)} />
      ${videoFor(e) && html`<a class="gex-vid" href=${videoFor(e)} target="_blank" rel="noopener" title="Video"><${Icon} n="play" size=${14} /></a>`}
      ${conflict.length > 0 && html`<span class="pill pill-bad" title=${'Nestačí: ' + conflict.map((k) => (EQUIP[k] || {}).l).join(', ')}>vybavení</span>`}
      <${MethodTag} e=${e} onChange=${onChange} /><${BodyTag} e=${e} onChange=${onChange} />
      <button type="button" class="gex-sum" onClick=${() => setOpen(!open)} aria-expanded=${open}>${summary}${e.targetRpe ? ` · RPE ${e.targetRpe}` : ''}${e.targetRir != null && e.targetRir !== '' ? ` · RIR ${e.targetRir}` : ''}${trackOf(e).includes('ms') ? ` · m/s${e.targetVel ? ' ' + e.targetVel : ''}` : ''}${Object.values(e.mods || {}).filter((m) => m && m.mode).length ? html` <span class="pill pill-info">${Object.values(e.mods).filter((m) => m && m.mode).length} úprav</span>` : ''}<${Icon} n=${open ? 'up' : 'down'} size=${14} /></button>
    </div>
    ${open && html`<div class="gex-b">
      <div class="row gap-s wrap"><input class="inp" style="max-width:180px" placeholder="4x5@75% · 3x8@0.5bw" value=${quick} onInput=${(ev) => setQuick(ev.target.value)} onKeyDown=${(ev) => ev.key === 'Enter' && applyQuick()} aria-label="Rychlé nastavení sérií" /><${Btn} small onClick=${applyQuick}>Nastavit série<//></div>
      <${MethodPicker} e=${e} onChange=${onChange} />
      ${typeof ExSbExtras === 'function' && html`<${ExSbExtras} e=${e} players=${players} onChange=${onChange} />`}
      <div class="gex-opt"><span class="field-l">Hráč zapisuje <${Info} k="track" /></span><${TrackChips} small value=${trackOf(e)} onChange=${(v) => onChange({ track: v })} /></div>
      <div class="gex-opt"><span class="field-l">Vybavení <${Info} k="equip" /></span><${EquipChips} value=${equipFor(e)} auto=${!Array.isArray(e.equip) && !(libEx(e.name) || {}).equip} onChange=${(v) => onChange({ equip: v })} /></div>
      <div class="sets">
        <div class="sets-h"><span>Série</span><span>Opak. <${Info} k="range" /></span><span>${isEffort(e) ? '% úsilí' : '% 1RM'} <${Info} k=${isEffort(e) ? 'effort' : 'pct'} /></span><span>× BW <${Info} k="bw" /></span><span>kg</span><span>s</span><span>m</span><span></span></div>
        ${sets.map((x, k) => html`<div class="sets-r" key=${x.id}>
          <span class="tnum muted">${x.label ? html`<input class="inp set-lbl" value=${x.label} aria-label="Fáze" onChange=${(ev) => updSet(k, { label: ev.target.value })} />` : k + 1}</span>
          <input class="inp" value=${x.reps} aria-label="Opakování" onChange=${(ev) => updSet(k, { reps: ev.target.value })} />
          <input class="inp" inputMode=${isEffort(e) ? 'text' : 'decimal'} value=${x.pct || ''} aria-label=${isEffort(e) ? '% úsilí' : '% 1RM'} onChange=${(ev) => updSet(k, { pct: ev.target.value })} />
          <input class="inp" inputMode="decimal" value=${x.bwx || ''} aria-label="Násobek tělesné hmotnosti" onChange=${(ev) => updSet(k, { bwx: ev.target.value })} />
          <input class="inp" value=${x.weightKg} aria-label="Zátěž kg" onChange=${(ev) => updSet(k, { weightKg: ev.target.value })} />
          <input class="inp" inputMode="numeric" value=${x.seconds} aria-label="Sekundy" onChange=${(ev) => updSet(k, { seconds: ev.target.value })} />
          <input class="inp" inputMode="numeric" value=${x.distanceM} aria-label="Metry" onChange=${(ev) => updSet(k, { distanceM: ev.target.value })} />
          <${Btn} small icon="x" title="Odebrat sérii" onClick=${() => setSets(sets.filter((_, i) => i !== k))} />
        </div>`)}
        <div class="row gap-s"><${Btn} small icon="plus" onClick=${() => setSets([...sets, { ...(sets[sets.length - 1] || {}), id: uid() }])}>Série<//></div>
      </div>
      <div class="item-grid">
        <${Field} label="Cílové RPE" info="rpe"><input class="inp" inputMode="decimal" value=${e.targetRpe ?? ''} placeholder="8" onChange=${(ev) => onChange({ targetRpe: num(ev.target.value) })} /><//>
        <${Field} label="Cílové RIR" info="rir"><input class="inp" inputMode="numeric" value=${e.targetRir ?? ''} placeholder="2" onChange=${(ev) => onChange({ targetRir: ev.target.value === '' ? null : ev.target.value.slice(0, 5) })} /><//>
        <${Field} label="Rozsah opakování" info="range"><input class="inp" value=${repRangeTxt(sets)} placeholder="8–12" aria-label="Rozsah opakování pro všechny série" onChange=${(ev) => { const v = normRange(ev.target.value); if (v) setSets(sets.map((s) => ({ ...s, reps: v }))); }} /><//>
        <${Field} label="Tempo" info="tempo"><input class="inp" value=${e.tempo || ''} placeholder="31X1" onChange=${(ev) => onChange({ tempo: ev.target.value })} /><//>
        <${Field} label="Pauza · s" info="rest"><input class="inp" inputMode="numeric" value=${e.restSeconds ?? ''} onChange=${(ev) => onChange({ restSeconds: num(ev.target.value) })} /><//>
        ${trackOf(e).includes('ms') && html`<${Field} label="Cílová rychlost · m/s" info="vbt" hint="Např. 0,75–1,0 rychlostní síla"><input class="inp" inputMode="decimal" value=${e.targetVel ?? ''} onChange=${(ev) => onChange({ targetVel: num(ev.target.value) })} /><//>`}
        <${Field} label="Video (YouTube / https://)" cls="span2" hint=${libEx(e.name) ? 'Uloží se i do zásobníku — hráči ho uvidí u cviku všude' : ''}><input class="inp" value=${e.videoUrl || ''} placeholder=${videoFor({ name: e.name }) || 'https://youtu.be/…'} onChange=${(ev) => { const u = ev.target.value.trim(); onChange({ videoUrl: u }); const g = libEx(e.name); if (g && safeUrl(u) && !safeUrl(g.videoUrl)) { patch('gymex', g.id, { videoUrl: u }); toast('Video uloženo i do zásobníku'); } }} /><${VideoUpload} onDone=${(u) => onChange({ videoUrl: u })} /><//>
      </div>
      <${TF} multiline rows=${2} value=${e.notes} placeholder="Pokyn pro hráče – uvidí ho u cviku v tréninku (technika, na co si dát pozor)…" onCommit=${(v) => onChange({ notes: v })} />
      ${hasPct && players.length > 0 && html`<details class="loads"><summary>Individuální zátěž hráčů (${players.length}) · z 1RM a tělesné hmotnosti</summary>
        <div class="tbl-w"><table class="tbl tbl-s"><thead><tr><th>Hráč</th><th>BW</th><th>1RM</th>${sets.map((x, k) => html`<th>S${k + 1}</th>`)}</tr></thead><tbody>
          ${players.map((p) => { const ef = effectiveEx(e, p.id); if (!ef) return html`<tr><td>${p.name}</td><td colspan=${2 + sets.length} class="muted">vynechává</td></tr>`; const rm = best1RM(p.id, ef.name); const bw = playerBW(p.id); return html`<tr><td>${p.name}${ef.modded ? html` <span class="pill pill-info">${modSummary(exMod(e, p.id))}</span>` : ''}</td><td class="tnum">${bw ? fmtNum(bw, 1) : html`<span class="muted">chybí</span>`}</td><td class="tnum">${rm ? fmtNum(rm, 1) : html`<span class="muted">chybí</span>`}</td>${(ef.sets || []).map((x) => { const kg = setTargetKg(p.id, ef.name, x); return html`<td class="tnum">${kg != null ? fmtNum(kg, 1) : '—'}</td>`; })}</tr>`; })}
        </tbody></table></div><p class="muted small">1RM = nejlepší test nebo odhad z výsledků stejného cviku. „× BW“ z poslední váhy hráče. Zaokrouhleno na 2,5 kg.</p></details>`}
      ${(() => { const rows = players.map((p) => ({ p, log: ((resultsOf(p.id).find((r) => r.log && r.log[e.id]) || {}).log || {})[e.id] || [] })).filter((x) => x.log.some((y) => y.done)); return rows.length > 0 && html`<details open class="live-res"><summary>Výsledky hráčů živě (${rows.length})</summary>${rows.map(({ p, log }) => html`<div class="small"><b>${p.name}</b> ${log.filter((y) => y.done).map(pairSetTxt).join(' · ')}</div>`)}</details>`; })()}
      ${players.length > 0 && html`<${ModsEditor} e=${e} players=${players} onChange=${onChange} />`}
      <div class="row gap-s wrap"><${Btn} small icon="up" title="Posunout výš" disabled=${!canUp} onClick=${() => onMove(-1)} /><${Btn} small icon="chevD" title="Posunout níž" disabled=${!canDown} onClick=${() => onMove(1)} /><${Btn} small icon="copy" onClick=${onDup}>Duplikovat<//>${!libEx(e.name) && e.name && html`<${Btn} small icon="book" onClick=${onSave}>Do zásobníku<//>`}<${ConfirmBtn} small confirm="Odebrat cvik?" onConfirm=${onRemove}>Odebrat cvik<//></div>
    </div>`}
    ${vp && html`<${VariantPicker} name=${e.name} onClose=${() => setVp(false)} onPick=${(nm, g) => { onChange({ name: nm, ...(g && Array.isArray(g.equip) ? { equip: undefined } : {}) }); setVp(false); }} />`}
  </div>`;
}

function GymResults({ s, id }) {
  const players = sessionPlayers(s);
  const exs = (s.blocks || []).flatMap((b) => b.exercises || []);
  const rows = players.map((p) => ({ p, r: S.d.results[`${id}_${p.id}`] }));
  const done = rows.filter((x) => x.r && x.r.status === 'done').length;
  return html`<div class="stack">
    <div class="row between wrap"><span class="muted"><b>${done}</b> z ${players.length} hráčů odevzdalo · hráči zapisují váhy ve své aplikaci${isPublic(s) ? '' : html` — <b class="tone-warn">trénink zatím nevidí, zapni „Zpřístupnit hráčům“</b>`}</span></div>
    <div class="tbl-w"><table class="tbl"><thead><tr><th>Hráč</th><th>Stav</th>${exs.map((e) => html`<th>${e.name || '—'}</th>`)}<th>RPE</th></tr></thead><tbody>
      ${rows.map(({ p, r }) => html`<tr><td><b>${p.name}</b></td><td>${r ? html`<${Pill} tone=${r.status === 'done' ? 'ok' : 'warn'}>${r.status === 'done' ? 'Odevzdáno' : 'Rozepsáno'}<//>` : html`<span class="muted">—</span>`}</td>
        ${exs.map((e) => { const ef = effectiveEx(e, p.id); if (!ef) return html`<td class="muted small">vynechává</td>`; const log = (r && r.log && r.log[e.id]) || []; return html`<td class="tnum small">${ef.modded ? html`<span class="pill pill-info" title=${modSummary(exMod(e, p.id))}>U</span> ` : ''}${log.length ? `${log.filter((x) => x.done).length}/${(ef.sets || []).length}${logSummary(log) ? ' · ' + logSummary(log) : ''}` : '—'}${log.some((x) => x && x.flag === 'hard') ? html` <span class="pill pill-bad" title="Hráč zapsal sérii výrazně těžší než plán">přetížení</span>` : ''}</td>`; })}
        <td class="tnum">${r && r.rpe != null ? r.rpe : '—'}</td></tr>`)}
    </tbody></table></div>
  </div>`;
}

/* ---------- docházka ---------- */
function AttendancePanel({ s, id }) {
  const players = sessionPlayers(s);
  const att = s.attendance || {};
  const setAtt = (pid, v) => patch('sessions', id, { attendance: { [pid]: v } });
  const allPresent = () => { const a = {}; players.forEach((p) => { if (!att[p.id]) a[p.id] = availability(p.id) === 'out' ? 'injured' : 'present'; }); patch('sessions', id, { attendance: a }); };
  return html`<div class="stack">
    <${Card} title="Komu je trénink určený" eyebrow="Přiřazení">
      <${PlayerPicker} cat=${s.cat} value=${s.playerIds || []} onChange=${(v) => patch('sessions', id, { playerIds: v, ...(v.length === 1 && ['16:00', '17:30'].includes(s.start) ? { start: '' } : {}) })} />
    <//>
    <${Card} title="Docházka" actions=${html`<${Btn} small icon="check" onClick=${allPresent}>Doplnit ostatní jako přítomné<//>`}>
      <div class="att">${players.map((p) => html`<div class="att-r">
        <span class="att-n"><${AvailDot} pid=${p.id} />${p.name}${p.number && html`<span class="muted small"> #${p.number}</span>`}</span>
        <div class="att-b">${Object.entries(ATTENDANCE).map(([k, a]) => html`<button type="button" class=${cls('att-o', 'att-' + a.tone, att[p.id] === k && 'on')} title=${a.label} aria-label=${`${p.name}: ${a.label}`} aria-pressed=${att[p.id] === k} onClick=${() => setAtt(p.id, att[p.id] === k ? null : k)}>${a.short}</button>`)}</div>
      </div>`)}</div>
      ${!players.length && html`<${Empty} icon="users" title="Žádní hráči">Přidej hráče do soupisky kategorie.<//>`}
      <div class="legend-row">${Object.values(ATTENDANCE).map((a) => html`<span class="muted small"><b>${a.short}</b> ${a.label}</span>`)}</div>
    <//>
  </div>`;
}

/* ---------- RPE ---------- */
function RpePanel({ s, id }) {
  const players = sessionPlayers(s);
  const rpe = s.rpe || {};
  const setR = (pid, f) => patch('sessions', id, { rpe: { [pid]: { ...(rpe[pid] || {}), min: (rpe[pid] && rpe[pid].min) ?? s.duration ?? null, ...f, at: Date.now() } } });
  const vals = players.map((p) => rpe[p.id]).filter((r) => r && r.rpe != null);
  const avg = vals.length ? vals.reduce((a, r) => a + num(r.rpe), 0) / vals.length : null;
  const load = vals.reduce((a, r) => a + num(r.rpe) * (num(r.min) || 0), 0);
  return html`<div class="stack">
    <div class="stats">
      <${Stat} label="Vyplněno" value=${`${vals.length}/${players.length}`} />
      <${Stat} label="Průměrné RPE" value=${fmtNum(avg, 1)} />
      <${Stat} label="Zátěž týmu · AU" value=${fmtNum(load, 0)} sub="součet minut × RPE" />
    </div>
    <${Card} title=${html`Vnímaná náročnost po tréninku <${Info} k="srpe" />`} eyebrow="Hráči s účtem zapisují RPE sami ve své aplikaci">
      <p class="muted small">Zeptej se 15–30 min po tréninku: „Jak náročný byl trénink?“ (0–10). Chybějící odpověď ≠ nula.</p>
      <div class="rpe-t">${players.map((p) => { const r = rpe[p.id] || {}; return html`<div class="rpe-r">
        <span class="att-n"><${AvailDot} pid=${p.id} />${p.name}</span>
        <div class="rpe-scale">${RPE_SCALE.map(([v, l]) => html`<button type="button" class=${cls('rpe-b', 'rpe-' + v, num(r.rpe) === v && 'on')} title=${`${v} · ${l}`} aria-label=${`${p.name}: RPE ${v} ${l}`} onClick=${() => setR(p.id, { rpe: num(r.rpe) === v ? null : v })}>${v}</button>`)}</div>
        <label class="rpe-min"><input class="inp" inputMode="numeric" value=${r.min ?? s.duration ?? ''} aria-label=${`${p.name}: minuty`} onChange=${(e) => setR(p.id, { min: num(e.target.value) })} /><span class="muted small">min</span></label>
      </div>`; })}</div>
    <//>
  </div>`;
}

/* ---------- zpětná vazba ---------- */
function FeedbackPanel({ s, id }) {
  const [text, setText] = useState('');
  const fb = s.feedback || [];
  useEffect(() => resolveProfiles(fb.map((f) => f.uid).filter(Boolean)), [fb.length]);
  const add = () => { if (!text.trim()) return; patch('sessions', id, { feedback: [...fb, { id: uid(), uid: S.me.id, text: text.trim(), at: Date.now() }] }); setText(''); };
  return html`<div class="stack">
    <${Card} title="Pozorování trenérů" eyebrow="Co fungovalo · co se objevilo ve hře · co příště upravit">
      <div class="thread">${fb.map((f) => html`<div class="msg"><${Avatar} name=${staffName(f.uid)} size=${30} /><div class="msg-b"><div class="msg-h"><b>${staffName(f.uid)}</b><span class="muted small">${fmtTs(f.at)}</span></div><div class="msg-t">${f.text}</div></div>
        ${f.uid === S.me.id && html`<${Btn} small icon="x" title="Smazat" onClick=${() => patch('sessions', id, { feedback: fb.filter((x) => x.id !== f.id) })} />`}</div>`)}
        ${!fb.length && html`<p class="muted">Zatím bez zpětné vazby.</p>`}</div>
      <div class="compose"><textarea class="inp" rows="2" value=${text} placeholder="Co fungovalo? Co příště upravit?" aria-label="Nová zpětná vazba" onInput=${(e) => setText(e.target.value)}></textarea><${Btn} kind="primary" onClick=${add} disabled=${!text.trim()}>Přidat<//></div>
    <//>
    <${Card} title="Poznámka k jednotce"><${TF} multiline rows=${4} value=${s.notes} placeholder="Interní poznámka trenérů (hráči ji nevidí)" onCommit=${(v) => patch('sessions', id, { notes: v })} /><//>
  </div>`;
}
