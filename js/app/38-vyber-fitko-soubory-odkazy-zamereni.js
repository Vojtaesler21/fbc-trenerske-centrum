"use strict";
/* ============================================================
   38 · CHYTRÝ VÝBĚR CVIKŮ (podle bloku A/B/C/D), FITKO A VYBAVENÍ,
        TRÉNINK DO SOUBORU, ODKAZY PRO TRENÉRY, ZAMĚŘENÍ TRÉNINKU (grafy)
   ============================================================ */

/* ---------- surová data cviku (trenér: gymex, hráč: veřejná knihovna) ---------- */
function rawEx(id) { return (S.d.gymex && S.d.gymex[id]) || (((S.d.pub && S.d.pub._lib) || {}).items || {})[id] || null; }
const exText = (g) => `${(g && g.category) || ''} ${(g && g.name) || ''}`;

/* ---------- doporučení podle bloku ---------- */
const BLOCK_PRESETS = [
  { l: 'Rozcvička · Joint Function', t: (g, fo) => fo === 'joint' || /rozcvi|warm|aktivac|mobil|CARs|PAILs|FRS/i.test(exText(g)) },
  { l: 'Max · Dynamic · Heavy Effort', t: (g, fo) => fo === 'me' || fo === 'de' || ['me', 'de', 'he'].includes(g && g.method) || /max effort|dynamic effort|heavy/i.test(exText(g)) },
  { l: 'Doplňkové cviky', t: (g, fo) => ['hyp', 'iso', 'ecc'].includes(fo) || (g && g.method) === 'rm' || /doplň|accessor|hypertrof/i.test(exText(g)) },
  { l: 'Reaktivní síla · GPP', t: (g, fo) => ['reactive', 'plyo', 'gpp', 'cardio'].includes(fo) || (g && (g.reactive || g.kind === 'plyo')) || /reakt|plyo|GPP|kondic|sprint/i.test(exText(g)) },
];

/* ---------- fitko: kde cvičím a co tam je ---------- */
function clubGyms() {
  const own = Object.entries(S.d.gyms || {}).map(([id, g]) => ({ id, name: g.name || 'Gym', types: [...new Set((g.items || []).map((x) => x.type).filter(Boolean))] }));
  return own.length ? own : (((S.d.pub && S.d.pub._lib) || {}).gyms || []);
}
const MY_GYM_KEY = 'my-gym-equip';
function gymChoice() { return pref.get('gym-choice', ''); } // '' = nehlídat, 'my' = moje fitko, jinak id gymu
function gymTypes(choice = gymChoice()) {
  if (!choice) return null;
  if (choice === 'my') return new Set(pref.get(MY_GYM_KEY, []));
  const g = clubGyms().find((x) => x.id === choice); return g ? new Set(g.types) : null;
}
function missingEquip(g, types) {
  if (!types || !g) return [];
  let need = []; try { need = equipFor(g); } catch { need = Array.isArray(g.equip) ? g.equip : []; }
  return need.filter((k) => !types.has(k));
}
function MyGymEditor({ onClose }) {
  const [sel, setSel] = useState(() => new Set(pref.get(MY_GYM_KEY, [])));
  const tog = (k) => { const n = new Set(sel); n.has(k) ? n.delete(k) : n.add(k); setSel(n); };
  const save = () => { pref.set(MY_GYM_KEY, [...sel]); pref.set('gym-choice', 'my'); if (DB && S.me.id && S.mode !== 'local') DB.doc(`data/users/${S.me.id}/mygym`).set({ equip: [...sel], at: Date.now() }).catch(() => {}); toast('Fitko uloženo'); onClose(); };
  return html`<${Modal} title="Moje fitko" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><span class="grow"></span><${Btn} kind="primary" icon="check" onClick=${save}>Uložit fitko<//>`}>
    <p class="muted small">Zaškrtni, co máš k dispozici. Ve výběru cviků pak uvidíš, co můžeš odcvičit a co ne.</p>
    <div class="gym-eq">${Object.entries(EQUIP).map(([k, e]) => html`<button type="button" class=${cls('gym-eq-i', sel.has(k) && 'on')} aria-pressed=${sel.has(k)} onClick=${() => tog(k)}><span class="gym-eq-c" style=${`--c:${e.c || 'var(--accent)'}`}></span><span class="grow">${e.l}</span><${Icon} n=${sel.has(k) ? 'check' : 'plus'} size=${15} /></button>`)}</div>
  <//>`;
}
function GymBar({ value, onChange }) {
  const [edit, setEdit] = useState(false);
  const gyms = clubGyms();
  const set = (v) => { pref.set('gym-choice', v); onChange(v); };
  return html`<div class="gym-bar"><${Icon} n="dumbbell" size=${16} />
    <select class="inp sel" value=${value} aria-label="Kde cvičím" onChange=${(e) => (e.target.value === '__edit' ? setEdit(true) : set(e.target.value))}>
      <option value="">Kdekoli (nehlídat vybavení)</option>
      ${gyms.map((g) => html`<option value=${g.id}>${g.name}</option>`)}
      <option value="my">Moje fitko${pref.get(MY_GYM_KEY, []).length ? ` (${pref.get(MY_GYM_KEY, []).length} věcí)` : ''}</option>
      <option value="__edit">✎ Upravit moje fitko…</option>
    </select>
    ${edit && html`<${MyGymEditor} onClose=${() => { setEdit(false); onChange(gymChoice()); }} />`}
  </div>`;
}

