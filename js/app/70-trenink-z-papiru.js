"use strict";
/* ============================================================
   70 · TRÉNINK Z PAPÍRU + ZÁSOBNÍK VEDLE PLÁNU
   Opis celého tréninku najednou (co řádek, to cvičení), rychlé přidání jedním řádkem
   a postranní zásobník cvičení v detailu tréninku (05 · ItemsEditor).
   ============================================================ */

/* ---------- čtení řádků: florbal, pohybovka, kondice ---------- */
/* pořadí rozhoduje; hledá se v textu bez diakritiky */
const PAPER_MODES = [
  ['warmup', /rozcvic|rozbeh|zahrat|warm|\bramp\b|aktivace/],
  ['other', /zklidn|protaz|vyklus|strec|pauza|\bpiti\b|porada|rozbor|uklid|cool ?down|kompenzac/],
  ['skill', /\b1\s*(na|v|vs|proti|:)\s*1\b/],
  ['game', /\bhra\b|\bhry\b|\bhrou\b|minihr|\d\s*(na|v|vs|proti|:)\s*\d|presil|oslab|rozehr|utkani|\bzapas\b|turnaj|presink|\bherni\b|buly|vhazov/],
  ['kondice', /posil|\bsil[auoy]|kondic|kruhov|\bcore\b|stabil|interval|klik[yu]|drep/],
  ['pohyb', /rychlost|agilit|koordin|zebrik|skok|sprint|honic|stafet|reakc|obratn/],
  ['skill', /strel|prihr|nahra|veden|klick|technik|uvoln|zakonc|dribl|individual|brankar|zpracov|dovednost/],
];
const paperMode = (txt) => (PAPER_MODES.find(([, re]) => re.test(normTxt(txt))) || [null])[0];
const PAPER_TIME = '([01]?\\d|2[0-3])[:.]([0-5]\\d)';
const RE_RANGE = new RegExp(`^\\(?${PAPER_TIME}\\s*(?:-|–|—|až|do)\\s*${PAPER_TIME}\\)?\\s*(?:hod\\.?|h\\b)?\\s*[-–—:]?\\s*`, 'i');
const RE_START = new RegExp(`^${PAPER_TIME}\\s*(?:hod\\.?|h\\b)?\\s*[-–—:]?\\s+(?=\\D)`, 'i');
const RE_MIN = /\(?(?:(\d{1,2})\s*[x×]\s*)?(?:\d{1,3}\s*[-–]\s*)?(\d{1,3})\s*(?:min(?:ut[ayu]?)?(?![\p{L}])\.?|['’′´])\)?/iu;
/* číslo na začátku nebo na konci řádku jsou minuty, ale „3 na 3“, „4 kola“ nebo „2 skupiny“ ne */
const RE_LEAD = /^(\d{1,2})\s+(?!(?:na|proti|vs?|x|×|a|až|on|kol|séri|ser|hráč|hrac|brank|skupin|tým|tym|dvoj|troj|stanov|míč|mic|opak|kruh|přihr|nahr|stř|kontakt|dotek|dotyk|obránc|útoč|třetin|zón)(?=[\s\p{L}]|$))(?=\p{L})/iu;
const RE_TAIL = /^(.*[^\s+:x×/–-])\s*[-–:,]?\s+(\d{1,2})$/u;
const RE_TAIL_NO = /(?:^|\s)(?:na|proti|vs?|x|×|a|až|č\.?|číslo|varianta|cvičení|do|po|u|\+)$/i;
const minOf = (h, m) => Number(h) * 60 + Number(m);
const trimSep = (t) => t.replace(/^[\s\-–—:,;.|]+|[\s\-–—:,;|]+$/g, '').replace(/\s{2,}/g, ' ');
/* u odrážky, číslování nebo odsazení: podrobnosti patří k předchozímu cvičení */
const isDetail = (raw) => /^(\t| {2,})\s*\S/.test(raw) || /^\s*[-–—•*]\s*\p{L}/u.test(raw);

/* jeden řádek → { title, minutes, focus, description, at } */
function paperLine(line) {
  let t = line.trim().replace(/^\d{1,2}[.)]\s+(?=\D|\d)/, ''); // číslování „1. “, „2) “
  let minutes = null, at = null, note = '';
  let m = t.match(RE_RANGE);
  if (m) { at = minOf(m[1], m[2]); minutes = (minOf(m[3], m[4]) - at + 1440) % 1440 || null; t = t.slice(m[0].length); }
  else if ((m = t.match(RE_START))) { at = minOf(m[1], m[2]); t = t.slice(m[0].length); }
  /* řádek zkopírovaný z tabulky: název | minuty | popis */
  const cells = t.split(/\t|\s*[;|]\s*/).map((x) => x.trim()).filter(Boolean);
  let rest = '';
  if (cells.length > 1) {
    const mi = cells.findIndex((c) => /^\d{1,3}$/.test(c));
    if (mi >= 0) { if (minutes == null) minutes = Number(cells[mi]); cells.splice(mi, 1); }
    t = cells.shift() || ''; rest = cells.join(' · ');
  }
  if (minutes == null) {
    if ((m = t.match(RE_MIN))) {
      const n = Number(m[1]) || 1; minutes = n * Number(m[2]); if (n > 1) note = `${n}× ${m[2]} min`;
      t = trimSep(t.slice(0, m.index)) + (trimSep(t.slice(0, m.index)) && trimSep(t.slice(m.index + m[0].length)) ? ' – ' : '') + trimSep(t.slice(m.index + m[0].length));
    } else if (rest && (m = rest.match(RE_MIN)) && !m[1]) { minutes = Number(m[2]); rest = trimSep(rest.replace(m[0], ' ')); }
    else if ((m = t.match(RE_LEAD)) && Number(m[1]) >= 2) { minutes = Number(m[1]); t = t.slice(m[0].length); }
    else if ((m = t.match(RE_TAIL)) && Number(m[2]) >= 3 && !RE_TAIL_NO.test(m[1])) { minutes = Number(m[2]); t = m[1]; }
  }
  t = trimSep(t);
  /* „Název: na co se soustředit“ nebo „Název – …“ */
  let focus = '';
  if ((m = t.match(/^(.{3,}?)(?::\s+|\s+[-–—]\s+)(.+)$/))) { t = m[1].trim(); focus = m[2].trim(); }
  return { title: t, minutes, focus, description: [note, rest].filter(Boolean).join('\n'), at };
}
/* nadpisy uvnitř cvičení, jak je trenéři píšou i v XPS: „Popis:“, „Co jako trenéři sledujeme?“, „TRENÉR: …“ */
const PAPER_LABELS = [
  ['description', /^(popis|organizace|prubeh)(\s*\(?\s*cviceni\s*\)?)?$/],
  ['points', /^(co\s+(jako\s+)?(treneri\s+)?sledujeme|trenerske body|na co si dat pozor)$/],
  ['load', /^(parametry\s+)?zatizeni$/],
  ['variations', /^(levlovani|varianty|progrese)(\s*\(?\s*cviceni\s*\)?)?$/],
  ['coach', /^(trener|treneri|vede)$/],
  ['top', /^top(\s+skupina)?$/],
  ['dev', /^rozvojova(\s+skupina)?$/],
];
function paperLabel(line) {
  const m = line.match(/^([^:?]{2,40}?)\s*(?::|\?\s*:?)\s*(.*)$/) || [null, line, ''];
  const hit = PAPER_LABELS.find(([, re]) => re.test(normTxt(m[1])));
  return hit ? { key: hit[0], rest: m[2].trim() } : null;
}
/* plán zkopírovaný z XPS (čas, název, minuty a „MIN.“ na vlastních řádcích) → jeden řádek na cvičení */
const paperXps = (t) => t.replace(/^[ \t]*(\d{1,2}:\d{2})[ \t]*\n+[ \t]*(\S.*)\n+[ \t]*(\d{1,3})[ \t]*\n+[ \t]*min\.?[ \t]*$/gim, '$2 $3 min');
function paperDrill(title, drills) {
  const n = normTxt(title).replace(/[–—]/g, '-');
  if (n.length < 3) return null;
  return drills.find((d) => normTxt(d.title).replace(/[–—]/g, '-') === n) || null;
}
/* celý text → [{ head } | { key, title, minutes, mode, focus, description, drill }] */
function paperParse(text, { drills = [], base = 'game', start = '', duration = null } = {}) {
  const out = []; let last = null, headMode = null, field = null, got = false;
  const push = (key, v) => { if (v) last[key] = [last[key], v].filter(Boolean).join('\n'); };
  paperXps(String(text || '').replace(/\r/g, '')).split('\n').forEach((raw, i) => {
    if (!raw.trim()) { if (got) field = null; return; } // prázdný řádek hned pod nadpisem nevadí
    const lab = last && paperLabel(raw.trim().replace(/^[-–—•*]\s*/, ''));
    if (lab) { push(lab.key, lab.rest); got = !!lab.rest; field = got && ['coach', 'load'].includes(lab.key) ? null : lab.key; return; }
    /* pod nadpisem patří k cvičení všechno až po prázdný řádek nebo řádek končící minutami; odrážka patří k cvičení vždy */
    if (last && ((field && !/\d\s*(min\.?|['’′´])\s*$/i.test(raw)) || isDetail(raw))) { got = true; push(field || 'description', raw.trim().replace(/^[-–—•*]\s*/, '')); return; }
    field = null;
    const line = raw.trim().replace(/^[-–—•*]\s*/, '');
    if (/:$/.test(line) && !/\d/.test(line)) { headMode = paperMode(line); last = null; out.push({ head: line.replace(/:$/, '') }); return; }
    const it = paperLine(line);
    if (!it.title) { if (!last || it.minutes == null) return; if (last.minutes == null) last.minutes = it.minutes; return; }
    const drill = paperDrill(it.title, drills);
    last = { ...it, points: '', load: '', variations: '', coach: '', top: '', dev: '', key: i + '|' + it.title, drill, mode: (drill && drill.mode) || paperMode(it.title) || paperMode(it.focus) || headMode || base };
    out.push(last);
  });
  /* jen začátky („17:30 Rozcvička“) → délka podle dalšího řádku, u posledního podle konce tréninku */
  const its = out.filter((x) => !x.head);
  const [sh, sm] = String(start || '').split(':').map(Number);
  its.forEach((x, i) => {
    if (x.minutes != null || x.at == null) return;
    const end = its[i + 1] ? its[i + 1].at : i === its.length - 1 && num(duration) && Number.isFinite(sh) ? minOf(sh, sm || 0) + num(duration) : null;
    if (end != null && end > x.at && end - x.at <= 180) x.minutes = end - x.at;
  });
  return out;
}
/* přečtený řádek → blok tréninku; co je napsané na papíře, má přednost před zásobníkem */
function paperItem(x, useDrill = true) {
  const d = useDrill && x.drill;
  const own = { id: uid(), title: x.title, mode: x.mode || 'game', minutes: x.minutes, focus: x.focus || '', description: x.description || '', ...Object.fromEntries(ITEM_NOTES.map(([k]) => [k, x[k]]).filter(([, v]) => v)) };
  return d ? itemFromDrill(d, d.id, { mode: own.mode, ...(own.minutes != null ? { minutes: own.minutes } : {}), ...(own.focus ? { focus: own.focus } : {}), ...Object.fromEntries(ITEM_NOTES.map(([k]) => [k, own[k]]).filter(([, v]) => v)), ...(own.description ? { description: [own.description, d.description].filter(Boolean).join('\n') } : {}) }) : own;
}
const drillsFor = (cat, domain) => Object.entries(S.d.drills).map(([id, d]) => ({ ...d, id })).filter((d) => (!domain || drillDomain(d) === domain) && (!d.scope || d.scope === 'club' || d.scope === cat || myCats().includes(d.scope)));
const paperBase = (type) => ({ pohyb: 'pohyb', kondice: 'kondice', regen: 'other', fyzio: 'other', jine: 'other' }[type] || 'game');

/* ---------- rychlé přidání jedním řádkem ---------- */
function QuickItem({ s, onAdd }) {
  const [t, setT] = useState('');
  const ref = useRef(null);
  const drills = drillsFor(s.cat);
  const x = t.trim() ? paperParse(t.trim(), { drills, base: paperBase(s.type) }).find((i) => !i.head) : null;
  const add = (e) => { e.preventDefault(); if (!x) return; onAdd(paperItem(x)); setT(''); ref.current && ref.current.focus(); };
  const lid = 'quick-drills';
  return html`<form class="qi" onSubmit=${add}>
    <div class="qi-r"><input ref=${ref} class="inp" list=${lid} value=${t} placeholder="Přidat cvičení, např. Střelba z první 15" aria-label="Rychle přidat cvičení" enterkeyhint="done" onInput=${(e) => setT(e.target.value)} /><${Btn} kind="primary" icon="plus" type="submit" disabled=${!x}>Přidat<//></div>
    <datalist id=${lid}>${drills.map((d) => html`<option value=${d.title} />`)}</datalist>
    <div class="qi-h">${x ? html`<b>${x.title}</b> · ${ITEM_MODES[x.mode]} · ${x.minutes != null ? x.minutes + ' min' : x.drill && num(x.drill.duration) ? x.drill.duration + ' min' : 'bez minut'}${x.drill ? ' · ze zásobníku' : ''}` : 'Napiš název a minuty, potvrď Enterem a piš další.'}</div>
  </form>`;
}

/* ---------- opis celého tréninku ---------- */
const PAPER_HINT = 'Rozcvička s míčkem 15\nStřelba z první 10 min\n- dvě řady, střídat strany\nPřesilovka 5 na 4: rychlý oběh 20 min\nHra 4 na 4 25';
/* rozepsaný text se pamatuje v zařízení, omylem zavřené okno nic nesmaže */
function usePaperText(id) {
  const [t, setT] = useState(() => pref.get('paper-' + id, ''));
  const set = (v) => { setT(v); pref.set('paper-' + id, v); };
  return [t, set];
}
function PaperModal({ title, text, setText, hint, help, preview, count, unit, has, replace, setReplace, extra, onSave, onClose }) {
  return html`<${Modal} wide title=${title} onClose=${onClose} footer=${html`
    <div class="paper-opt">${has && html`<label class="switch"><input type="checkbox" checked=${replace} onChange=${(e) => setReplace(e.target.checked)} /><span class="switch-t"></span><span>Nahradit současný obsah</span></label>`}${extra}</div>
    <span class="grow"></span><${Btn} onClick=${onClose}>Zavřít<//><${Btn} kind="primary" icon="check" disabled=${!count} onClick=${onSave}>${count ? `Vložit ${plural(count, ...unit)}` : 'Vložit'}<//>`}>
    <div class="paper">
      <div class="paper-in"><textarea class="inp" rows="13" autofocus value=${text} placeholder=${hint} aria-label="Text z papíru" spellcheck="false" onInput=${(e) => setText(e.target.value)}></textarea>
        <ul class="paper-help">${help.map((h) => html`<li>${h}</li>`)}</ul></div>
      <div class="paper-out" aria-live="polite">${count ? preview : html`<p class="muted">Tady hned uvidíš, jak aplikace text přečetla. Do tréninku se nic nevloží, dokud nepotvrdíš.</p>`}</div>
    </div>
  <//>`;
}
function PaperItems({ s, id, onClose }) {
  const [text, setText] = usePaperText(id);
  const [modes, setModes] = useState({});
  const [noLib, setNoLib] = useState({});
  const [replace, setReplace] = useState(false);
  const [toLib, setToLib] = useState(false);
  const rows = paperParse(text, { drills: drillsFor(s.cat), base: paperBase(s.type), start: s.start, duration: s.duration }).map((x) => (x.head ? x : { ...x, mode: modes[x.key] || x.mode }));
  const its = rows.filter((x) => !x.head);
  const now = (S.d.sessions[id] || {}).items || [];
  const total = its.reduce((a, x) => a + (num(x.minutes ?? (x.drill && !noLib[x.key] ? x.drill.duration : null)) || 0), 0) + (replace ? 0 : sessionMinutes({ items: now }));
  const save = () => {
    const add = its.map((x) => paperItem(x, !noLib[x.key]));
    if (toLib) add.forEach((it) => { if (it.drillId) return; const did = uid(); put('drills', did, drillFromItem(it, s)); it.drillId = did; });
    patch('sessions', id, { items: replace ? add : [...now, ...add] });
    setText(''); toast(`Vloženo ${plural(add.length, 'cvičení', 'cvičení', 'cvičení')}`); onClose();
  };
  return html`<${PaperModal} title="Přepsat trénink z papíru" text=${text} setText=${setText} hint=${PAPER_HINT} count=${its.length} unit=${['cvičení', 'cvičení', 'cvičení']} has=${now.length > 0} replace=${replace} setReplace=${setReplace} onSave=${save} onClose=${onClose}
    extra=${html`<label class="switch"><input type="checkbox" checked=${toLib} onChange=${(e) => setToLib(e.target.checked)} /><span class="switch-t"></span><span>Nová uložit i do zásobníku</span></label>`}
    help=${['Co řádek, to cvičení. Minuty napiš kamkoli: „Střelba 15“, „15 min střelba“ nebo „17:30–17:45 střelba“.', 'Řádek s odrážkou „-“ se přidá jako popis cvičení nad ním. Fungují i nadpisy „Popis:“, „Co sledujeme:“, „Zatížení:“, „Levlování:“ a „Trenér:“, platí až po prázdný řádek.', 'Plán zkopírovaný z webu XPS sem můžeš rovnou vložit.', 'Na telefonu můžeš text i nadiktovat mikrofonem na klávesnici.']}
    preview=${html`<div class="paper-sum"><b class="tnum">${total} min</b>${num(s.duration) ? html` <span class=${total > s.duration ? 'tone-bad' : 'muted'}>z ${s.duration} min${replace || !now.length ? '' : ' (i s tím, co už v tréninku je)'}</span>` : ''}</div>
      ${rows.map((x) => (x.head ? html`<div class="paper-head">${x.head}<span class="muted small"> nadpis, nevkládá se</span></div>` : html`<div class=${'paper-r pit-' + x.mode} key=${x.key}>
        <div class="grow"><b>${x.title}</b>${x.focus && html`<div class="small">${x.focus}</div>`}${x.description && html`<div class="muted small pre">${x.description}</div>`}${ITEM_NOTES.filter(([k]) => x[k]).map(([k, l]) => html`<div class="muted small pre"><b>${l}:</b> ${x[k]}</div>`)}
          ${x.drill && html`<label class="paper-lib"><input type="checkbox" checked=${!noLib[x.key]} onChange=${(e) => setNoLib({ ...noLib, [x.key]: !e.target.checked })} /> Použít ze zásobníku${x.drill.board ? ' i s diagramem' : ''}</label>`}</div>
        <span class=${cls('tnum', 'paper-min', x.minutes == null && 'tone-warn')}>${x.minutes != null ? x.minutes + ' min' : x.drill && !noLib[x.key] && num(x.drill.duration) ? x.drill.duration + ' min' : 'bez minut'}</span>
        <${Sel} value=${x.mode} ariaLabel=${'Typ: ' + x.title} onChange=${(v) => setModes({ ...modes, [x.key]: v })} options=${Object.entries(ITEM_MODES)} />
      </div>`))}`} />`;
}

/* ---------- gym: „A1 Dřep 4x5 75%“ ---------- */
const RE_DOSE = /(\d{1,2})\s*[x×]\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3})?)\s*(?:(s|sec|sek)(?![\p{L}])\.?)?(?:\s*(?:@|na|,|\/)?\s*(\d{1,3}(?:[.,]\d+)?)\s*(%|kg|xbw|bw))?/iu;
function paperGymParse(text, lib = []) {
  const blocks = []; let cur = null, last = null;
  const open = (letter, title) => { cur = { letter, title: title || '', exercises: [] }; blocks.push(cur); last = null; };
  const byName = new Map(lib.map((g) => [normTxt(g.name), g]));
  String(text || '').split(/\r?\n/).forEach((raw) => {
    if (!raw.trim()) return;
    if (last && isDetail(raw)) { last.notes = [last.notes, raw.trim().replace(/^[-–—•*]\s*/, '')].filter(Boolean).join(' · '); return; }
    let t = raw.trim().replace(/^[-–—•*]\s*/, '').replace(/^\d{1,2}[.)]\s+/, '');
    let m = t.match(/^([A-P])(?:\s*[·.):–-]\s*(.*)|\s+(.+)|)$/);
    if ((m && !RE_DOSE.test(t)) || (/:$/.test(t) && !/\d/.test(t))) { open(m ? m[1] : '', trimSep(m ? m[2] || m[3] || '' : t)); return; }
    m = t.match(/^([A-P])\d{0,2}[a-z]?\s*[.):·–-]?\s+/);
    const code = m && (/\d/.test(m[0]) || /[.):·–-]/.test(m[0])) ? m[1] : '';
    if (code) t = t.slice(m[0].length);
    if (!cur || (code && cur.letter && code !== cur.letter)) open(code);
    else if (code && !cur.letter) cur.letter = code;
    const d = t.match(RE_DOSE);
    let name = t, notes = '', sets = null;
    if (d) {
      const before = trimSep(t.slice(0, d.index)), after = trimSep(t.slice(d.index + d[0].length)).replace(/^(?:sérií|série|opakování|opak\.?)\s+/i, '');
      name = before || after; notes = before ? after : '';
      sets = parseQuick(`${d[1]}x${d[2].replace(/\s/g, '').replace('–', '-')}${d[3] && !/[-–]/.test(d[2]) ? 's' : ''}${d[4] ? '@' + d[4] + d[5].toLowerCase() : ''}`);
      if (!sets) { name = t; notes = ''; }
    }
    name = trimSep(name); if (!name) return;
    const g = byName.get(normTxt(name)) || null;
    last = { name: g ? g.name : name, notes, sets, lib: g, dose: sets && d ? trimSep(d[0]) : '' };
    cur.exercises.push(last);
  });
  return blocks.filter((b) => b.exercises.length || b.title);
}
/* vložení: blok se stejným písmenem (A, B…) se doplní, ostatní se přidají za něj */
function paperGymMerge(parsed, blocks, replace) {
  const out = replace ? [] : clone(blocks || []);
  const mk = (x) => exFromBase({ ...(x.lib || {}), name: x.name, notes: x.notes || (x.lib && x.lib.notes) || '', sets: x.sets || (x.lib && x.lib.defaultSets && x.lib.defaultSets.length ? x.lib.defaultSets : null) });
  for (const b of parsed) {
    const i = b.letter && !replace ? 'ABCDEFGHIJKLMNOP'.indexOf(b.letter) : -1;
    const hit = i >= 0 ? out[i] : null;
    if (hit) { hit.exercises = [...(hit.exercises || []), ...b.exercises.map(mk)]; if (!hit.title) hit.title = b.title; }
    else out.push({ id: uid(), title: b.title, notes: '', exercises: b.exercises.map(mk) });
  }
  return out;
}
function PaperGym({ s, id, onClose }) {
  const [text, setText] = usePaperText(id);
  const [replace, setReplace] = useState(false);
  const parsed = paperGymParse(text, Object.values(S.d.gymex));
  const n = parsed.reduce((a, b) => a + b.exercises.length, 0);
  const now = (S.d.sessions[id] || {}).blocks || [];
  const save = () => { patch('sessions', id, { blocks: paperGymMerge(parsed, now, replace) }); setText(''); toast(`Vloženo ${plural(n, 'cvik', 'cviky', 'cviků')}`); onClose(); };
  return html`<${PaperModal} title="Přepsat gym z papíru" text=${text} setText=${setText} hint=${'B Hlavní cvik\nB1 Dřep 4x5 75%\nB2 Výskoky 3x5\nD Doplňky\nD1 Přítahy 3x8 60 kg\n- pauza 90 s\nD2 Plank 3x30 s'} count=${n} unit=${['cvik', 'cviky', 'cviků']} has=${now.length > 0} replace=${replace} setReplace=${setReplace} onSave=${save} onClose=${onClose}
    help=${['Co řádek, to cvik. Série × opakování a zátěž piš jako na papír: „Dřep 4x5 75%“, „Přítahy 3x8 60 kg“, „Plank 3x30 s“.', 'Písmeno na začátku (A, B1, C2) cvik zařadí do bloku. Bez písmen vznikne nový blok.', 'Řádek s odrážkou „-“ se přidá jako poznámka ke cviku nad ním.']}
    preview=${parsed.map((b) => html`<div class="paper-head">${[b.letter, b.title].filter(Boolean).join(' · ') || 'Nový blok'}</div>${b.exercises.map((x) => html`<div class="paper-r pit-skill"><div class="grow"><b>${x.name}</b>${x.notes && html`<div class="muted small">${x.notes}</div>`}${x.lib && html`<div class="muted small">ze zásobníku cviků</div>`}</div><span class=${cls('tnum', 'paper-min', !x.sets && 'tone-warn')}>${x.sets ? x.dose : 'bez sérií'}</span></div>`)}`)} />`;
}

