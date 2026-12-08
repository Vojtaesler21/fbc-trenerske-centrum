"use strict";
/* ============================================================
   14 · SILOVĚ-KONDIČNÍ PŘÍPRAVA — hub, programy, tréninky, maxima, karty
   ============================================================ */
const SC_TYPES = ['gym', 'pohyb', 'kondice', 'fyzio', 'regen'];
const KEY_LIFTS = ['Trap Bar Deadlift', 'Deadlift', 'Back Squat', 'Front Squat', 'Bench Press', 'Rack Pull', 'Deficit Deadlift', 'Box Squat'];

/* pořadí podle důležitosti: denně → týdně → dlouhodobě → knihovny */
const KONDICE_GROUPS = { prehled: ['prehled'], pripravenost: ['dnes', 'zatez', 'dochazka'], zdravi: ['zraneni', 'nemoc', 'diagnostika'], treninky: ['treninky', 'programy', 'sablony', 'obsah'], vykon: ['bodb', 'rekordy', 'maxima'], hraci: ['karty'], pohybovka: ['pohybovka'] };
const KONDICE_SUB = { dnes: 'Dnes', zatez: 'Zátěž', dochazka: 'Odevzdávání', zraneni: 'Zranění', nemoc: 'Nemoc', diagnostika: 'Diagnostika', treninky: 'Tréninky', programy: 'Programy', sablony: 'Šablony', obsah: 'Co trénujeme', bodb: 'Bod B', rekordy: 'Rekordy', maxima: 'Maximálky a váha', karty: 'Kondiční karty', };
function KondiceView({ sub }) {
  const cur = sub || 'prehled';
  const grp = Object.keys(KONDICE_GROUPS).find((g) => KONDICE_GROUPS[g].includes(cur)) || 'prehled';
  const subs = KONDICE_GROUPS[grp];
  const young = myCats().some(isYoung) && (S.ui.cat === 'all' || isYoung(S.ui.cat));
  const flagged = playersInScope().filter((p) => { const f = readinessFlag(p.id); return f.tone === 'bad' || (f.w && f.w.pain && f.w.pain.areas && f.w.pain.areas.length); }).length;
  const tabs = [['prehled', 'Přehled'], ['pripravenost', 'Připravenost', flagged || null], ['zdravi', 'Zdraví', (canMed() && activeInjuries().filter((m) => S.d.players[m.pid] && inScope(S.d.players[m.pid].cat)).length) || null], ['treninky', 'Tréninky'], ['vykon', 'Výkon'], ['hraci', 'Hráči'], young && ['pohybovka', 'Pohybovka']];
  return html`<div class="page">
    <${PageHead} eyebrow="Silově kondiční příprava" title="Kondice a fyzio" sub="Jak na tom tým dnes je, zdraví, co trénuje a jak se zlepšuje."
      actions=${html`<${Btn} icon="edit" onClick=${() => { S.ui.quick = true; notify(); }}>Rychlý zápis<//><${Btn} kind="primary" icon="plus" onClick=${() => newSession('gym', today())}>Gym trénink<//>`} />
    <${Tabs} value=${grp} onChange=${(t) => go('kondice-' + KONDICE_GROUPS[t][0])} tabs=${tabs} />
    ${subs.length > 1 && html`<${Seg} value=${cur} onChange=${(v) => go('kondice-' + v)} options=${subs.map((k) => [k, KONDICE_SUB[k] + (k === 'programy' && Object.keys(S.d.programs).length ? ' · ' + Object.keys(S.d.programs).length : k === 'sablony' && sessionsList().filter((x) => x.tpl).length ? ' · ' + sessionsList().filter((x) => x.tpl).length : '')])} />`}
    ${cur === 'prehled' && html`<${KondiceHome} />`}
    ${cur === 'dnes' && html`<div class="stack"><${AttentionCard} /><${ReadinessBoard} ps=${playersInScope()} /></div>`}
    ${cur === 'zatez' && html`<${LoadTable} ps=${playersInScope()} />`}
    ${cur === 'obsah' && html`<div class="stack"><${ContentCard} /><${FocusCard} /></div>`}
    ${cur === 'zraneni' && html`<${PhysioCases} embedded />`}
    ${cur === 'diagnostika' && (canMed() ? html`<${DiagnosticsView} />` : html`<${Empty} icon="lock" title="Zdravotní záznamy vidí fyzio, šéftrenér a kondiční trenér" />`)}
    ${cur === 'nemoc' && html`<${IllnessView} />`}
    ${cur === 'bodb' && html`<${BodBView} />`}
    ${cur === 'dochazka' && html`<div class="stack"><${MissingCard} /><${AttendanceTable} ps=${playersInScope()} /></div>`}
    ${cur === 'programy' && html`<${ProgramsView} />`}
    ${cur === 'treninky' && html`<div class="stack"><${ScSessions} /><${GymWeekCard} /></div>`}
    ${cur === 'maxima' && html`<${TeamTests} ps=${playersInScope()} />`}
    ${cur === 'karty' && html`<${CardsOverview} />`}
    ${cur === 'rekordy' && html`<div class="stack"><${RecordsTab} /></div>`}
    ${cur === 'sablony' && html`<${PlayerTemplates} />`}
    ${cur === 'pohybovka' && html`<${DrillLibrary} domain="pohyb" />`}
  </div>`;
}

function scSessions() { return sessionsList().filter((s) => inScope(s.cat) && (SC_TYPES.includes(s.type) || hasStrength(s))); }
function compliance(s) {
  const pl = sessionPlayers(s);
  if (!pl.length) return null;
  const done = pl.filter((p) => (hasStrength(s) && (S.d.results[`${s.id}_${p.id}`] || {}).status === 'done') || (s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null)).length;
  return { done, total: pl.length };
}
function recentPRs(days = 21) {
  const out = [];
  const from = addDays(today(), -days);
  for (const r of Object.values(S.d.results)) {
    if (!r.log || (r.date || '') < from) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e of b.exercises || []) {
      const best = (r.log[e.id] || []).filter((x) => x.done).map((x) => e1rmLog(x)).filter(Boolean).sort((a, b2) => b2 - a)[0];
      if (!best) continue;
      const t = ((S.d.tests[r.pid] || {}).entries || []).filter((x) => (x.exercise || '').toLowerCase() === (e.name || '').toLowerCase() && (x.date || '') < r.date).map((x) => num(x.oneRmKg) || e1rm(x.loadKg, x.reps || 1)).filter(Boolean);
      const prev = t.length ? Math.max(...t) : null;
      if (prev && best > prev + 0.1) out.push({ pid: r.pid, ex: e.name, kg: best, prev, date: r.date });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
}


function ScSessions() {
  const [when, setWhen] = useState('up');
  const list = scSessions().filter((s) => (when === 'up' ? !s.date || s.date >= today() : s.date && s.date < today()))
    .sort((a, b) => (when === 'up' ? 1 : -1) * ((a.date || '9') + (a.start || '')).localeCompare((b.date || '9') + (b.start || '')));
  return html`<div class="stack">
    <div class="row between wrap gap-s"><${Seg} value=${when} onChange=${setWhen} options=${[['up', 'Nadcházející'], ['past', 'Proběhlé']]} /><${NewSessionMenu} /></div>
    <div class="slist">${list.map((s) => { const c = compliance(s); const ex = (s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0); return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <span class="srow-d"><b>${s.date ? relDay(s.date) : 'Bez data'}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small />
      <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).short} · ${(s.playerIds || []).length ? (s.playerIds.length === 1 ? 'individuál · ' + playerName(s.playerIds[0]) : s.playerIds.length + ' hráčů') : 'celá kategorie'}${ex ? ' · ' + ex + ' cviků' : ''}</span></span>
      ${s.published && html`<${Icon} n="eye" size=${15} cls="muted" />`}${c && html`<${Pill} tone=${c.done === c.total ? 'ok' : c.done ? 'warn' : 'mute'}>${c.done}/${c.total}<//>`}</button>`; })}
      ${!list.length && html`<${Empty} icon="dumbbell" title=${when === 'up' ? 'Nic naplánovaného' : 'Zatím žádné proběhlé jednotky'} />`}</div>
  </div>`;
}


function moveLabel(key) {
  const parts = key.split('_');
  const j = JOINTS.find((x) => x.id === parts[0]);
  const side = parts[1] === 'left' ? ' L' : parts[1] === 'right' ? ' P' : '';
  const mv = j && j.sided ? parts.slice(2).join('_') : parts.slice(1).join('_');
  return `${j ? j.label : parts[0]} ${(MOVE_LABEL[mv] || mv).toLowerCase()}${side}`;
}

/* ---------- vícetýdenní programy ---------- */
function ProgramsView() {
  const [open, setOpen] = useState(null);
  const list = Object.entries(S.d.programs).map(([id, p]) => ({ ...p, id })).filter((p) => inScope(p.cat)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const create = () => {
    const id = uid();
    put('programs', id, { title: '', cat: S.ui.cat !== 'all' ? S.ui.cat : (categories().find((c) => playersList(c.id).length) || categories()[0]).id, weeks: 4, start: weekStart(addDays(today(), 7)), goal: '', playerIds: [],
      days: [{ id: uid(), name: 'Den A · spodní polovina', weekday: 1, start: '16:00', blocks: GYM_TEMPLATE() }, { id: uid(), name: 'Den B · horní polovina', weekday: 3, start: '16:00', blocks: GYM_TEMPLATE() }],
      progression: [0, 2.5, 5, -10].map((d, i) => ({ week: i + 1, pct: d, note: i === 3 ? 'Odlehčení' : '' })), createdBy: S.me.id, createdAt: Date.now() });
    setOpen(id);
  };
  if (open && S.d.programs[open]) return html`<${ProgramEditor} id=${open} onBack=${() => setOpen(null)} />`;
  return html`<div class="stack">
    <div class="alert alert-info"><${Icon} n="layers" /><div><b>Program</b> = několik týdnů dopředu: dny, cviky, progrese % 1RM. Jedním klikem do kalendáře, hráč vidí svou váhu.</div></div>
    <div class="row end gap-s"><${PresetBtn} onCreated=${setOpen} /><${Btn} kind="primary" icon="plus" onClick=${create}>Nový program<//></div>
    <div class="progs">${list.map((p) => { const deployed = sessionsList().filter((s) => s.programId === p.id); return html`<button type="button" class="prog" onClick=${() => setOpen(p.id)}>
      <span class="eyebrow">${catById(p.cat).name} · ${p.weeks} týdnů × ${(p.days || []).length} dny</span><b>${p.title || 'Nový program'}</b>
      <span class="muted small">${p.goal || 'Doplňte cíl programu'}</span>
      <span class="prog-w">${Array.from({ length: p.weeks || 0 }, (_, i) => { const pr = (p.progression || [])[i] || {}; return html`<i class=${cls(num(pr.pct) < 0 && 'deload')} title=${`Týden ${i + 1}: ${num(pr.pct) > 0 ? '+' : ''}${pr.pct || 0} %`} style=${`height:${clamp(50 + (num(pr.pct) || 0) * 4, 15, 100)}%`}></i>`; })}</span>
      <span class="small">${deployed.length ? html`<${Pill} tone="ok">V kalendáři · ${deployed.length} jednotek<//>` : html`<${Pill}>Zatím nenasazeno<//>`}</span>
    </button>`; })}</div>
    ${!list.length && html`<${Empty} icon="layers" title="Zatím žádný program">Vytvořte první mezocyklus pro dorost.<//>`}
  </div>`;
}
/* ---------- dlouhodobý blok ME / DE: tým 1× týdně (střídání po týdnech), individuál 2–4× týdně ---------- */
const MD_SEQ = { 'ME · DE': ['me', 'de'], 'ME · ME · DE · DE': ['me', 'me', 'de', 'de'], 'ME · DE · ME · ME · DE · DE': ['me', 'de', 'me', 'me', 'de', 'de'] };
const MD_WEEKS = [4, 8, 12, 16, 20];
// [série, opakování, % 1RM] po týdnech; 4. týden = zase 1. (vlna po 3)
const DE_WAVE = { sq: [[12, 2, 40], [10, 2, 45], [8, 2, 50]], dl: [[8, 2, 45], [6, 2, 50], [4, 2, 55]], up: [[9, 3, 40], [9, 3, 45], [9, 3, 50]], team: [[6, 3, 40], [6, 3, 45], [6, 3, 50]] };
const MD_IND = { 2: ['ME spodní + horní', 'DE spodní + horní'], 3: ['ME spodní + horní', 'DE spodní', 'DE horní'], 4: ['ME spodní', 'ME horní', 'DE spodní', 'DE horní'] };
const mdSeq = (md, W) => Array.from({ length: W }, (_, i) => (md.seq || [])[i] || ['me', 'de'][i % 2]);
const mdRot = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const mdEx = (name, method, body, sets, accom) => ({ id: uid(), name, notes: '', videoUrl: '', tempo: '', restSeconds: null, targetRpe: null, body, method, track: METHOD_TRACK[method] || ['kg', 'reps'], ...(accom ? { accom } : {}), sets });
const deSets = ([n, r, pct]) => sx(Array.from({ length: n }, () => ({ reps: String(r), pct: String(pct) })));
const meEx = (rot, k, body) => { const r = mdRot(rot); return mdEx(r.length ? r[k % r.length] : body === 'upper' ? 'Bench Press' : 'Box Squat', 'me', body, METHODS.me.make()); };
function mdSessions(p) {
  const md = p.md, W = p.weeks || 4, ex = md.ex || {}, acc = md.acc || {}, out = [];
  // kostra A–E: hlavní ME/DE do B1, ostatní sloty z vybraných cviků (prázdné se vynechají)
  const opt = (n, m, sets, extra) => (n ? [skelEx(n, m, sets, extra)] : []);
  const a3 = opt(ex.a3, '', sx([1, 2].map(() => ({ reps: '19-25' }))), { targetRir: '3+' });
  const day = (w, wd, name, list) => {
    const blocks = GYM_TEMPLATE(); blocks[0].exercises.push(...a3);
    blocks[1].exercises = [...list, ...opt(ex.plyo, ''), skelEx('CARs 1:1 (kloub hlavního cviku)', 'cars', sx([{ reps: '1' }]))];
    blocks[2].exercises = mdRot(ex.he).map((n) => skelEx(n, 'he'));
    blocks[3].exercises = mdRot(ex.dop).map((n) => skelEx(n, 'rm', sx([1, 2].map(() => ({ reps: '6-12' }))), { targetRir: '1–2' }));
    blocks[4].exercises = opt(ex.e1, 'himas'); out.push({ w, date: addDays(p.start || weekStart(today()), w * 7 + ((num(wd) ?? 1) + 6) % 7), start: md.start || '', name, blocks }); };
  if (md.mode === 'team') {
    let me = 0, de = 0; // % podle pořadí DE týdnů (40 / 45 / 50), dřep a deadlift se střídají; bez horní poloviny
    mdSeq(md, W).forEach((m, w) => {
      if (m === 'me') { day(w, md.wd, 'ME', [meEx(ex.meLow, me++, 'lower')]); return; }
      const sq = de % 2 === 0;
      day(w, md.wd, 'DE', [mdEx(sq ? ex.sq || 'Box Squat' : ex.dl || 'Deadlift', 'de', 'lower', deSets(DE_WAVE.team[de % 3]), sq ? acc.sq : acc.dl)]); de++;
    });
  } else {
    const f = md.freq || 2, wds = md.days || [1, 4, 2, 5];
    for (let w = 0; w < W; w++) {
      const k = w % 3, meL = meEx(ex.meLow, w, 'lower'), meU = meEx(ex.meUp, w, 'upper');
      const deL = [mdEx(ex.sq || 'Box Squat', 'de', 'lower', deSets(DE_WAVE.sq[k]), acc.sq), mdEx(ex.dl || 'Deadlift', 'de', 'lower', deSets(DE_WAVE.dl[k]), acc.dl)];
      const deU = [mdEx(ex.up || 'Bench Press', 'de', 'upper', deSets(DE_WAVE.up[k]), acc.up)];
      const lists = f === 4 ? [[meL], [meU], deL, deU] : f === 3 ? [[meL, meU], deL, deU] : [[meL, meU], [...deL, ...deU]];
      lists.forEach((l, i) => day(w, wds[i], MD_IND[f][i], l));
    }
  }
  return out;
}
const mdMain = (s) => s.blocks[1].exercises.filter((e) => e.method === 'me' || e.method === 'de');
const mdExTxt = (e) => `${e.name} ${e.method === 'me' ? 'ME' : `${e.sets.length}×${e.sets[0].reps} @${e.sets[0].pct} %`}${e.accom ? ' · ' + ACCOM[e.accom] : ''}`;
/* pořadí cviků (rotace po týdnech, C, D): klik přidá, přetažení / šipky mění pořadí, × odebere; ukládá se jako text s čárkami */
function RotPick({ value, onChange, sug = [] }) {
  const list = mdRot(value), [drag, setDrag] = useState(null), [q, setQ] = useState('');
  const set = (l) => onChange(l.join(', '));
  const add = (n) => { n = String(n || '').trim(); if (n && !list.includes(n)) set([...list, n]); setQ(''); };
  const move = (i, j) => { if (i == null || j < 0 || j >= list.length || i === j) return; const l = [...list]; const [x] = l.splice(i, 1); l.splice(j, 0, x); set(l); };
  return html`<div class="rotp">
    ${list.length > 0 && html`<div class="chips">${list.map((n, i) => html`<span class=${cls('chip on rotp-c', drag === i && 'rotp-drag')} draggable="true" onDragStart=${() => setDrag(i)} onDragEnd=${() => setDrag(null)} onDragOver=${(e) => e.preventDefault()} onDrop=${(e) => { e.preventDefault(); move(drag, i); setDrag(null); }}>
      <b>${i + 1}.</b> ${n}
      <button type="button" class="rotp-b" aria-label=${'Posunout dřív: ' + n} disabled=${!i} onClick=${() => move(i, i - 1)}>‹</button><button type="button" class="rotp-b" aria-label=${'Posunout později: ' + n} disabled=${i === list.length - 1} onClick=${() => move(i, i + 1)}>›</button><button type="button" class="rotp-b" aria-label=${'Odebrat ' + n} onClick=${() => set(list.filter((_, k) => k !== i))}>×</button></span>`)}</div>`}
    ${sug.some((n) => !list.includes(n)) && html`<div class="chips">${sug.filter((n) => !list.includes(n)).map((n) => html`<button type="button" class="chip" onClick=${() => add(n)}>+ ${n}</button>`)}</div>`}
    <input class="inp" list="md-ex" value=${q} placeholder="Přidat jiný cvik…" aria-label="Přidat cvik" onInput=${(e) => setQ(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); add(q); } }} onChange=${(e) => add(e.target.value)} />
  </div>`;
}
const ME_LOW_SUG = ['Box Squat', 'Trap Bar Deadlift', 'Deadlift', 'Back Squat', 'Front Squat', 'Rack Pull', 'Deficit Deadlift'];
const ME_UP_SUG = ['Bench Press', 'Floor Press', 'Close Grip Bench Press', 'Overhead Press', 'Weighted Pull-up'];
function MdBlockCard({ p, P }) {
  const md = p.md, W = p.weeks || 4;
  const start = (mode) => { if (!MD_WEEKS.includes(W)) P('weeks')(4); P('md')({ mode, seq: MD_SEQ['ME · DE'].concat(...Array(9).fill(MD_SEQ['ME · DE'])), wd: 2, start: '16:00', freq: 2, days: [1, 4, 2, 5], ex: {}, acc: {} }); };
  if (!md) return html`<${Card} title="Dlouhodobý blok ME / DE" eyebrow="4 týdny, prodloužitelné po 4">
    <p class="muted small">Vybereš cviky, série a % se dopočítají samy podle metody. Tým = celá kategorie 1× týdně, individuál = vybraní hráči 2–4× týdně.</p>
    <div class="row gap-s wrap"><${Btn} icon="users" onClick=${() => start('team')}>Tým · 1× týdně<//><${Btn} icon="dumbbell" onClick=${() => start('ind')}>Individuálně · 2–4× týdně<//></div><//>`;
  const set = (f) => P('md')({ ...md, ...f });
  const seq = mdSeq(md, W), sess = mdSessions(p);
  const names = [...new Set([...KEY_LIFTS, ...Object.values(S.d.gymex || {}).map((x) => x.name).filter(Boolean)])];
  const listIn = (k, label, sug) => html`<${Field} label=${label}><${RotPick} value=${(md.ex || {})[k] || ''} sug=${sug} onChange=${(v) => set({ ex: { ...md.ex, [k]: v } })} /><//>`;
  const exIn = (k, label, ph) => html`<${Field} label=${label}><input class="inp" list="md-ex" value=${(md.ex || {})[k] || ''} placeholder=${ph} onChange=${(e) => set({ ex: { ...md.ex, [k]: e.target.value.trim() } })} /><//>`;
  const accIn = (k) => html`<${Seg} small value=${(md.acc || {})[k] || ''} onChange=${(v) => set({ acc: { ...md.acc, [k]: v } })} options=${Object.entries(ACCOM)} />`;
  const wdSel = (v, on) => html`<${Sel} value=${String(num(v) ?? 1)} onChange=${(x) => on(Number(x))} options=${[1, 2, 3, 4, 5, 6, 0].map((n) => [String(n), DAYS_LONG[(n + 6) % 7]])} />`;
  return html`<${Card} title="Dlouhodobý blok ME / DE" eyebrow=${md.mode === 'team' ? 'Tým · 1× týdně' : `Individuálně · ${md.freq || 2}× týdně`}>
    <datalist id="md-ex">${names.map((n) => html`<option value=${n} />`)}</datalist>
    <div class="row gap-s wrap"><${Seg} small value=${md.mode} onChange=${(v) => set({ mode: v })} options=${[['team', 'Tým'], ['ind', 'Individuálně']]} />
      <${Seg} small value=${String(W)} onChange=${(v) => P('weeks')(Number(v))} options=${MD_WEEKS.map((n) => [String(n), n + ' týdnů'])} /></div>
    ${md.mode === 'team' ? html`
      <div class="chips">${seq.map((m, i) => html`<button type="button" class=${cls('chip', m === 'me' ? 'on' : '')} title="Klik = přepnout ME / DE" onClick=${() => { const s = mdSeq(md, 20); s[i] = m === 'me' ? 'de' : 'me'; set({ seq: s }); }}>T${i + 1} ${m.toUpperCase()}</button>`)}</div>
      <div class="row gap-s wrap"><span class="muted small">Předvolby:</span>${Object.entries(MD_SEQ).map(([k, s]) => html`<button type="button" class="chip" onClick=${() => set({ seq: Array.from({ length: 20 }, (_, i) => s[i % s.length]) })}>${k}</button>`)}</div>
      <div class="form-grid"><${Field} label="Den v týdnu">${wdSel(md.wd, (v) => set({ wd: v }))}<//><${Field} label="Začátek"><${TimeSel} value=${md.start || ''} onChange=${(e) => set({ start: e.target.value })} /><//></div>`
    : html`<div class="row gap-s wrap"><span class="muted small">Kolikrát týdně:</span><${Seg} small value=${String(md.freq || 2)} onChange=${(v) => set({ freq: Number(v) })} options=${[['2', '2×'], ['3', '3×'], ['4', '4×']]} /></div>
      <div class="form-grid">${MD_IND[md.freq || 2].map((n, i) => html`<${Field} label=${n}>${wdSel((md.days || [])[i], (v) => { const d = [...(md.days || [1, 4, 2, 5])]; d[i] = v; set({ days: d }); })}<//>`)}
        <${Field} label="Začátek"><${TimeSel} value=${md.start || ''} onChange=${(e) => set({ start: e.target.value })} /><//></div>`}
    <div class="form-grid">
      ${listIn('meLow', 'ME spodní · pořadí po týdnech', ME_LOW_SUG)}
      ${md.mode === 'ind' && listIn('meUp', 'ME horní · pořadí po týdnech', ME_UP_SUG)}
      <div>${exIn('sq', 'DE dřep', 'Box Squat')}${accIn('sq')}</div>
      <div>${exIn('dl', 'DE deadlift', 'Deadlift')}${accIn('dl')}</div>
      ${md.mode === 'ind' && html`<div>${exIn('up', 'DE horní', 'Bench Press')}${accIn('up')}</div>`}
    </div>
    <p class="eyebrow">Kostra tréninku A–E · A1 CARs, A2 PAILs/RAILs a B2 CARs 1:1 jsou vždy</p>
    <div class="form-grid">
      ${exIn('a3', 'A3 · rotační svaly (1–2× 19–25, 3+ RIR)', 'Pallof press')}
      ${exIn('plyo', 'B1b · plyometrie', 'Box jump')}
      ${listIn('he', 'C · Heavy Effort (2× 4–7, 0 RIR)', [])}
      ${listIn('dop', 'D · doplňkové (1–2× 6–12, 1–2 RIR)', [])}
      ${exIn('e1', 'E · reaktivní síla OIMAs / HIMAs', 'HIMAs – split squat')}
    </div>
    <p class="muted small">${md.mode === 'team' ? 'DE vždy 6×3, střídá dřep / deadlift, % podle pořadí DE týdnů 40 → 45 → 50. ME týden = další cvik z rotace.' : 'DE dřep 12×2 @40 → 10×2 @45 → 8×2 @50, deadlift 8×2 @45 → 6×2 @50 → 4×2 @55, horní 9×3 @40 → 45 → 50; 4. týden znovu od začátku.'} Gumy / řetězy = +25 % odporu nahoře.</p>
    <div class="md-prev">${Array.from({ length: W }, (_, w) => html`<div class="small"><b>T${w + 1}</b> ${sess.filter((s) => s.w === w).map((s) => `${DAYS[((num(new Date(s.date).getDay()) ?? 1) + 6) % 7]} ${s.name}: ${mdMain(s).map(mdExTxt).join(', ')}`).join(' · ')}</div>`)}</div>
    <div class="row end"><${ConfirmBtn} small confirm="Vypnout blok ME / DE?" onConfirm=${() => P('md')(null)}>Vypnout blok<//></div>
  <//>`;
}
function ProgramEditor({ id, onBack }) {
  const p = S.d.programs[id];
  const [day, setDay] = useState(p.days && p.days[0] ? p.days[0].id : null);
  const [confirm, setConfirm] = useState(false);
  const P = (k) => (v) => patch('programs', id, { [k]: v });
  const days = p.days || [];
  const d = days.find((x) => x.id === day) || days[0];
  const setDays = (n) => P('days')(n);
  const updDay = (did, f) => setDays(days.map((x) => (x.id === did ? { ...x, ...f } : x)));
  const prog = Array.from({ length: p.weeks || 1 }, (_, i) => (p.progression || [])[i] || { week: i + 1, pct: 0, note: '' });
  const players = (p.playerIds || []).length ? p.playerIds.map((pid) => ({ ...(S.d.players[pid] || {}), id: pid })) : playersList(p.cat);
  const deployed = sessionsList().filter((s) => s.programId === id);
  const plan = () => {
    if (p.md) return mdSessions(p).map((s) => ({ w: s.w, dd: s, date: s.date }));
    const out = [];
    for (let w = 0; w < (p.weeks || 1); w++) for (const dd of days) {
      const date = addDays(p.start || weekStart(today()), w * 7 + ((num(dd.weekday) ?? 1) - 1 + 7) % 7);
      out.push({ w, dd, date });
    }
    return out;
  };
  const deploy = () => {
    let n = 0;
    for (const { w, dd, date } of plan()) {
      const delta = p.md ? 0 : num(prog[w] && prog[w].pct) || 0;
      const blocks = clone(dd.blocks || []).map((b) => ({ ...b, id: uid(), exercises: (b.exercises || []).map((e) => ({ ...e, id: uid(), sets: (e.sets || []).map((x) => ({ ...x, id: uid(), pct: num(x.pct) ? String(round(num(x.pct) + delta, 1)) : x.pct })) })) }));
      quiet(() => put('sessions', uid(), { type: 'gym', cat: p.cat, date, start: dd.start || '', duration: 60, title: `${p.title || 'Program'} · T${w + 1} · ${dd.name}`, focus: [p.goal, prog[w] && prog[w].note].filter(Boolean).join(' · '), status: 'planned', published: true, playerIds: p.playerIds || [], blocks, gymId: p.gymId || null, location: p.gymId && S.d.gyms[p.gymId] ? S.d.gyms[p.gymId].name : '', programId: id, programWeek: w + 1, createdBy: S.me.id, createdAt: Date.now() }));
      n++;
    }
    setConfirm(false);
    logEvent({ topic: 'sc', cat: p.cat, title: `Program nasazen do kalendáře · ${p.title || 'Program'}`, text: `${n} jednotek od ${fmtShort(p.start)}`, link: 'kondice-programy' });
    toast(`Nasazeno ${n} jednotek do kalendáře a zveřejněno hráčům`);
  };
  const undeploy = () => { const fut = deployed.filter((s) => s.status !== 'done' && (!s.date || s.date >= today())); quiet(() => fut.forEach((s) => del('sessions', s.id))); logEvent({ topic: 'sc', cat: p.cat, title: `Program odebrán z kalendáře · ${p.title || 'Program'}`, text: `${fut.length} budoucích jednotek` }); toast(`Odebráno ${fut.length} budoucích jednotek`); };
  const preview = players.slice(0, 12);
  return html`<div class="stack">
    <div class="crumbs"><button type="button" class="link" onClick=${onBack}><${Icon} n="chevL" size=${14} /> Programy</button></div>
    <${Card}>
      <${TF} cls="sess-title" value=${p.title} placeholder="Název programu (např. Síla · prosinec)" onCommit=${P('title')} />
      <div class="form-grid">
        <${Field} label="Kategorie"><${CatSelect} value=${p.cat} onChange=${P('cat')} /><//>
        ${!p.md && html`<${Field} label="Počet týdnů"><${TF} value=${p.weeks} inputMode="numeric" onCommit=${(v) => P('weeks')(clamp(num(v) || 1, 1, 20))} /><//>`}
        <${Field} label="Začátek (pondělí)"><input type="date" class="inp" value=${p.start} onChange=${(e) => P('start')(weekStart(e.target.value))} /><//>
        <${Field} label="Gym"><${GymSelect} value=${p.gymId} onChange=${(v) => P('gymId')(v || null)} /><//>
      </div>
      <${Field} label="Cíl programu" wide><${TF} value=${p.goal} placeholder="Např. Rozvoj absolutní síly spodní poloviny, technika kyčelního vzoru" onCommit=${P('goal')} /><//>
      <${Field} label="Pro koho" wide><${PlayerPicker} cat=${p.cat} value=${p.playerIds || []} onChange=${P('playerIds')} /><//>
      <${Field} label="Trenéři (najdou to v Můj trénink)" wide><${CoachPick} cat=${p.cat} value=${p.playerIds || []} onChange=${P('playerIds')} /><//>
    <//>
    <${MdBlockCard} p=${p} P=${P} />
    ${!p.md && html`<${Card} title="Týdenní progrese" eyebrow="Změna % 1RM oproti šabloně">
      <div class="progrow">${prog.map((x, i) => html`<div class="progcell"><span class="kl">Týden ${i + 1}</span>
        <input class="inp" inputMode="decimal" value=${x.pct} aria-label=${`Týden ${i + 1} změna %`} onChange=${(e) => { const n = clone(prog); n[i] = { ...n[i], pct: num(e.target.value) || 0 }; P('progression')(n); }} />
        <input class="inp" value=${x.note || ''} placeholder="Poznámka" aria-label=${`Týden ${i + 1} poznámka`} onChange=${(e) => { const n = clone(prog); n[i] = { ...n[i], note: e.target.value }; P('progression')(n); }} /></div>`)}</div>
      <p class="muted small">Např. 0 / +2,5 / +5 / −10 (odlehčení). U sérií s % 1RM se hodnota přičte; série s pevnými kg zůstávají.</p>
    <//>`}
    ${!p.md && html`<div class="chips">${days.map((x) => html`<button type="button" class=${cls('chip chip-lg', d && d.id === x.id && 'on')} onClick=${() => setDay(x.id)}>${DAYS[((num(x.weekday) ?? 1) + 6) % 7]} · ${x.name || 'Den'}</button>`)}
      <button type="button" class="chip chip-lg" onClick=${() => { const nd = { id: uid(), name: 'Nový den', weekday: 5, start: '16:00', blocks: GYM_TEMPLATE() }; setDays([...days, nd]); setDay(nd.id); }}>+ Den</button></div>
    ${d && html`<${Card}>
      <div class="form-grid">
        <${Field} label="Název dne"><${TF} value=${d.name} onCommit=${(v) => updDay(d.id, { name: v })} /><//>
        <${Field} label="Den v týdnu"><${Sel} value=${String(num(d.weekday) ?? 1)} onChange=${(v) => updDay(d.id, { weekday: Number(v) })} options=${[1, 2, 3, 4, 5, 6, 0].map((n) => [String(n), DAYS_LONG[(n + 6) % 7]])} /><//>
        <${Field} label="Začátek"><${TimeSel} value=${d.start || ''} onChange=${(e) => updDay(d.id, { start: e.target.value })} /><//>
      </div>
      <${BlocksEditor} blocks=${d.blocks || []} gym=${p.gymId && S.d.gyms[p.gymId]} players=${preview} onChange=${(b) => updDay(d.id, { blocks: b })} />
      <div class="row end"><${ConfirmBtn} small confirm="Smazat den?" onConfirm=${() => { setDays(days.filter((x) => x.id !== d.id)); setDay(null); }}>Smazat den<//></div>
    <//>`}`}
    <div class="deploy">
      <div><b>Nasazení do kalendáře</b><div class="muted small">${plan().length} jednotek · ${fmtDate(p.start)} – ${fmtDate(addDays(p.start, (p.weeks || 1) * 7 - 1))} · zveřejní se hráčům</div>
        ${deployed.length > 0 && html`<div class="small">Už nasazeno: ${deployed.length} jednotek</div>`}</div>
      <div class="row gap-s wrap">
        ${deployed.length > 0 && html`<${ConfirmBtn} confirm="Odebrat budoucí jednotky?" icon="x" onConfirm=${undeploy}>Odebrat z kalendáře<//>`}
        ${confirm ? html`<${Btn} kind="primary" icon="check" onClick=${deploy}>Potvrdit nasazení ${plan().length} jednotek<//>` : html`<${Btn} kind="primary" icon="cal" disabled=${!days.length && !p.md} onClick=${() => setConfirm(true)}>Nasadit do kalendáře<//>`}
      </div>
    </div>
    <${DeployedList} id=${id} />
    <div class="row end"><${ConfirmBtn} confirm="Smazat program?" onConfirm=${() => { del('programs', id); onBack(); }}>Smazat program<//></div>
  </div>`;
}