/* ---------- výběr cviků v2 (nahrazuje verzi ze sekce 35) ---------- */
function ExPickSheet({ onPick, onClose, block }) {
  const preset = block != null && BLOCK_PRESETS[block] ? BLOCK_PRESETS[block] : null;
  const [q, setQ] = useState(''); const [nw, setNw] = useState(null);
  const [bf, setBf] = useState(''); const [ff, setFf] = useState('');
  const [usePreset, setUsePreset] = useState(!!preset);
  const [gym, setGym] = useState(gymChoice());
  const [onlyOk, setOnlyOk] = useState(() => pref.get('gym-only-ok', false));
  const types = gymTypes(gym);
  const lib = ownLib().map((g) => { const raw = rawEx(g.id) || g; return { ...g, raw, miss: missingEquip(raw, types) }; });
  const nq = normTxt(q);
  const base = lib.filter((g) => (!nq || normTxt(g.name + ' ' + (g.cat || '')).includes(nq)) && (!bf || g.b === bf) && (!ff || g.fo === ff) && (!onlyOk || !g.miss.length));
  const pre = usePreset && preset && !nq ? base.filter((g) => preset.t(g.raw, g.fo)) : base;
  const hits = (pre.length ? pre : base).slice().sort((a, b) => (a.miss.length > 0) - (b.miss.length > 0));
  const [lim, setLim] = useState(120);
  const cnt = (k, v) => lib.filter((g) => g[k] === v).length;
  const create = () => { const name = (nw.name || '').trim(); if (name.length < 2) return toast('Napiš název cviku', 'warn'); const id = 'x' + uid(); if (S.mode !== 'portal') { put('gymex', id, { name: name.slice(0, 80), ...fieldsPatch(new Set(nw.fields || ['kg', 'reps', 'eff']), nw.effort), effort: nw.effort || 'rpe', status: 'ok', category: 'Vlastní', createdBy: S.me.id, defaultSets: [{ reps: '8' }, { reps: '8' }, { reps: '8' }], createdAt: Date.now() }); toast('Cvik uložen do zásobníku', 'ok'); } onPick(ownEx({ id, ...nw, name })); };
  const letter = block != null ? 'ABCDEFGH'[block] : '';
  return html`<${Modal} title=${nw ? 'Nový cvik' : letter ? `Přidat cvik do ${letter}` : 'Přidat cvik'} onClose=${onClose}>
    ${nw ? html`<div class="stack"><${Field} label="Název cviku"><input class="inp" value=${nw.name} placeholder="Např. Bulharský dřep" onInput=${(ev) => setNw({ ...nw, name: ev.target.value })} /><//>
      <${FieldPicker} e=${nw} onChange=${(f) => setNw({ ...nw, ...f })} label="Co budeš zapisovat" />
      <div class="row gap-s"><${Btn} kind="primary" icon="check" onClick=${create}>Vytvořit a přidat<//><${Btn} onClick=${() => setNw(null)}>Zpět<//></div></div>`
    : html`<div class="stack">
      <div class="inp-ic"><${Icon} n="search" size=${16} /><input class="inp" value=${q} placeholder="Hledat cvik" onInput=${(ev) => setQ(ev.target.value)} /></div>
      ${preset && html`<div class="exp-pre"><button type="button" class=${cls('chip', usePreset && 'on')} onClick=${() => setUsePreset(!usePreset)}>${usePreset ? html`<${Icon} n="check" size=${13} />` : ''}Doporučeno pro ${letter}: ${preset.l}</button>${usePreset && !pre.length && !nq && html`<span class="muted small">nic nenalezeno, ukazuji vše</span>`}</div>`}
      <${GymBar} value=${gym} onChange=${setGym} />
      ${types && html`<label class="switch"><input type="checkbox" checked=${onlyOk} onChange=${(e) => { setOnlyOk(e.target.checked); pref.set('gym-only-ok', e.target.checked); }} /><span class="switch-t"></span><span class="small">Jen cviky, které tu můžu odcvičit</span></label>`}
      <div class="exp-f">${[['', 'Všechny partie'], ...Object.entries(BODY_CZ)].filter(([k]) => !k || cnt('b', k)).map(([k, l]) => html`<button type="button" class=${cls('chip', bf === k && 'on')} onClick=${() => setBf(k)}>${l}${k ? html`<span class="chip-n">${cnt('b', k)}</span>` : ''}</button>`)}</div>
      <div class="exp-f">${[['', 'Všechna zaměření'], ...[...FOCUS_MAIN, ...Object.keys(EX_FOCUS).filter((k) => !FOCUS_MAIN.includes(k))].map((k) => [k, EX_FOCUS[k]])].filter(([k]) => !k || cnt('fo', k)).map(([k, l]) => html`<button type="button" class=${cls('chip', ff === k && 'on')} onClick=${() => setFf(k)}>${l}${k ? html`<span class="chip-n">${cnt('fo', k)}</span>` : ''}</button>`)}</div>
      <span class="muted small">${hits.length} cviků${types ? ` · ${hits.filter((g) => !g.miss.length).length} jde odcvičit tady` : ''}</span>
      <div class="exp-l">${hits.slice(0, lim).map((g) => html`<button type="button" class=${cls('exp-i', g.miss.length && 'exp-no')} onClick=${() => onPick(ownEx(g))}><span class="row-t"><b>${g.name}</b>${g.fo && EX_FOCUS[g.fo] && html`<span class=${'fcs fcs-' + g.fo}>${EX_FOCUS[g.fo]}</span>`}</span>
        <span class="muted small">${[g.cat, fieldsTxt(g)].filter(Boolean).join(' · ')}</span>
        ${types && (g.miss.length ? html`<span class="exp-miss">✕ chybí: ${g.miss.map((k) => (EQUIP[k] || {}).s || k).join(', ')}</span>` : html`<span class="exp-ok">✓ jde odcvičit</span>`)}</button>`)}
        ${!hits.length && html`<p class="muted small">Nic jsme nenašli.</p>`}${hits.length > lim && html`<button type="button" class="btn btn-ghost" onClick=${() => setLim(lim + 200)}>Zobrazit další (${hits.length - lim})</button>`}</div>
      <${Btn} icon="plus" onClick=${() => setNw({ name: q, fields: ['kg', 'reps', 'eff'], effort: 'rpe' })}>Cvik tu není? Vytvořit nový<//></div>`}
  <//>`;
}

