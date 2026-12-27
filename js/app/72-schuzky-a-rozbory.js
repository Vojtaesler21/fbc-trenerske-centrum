"use strict";
/* ============================================================
   72 · SCHŮZKY S TRENÉRY (jen šéftrenér, soukromé) A ROZBORY VIDEÍ
   Schůzka = soukromý dokument data/users/<já>/mt_<id>: kategorie, trenéři, závěry v šesti bodech, úkoly do dalšího měsíce, přepis.
   Rozbor = kolekce rozbory: datum, kategorie, soupeř, text zkopírovaný z Claude; páruje se se zápasem.
   ============================================================ */
const isHead = () => myRoles().includes('head');
const MT_FIELDS = [
  ['improved', 'Co se zlepšilo', /zleps/, 'Kde je vidět posun od minulé schůzky'],
  ['works', 'Co funguje', /^(co )?funguje/, 'Co necháme, jak je'],
  ['transfer', 'Dovednosti v zápase', /zapas/, 'Co z tréninku už děti a hráči umí použít v zápase'],
  ['bad', 'Co nefunguje', /nefunguje/, 'Kde to drhne'],
  ['fix', 'Co upravíme v tréninku', /uprav|zmenim/, 'Konkrétní změna v tréninku'],
];
const mtId = (k) => k.startsWith('mt_');
const meetings = () => Object.entries(S.mine).filter(([k]) => mtId(k)).map(([id, m]) => ({ ...m, id })).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
/* trenéři s účtem + soukromé karty trenérů bez účtu */
const mtCoaches = () => [...Object.entries(S.d.staff).filter(([, s]) => s.role && s.role !== 'pending').map(([id, s]) => ({ id, name: staffName(id), cats: s.categories || [] })),
  ...Object.entries(S.mine).filter(([k]) => k.startsWith('cc_')).map(([id, c]) => ({ id, name: c.name || 'Trenér', cats: c.categoryIds || [] }))].sort((a, b) => czSort(a.name, b.name));
const mtNames = (m) => (m.coachIds || []).map((c) => (mtCoaches().find((x) => x.id === c) || {}).name).filter(Boolean).join(', ');
const copyTxt = (t, ok) => { try { navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('Kopírování se nepovedlo.', 'bad')); } catch { toast('Kopírování se nepovedlo.', 'bad'); } };