/* ---------- zásobník vedle plánu (široká obrazovka) ---------- */
function DrillSide({ cat, domain, used = [], onPick }) {
  const [q, setQ] = useState('');
  const [fav, setFav] = useState(false);
  const [view, setView] = useState(null);
  const fv = favs(); const secs = sectionsFor(domain);
  const all = drillsFor(cat, domain).filter((d) => !fav || fv.includes(d.id));
  const nq = normTxt(q);
  const list = all.filter((d) => !nq || normTxt(`${d.title} ${d.focus} ${d.topic} ${d.folder} ${d.team || ''}`).includes(nq)).sort((a, b) => czSort(a.title || '', b.title || ''));
  const groups = [...Object.entries(secs).map(([k, x]) => [k, x.label, x.color]), ['nezarazene', 'Nezařazené', 'var(--t-jin)']].map(([k, l, c]) => ({ k, l, c, ds: list.filter((d) => { const y = drillSection(d); return y === k || (k === 'nezarazene' && !secs[y]); }) })).filter((g) => g.ds.length);
  const row = (d) => html`<div class="ds-r" key=${d.id}>
    <button type="button" class="ds-add" title="Přidat do tréninku" onClick=${() => onPick(d, d.id)}><${Icon} n=${used.includes(d.id) ? 'check' : 'plus'} size=${15} /><span><b>${d.title || 'Bez názvu'}</b><span class="muted small">${[drillTopic(d), d.duration && d.duration + ' min', d.board && 'diagram'].filter(Boolean).join(' · ')}</span></span></button>
    <${Btn} small icon="eye" title=${'Ukázat ' + (d.title || 'cvičení')} onClick=${() => setView(d.id)} />
  </div>`;
  return html`<aside class="ds" aria-label="Zásobník cvičení">
    <div class="row between gap-s"><h2 class="card-t">Zásobník</h2><button type="button" class=${cls('chip', fav && 'on')} aria-pressed=${fav} onClick=${() => setFav(!fav)}>★ Oblíbená</button></div>
    <input class="inp" placeholder="Hledat cvičení…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat v zásobníku" />
    <div class="ds-l">${groups.map((g) => html`<details key=${g.k + (nq || fav ? '-q' : '')} open=${!!nq || fav || all.length <= 12}><summary><span class="ttag-dot" style=${`--tc:${g.c}`}></span><span class="grow">${g.l}</span><span class="muted small tnum">${g.ds.length}</span></summary>${g.ds.map(row)}</details>`)}
      ${!list.length && html`<p class="muted small">${all.length ? 'Nic nenalezeno.' : fav ? 'Zatím žádná oblíbená cvičení.' : 'Zásobník je prázdný. Cvičení do něj uložíš přímo z tréninku.'}</p>`}</div>
    <p class="muted small">Klepnutím přidáš na konec tréninku.</p>
    ${view && S.d.drills[view] && html`<${DrillEditor} id=${view} onClose=${() => setView(null)} onOpen=${setView} />`}
  </aside>`;
}