/* ---------- trénink do souboru (uložit / poslat kamarádovi / otevřít) ---------- */
function blocksToPlan(title, blocks) {
  const L = 'ABCDEFGH';
  return { title: String(title || 'Trénink').slice(0, 80), blocks: (blocks || []).filter((b) => (b.exercises || []).length).map((b, i) => ({ title: b.title || `Blok ${L[i]}`, exs: b.exercises.map((e) => ({ name: e.name, fields: e.fields, effort: e.effort, sets: (e.sets || []).map((x) => ({ reps: x.reps || '', kg: x.weightKg || x.kg || '', sec: x.seconds || '' })) })) })) };
}
function planExsFlat(plan) { return plan.exs || (plan.blocks || []).flatMap((b) => b.exs || []); }
function planText(plan) {
  const lines = [`${plan.title}`, ''];
  const blocks = plan.blocks || [{ title: '', exs: plan.exs || [] }];
  blocks.forEach((b, i) => { if (b.title) lines.push(`${'ABCDEFGH'[i]} · ${b.title}`); (b.exs || []).forEach((e, j) => lines.push(`  ${b.title ? 'ABCDEFGH'[i] + (j + 1) : j + 1}. ${e.name} — ${(e.sets || []).length}× ${(e.sets || []).map((x) => [x.kg && x.kg + ' kg', x.reps && x.reps + ' op.', x.sec && x.sec + ' s'].filter(Boolean).join(' ')).filter(Boolean)[0] || ''}`)); lines.push(''); });
  lines.push('Vytvořeno v aplikaci FBC Strakonice · Trenérské centrum');
  return lines.join('\n');
}
async function sharePlanFile(plan) {
  const exs = planExsFlat(plan); if (!exs.length) return toast('Nejdřív přidej cviky', 'warn');
  const safe = (plan.title || 'trenink').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase().slice(0, 40) || 'trenink';
  const json = JSON.stringify({ kind: 'fbc-trenink', v: 1, plan, text: planText(plan) }, null, 1);
  const file = new File([json], `${safe}.fbctrenink.json`, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: plan.title, text: planText(plan) }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  toast('Soubor uložen. Pošli ho kamarádovi a on ho otevře v aplikaci.');
}
function readPlanFile(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result); if (j && j.kind === 'fbc-trenink' && j.plan) res(j.plan); else rej(new Error('Tohle není soubor s tréninkem z aplikace.')); } catch { rej(new Error('Soubor nejde přečíst.')); } }; r.onerror = () => rej(new Error('Soubor nejde přečíst.')); r.readAsText(file); });
}
function PlanFileOpen({ onPlan, label = 'Otevřít trénink ze souboru' }) {
  return html`<label class="btn plan-file"><${Icon} n="upload" size=${16} /><span>${label}</span><input type="file" accept=".json,application/json" hidden onChange=${async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { onPlan(await readPlanFile(f)); toast('Trénink načten'); } catch (err) { toast(err.message, 'bad'); } }} /></label>`;
}