/* „## Co funguje“, „**Co funguje:** text“, „3) Co funguje“ → text k jednotlivým bodům; nic nerozpoznáno = null */
function mtParse(text) {
  const out = { next: [] }; let cur = null, hits = 0;
  String(text || '').replace(/\r/g, '').split('\n').forEach((raw) => {
    const line = raw.replace(/\*\*|__/g, '').replace(/^\s*#+\s*/, '').trim(); if (!line) return;
    const bullet = /^[-–—•*]\s+/.test(line);
    const m = line.match(/^(?:\d+[.)]\s*)?([^:]{3,48}?)\s*(?::\s*(.*))?$/);
    const head = !bullet && m ? normTxt(m[1]).replace(/^[^a-z]+/, '') : '';
    const f = head && (/^(co )?nefunguje/.test(head) ? 'bad' : /^(ukol|do dalsi|dalsi|co si nastav|nastaveni|domluv)/.test(head) ? 'next' : (MT_FIELDS.find(([k, , re]) => k !== 'bad' && re.test(head)) || [])[0]);
    /* bez dvojtečky a zvýraznění je nadpis jen řádek, který se s názvem bodu shoduje celý */
    if (f && (m[2] != null || /^\s*(\d+[.)]\s*)?(#|\*\*)/.test(raw) || head === 'do dalsiho mesice' || MT_FIELDS.some(([, l]) => normTxt(l) === head))) { cur = f; hits++; if (m[2]) add(m[2]); return; }
    if (cur) add(line);
  });
  function add(t) { const x = t.replace(/^[-–—•*]\s+/, '').replace(/^\[[ x]?\]\s*/i, '').trim(); if (!x || /^nezazn[ěe]lo\.?$/i.test(x)) return; if (cur === 'next') out.next.push(x.replace(/^\d+[.)]\s*/, '')); else out[cur] = [out[cur], x].filter(Boolean).join('\n'); }
  return hits >= 2 ? out : null;
}
const mtPrompt = (f) => `Jsi asistent šéftrenéra florbalového klubu. Níže je přepis schůzky s trenéry${f.cat ? ' kategorie ' + catById(f.cat).name : ''} (${fmtShort(f.date)}). Udělej z něj stručný výcuc v češtině. Piš jen to, co v přepisu opravdu zaznělo, nic si nedomýšlej. Co nezaznělo, u toho napiš „nezaznělo“. Odpověz přesně v těchto bodech, každá myšlenka na vlastní řádek s pomlčkou:

## Co se zlepšilo
## Co funguje
## Dovednosti v zápase
## Co nefunguje
## Co upravíme v tréninku
## Do dalšího měsíce

PŘEPIS:
${f.transcript || ''}`;

/* podklady z aplikace: co se v kategorii od minulé schůzky odtrénovalo a jak dopadly zápasy */
function mtFacts(cat, from, to) {
  const l = sessionsList().filter((s) => s.cat === cat && s.date && s.date > from && s.date <= to);
  const tr = l.filter((s) => s.type !== 'zapas'), att = tr.map(attOf).filter((x) => x != null);
  return { from, n: tr.length, flo: tr.filter((s) => s.type === 'florbal').length, att: att.length ? Math.round(att.reduce((a, b) => a + b, 0) / att.length) : null,
    matches: l.filter((s) => s.type === 'zapas').sort((a, b) => a.date.localeCompare(b.date)), video: Object.entries(S.d.rozbory).filter(([, r]) => r.cat === cat && r.date > from && r.date <= to).length };
}
function MtFacts({ cat, date, skip }) {
  const last = meetings().find((m) => m.cat === cat && m.id !== skip && m.date < date);
  const f = mtFacts(cat, last ? last.date : addDays(date, -30), date);
  const toggle = (t) => putMine(last.id, { ...S.mine[last.id], next: last.next.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) });
  return html`<div class="sch-facts"><div class="field-l">Podklady z aplikace od ${fmtShort(f.from)}</div>
    <p class="small">${plural(f.n, 'trénink', 'tréninky', 'tréninků')}${f.flo !== f.n ? `, z toho ${f.flo}× florbal` : ''}${f.att != null ? ` · průměrně ${f.att} na tréninku` : ''}${f.video ? ` · ${plural(f.video, 'rozbor', 'rozbory', 'rozborů')} videa` : ''}</p>
    ${f.matches.length > 0 && html`<p class="small">Zápasy: ${f.matches.map((s) => { const c = s.score || {}; return `${fmtShort(s.date)} ${sessionTitle(s)}${c.us != null && c.them != null ? ` ${c.us}:${c.them}` : ''}`; }).join(' · ')}</p>`}
    ${last && (last.next || []).length > 0 && html`<div class="field-l">Na čem jsme se domluvili ${fmtShort(last.date)}</div><${MtTasks} items=${last.next} onToggle=${toggle} />`}
  </div>`;
}
const MtTasks = ({ items, onToggle }) => html`<div class="stack-s">${items.map((t) => html`<button type="button" class=${cls('sch-task', t.done && 'done')} key=${t.id} aria-pressed=${!!t.done} onClick=${() => onToggle(t)}><span class=${cls('chk', t.done && 'on')}><${Icon} n="check" size=${14} /></span><span class="grow">${t.text}</span></button>`)}</div>`;

