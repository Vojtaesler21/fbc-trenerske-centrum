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
    ${cur === 'dnes' && html`<div class="stack"><${AttentionCard} /><${ReadinessBoard} ps=${playersInScope()} /><${TeamHeat} ps=${playersInScope()} /><${WeightAlerts} /></div>`}
    ${cur === 'zatez' && html`<${LoadTable} ps=${playersInScope()} />`}
    ${cur === 'obsah' && html`<div class="stack"><${ContentCard} /><${FocusCard} /></div>`}
    ${cur === 'zraneni' && html`<${PhysioCases} embedded /><${InjurySeason} />`}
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


/* dlouhý program (třeba 200 jednotek) ukáže v seznamu jen první (podle pořadí seznamu); zbytek je v kalendáři */
const onePerProgram = (list) => { const seen = new Set(); return list.filter((s) => !s.programId || (!seen.has(s.programId) && seen.add(s.programId))); };
function ScSessions() {
  const [when, setWhen] = useState('up');
  const all = scSessions().filter((s) => (when === 'up' ? !s.date || s.date >= today() : s.date && s.date < today()))
    .sort((a, b) => (when === 'up' ? 1 : -1) * ((a.date || '9') + (a.start || '')).localeCompare((b.date || '9') + (b.start || '')));
  const list = onePerProgram(all), hid = all.length - list.length;
  return html`<div class="stack">
    <div class="row between wrap gap-s"><${Seg} value=${when} onChange=${setWhen} options=${[['up', 'Nadcházející'], ['past', 'Proběhlé']]} /><${NewSessionMenu} /></div>
    <div class="slist">${list.map((s) => { const c = compliance(s); const ex = (s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0); return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <span class="srow-d"><b>${s.date ? relDay(s.date) : 'Bez data'}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small />
      <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).short} · ${(s.playerIds || []).length ? (s.playerIds.length === 1 ? 'individuál · ' + playerName(s.playerIds[0]) : s.playerIds.length + ' hráčů') : 'celá kategorie'}${ex ? ' · ' + ex + ' cviků' : ''}</span></span>
      ${s.published && html`<${Icon} n="eye" size=${15} cls="muted" />`}${c && html`<${Pill} tone=${c.done === c.total ? 'ok' : c.done ? 'warn' : 'mute'}>${c.done}/${c.total}<//>`}</button>`; })}
      ${!list.length && html`<${Empty} icon="dumbbell" title=${when === 'up' ? 'Nic naplánovaného' : 'Zatím žádné proběhlé jednotky'} />`}${hid > 0 && html`<p class="muted small">+ ${hid} dalších jednotek z programů je v kalendáři</p>`}</div>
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
      days: [{ id: uid(), name: 'Den A · spodní polovina', weekday: 1, start: '', blocks: GYM_TEMPLATE() }, { id: uid(), name: 'Den B · horní polovina', weekday: 3, start: '', blocks: GYM_TEMPLATE() }],
      progression: [0, 2.5, 5, -10].map((d, i) => ({ week: i + 1, pct: d, note: i === 3 ? 'Odlehčení' : '' })), createdBy: S.me.id, createdAt: Date.now() });
    setOpen(id);
  };
  if (open && S.d.programs[open]) return html`<${ProgramEditor} id=${open} onBack=${() => setOpen(null)} />`;
  return html`<div class="stack">
    <div class="alert alert-info"><${Icon} n="layers" /><div><b>Program</b> = několik týdnů dopředu: dny, cviky, progrese % 1RM. Jedním klikem do kalendáře, hráč vidí svou váhu.</div></div>
    <div class="row end gap-s"><${PresetBtn} onCreated=${setOpen} /><${Btn} kind="primary" icon="plus" onClick=${create}>Nový program<//></div>
    <div class="progs">${list.map((p) => { const deployed = sessionsList().filter((s) => s.programId === p.id); return html`<button type="button" class="prog" onClick=${() => setOpen(p.id)}>
      <span class="eyebrow">${catById(p.cat).name} · ${p.weeks} týdnů × ${(p.days || []).length} dny</span><b>${p.title || 'Nový program'}</b>
      <span class="muted small">${p.goal || 'Doplň cíl programu'}</span>
      <span class="prog-w">${Array.from({ length: p.weeks || 0 }, (_, i) => { const pr = (p.progression || [])[i] || {}; return html`<i class=${cls(num(pr.pct) < 0 && 'deload')} title=${`Týden ${i + 1}: ${num(pr.pct) > 0 ? '+' : ''}${pr.pct || 0} %`} style=${`height:${clamp(50 + (num(pr.pct) || 0) * 4, 15, 100)}%`}></i>`; })}</span>
      <span class="small">${deployed.length ? html`<${Pill} tone="ok">V kalendáři · ${deployed.length} jednotek<//>` : html`<${Pill}>Zatím nenasazeno<//>`}</span>
    </button>`; })}</div>
    ${!list.length && html`<${Empty} icon="layers" title="Zatím žádný program">Vytvoř první mezocyklus pro dorost.<//>`}
  </div>`;
}
/* ---------- dlouhodobý blok ME / DE: tým 1× týdně (střídání po týdnech), individuál 2–4× týdně ---------- */
const MD_SEQ = { 'ME · DE': ['me', 'de'], 'ME · ME · DE · DE': ['me', 'me', 'de', 'de'], 'ME · DE · ME · ME · DE · DE': ['me', 'de', 'me', 'me', 'de', 'de'] };
const MD_WEEKS = [4, 8, 12, 16, 20];
// [série, opakování, % 1RM] po týdnech; 4. týden = zase 1. (vlna po 3)
const DE_WAVE = { sq: [[12, 2, 40], [10, 2, 45], [8, 2, 50]], dl: [[8, 2, 45], [6, 2, 50], [4, 2, 55]], up: [[9, 3, 40], [9, 3, 45], [9, 3, 50]], team: [[6, 3, 40], [6, 3, 45], [6, 3, 50]] };
const mdSeq = (md, W) => { const q = md.seq && md.seq.length ? md.seq : ['me', 'de']; return Array.from({ length: W }, (_, i) => q[i % q.length]); };
const mdRot = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const mdEx = (name, method, body, sets, accom) => ({ id: uid(), name, notes: '', videoUrl: '', tempo: '', restSeconds: null, targetRpe: null, body, method, track: METHOD_TRACK[method] || ['kg', 'reps'], ...(accom ? { accom } : {}), sets });
const deSets = ([n, r, pct]) => sx(Array.from({ length: n }, () => ({ reps: String(r), pct: String(pct) })));
const meEx = (rot, k, body) => { const r = mdRot(rot); return mdEx(r.length ? r[k % r.length] : body === 'upper' ? 'Bench Press' : 'Box Squat', 'me', body, METHODS.me.make()); };
/* nastavení cviků: zvlášť pro každý typ tréninku (ml, mu, dl, du, ru, rl, gpp, car) + změny jen pro konkrétní týden */
const MD_LEG = { ml: 'meLow', mu: 'meUp', ru: 'recU', rl: 'recL', gpp: 'gpp', car: 'car' }; // starší uložení (jedno nastavení pro vše)
function mdCfg(md, ck, w) {
  const e = md.ex || {}, a = md.acc || {};
  return { ...e, accSq: a.sq, accDl: a.dl, accUp: a.up, main: e[MD_LEG[ck]], ...((md.exBy || {})[ck] || {}), ...(((md.wk || {})[ck] || {})[w] || {}) };
}
function mdSessions(p) {
  const md = p.md, W = p.weeks || 4, out = [];
  // kostra A–E: hlavní ME/DE do B1, ostatní sloty z vybraných cviků (prázdné se vynechají)
  const opt = (n, m, sets, extra) => (n ? [skelEx(n, m, sets, extra)] : []);
  const day = (w, wd, name, ck, list, light) => {
    const c = mdCfg(md, ck, w), blocks = GYM_TEMPLATE();
    if (c.a1) blocks[0].exercises[0].name = c.a1; if (c.a2) blocks[0].exercises[1].name = c.a2;
    blocks[0].exercises.push(...opt(c.a3, '', sx([1, 2].map(() => ({ reps: '19-25' }))), { targetRir: '3+' }));
    if (light === 'sec') { blocks.length = 1; list.forEach((x, i) => blocks.push({ id: uid(), title: 'BCDEFG'[i] + ' · ' + x.t, notes: '', exercises: x.ex })); }
    else if (light) { blocks.length = 2; blocks[1] = { ...blocks[1], title: 'B · ' + name, notes: '', exercises: list }; } else {
      blocks[1].exercises = [...list, ...opt(c.plyo, ''), skelEx('CARs 1:1 (kloub hlavního cviku)', 'cars', sx([{ reps: '1' }]))];
      blocks[2].exercises = mdRot(c.he).map((n) => skelEx(n, 'he'));
      blocks[3].exercises = mdRot(c.dop).map((n) => skelEx(n, 'rm', sx([1, 2].map(() => ({ reps: '6-12' }))), { targetRir: '1–2' }));
      blocks[4].exercises = opt(c.e1, 'himas');
    }
    out.push({ w, date: addDays(p.start || weekStart(today()), w * 7 + ((num(wd) ?? 1) + 6) % 7), start: md.start || '', name, blocks });
  };
  const mainOf = (ck, w) => {
    const c = mdCfg(md, ck, w), k = w % 3;
    if (ck === 'ml' || ck === 'mu') return [meEx(c.main, w, ck === 'ml' ? 'lower' : 'upper')];
    if (ck === 'dl') return [mdEx(c.sq || 'Box Squat', 'de', 'lower', deSets(DE_WAVE.sq[k]), c.accSq), mdEx(c.dl || 'Deadlift', 'de', 'lower', deSets(DE_WAVE.dl[k]), c.accDl)];
    if (ck === 'du') return [mdEx(c.up || 'Bench Press', 'de', 'upper', deSets(DE_WAVE.up[k]), c.accUp)];
    return mdRot(c.main).map((n) => (ck === 'car' ? skelEx(n, '', sx([{ label: '20 min', seconds: '1200' }]), { track: ['sec'] }) : skelEx(n, 'gpp')));
  };
  if (md.mode === 'team') {
    let me = 0, de = 0; // % podle pořadí DE týdnů (40 / 45 / 50), dřep a deadlift se střídají; bez horní poloviny
    mdSeq(md, W).forEach((m, w) => {
      if (m === 'me') { day(w, md.wd, 'ME', 'ml', [meEx(mdCfg(md, 'ml', w).main, me++, 'lower')]); return; }
      const c = mdCfg(md, 'dl', w), sq = de % 2 === 0;
      day(w, md.wd, 'DE', 'dl', [mdEx(sq ? c.sq || 'Box Squat' : c.dl || 'Deadlift', 'de', 'lower', deSets(DE_WAVE.team[de % 3]), sq ? c.accSq : c.accDl)]); de++;
    });
  } else {
    const slots = mdSlots(md);
    const SK = mdSecKinds(md);
    for (let w = 0; w < W; w++) slots.forEach((sl) => {
      const sk = SK[sl.k];
      if (sk) { const c = mdCfg(md, sl.k, w); day(w, sl.wd, sk.label, sl.k, sk.parts.map((x) => ({ t: MD_SEC[x].t, ex: mdRot(c['sec_' + x]).map((n) => secEx(x, n)) })), 'sec'); return; }
      const parts = MD_PARTS[sl.k]; if (!parts) return;
      day(w, sl.wd, MD_KIND[sl.k], parts[0], parts.flatMap((ck) => mainOf(ck, w)), MD_LIGHT.includes(sl.k));
    });
  }
  return out;
}
const mdMain = (s) => (s.blocks.length === 5 && s.blocks[4].title.startsWith('E · Reak') ? s.blocks[1].exercises.filter((e) => e.method === 'me' || e.method === 'de') : s.blocks.slice(1).flatMap((b) => b.exercises));
const mdExTxt = (e) => `${e.name} ${e.method === 'me' ? 'ME' : e.method === 'de' ? `${e.sets.length}×${e.sets[0].reps} @${e.sets[0].pct} %` : ''}${e.accom ? ' · ' + ACCOM[e.accom] : ''}`;
/* výběr cviku přes vyhledávač knihovny (i vytvoření nového) */
function ExSlot({ value, ph, onChange }) {
  const [open, setOpen] = useState(false);
  return html`<span class="exslot"><button type="button" class=${cls('chip', value && 'on')} onClick=${() => setOpen(true)}><${Icon} n="search" size=${13} /> ${value || ph || 'Vybrat cvik'}</button>${value && html`<button type="button" class="rotp-b" aria-label=${'Odebrat ' + value} onClick=${() => onChange('')}>×</button>`}
    ${open && html`<${ExPickSheet} onClose=${() => setOpen(false)} onPick=${(e) => { onChange(e.name); setOpen(false); }} />`}</span>`;
}
/* pořadí cviků (rotace po týdnech, C, D): + přidá z vyhledávače, přetažení / šipky mění pořadí, × odebere; ukládá se jako text s čárkami */
function RotPick({ value, onChange }) {
  const list = mdRot(value), [drag, setDrag] = useState(null), [open, setOpen] = useState(false);
  const set = (l) => onChange(l.join(', '));
  const move = (i, j) => { if (i == null || j < 0 || j >= list.length || i === j) return; const l = [...list]; const [x] = l.splice(i, 1); l.splice(j, 0, x); set(l); };
  return html`<div class="chips">${list.map((n, i) => html`<span class=${cls('chip on rotp-c', drag === i && 'rotp-drag')} draggable="true" onDragStart=${() => setDrag(i)} onDragEnd=${() => setDrag(null)} onDragOver=${(e) => e.preventDefault()} onDrop=${(e) => { e.preventDefault(); move(drag, i); setDrag(null); }}>
      <b>${i + 1}.</b> ${n}<button type="button" class="rotp-b" aria-label=${'Posunout dřív: ' + n} disabled=${!i} onClick=${() => move(i, i - 1)}>‹</button><button type="button" class="rotp-b" aria-label=${'Posunout později: ' + n} disabled=${i === list.length - 1} onClick=${() => move(i, i + 1)}>›</button><button type="button" class="rotp-b" aria-label=${'Odebrat ' + n} onClick=${() => set(list.filter((_, k) => k !== i))}>×</button></span>`)}
    <button type="button" class="chip" onClick=${() => setOpen(true)}><${Icon} n="plus" size=${13} /> Přidat</button>
    ${open && html`<${ExPickSheet} onClose=${() => setOpen(false)} onPick=${(e) => { if (!list.includes(e.name)) set([...list, e.name]); setOpen(false); }} />`}</div>`;
}
// individuál: 1–7 tréninků týdně, každý s typem a dnem; výchozí ME spodní po, ME horní st, DE spodní pá, DE horní so
const MD_KIND = { ml: 'ME spodní', mu: 'ME horní', dl: 'DE spodní', du: 'DE horní', m: 'ME spodní + horní', d: 'DE spodní + horní', ru: 'Upper body recovery', rl: 'Lower body recovery', gpp: 'GPP', car: 'Cardio' };
const MD_PARTS = { ml: ['ml'], mu: ['mu'], dl: ['dl'], du: ['du'], m: ['ml', 'mu'], d: ['dl', 'du'], ru: ['ru'], rl: ['rl'], gpp: ['gpp'], car: ['car'] };
const MD_LIGHT = ['ru', 'rl', 'gpp', 'car'];
// sekce tréninku: název bloku + metoda, podle které se doplní série
const MD_SEC = { main: { t: 'Hlavní', m: 'he' }, jf: { t: 'Joint function', m: '' }, rs: { t: 'Reactive strength', m: '' }, hyp: { t: 'Hypertrofie', m: 'rm' }, gpp: { t: 'GPP', m: 'gpp' }, car: { t: 'Cardio', m: '' }, rec: { t: 'Recovery', m: 'gpp' } };
const MD_SECK = { ub: { label: 'Upper body', parts: ['main'] }, lb: { label: 'Lower body', parts: ['main'] },
  ujr: { label: 'Upper JF + Reactive', parts: ['jf', 'rs'] }, ljr: { label: 'Lower JF + Reactive', parts: ['jf', 'rs'] },
  ujrh: { label: 'Upper JF + Reactive + Hypertrofie', parts: ['jf', 'rs', 'hyp'] }, ljrh: { label: 'Lower JF + Reactive + Hypertrofie', parts: ['jf', 'rs', 'hyp'] } };
const mdSecKinds = (md) => ({ ...MD_SECK, ...(md.custom || {}) }); // shortcut: vlastní typy jsou jen v tomto programu, sdílené mezi programy až když bude potřeba
const mdKindLabels = (md) => ({ ...MD_KIND, ...Object.fromEntries(Object.entries(mdSecKinds(md)).map(([k, v]) => [k, v.label])) });
const secEx = (sec, n) => (sec === 'car' ? skelEx(n, '', sx([{ label: '20 min', seconds: '1200' }]), { track: ['sec'] }) : skelEx(n, MD_SEC[sec].m));
const wdOrd = (d) => ((num(d) ?? 1) + 6) % 7; // po = 0 … ne = 6
const mdSlots = (md) => (md.slots && md.slots.length ? md.slots : [{ k: 'ml', wd: 1 }, { k: 'mu', wd: 3 }, { k: 'dl', wd: 5 }, { k: 'du', wd: 6 }]);
const ACC_OPT = [['', 'Bez gum'], ['band', 'Gumy +25 %'], ['chain', 'Řetězy +25 %'], ['both', 'Gumy + řetězy']];
const CK_LABEL = { ml: 'ME spodní', mu: 'ME horní', dl: 'DE spodní', du: 'DE horní', ru: 'Upper recovery', rl: 'Lower recovery', gpp: 'GPP', car: 'Cardio' };
function MdBlockCard({ p, P }) {
  const md = p.md, W = p.weeks || 4;
  const [drag, setDrag] = useState(null);
  const [nk, setNk] = useState(null); // nový vlastní typ { label, parts }
  const [tab, setTab] = useState('ml');
  const [wk, setWk] = useState(null); // null = všechny týdny, jinak index týdne (změna jen pro ten týden)
  const start = (mode) => { if (W % 4) P('weeks')(4); P('md')({ mode, seq: MD_SEQ['ME · DE'], wd: 2, start: '', exBy: {}, wk: {} }); };
  if (!md) return html`<${Card} title="Blok ME / DE">
    <div class="row gap-s wrap"><${Btn} icon="users" onClick=${() => start('team')}>Tým · 1× týdně<//><${Btn} icon="dumbbell" onClick=${() => start('ind')}>Individuálně · 1–7× týdně<//></div><//>`;
  const set = (f) => P('md')({ ...md, ...f });
  const slots = mdSlots(md).slice().sort((a, b) => wdOrd(a.wd) - wdOrd(b.wd));
  const setSlots = (l) => set({ slots: l.slice().sort((a, b) => wdOrd(a.wd) - wdOrd(b.wd)) });
  const upd = (i, x) => setSlots(slots.map((sl, j) => (j === i ? { ...sl, ...x } : sl)));
  const swap = (i, j) => { if (i == null || i === j) return; setSlots(slots.map((sl, k) => (k === i ? { ...sl, k: slots[j].k } : k === j ? { ...sl, k: slots[i].k } : sl))); };
  const team = md.mode === 'team';
  const SK = mdSecKinds(md), KL = mdKindLabels(md);
  const cks = team ? ['ml', 'dl'] : [...new Set(slots.flatMap((sl) => MD_PARTS[sl.k] || (SK[sl.k] ? [sl.k] : [])))];
  const ck = cks.includes(tab) ? tab : cks[0], w = wk != null && wk < W ? wk : null;
  const c = mdCfg(md, ck, w ?? -1), wkOv = ((md.wk || {})[ck] || {});
  const setK = (k) => (v) => (w == null ? set({ exBy: { ...md.exBy, [ck]: { ...((md.exBy || {})[ck] || {}), [k]: v } } })
    : set({ wk: { ...md.wk, [ck]: { ...wkOv, [w]: { ...(wkOv[w] || {}), [k]: v } } } }));
  const one = (k, label, ph, acc) => html`<div class="mdx-r"><span class="mdx-l">${label}</span><${ExSlot} value=${c[k] || ''} ph=${ph} onChange=${setK(k)} />${acc && html`<${Sel} value=${c[acc] || ''} onChange=${setK(acc)} options=${ACC_OPT} />`}</div>`;
  // v konkrétním týdnu je ME / hlavní jen jeden cvik (ten, který na týden vychází z pořadí)
  const many = (k, label) => (w != null && k === 'main' && (ck === 'ml' || ck === 'mu') ? html`<div class="mdx-r"><span class="mdx-l">${label}</span><${ExSlot} value=${(mdRot(c[k]))[(team ? mdSeq(md, w + 1).filter((x) => x === 'me').length - 1 : w) % Math.max(1, mdRot(c[k]).length)] || ''} ph="Vybrat cvik" onChange=${setK(k)} /></div>`
    : html`<div class="mdx-r"><span class="mdx-l">${label}</span><${RotPick} value=${c[k] || ''} onChange=${setK(k)} /></div>`);
  const wdSel = (v, on) => html`<${Sel} value=${String(num(v) ?? 1)} onChange=${(x) => on(Number(x))} options=${[1, 2, 3, 4, 5, 6, 0].map((n) => [String(n), DAYS_LONG[(n + 6) % 7]])} />`;
  const weeks = [...new Set([...MD_WEEKS, W])].sort((x, y) => x - y), seq = mdSeq(md, W), sess = mdSessions(p);
  const light = MD_LIGHT.includes(ck), sk = SK[ck];
  return html`<${Card} title="Blok ME / DE">
    <div class="row gap-s wrap"><${Seg} small value=${md.mode} onChange=${(v) => set({ mode: v })} options=${[['team', 'Tým'], ['ind', 'Individuálně']]} />
      <${Seg} small value=${String(W)} onChange=${(v) => P('weeks')(Number(v))} options=${weeks.map((n) => [String(n), n + ' t.'])} /><${Btn} small icon="plus" onClick=${() => P('weeks')(W + 4)}>4 týdny<//></div>
    ${team ? html`
      <div class="chips">${seq.map((m, i) => html`<button type="button" class=${cls('chip', m === 'me' && 'on')} onClick=${() => { const q = mdSeq(md, Math.max(W, 20)); q[i] = m === 'me' ? 'de' : 'me'; set({ seq: q }); }}>T${i + 1} ${m.toUpperCase()}</button>`)}</div>
      <div class="chips">${Object.entries(MD_SEQ).map(([k, q]) => html`<button type="button" class="chip chip-s" onClick=${() => set({ seq: q })}>${k}</button>`)}</div>
      <div class="row gap-s wrap">${wdSel(md.wd, (v) => set({ wd: v }))}<${TimeSel} value=${md.start || ''} onChange=${(e) => set({ start: e.target.value })} /></div>`
    : html`<div class="mdx">${slots.map((sl, i) => html`<div class=${cls('mdx-r mdx-slot', drag === i && 'rotp-drag')} draggable="true" onDragStart=${() => setDrag(i)} onDragEnd=${() => setDrag(null)} onDragOver=${(e) => e.preventDefault()} onDrop=${(e) => { e.preventDefault(); swap(drag, i); setDrag(null); }}><span class="mdx-grip" aria-hidden="true">⋮⋮</span><b class="mdx-n">${i + 1}.</b><${Sel} value=${sl.k} onChange=${(v) => upd(i, { k: v })} options=${Object.entries(KL)} />${wdSel(sl.wd, (v) => upd(i, { wd: v }))}${slots.length > 1 && html`<button type="button" class="rotp-b" aria-label=${'Odebrat trénink ' + (i + 1)} onClick=${() => setSlots(slots.filter((_, j) => j !== i))}>×</button>`}</div>`)}</div>
      <div class="row gap-s wrap">${slots.length < 7 && html`<${Btn} small icon="plus" onClick=${() => setSlots([...slots, { k: 'gpp', wd: [1, 2, 3, 4, 5, 6, 0].find((d) => !slots.some((sl) => sl.wd === d)) ?? 2 }])}>Trénink<//>`}<span class="muted small">${slots.length}× týdně</span><${TimeSel} value=${md.start || ''} onChange=${(e) => set({ start: e.target.value })} /></div>`}
    ${!team && (nk ? html`<div class="mdx-new">
        <input class="inp" value=${nk.label} placeholder="Název, např. Upper JF + Hypertrofie" aria-label="Název typu tréninku" onInput=${(e) => setNk({ ...nk, label: e.target.value })} />
        <div class="ppick">${Object.entries(MD_SEC).map(([k, x]) => html`<button type="button" aria-pressed=${nk.parts.includes(k)} class=${cls('chip', nk.parts.includes(k) && 'on')} onClick=${() => setNk({ ...nk, parts: nk.parts.includes(k) ? nk.parts.filter((y) => y !== k) : [...nk.parts, k] })}>${x.t}</button>`)}</div>
        <div class="row gap-s"><${Btn} small kind="primary" icon="check" disabled=${!nk.label.trim() || !nk.parts.length} onClick=${() => { const id = 'c' + uid().slice(0, 6); set({ custom: { ...md.custom, [id]: { label: nk.label.trim(), parts: nk.parts } }, slots: slots.length < 7 ? [...slots, { k: id, wd: [1, 2, 3, 4, 5, 6, 0].find((d) => !slots.some((sl) => sl.wd === d)) ?? 2 }] : slots }); setNk(null); setTab(id); }}>Vytvořit typ<//><${Btn} small onClick=${() => setNk(null)}>Zrušit<//></div></div>`
      : html`<button type="button" class="link small" onClick=${() => setNk({ label: '', parts: ['jf', 'rs'] })}>+ Vlastní typ tréninku</button>`)}
    <div class="mdx-tabs"><${Seg} value=${ck} onChange=${setTab} options=${cks.map((k) => [k, team ? (k === 'ml' ? 'ME' : 'DE') : CK_LABEL[k] || KL[k]])} /></div>
    <div class="chips mdx-wk"><button type="button" class=${cls('chip', w == null && 'on')} onClick=${() => setWk(null)}>Všechny týdny</button>${Array.from({ length: W }, (_, i) => html`<button type="button" class=${cls('chip chip-s', w === i && 'on', wkOv[i] && Object.keys(wkOv[i]).length && 'mdx-ov')} title=${wkOv[i] ? 'Tento týden má vlastní změny' : ''} onClick=${() => setWk(i)}>T${i + 1}</button>`)}</div>
    ${w != null && html`<div class="row gap-s wrap"><span class="muted small">Měníš jen týden T${w + 1} · ostatní týdny zůstanou</span>${wkOv[w] && html`<${Btn} small icon="x" onClick=${() => { const n = { ...wkOv }; delete n[w]; set({ wk: { ...md.wk, [ck]: n } }); }}>Zrušit změny T${w + 1}<//>`}</div>`}
    <div class="mdx">
      <b class="mdx-h">A · Příprava</b>
      ${one('a1', 'A1', 'Fullbody CARs')}${one('a2', 'A2', 'PAILs / RAILs')}${one('a3', 'A3', 'Rotační svaly')}
      ${sk && sk.parts.map((x, i) => html`<b class="mdx-h">${'BCDEFG'[i]} · ${MD_SEC[x].t}</b>${many('sec_' + x, MD_SEC[x].t)}`)}
      ${!sk && html`<b class="mdx-h">B · Hlavní</b>`}
      ${(ck === 'ml' || ck === 'mu' || light) && many('main', light ? CK_LABEL[ck] : 'ME cvik')}
      ${ck === 'dl' && html`${one('sq', 'DE dřep', 'Box Squat', 'accSq')}${one('dl', 'DE deadlift', 'Deadlift', 'accDl')}`}
      ${ck === 'du' && one('up', 'DE horní', 'Bench Press', 'accUp')}
      ${!light && !sk && html`${one('plyo', 'B1b', 'Plyometrie')}
        <b class="mdx-h">C · Heavy Effort · D · Doplňkové · E · Reaktivní</b>
        ${many('he', 'C')}${many('dop', 'D')}${one('e1', 'E', 'OIMAs / HIMAs')}`}
    </div>
    <details class="md-prev"><summary>Náhled ${W} týdnů</summary>${Array.from({ length: W }, (_, i) => html`<div class="small"><b>T${i + 1}</b> ${sess.filter((x) => x.w === i).map((x) => `${DAYS[wdIdx(x.date)]} ${x.name}: ${mdMain(x).map(mdExTxt).join(', ')}`).join(' · ')}</div>`)}</details>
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
        ${!p.md && html`<${Field} label="Počet týdnů"><${TF} value=${p.weeks} inputMode="numeric" onCommit=${(v) => P('weeks')(clamp(num(v) || 1, 1, 52))} /><//>`}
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
      <p class="muted small">Např. +2,5 / +5 / −10. Přičte se k sériím v % 1RM, pevná kg zůstanou.</p>
    <//>`}
    ${!p.md && html`<div class="chips">${days.map((x) => html`<button type="button" class=${cls('chip chip-lg', d && d.id === x.id && 'on')} onClick=${() => setDay(x.id)}>${DAYS[((num(x.weekday) ?? 1) + 6) % 7]} · ${x.name || 'Den'}</button>`)}
      <button type="button" class="chip chip-lg" onClick=${() => { const nd = { id: uid(), name: 'Nový den', weekday: 5, start: '', blocks: GYM_TEMPLATE() }; setDays([...days, nd]); setDay(nd.id); }}>+ Den</button></div>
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

recentPRs = memo(recentPRs);