/* ---------- odkazy a videa pro trenéry ---------- */
const LINK_CATS = ['Diagnostika', 'Testování', 'Gym a technika', 'Florbal', 'Regenerace a zdraví', 'Ostatní'];
function CoachLinksView() {
  const list = (cfg().coachLinks || []).filter((x) => x && x.title);
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(null);
  const [play, setPlay] = useState(null);
  const save = (arr) => patch('cfg', 'club', { coachLinks: arr });
  const submit = () => {
    const url = safeUrl(form.url); if (!form.title.trim() || !url) return toast('Vyplň název a odkaz začínající https://', 'warn');
    const item = { id: form.id || uid(), title: form.title.trim().slice(0, 100), url, desc: (form.desc || '').trim().slice(0, 400), cat: form.cat || 'Ostatní', by: S.me.id, at: Date.now() };
    save(form.id ? list.map((x) => (x.id === form.id ? item : x)) : [item, ...list]); setForm(null); toast('Uloženo');
  };
  const shown = list.filter((x) => !cat || x.cat === cat);
  const cats = LINK_CATS.filter((c) => list.some((x) => x.cat === c));
  return html`<div class="page">
    <${PageHead} eyebrow="Pro trenéry" title="Návody a odkazy" sub="Videa a odkazy, jak dělat diagnostiku, testy a další postupy. Vidí je všichni trenéři." actions=${canManage() ? html`<${Btn} kind="primary" icon="plus" onClick=${() => setForm({ title: '', url: '', desc: '', cat: 'Diagnostika' })}>Přidat odkaz<//>` : null} />
    ${cats.length > 1 && html`<div class="chips"><button type="button" class=${cls('chip', !cat && 'on')} onClick=${() => setCat('')}>Vše</button>${cats.map((c) => html`<button type="button" class=${cls('chip', cat === c && 'on')} onClick=${() => setCat(c)}>${c}</button>`)}</div>`}
    ${shown.length ? html`<div class="clinks">${shown.map((x, i) => { const yt = typeof ytId === 'function' ? ytId(x.url) : null; return html`<article class="clink" style=${`--i:${Math.min(i, 10)}`}>
      ${yt ? html`<button type="button" class="clink-thumb" onClick=${() => setPlay(x)} aria-label=${'Přehrát ' + x.title}><img src=${`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" loading="lazy" /><span class="clink-play"><${Icon} n="play" size=${22} /></span></button>` : ''}
      <div class="clink-b"><span class="pill pill-accent">${x.cat}</span><b>${x.title}</b>${x.desc && html`<p class="muted small">${x.desc}</p>`}
        <div class="row gap-s wrap">${yt ? html`<${Btn} small kind="primary" icon="play" onClick=${() => setPlay(x)}>Přehrát<//>` : html`<a class="btn btn-sm btn-primary" href=${x.url} target="_blank" rel="noopener"><${Icon} n="link" size=${14} /><span>Otevřít</span></a>`}
        ${canManage() && html`<${Btn} small icon="edit" onClick=${() => setForm({ ...x })}>Upravit<//><${ConfirmBtn} small confirm="Smazat odkaz?" onConfirm=${() => save(list.filter((y) => y.id !== x.id))}>${''}<//>`}</div></div></article>`; })}</div>`
      : html`<${Empty} icon="book" title="Zatím žádné odkazy">${canManage() ? 'Přidej video, jak se dělá diagnostika, testy nebo technika cviků.' : 'Šéftrenér sem brzy přidá návody.'}<//>`}
    ${form && html`<${Modal} title=${form.id ? 'Upravit odkaz' : 'Nový odkaz'} onClose=${() => setForm(null)} footer=${html`<${Btn} onClick=${() => setForm(null)}>Zrušit<//><span class="grow"></span><${Btn} kind="primary" icon="check" onClick=${submit}>Uložit<//>`}>
      <${Field} label="Název"><input class="inp" value=${form.title} placeholder="Např. Diagnostika – pohybové vyšetření" onInput=${(e) => setForm({ ...form, title: e.target.value })} /><//>
      <${Field} label="Odkaz (YouTube, Google Drive, web…)"><input class="inp" type="url" inputMode="url" value=${form.url} placeholder="https://…" onInput=${(e) => setForm({ ...form, url: e.target.value })} /><//>
      <${Field} label="Kategorie"><select class="inp sel" value=${form.cat} onChange=${(e) => setForm({ ...form, cat: e.target.value })}>${LINK_CATS.map((c) => html`<option value=${c}>${c}</option>`)}</select><//>
      <${Field} label="Popis (nepovinné)"><textarea class="inp" rows="3" value=${form.desc} onInput=${(e) => setForm({ ...form, desc: e.target.value })}></textarea><//>
    <//>`}
    ${play && html`<${Modal} wide title=${play.title} onClose=${() => setPlay(null)}><div class="clink-video"><iframe src=${`https://www.youtube-nocookie.com/embed/${ytId(play.url)}?rel=0&playsinline=1&autoplay=1`} title=${play.title} allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div><//>`}
  </div>`;
}

/* ---------- zaměření tréninku: síla / rychlost / joint function / reaktivní síla ---------- */
/* kvality kondičního tréninku (koláč): Absolute Strength / Speed / Reactive Strength / Joint Function */
const FOCUS_BUCKETS = [
  ['sila', 'Absolute Strength', '#c8102e', 'Max Effort'],
  ['rychlost', 'Speed', '#2b59c3', 'Dynamic Effort'],
  ['reakt', 'Reactive Strength', '#d07a1f', 'izometrie · OIMAs · excentrika'],
  ['joint', 'Joint Function', '#0d8587', 'CARs · PAILs · RAILs'],
  ['ostatni', 'Ostatní', '#8a8f98', 'doplňky · GPP · kondice'],
];
function bucketOf(e) {
  const g = (typeof libEx === 'function' && libEx(e.name)) || e;
  let fo = ''; try { fo = focusOf({ ...g, name: e.name || g.name }); } catch {}
  const m = (typeof methodOf === 'function' ? methodOf(e) : '') || (g && g.method);
  const nm = `${e.name || ''} ${(g && g.category) || ''}`;
  if (fo === 'joint' || ['cars', 'pails'].includes(m) || /CARs|PAILs|RAILs|FRS|liftoff/i.test(nm)) return 'joint';
  if (['iso', 'ecc', 'reactive'].includes(fo) || ['pimas', 'himas'].includes(m) || /OIMA|EQI|PIMA|HIMA|\bISO\b|izometr|isometr|hold|excentr|eccentric|nordic/i.test(nm)) return 'reakt';
  if (fo === 'de' || m === 'de' || /dynamic effort|speed|jump squat|sprint|throw|hod|slam|balist|clean|snatch/i.test(nm)) return 'rychlost';
  if (fo === 'me' || m === 'me' || /max effort/i.test(nm)) return 'sila';
  return 'ostatni';
}
function sessionFocus(s) {
  const out = Object.fromEntries(FOCUS_BUCKETS.map(([k]) => [k, 0]));
  for (const b of s.blocks || []) for (const e of b.exercises || []) {
    const k = bucketOf(e); const sets = e.sets || [];
    /* u cviků na % úsilí rozhoduje úsilí, ne cvik: 90–100 % = Absolute Strength */
    const eff = typeof isEffort === 'function' && isEffort(e);
    if (!sets.length) out[k] += 1;
    for (const x of sets) out[eff && parseFloat(String(x.pct || '').replace(',', '.')) >= 90 ? 'sila' : k] += 1;
  }
  return out;
}
const SEASON_START = (iso) => { const d = fromISO(iso); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-07-01`; };
function focusRange(range) {
  const t = today();
  const from = range === 'week' ? weekStart(t) : range === 'month' ? t.slice(0, 8) + '01' : SEASON_START(t);
  const list = sessionsList(true).filter((s) => s.date && s.date >= from && s.date <= t && (s.blocks || []).some((b) => (b.exercises || []).length) && (s.src === 'self' ? false : inScope(s.cat)));
  const tot = Object.fromEntries(FOCUS_BUCKETS.map(([k]) => [k, 0]));
  for (const s of list) { const f = sessionFocus(s); for (const k in f) tot[k] += f[k]; }
  return { list: list.sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))), tot, from };
}
function FocusBar({ f, big }) {
  const sum = Object.values(f).reduce((a, b) => a + b, 0) || 1;
  return html`<div class=${cls('fbar', big && 'fbar-big')}>${FOCUS_BUCKETS.filter(([k]) => f[k]).map(([k, l, c], i) => html`<i style=${`--w:${(f[k] / sum) * 100}%;--c:${c};--i:${i}`} title=${`${l}: ${Math.round((f[k] / sum) * 100)} %`}></i>`)}</div>`;
}
function FocusCard() {
  const [range, setRange] = useState(() => pref.get('focus-range', 'week'));
  const set = (v) => { setRange(v); pref.set('focus-range', v); };
  const { list, tot } = focusRange(range);
  const sum = Object.values(tot).reduce((a, b) => a + b, 0);
  return html`<${Card} title="Zaměření tréninků" eyebrow=${`${plural(list.length, 'trénink', 'tréninky', 'tréninků')} · počítá se ze sérií`}>
    <${Seg} value=${range} onChange=${set} options=${[['week', 'Týden'], ['month', 'Měsíc'], ['season', 'Sezona']]} />
    ${sum ? html`<div class="qp"><${QualityDonut} f=${tot} /><${QualityLegend} f=${tot} /></div>
      <div class="eyebrow">Jednotlivé tréninky</div>
      <div class="ftr">${list.slice(0, 12).map((s) => html`<button type="button" class="ftr-r" onClick=${() => go('t-' + s.id)}><span class="ftr-d"><b>${fmtShort(s.date)}</b><span class="muted small">${s.cat ? catById(s.cat).short : ''}</span></span><span class="grow"><span class="ftr-t">${s.title || sessionTitle(s)}</span><${FocusBar} f=${sessionFocus(s)} /></span></button>`)}</div>`
      : html`<p class="muted small">V tomto období zatím nejsou tréninky s cviky.</p>`}
  <//>`;
}