const MT_DRAFT = 'mt-draft';
function MeetingEdit({ id, preset, onClose }) {
  const blank = { date: today(), cat: S.ui.cat !== 'all' ? S.ui.cat : defaultCat(), coachIds: [], transcript: '', next: [], ...preset };
  const [f, setF] = useState(() => (id ? clone(S.mine[id]) : { ...blank, ...(pref.get(MT_DRAFT, null) || {}) }));
  const [task, setTask] = useState('');
  const up = (x) => { const n = { ...f, ...x }; setF(n); if (!id) pref.set(MT_DRAFT, n); };
  const coaches = mtCoaches(); const own = coaches.filter((c) => c.cats.includes(f.cat) || (f.coachIds || []).includes(c.id)); const rest = coaches.filter((c) => !own.includes(c));
  const pick = (c) => up({ coachIds: (f.coachIds || []).includes(c) ? f.coachIds.filter((x) => x !== c) : [...(f.coachIds || []), c] });
  const chip = (c) => html`<button type="button" key=${c.id} class=${cls('chip', (f.coachIds || []).includes(c.id) && 'on')} aria-pressed=${(f.coachIds || []).includes(c.id)} onClick=${() => pick(c.id)}>${c.name}</button>`;
  const addTask = () => { if (!task.trim()) return; up({ next: [...(f.next || []), { id: uid(), text: task.trim() }] }); setTask(''); };
  const split = () => {
    const p = mtParse(f.transcript); if (!p) { toast('V textu nejsou nadpisy bodů. Zkopíruj zadání, vlož ho do Claude a sem vlož jeho odpověď.', 'warn'); return; }
    const { next, ...txt } = p; const have = MT_FIELDS.some(([k]) => f[k]);
    up({ ...Object.fromEntries(Object.entries(txt).map(([k, v]) => [k, have && f[k] && f[k] !== v ? f[k] + '\n' + v : v])), next: [...(f.next || []), ...next.filter((t) => !(f.next || []).some((x) => x.text === t)).map((t) => ({ id: uid(), text: t }))] });
    toast('Rozděleno do bodů. Zkontroluj je a ulož.');
  };
  const save = () => {
    const next = task.trim() ? [...(f.next || []), { id: uid(), text: task.trim() }] : f.next || [];
    putMine(id || 'mt_' + uid(), { ...f, next, createdAt: f.createdAt || Date.now() }); if (!id) pref.set(MT_DRAFT, null); toast('Schůzka uložena'); onClose();
  };
  return html`<${Modal} wide title=${id ? 'Upravit schůzku' : 'Nová schůzka'} onClose=${onClose} footer=${html`${!id && html`<${Btn} onClick=${() => { pref.set(MT_DRAFT, null); onClose(); }}>Zahodit<//>`}<span class="grow"></span><${Btn} kind="primary" onClick=${save}>Uložit schůzku<//>`}>
    <div class="stack">
      <div class="form-grid"><${Field} label="Datum"><input type="date" class="inp" value=${f.date} onInput=${(e) => e.target.value && up({ date: e.target.value })} /><//>
        <${Field} label="Kategorie"><${Sel} value=${f.cat} onChange=${(cat) => up({ cat })} options=${categories().map((c) => [c.id, c.name])} /><//></div>
      <div><div class="field-l">Trenéři na schůzce</div><div class="chips">${own.map(chip)}</div>${rest.length > 0 && html`<details class="sch-rest" open=${!own.length}><summary class="small">Další trenéři</summary><div class="chips">${rest.map(chip)}</div></details>`}</div>
      <${MtFacts} cat=${f.cat} date=${f.date} skip=${id} />
      <${Field} label="Přepis nahrávky nebo poznámky" wide><textarea class="inp" rows="5" value=${f.transcript} placeholder="Vlož přepis, nebo klepni na mikrofon na klávesnici a diktuj." onInput=${(e) => up({ transcript: e.target.value })}></textarea><//>
      <div class="row gap-s wrap"><${Btn} small icon="copy" disabled=${!(f.transcript || '').trim()} onClick=${() => copyTxt(mtPrompt(f), 'Zkopírováno. Vlož to do Claude a odpověď vlož zpátky sem.')}>Zkopírovat zadání pro Claude<//><${Btn} small icon="layers" disabled=${!(f.transcript || '').trim()} onClick=${split}>Rozdělit do bodů<//></div>
      ${MT_FIELDS.map(([k, l, , ph]) => html`<${Field} key=${k} label=${l} wide><textarea class="inp" rows="2" value=${f[k] || ''} placeholder=${ph} onInput=${(e) => up({ [k]: e.target.value })}></textarea><//>`)}
      <div class="stack-s"><div class="field-l">Do dalšího měsíce</div>
        ${(f.next || []).map((t) => html`<div class="list-row" key=${t.id}><span class="grow">${t.text}</span><${Btn} small icon="x" title="Smazat" onClick=${() => up({ next: f.next.filter((x) => x.id !== t.id) })} /></div>`)}
        <div class="compose"><input class="inp" value=${task} placeholder="Na čem jsme se domluvili" aria-label="Do dalšího měsíce" onInput=${(e) => setTask(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && addTask()} /><${Btn} disabled=${!task.trim()} onClick=${addTask}>Přidat<//></div></div>
    </div>
  <//>`;
}
const mtText = (m) => [`Schůzka ${fmtShort(m.date)} · ${catById(m.cat).name}`, ...MT_FIELDS.filter(([k]) => m[k]).map(([k, l]) => `\n${l}:\n${m[k]}`), (m.next || []).length ? '\nDo dalšího měsíce:\n' + m.next.map((t) => '- ' + t.text).join('\n') : ''].filter(Boolean).join('\n');
function MeetingCard({ m, onEdit }) {
  const [open, setOpen] = useState(false);
  const left = (m.next || []).filter((t) => !t.done).length;
  return html`<article class="sch-c"><button type="button" class="sch-h" aria-expanded=${open} onClick=${() => setOpen(!open)}><span class="grow"><b>${fmtShort(m.date)} · ${catById(m.cat).name}</b><span class="muted small">${[mtNames(m), left ? plural(left, 'otevřený úkol', 'otevřené úkoly', 'otevřených úkolů') : (m.next || []).length ? 'úkoly hotové' : ''].filter(Boolean).join(' · ')}</span></span><${Icon} n=${open ? 'up' : 'down'} size=${18} /></button>
    ${open && html`<div class="stack sch-b">
      ${MT_FIELDS.filter(([k]) => m[k]).map(([k, l]) => html`<div key=${k}><h3 class="dm-h">${l}</h3><div class="pre-l">${m[k]}</div></div>`)}
      ${(m.next || []).length > 0 && html`<div><h3 class="dm-h">Do dalšího měsíce</h3><${MtTasks} items=${m.next} onToggle=${(t) => putMine(m.id, { ...S.mine[m.id], next: m.next.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })} /></div>`}
      ${m.transcript && html`<details><summary class="small">Přepis</summary><div class="pre-l small muted">${m.transcript}</div></details>`}
      <div class="row gap-s wrap"><${Btn} small icon="edit" onClick=${() => onEdit(m.id)}>Upravit<//><${Btn} small icon="copy" onClick=${() => copyTxt(mtText(m), 'Závěry zkopírovány, můžeš je poslat trenérovi')}>Kopírovat závěry<//><${ConfirmBtn} small onConfirm=${() => delMine(m.id)}>Smazat<//></div>
    </div>`}</article>`;
}
/* záznamy schůzek: na stránce Trenéři všechny (podle kategorie), v kartě trenéra jen jeho */
function Meetings({ coach }) {
  const [edit, setEdit] = useState(null); const [cat, setCat] = useState('');
  const base = meetings().filter((m) => !coach || (m.coachIds || []).includes(coach));
  const cats = categories().filter((c) => base.some((m) => m.cat === c.id)); const list = base.filter((m) => !cat || m.cat === cat);
  const draft = !coach && pref.get(MT_DRAFT, null); const co = coach && mtCoaches().find((c) => c.id === coach);
  return html`<${Card} title="Schůzky" eyebrow="Vidíš jen ty" actions=${html`<${Btn} small kind="primary" icon="plus" onClick=${() => setEdit('new')}>${draft ? 'Dokončit rozepsanou' : 'Nová schůzka'}<//>`}>
    ${!coach && cats.length > 1 && html`<div class="chips sch-cats"><button type="button" class=${cls('chip', !cat && 'on')} onClick=${() => setCat('')}>Vše</button>${cats.map((c) => html`<button type="button" class=${cls('chip', cat === c.id && 'on')} onClick=${() => setCat(c.id)}>${c.name}</button>`)}</div>`}
    ${list.length ? html`<div class="stack-s">${list.map((m) => html`<${MeetingCard} key=${m.id} m=${m} onEdit=${setEdit} />`)}</div>` : html`<p class="muted small">Zatím bez záznamu. Po schůzce sem vložíš přepis nahrávky nebo poznámky a uložíš závěry i domluvu na další měsíc.</p>`}
    ${edit && html`<${MeetingEdit} id=${edit === 'new' ? null : edit} preset=${co ? { coachIds: [coach], ...(co.cats[0] ? { cat: co.cats[0] } : {}) } : null} onClose=${() => setEdit(null)} />`}
  <//>`;
}

/* ---------- rozbory videí (text z Claude) ---------- */
/* text z chatu → nadpisy, odrážky, tučné a tabulky; vše jako text, nikdy jako HTML */
const mdInline = (t) => t.split(/(\*\*[^*]+\*\*)/).map((x) => (/^\*\*[^*]+\*\*$/.test(x) ? html`<b>${x.slice(2, -2)}</b>` : x));
function MdText({ text }) {
  const out = []; let list = null, table = null;
  const flush = () => { if (list) { out.push(html`<ul class="bul">${list.map((l) => html`<li>${mdInline(l)}</li>`)}</ul>`); list = null; } if (table) { out.push(html`<div class="rz-tw"><table class="rz-t"><tbody>${table.map((r, i) => html`<tr>${r.map((c) => (i ? html`<td>${mdInline(c)}</td>` : html`<th>${mdInline(c)}</th>`))}</tr>`)}</tbody></table></div>`); table = null; } };
  String(text || '').replace(/\r/g, '').split('\n').forEach((raw) => {
    const l = raw.trim();
    if (/^\|.*\|$/.test(l)) { if (list) flush(); const c = l.slice(1, -1).split('|').map((x) => x.trim()); if (!c.every((x) => /^:?-{2,}:?$/.test(x))) (table = table || []).push(c); return; }
    const b = l.match(/^(?:[-*•–]|\d+[.)])\s+(.*)$/);
    if (b) { if (table) flush(); (list = list || []).push(b[1]); return; }
    flush(); if (!l || /^([-*_])\1{2,}$/.test(l)) return;
    const h = l.match(/^#+\s*(.*)$/); out.push(h ? html`<h3 class="dm-h">${h[1].replace(/\*\*/g, '')}</h3>` : html`<p>${mdInline(l)}</p>`);
  });
  flush(); return html`<div class="rz-text">${out}</div>`;
}
function rzParse(text) {
  const o = {}; const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\*\*|__/g, '').trim()).filter(Boolean);
  const lab = (re) => { for (const l of lines.slice(0, 25)) { const m = l.replace(/^[-•*#\s]+/, '').match(/^([^:]{3,20}):\s*(.+)$/); if (m && re.test(normTxt(m[1]))) return m[2].trim(); } return ''; };
  const dt = (t) => { const i = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/); if (i) return i[0]; const d = waDate(t); return d && d.d; };
  o.date = dt(lab(/^datum/)) || lines.slice(0, 12).map(dt).find(Boolean) || '';
  o.opponent = lab(/^souper/);
  const head = lines.find((l) => /^#/.test(l)) || lines[0] || ''; o.title = head.replace(/^#+\s*/, '').slice(0, 90);
  const n = normTxt(lines.slice(0, 12).join(' ')); const c = categories().find((x) => n.includes(normTxt(x.name))) || (/dorost/.test(n) && catById('dor')); if (c) o.cat = c.id;
  const v = String(text || '').match(/https:\/\/\S+/); if (v) o.videoUrl = v[0].replace(/[).,]+$/, '');
  return o;
}
const RZ_PROMPT = `Na závěr mi celý rozbor napiš ještě jednou tak, abych ho mohl vložit do trenérské aplikace. Začni přesně těmito řádky a pak pokračuj textem rozboru. Nic si nedomýšlej, co nevíš, vynech.

# Rozbor: (soutěž nebo téma)
Datum: (den zápasu, např. 14. 11. 2026)
Soupeř:
Kategorie: Dorostenci

## Co fungovalo
## Co nefungovalo
## Klíčové situace (čas ve videu a co se stalo)
## Co z toho plyne pro trénink`;
const rzList = () => Object.entries(S.d.rozbory).map(([id, r]) => ({ ...r, id })).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
const matchFor = (cat, date) => { const m = sessionsList().filter((s) => s.type === 'zapas' && s.cat === cat && s.date === date); return m.length === 1 ? m[0] : null; };
function RozborEdit({ id, preset, onClose }) {
  const [f, setF] = useState(() => (id ? clone(S.d.rozbory[id]) : { text: '', ...preset })); const [over, setOver] = useState({});
  const p = id ? {} : rzParse(f.text);
  const cats = categories().filter((c) => myCats().includes(c.id)); const def = S.ui.cat !== 'all' ? S.ui.cat : (cats.find((c) => c.id === 'dor') || cats[0] || {}).id;
  const v = { title: '', opponent: '', videoUrl: '', cat: def, ...(id ? f : { ...p, date: p.date || today(), cat: p.cat && cats.some((c) => c.id === p.cat) ? p.cat : def, ...preset }), text: f.text, ...over };
  const F = (k) => (e) => setOver({ ...over, [k]: e.target.value });
  const m = matchFor(v.cat, v.date); const sid = v.sid && S.d.sessions[v.sid] ? v.sid : m && m.id;
  const save = () => { const { updatedAt, updatedBy, ...old } = f; put('rozbory', id || uid(), { ...old, title: v.title.trim() || 'Rozbor', date: v.date || today(), cat: v.cat, opponent: v.opponent, videoUrl: v.videoUrl, text: f.text, sid: sid || null, createdAt: f.createdAt || Date.now(), createdBy: f.createdBy || S.me.id }); toast('Rozbor uložen'); onClose(); };
  return html`<${Modal} wide title=${id ? 'Upravit rozbor' : 'Vložit rozbor'} onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><span class="grow"></span><${Btn} kind="primary" disabled=${!f.text.trim()} onClick=${save}>Uložit rozbor<//>`}>
    <div class="stack">
      ${!id && html`<div class="alert alert-info"><div class="grow small">V chatu s Claude podrž odpověď, dej Kopírovat a vlož ji sem. Aby se datum a soupeř doplnily samy, pošli na konci chatu tohle zadání.</div><${Btn} small icon="copy" onClick=${() => copyTxt(RZ_PROMPT, 'Zadání zkopírováno, vlož ho do chatu s Claude')}>Zadání<//></div>`}
      <${Field} label="Text rozboru" wide><textarea class="inp" rows=${id ? 12 : 7} value=${f.text} placeholder="Sem vlož text z Claude" onInput=${(e) => setF({ ...f, text: e.target.value })}></textarea><//>
      <div class="form-grid">
        <${Field} label="Datum zápasu"><input type="date" class="inp" value=${v.date} onInput=${F('date')} /><//>
        <${Field} label="Kategorie"><${Sel} value=${v.cat} onChange=${(x) => setOver({ ...over, cat: x })} options=${cats.map((c) => [c.id, c.name])} /><//>
        <${Field} label="Soupeř"><input class="inp" value=${v.opponent || ''} onInput=${F('opponent')} /><//>
        <${Field} label="Název"><input class="inp" value=${v.title} placeholder="Rozbor" onInput=${F('title')} /><//>
      </div>
      <${Field} label="Odkaz na video" wide><input class="inp" value=${v.videoUrl || ''} placeholder="https://" onInput=${F('videoUrl')} /><//>
      ${sid && html`<p class="small muted">Připojí se k zápasu ${sessionTitle(S.d.sessions[sid])}, ${fmtShort(S.d.sessions[sid].date)}</p>`}
    </div>
  <//>`;
}
function RozborView({ id, onClose, onEdit }) {
  const r = S.d.rozbory[id]; if (!r) return null; const s = r.sid && S.d.sessions[r.sid];
  return html`<${Modal} wide title=${r.title} onClose=${onClose} footer=${html`<${ConfirmBtn} onConfirm=${() => { del('rozbory', id); onClose(); }}>Smazat<//><span class="grow"></span><${Btn} icon="edit" onClick=${onEdit}>Upravit<//>`}>
    <div class="stack"><p class="muted small">${[fmtDate(r.date), catById(r.cat).name, r.opponent && 'soupeř ' + r.opponent, r.createdBy && staffName(r.createdBy)].filter(Boolean).join(' · ')}</p>
      ${(s || safeUrl(r.videoUrl)) && html`<div class="row gap-s wrap">${s && html`<${Btn} small icon="flag" onClick=${() => { onClose(); go('t-' + r.sid); }}>Otevřít zápas<//>`}${safeUrl(r.videoUrl) && html`<a class="btn btn-ghost btn-sm" href=${safeUrl(r.videoUrl)} target="_blank" rel="noopener"><${Icon} n="play" size=${14} /><span>Video</span></a>`}</div>`}
      <${MdText} text=${r.text} /></div>
  <//>`;
}
/* list + okna; sid = karta u zápasu, jinak celá stránka */
function RozboryList({ list, preset, empty }) {
  const [open, setOpen] = useState(null); const [edit, setEdit] = useState(null);
  return html`<div class="stack-s">
    ${list.length ? html`<div class="slist">${list.map((r) => html`<button type="button" class="srow" key=${r.id} onClick=${() => setOpen(r.id)}><span class="srow-d"><b>${fmtShort(r.date)}</b><span>${catById(r.cat).short}</span></span><span class="srow-t"><b>${r.title}</b><span class="muted">${r.opponent || ''}</span></span><${Icon} n="chevR" size=${16} /></button>`)}</div>` : empty}
    <div><${Btn} kind=${list.length ? 'ghost' : 'primary'} icon="plus" onClick=${() => setEdit('new')}>Vložit rozbor z Claude<//></div>
    ${open && !edit && html`<${RozborView} id=${open} onClose=${() => setOpen(null)} onEdit=${() => setEdit(open)} />`}
    ${edit && html`<${RozborEdit} id=${edit === 'new' ? null : edit} preset=${preset} onClose=${() => setEdit(null)} />`}
  </div>`;
}
function RozboryPage() {
  const [q, setQ] = useState(''); const n = normTxt(q);
  const list = rzList().filter((r) => inScope(r.cat) && (!n || normTxt([r.title, r.opponent, r.text].join(' ')).includes(n)));
  return html`<div class="page"><${PageHead} eyebrow="Florbal" title="Rozbory videí" sub="Rozbory zápasů z Claude podle data. Vidí je jen trenéři." />
    ${rzList().length > 3 && html`<input class="inp" type="search" placeholder="Hledat soupeře nebo text…" aria-label="Hledat v rozborech" value=${q} onInput=${(e) => setQ(e.target.value)} />`}
    <${RozboryList} list=${list} empty=${html`<${Empty} icon="play" title="Zatím žádný rozbor">Zkopíruj rozbor z chatu s Claude a vlož ho sem.<//>`} /></div>`;
}
const MatchRozbory = ({ s, id }) => html`<${Card} title="Rozbor videa"><${RozboryList} list=${rzList().filter((r) => r.sid === id || (!r.sid && r.cat === s.cat && r.date === s.date))} preset=${{ sid: id, cat: s.cat, date: s.date, opponent: s.title || '' }} empty=${html`<p class="muted small">Vlož rozbor, který ti připravil Claude. Zůstane u tohoto zápasu.</p>`} /><//>`;