/* ---------- koláč kvalit (donut) ---------- */
function QualityDonut({ f, size = 150 }) {
  const sum = Object.values(f).reduce((a, b) => a + b, 0);
  const R = 15.915; let off = 25;
  const segs = FOCUS_BUCKETS.filter(([k]) => f[k]).map(([k, l, c]) => { const p = (f[k] / sum) * 100; const seg = { k, c, p, off }; off -= p; return seg; });
  const top = FOCUS_BUCKETS.filter(([k]) => k !== 'ostatni').map(([k]) => [k, f[k] || 0]).sort((a, b) => b[1] - a[1])[0];
  const lead = top && top[1] ? FOCUS_BUCKETS.find((b) => b[0] === top[0]) : null;
  return html`<div class="qd" style=${`--s:${size}px`}>
    <svg viewBox="0 0 42 42" class="qd-svg" role="img" aria-label="Rozložení kvalit tréninku">
      <circle cx="21" cy="21" r=${R} fill="none" stroke="var(--line2)" stroke-width="6" />
      ${segs.map((x, i) => html`<circle class="qd-seg" style=${`--i:${i}`} cx="21" cy="21" r=${R} fill="none" stroke=${x.c} stroke-width="6" stroke-dasharray=${`${Math.max(0, x.p - 0.6)} ${100 - Math.max(0, x.p - 0.6)}`} stroke-dashoffset=${x.off} />`)}
    </svg>
    <div class="qd-c">${lead ? html`<b>${Math.round((f[lead[0]] / sum) * 100)} %</b><span>${lead[1]}</span>` : html`<span>bez dat</span>`}</div>
  </div>`;
}
function QualityLegend({ f }) {
  const sum = Object.values(f).reduce((a, b) => a + b, 0) || 1;
  return html`<div class="flegend">${FOCUS_BUCKETS.map(([k, l, c, d]) => html`<div class=${cls('flegend-i', !f[k] && 'zero')}><span class="flegend-c" style=${`--c:${c}`}></span><span class="grow"><b>${l}</b><span class="muted small"> · ${d}</span></span><b class="tnum">${Math.round(((f[k] || 0) / sum) * 100)} %</b></div>`)}</div>`;
}
/* graf v detailu tréninku */
function QualityPie({ s }) {
  const f = sessionFocus(s); const sum = Object.values(f).reduce((a, b) => a + b, 0);
  if (!sum) return null;
  return html`<${Card} title="Co trénink rozvíjí" eyebrow=${`${sum} sérií · podíl kvalit`}>
    <div class="qp"><${QualityDonut} f=${f} /><${QualityLegend} f=${f} /></div>
  <//>`;
}
