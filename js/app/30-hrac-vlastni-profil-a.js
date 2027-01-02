"use strict";
/* ============================================================
   30 · HRÁČ — vlastní profil a statistiky, vlastní tréninky,
        šablony od trenérů, chat hráč ↔ trenéři
   ============================================================ */
/* zápis hráče do vlastního dokumentu px/<uid>.in (jediné, kam smí psát) */
function pxInWrite(obj) {
  const me = S.me.id; const cur = S.d.px[me]; if (!cur) return;
  S.d.px = { ...S.d.px, [me]: deepMerge(clone(cur), { in: obj }) };
  if (S.mode === 'portal') hydratePortal();
  notify();
  enqueue(`px/${me}`, { type: 'patch', data: clone({ in: obj }) });
}
const selfProfile = (px) => ({ ...((px && px.profile) || {}), ...(((px && px.in) || {}).p || {}) });
const lastOf = (m) => { const k = Object.keys(m || {}).filter((d) => num(m[d]) != null).sort().pop(); return k ? { date: k, v: num(m[k]) } : null; };

/* ---------- chat ---------- */
function pxMessages(px) {
  const mine = Object.entries(((px && px.in) || {}).m || {}).filter(([, m]) => m && m.t).map(([id, m]) => ({ id, ...m, from: 'p' }));
  const coach = Object.entries((px && px.cm) || {}).filter(([, m]) => m && m.t).map(([id, m]) => ({ id, ...m, from: 'c' }));
  return [...mine, ...coach].sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-150);
}
const playerUnread = () => { const px = myPx(); if (!px) return 0; const seen = pref.get('pchat-seen', 0); return pxMessages(px).filter((m) => m.from === 'c' && (m.at || 0) > seen).length; };
function coachPlayerUnread(uidv) { const px = S.d.px[uidv]; if (!px || !px.ok) return 0; const seen = pref.get('pc-seen-' + uidv, 0); return pxMessages(px).filter((m) => m.from === 'p' && (m.at || 0) > seen).length; }
const allPlayerUnread = () => Object.keys(S.d.px).reduce((a, k) => a + coachPlayerUnread(k), 0);

function ChatThread({ msgs, mineFrom, onSend, who, empty }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ block: 'end' }); }, [msgs.length]);
  const send = () => { const t = text.trim(); if (!t) return; onSend(t.slice(0, 2000)); setText(''); };
  return html`<div class="stack-s">
    <div class="chat-list">${msgs.map((m, i) => { const mine = m.from === mineFrom; const first = i === 0 || msgs[i - 1].from !== m.from || (m.at - msgs[i - 1].at) > 600000; return html`<div class=${cls('cmsg', mine && 'mine')} key=${m.id}>
      ${first && html`<div class="cmsg-h">${!mine && html`<b>${who(m)}</b>`}<span class="muted small">${fmtTs(m.at)}</span></div>`}
      <div class="cmsg-b">${m.t}</div></div>`; })}
      ${!msgs.length && html`<${Empty} icon="chat" title="Zatím žádné zprávy">${empty}<//>`}<div ref=${endRef}></div></div>
    <div class="compose"><textarea class="inp" rows="2" value=${text} placeholder="Napiš zprávu…" aria-label="Zpráva" onInput=${(e) => setText(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}></textarea><${Btn} kind="primary" icon="up" title="Odeslat" onClick=${send} disabled=${!text.trim()}>Odeslat<//></div>
  </div>`;
}
function PlayerChat() {
  const px = myPx(); const msgs = pxMessages(px);
  useEffect(() => { pref.set('pchat-seen', Date.now()); notify(); }, [msgs.length]);
  useEffect(() => resolveProfiles([...new Set(msgs.filter((m) => m.by).map((m) => m.by))]), [msgs.length]);
  return html`<div class="stack">
    <h2 class="pa-h">Chat s trenéry</h2>
    <p class="muted small">Píšeš trenérům: bolest, omluvenka nebo dotaz.</p>
    <${ChatThread} msgs=${msgs} mineFrom="p" who=${(m) => (m.name || staffName(m.by)) + ' · trenér'} empty="Napiš trenérům první zprávu." onSend=${(t) => pxInWrite({ m: { [uid()]: { t, at: Date.now() } } })} />
  </div>`;
}
function CoachPlayerChat({ uidv }) {
  const px = S.d.px[uidv]; const msgs = pxMessages(px);
  useEffect(() => { pref.set('pc-seen-' + uidv, Date.now()); notify(); }, [msgs.length, uidv]);
  useEffect(() => resolveProfiles([...new Set(msgs.filter((m) => m.by).map((m) => m.by))]), [msgs.length]);
  if (!px) return null;
  const nm = playerName(px.pid);
  return html`<${ChatThread} msgs=${msgs} mineFrom="c" who=${(m) => (m.from === 'p' ? nm : (m.name || staffName(m.by)))} empty=${'Napiš hráči ' + nm + ' první zprávu. Uvidí ji ve své aplikaci.'}
    onSend=${(t) => patch('px', uidv, { cm: { [uid()]: { t, at: Date.now(), by: S.me.id, name: staffName(S.me.id) } } })} />`;
}
function PlayerChats() {
  const list = Object.entries(S.d.px).filter(([, x]) => x && x.ok && x.pid).map(([id, x]) => ({ id, x, name: playerName(x.pid), cat: (S.d.players[x.pid] || {}).cat, last: (pxMessages(x).slice(-1)[0] || {}).at || 0, n: coachPlayerUnread(id) }))
    .filter((r) => !r.cat || inScope(r.cat)).sort((a, b) => b.n - a.n || b.last - a.last || czSort(a.name, b.name));
  const [sel, setSel] = useState(pref.get('pc-open', ''));
  const cur = list.find((r) => r.id === sel) || null;
  const pick = (id) => { setSel(id); pref.set('pc-open', id); };
  if (!list.length) return html`<${Empty} icon="chat" title="Zatím žádný hráč s vlastním účtem">Po schválení hráče (Tým a nastavení → Lidé a přístupy) si tu můžeš psát.<//>`;
  return html`<div class="pchat">
    <div class=${cls('pchat-l', cur && 'has-cur')}>${list.map((r) => html`<button type="button" class=${cls('pchat-p', cur && cur.id === r.id && 'on')} onClick=${() => pick(r.id)}>
      <${Avatar} name=${r.name} size=${32} /><span class="grow"><b>${r.name}</b><span class="muted small">${r.cat ? catById(r.cat).short : ''}${r.last ? ' · ' + fmtTs(r.last) : ''}</span></span>${r.n > 0 && html`<span class="nav-b">${r.n}</span>`}</button>`)}</div>
    <div class="pchat-r">${cur ? html`<div class="row between gap-s"><button type="button" class="link pchat-back" onClick=${() => pick('')}><${Icon} n="chevL" size=${14} /> Hráči</button><button type="button" class="link" onClick=${() => go('h-' + cur.x.pid)}>${cur.name} — karta hráče</button></div><${CoachPlayerChat} uidv=${cur.id} key=${cur.id} />` : html`<p class="muted">Vyber hráče vlevo.</p>`}</div>
  </div>`;
}

/* ---------- šablony tréninků pro hráče (pub/tpl_<sessionId>) ---------- */
function syncTplPub(id) {
  const s = S.d.sessions[id]; const key = 'tpl_' + id;
  if (!s || !s.tpl) { if (S.d.pub[key]) del('pub', key); return; }
  const v = { kind: 'tpl', title: sessionTitle(s), cat: s.cat || '', type: s.type || 'gym', focus: s.focus || '', duration: s.duration || null,
    blocks: (s.blocks || []).map((b) => ({ title: b.title || '', notes: b.notes || '', exercises: (b.exercises || []).filter((e) => e.name).map((e) => ({ name: e.name, notes: e.notes || '', videoUrl: videoFor(e) || '', track: trackOf(e), method: methodOf(e) || '', targetRir: e.targetRir ?? null, tempo: e.tempo || '', restSeconds: e.restSeconds || null, targetRpe: e.targetRpe || null, sets: (e.sets || []).map((x) => ({ reps: x.reps || '', weightKg: x.weightKg || '', pct: x.pct || '', bwx: x.bwx || '', seconds: x.seconds || '', label: x.label || '' })) })) })).filter((b) => b.exercises.length) };
  const prev = S.d.pub[key];
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(jsonClean(v))) return; }
  put('pub', key, v);
}
const playerTemplates = (cat) => Object.entries(S.d.pub).filter(([id, v]) => id.startsWith('tpl_') && v && (!v.cat || !cat || v.cat === cat)).map(([id, v]) => ({ ...v, id })).sort((a, b) => czSort(a.title, b.title));
function PlayerTemplates() {
  const list = sessionsList().filter((s) => s.tpl && inScope(s.cat)).sort((a, b) => czSort(sessionTitle(a), sessionTitle(b)));
  const create = () => { const id = uid(); put('sessions', id, { type: 'gym', cat: defaultCat(), date: '', start: '', duration: 60, title: '', focus: '', location: '', status: 'draft', published: false, tpl: true, playerIds: [], blocks: GYM_TEMPLATE(), createdBy: S.me.id, createdAt: Date.now() }); go('t-' + id); };
  return html`<div class="stack">
    <div class="alert alert-info"><${Icon} n="dumbbell" /><div><b>Šablony tréninků pro hráče.</b> Hráč si šablonu v aplikaci vybere, odcvičí ji sám (třeba doma nebo v posilovně mimo tým) a zapíše váhy, opakování a RPE. Výsledek se ti objeví v kalendáři, v jeho kartě i v zátěži. Váhy z % 1RM se hráči dopočítají podle jeho maxim.</div></div>
    <div class="row end"><${Btn} kind="primary" icon="plus" onClick=${create}>Nová šablona<//></div>
    <div class="slist">${list.map((s) => { const n = (s.blocks || []).reduce((a, b) => a + (b.exercises || []).filter((e) => e.name).length, 0); const used = sessionsList().filter((x) => x.self && x.tplId === s.id).length; return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <${TypeTag} type=${s.type} small /><span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).name} · ${n} cviků${used ? ' · odcvičeno ' + used + '×' : ''}</span></span>${!n && html`<${Pill} tone="warn">bez cviků<//>`}<${Icon} n="chevR" /></button>`; })}
      ${!list.length && html`<${Empty} icon="layers" title="Zatím žádná šablona">Vytvoř novou, nebo u gym tréninku zapni „Šablona pro hráče“.<//>`}</div>
  </div>`;
}

/* ---------- vlastní trénink hráče ---------- */
function tplToExs(pid, t) {
  return (t.blocks || []).flatMap((b) => (b.exercises || []).map((e) => { const s0 = (e.sets || [])[0] || {}; const rep = s0.reps || (s0.seconds ? s0.seconds + ' s' : '—'); const sets = e.sets && e.sets.length ? e.sets : [{}];
    return { name: e.name, plan: [b.title, sets.length + ' × ' + rep + (s0.pct ? ' @' + s0.pct + ' %' : ''), e.tempo && 'tempo ' + e.tempo, e.notes].filter(Boolean).join(' · '), video: e.videoUrl || '', track: trackOf(e), method: e.method || '', targetRpe: e.targetRpe || null, targetRir: e.targetRir ?? null, targetVel: e.targetVel || null, restSeconds: e.restSeconds || null, planSets: sets,
      sets: sets.map((x) => initLog(pid, e, x)) }; }));
}
function SelfWorkout({ pid, init, onClose }) {
  useEffect(() => liveJoin(), []);
  const px = myPx(); const ex0 = init.fid ? ((px.in || {}).f || {})[init.fid] : null;
  const tpl = init.tpl ? S.d.pub[init.tpl] : null;
  const [fid] = useState(init.fid || uid().replace(/-/g, '').slice(0, 16));
  const [w, setW] = useState(() => ex0 ? clone(ex0) : init.plan ? { ...planToW(init.plan), grp: init.grp || '', tplId: '', tplTitle: '', rpe: null, min: 45, note: '', at: Date.now() } : { date: today(), title: tpl ? tpl.title : 'Vlastní trénink', tplId: init.tpl ? init.tpl.slice(4) : '', tplTitle: tpl ? tpl.title : '', exs: tpl ? tplToExs(pid, tpl) : [{ name: '', sets: [{ kg: '', reps: '', done: false }] }], rpe: null, min: tpl && tpl.duration ? tpl.duration : 45, note: '', at: Date.now() });
  const [finish, setFinish] = useState(false);
  const [pick, setPick] = useState(null); // index cviku, kterému vybírám z knihovny (-1 = nový cvik)
  const names = useMemo(() => [...new Set([...KEY_LIFTS, ...STRENGTH_LIFTS.upper, ...((S.d.pub._lib && S.d.pub._lib.names) || []), ...Object.values(S.d.pub).flatMap((v) => (v && v.blocks ? v.blocks.flatMap((b) => (b.exercises || []).map((e) => e.name)) : []))].filter(Boolean))].sort(czSort), []);
  const setEx = (i, f) => setW({ ...w, exs: w.exs.map((e, k) => (k === i ? { ...e, ...f } : e)) });
  const exE = (e) => ({ name: e.name, track: cleanTrack(e), method: e.method, targetRpe: e.targetRpe, targetRir: e.targetRir, targetVel: e.targetVel, restSeconds: e.restSeconds, sets: e.planSets });
  const hist = (name) => (name && name.trim() ? perfHistory(pid, name, 'self_' + fid) : []);
  const setSet = (i, j, f) => {
    const e = w.exs[i]; const arr = e.sets.map((x, k) => (k === j ? { ...x, ...f } : x));
    if (f.done === false) arr[j] = { ...arr[j], pr: null };
    if (f.done && arr[j].done && e.name) { const pl = prNow(exBests(pid, e.name, 'self_' + fid), arr.filter((y, k) => k !== j && y.done), arr[j]); if (pl) { arr[j] = { ...arr[j], pr: pl }; buzz([30, 30, 80]); toast('🏅 ' + pl + ' · ' + e.name + ' ' + fmtNum(num(arr[j].kg), 1) + ' kg × ' + arr[j].reps, 'ok'); livePR(pid, e.name, arr[j], pl); } }
    applyFeedback(exE(e), arr, j, f); setEx(i, { sets: arr });
    if (f.done && arr[j].done) { const left = w.exs.reduce((a, x, xi) => a + (xi === i ? arr : x.sets).filter((y) => !y.done).length, 0); if (left) startRest(restFor(exE(e)), e.name); }
  };
  const loadLast = (i, name) => {
    const e = w.exs[i]; if (!name.trim() || e.sets.some((x) => ['kg', 'reps', 'sec'].some((k) => num(x[k]) != null))) return;
    const h = hist(name); const last = h[0]; if (!last) return;
    const t = progressTarget({ ...exE(e), name }, h);
    setEx(i, { name, sets: last.sets.map(() => ({ kg: t && t.kg != null ? t.kg : '', reps: '', sec: t && t.sec != null ? String(t.sec) : '', done: false })) });
    toast('Načteno podle minula — překonej se!');
  };
  const total = w.exs.reduce((a, e) => a + e.sets.length, 0), done = w.exs.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
  const LOGK = ['kg', 'reps', 'rpe', 'rir', 'sec', 'ms', 'pct'];
  const filled = (x) => LOGK.some((k) => num(x[k]) != null);
  const valid = w.exs.some((e) => e.name.trim() && e.sets.some(filled));
  const save = () => {
    const clean = { ...w, title: (w.title || 'Vlastní trénink').slice(0, 80), exs: w.exs.filter((e) => e.name.trim()).map((e) => ({ name: e.name.trim().slice(0, 60), plan: e.plan || '', track: e.track || ['kg', 'reps'], sets: e.sets.filter(filled).map((x) => ({ ...Object.fromEntries(LOGK.filter((k) => num(x[k]) != null).map((k) => [k, num(x[k])])), ...(x.flag ? { flag: x.flag } : {}), done: true })) })).filter((e) => e.sets.length), rpe: num(w.rpe), min: num(w.min), done: true, deleted: false, _t: Date.now() };
    pxInWrite({ f: { [fid]: clean } });
    toast('Trénink uložen — trenér ho uvidí ve tvé kartě'); onClose();
  };
  const remove = () => { pxInWrite({ f: { [fid]: { deleted: true, done: false, _t: Date.now() } } }); toast('Trénink smazán'); onClose(); };
  return html`<div class="stack">
    <button type="button" class="link" onClick=${onClose}><${Icon} n="chevL" /> Zpět</button>
    <div class="card stack-s">
      <input class="inp sess-title" value=${w.title} aria-label="Název tréninku" onInput=${(e) => setW({ ...w, title: e.target.value })} />
      <div class="row gap-s wrap"><input type="date" class="inp" style="max-width:180px" value=${w.date} max=${today()} aria-label="Datum" onChange=${(e) => setW({ ...w, date: e.target.value })} />${w.tplTitle && html`<${Pill} tone="info">podle šablony trenéra<//>`}</div>
      <div class="k-prog"><span>${done} / ${total} sérií</span><span class="meter meter-accent"><i style=${`width:${total ? (done / total) * 100 : 0}%`}></i></span></div>
    </div>
    <${SocialBar} w=${w} setW=${setW} />
    <datalist id="self-ex">${names.map((n) => html`<option value=${n} />`)}</datalist>
    ${!finish ? html`
      ${w.exs.map((e, i) => html`<section class="k-ex" key=${i}>
        <header class="self-h"><span class="gex-code">${i + 1}</span><button type="button" class="btn btn-sm btn-icon" title="Vybrat z knihovny" aria-label="Vybrat cvik z knihovny" onClick=${() => setPick(i)}><${Icon} n="search" size=${15} /></button><input class="inp grow" list="self-ex" value=${e.name} placeholder="Cvik (např. Bench Press)" aria-label="Název cviku" onInput=${(ev) => setEx(i, { name: ev.target.value })} onChange=${(ev) => loadLast(i, ev.target.value)} />
          <${VideoBtn} e=${{ name: e.name, videoUrl: e.video }} />
          <${Btn} small icon="x" title="Odebrat cvik" onClick=${() => setW({ ...w, exs: w.exs.filter((_, k) => k !== i) })} /></header>
        ${e.plan && html`<p class="muted small">${e.plan}</p>`}
        ${e.name.trim() && html`<${ProgressHint} hist=${hist(e.name)} tgt=${progressTarget(exE(e), hist(e.name))} />`}
        <details class="sl-track"><summary>Co zapisuju: ${cleanTrack(e).map((k) => TRACK[k].l).join(', ')}</summary><${TrackChips} small value=${cleanTrack(e)} onChange=${(v) => setEx(i, { track: v })} /></details>
        <div class="k-sets">${e.sets.map((x, j) => html`<${SetLog} e=${exE(e)} x=${x} plan=${(e.planSets || [])[j]} k=${j} rm=${best1RM(pid, e.name)} prev=${(hist(e.name)[0] || { sets: [] }).sets[j]} tgt=${progressTarget(exE(e), hist(e.name))} onChange=${(f) => setSet(i, j, f)} />`)}</div>
        <div class="row gap-s"><${Btn} small icon="plus" onClick=${() => setEx(i, { sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || {}), done: false }] })}>Série<//>${e.sets.length > 1 && html`<${Btn} small icon="x" onClick=${() => setEx(i, { sets: e.sets.slice(0, -1) })}>Ubrat sérii<//>`}</div>
      </section>`)}
      <${Btn} kind="primary" icon="search" onClick=${() => setPick(-1)}>Vybrat cvik z knihovny<//>
      <${Btn} icon="plus" onClick=${() => setW({ ...w, exs: [...w.exs, { name: '', sets: [{ kg: '', reps: '', done: false }, { kg: '', reps: '', done: false }, { kg: '', reps: '', done: false }] }] })}>Napsat vlastní cvik<//>
      ${pick != null && html`<${ExPickSheet} onClose=${() => setPick(null)} onPick=${(e) => { const ne = { name: e.name, track: trackForFbc(new Set(e.fields || ['kg', 'reps']), e.effort), sets: (e.sets && e.sets.length ? e.sets : [{}, {}, {}]).map((x) => ({ kg: x.weightKg || '', reps: x.reps || '', done: false })) }; setW({ ...w, exs: pick >= 0 ? w.exs.map((x, k) => (k === pick ? { ...x, name: ne.name, track: ne.track } : x)) : [...w.exs.filter((x) => x.name.trim() || x.sets.some((y) => y.done)), ne] }); setPick(null); }} />`}
      <${Btn} kind="primary" full disabled=${!valid} onClick=${() => setFinish(true)}>${valid ? 'Hotovo · zapsat náročnost' : 'Vyplň aspoň jeden cvik'}<//>`
    : html`<div class="k-form">
      <${WorkoutSummary} items=${summaryItems(pid, w.exs, 'self_' + fid)} />
      <h3 class="k-q">Jak náročný byl trénink? <${Info} k="srpe" /></h3>
      <div class="k-rpe">${RPE_SCALE.map(([n, l]) => html`<button type="button" class=${cls('k-rpe-b', 'rpe-' + n, w.rpe === n && 'on')} onClick=${() => setW({ ...w, rpe: n })}><b>${n}</b><span>${l}</span></button>`)}</div>
      <div class="k-q-r"><div class="k-q-l"><b>Kolik minut jsi trénoval?</b></div><input class="inp k-inp" inputMode="numeric" value=${w.min ?? ''} aria-label="Minuty" onInput=${(e) => setW({ ...w, min: e.target.value })} /></div>
      <${Field} label="Poznámka pro trenéra" wide><textarea class="inp" rows="2" value=${w.note || ''} placeholder="Co šlo dobře, co bolelo…" onInput=${(e) => setW({ ...w, note: e.target.value.slice(0, 500) })}></textarea><//>
      <div class="row gap-s wrap"><${Btn} onClick=${() => setFinish(false)}>Zpět ke cvikům<//><span class="grow"></span><${Btn} kind="primary" disabled=${w.rpe == null} onClick=${save}>Uložit trénink<//></div>
    </div>`}
    ${ex0 && html`<div class="row end"><${ConfirmBtn} small confirm="Smazat trénink?" onConfirm=${remove}>Smazat trénink<//></div>`}
  </div>`;
}
function PlayerTraining({ pid, cat, onOpen }) {
  const px = myPx(); const tpls = playerTemplates(cat);
  const mine = Object.entries((px.in || {}).f || {}).filter(([, w]) => w && w.done && !w.deleted).map(([fid, w]) => ({ ...w, fid })).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b._t || 0) - (a._t || 0));
  return html`<div class="stack">
    <button type="button" class="pa-tile pa-start" onClick=${() => onOpen({ own: true })}><${Icon} n="plus" /><div class="grow"><b>Začít vlastní trénink</b><span class="muted small">Poskládej si bloky A / B / C / D z cviků a zapisuj série</span></div><${Icon} n="chevR" /></button>
    <${PairInvites} onJoin=${(ev) => { pselfCreate(pid, 'own' + uid(), ev); onOpen({ own: true }); }} />
    <${SocialStart} onOpen=${onOpen} />
    <h2 class="pa-h">Tréninky od trenérů</h2>
    ${tpls.length ? tpls.map((t) => { const n = (t.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0); return html`<button type="button" class="pa-tile" onClick=${() => onOpen({ tpl: t.id })}><${TypeTag} type=${t.type || 'gym'} small /><div class="grow"><b>${t.title}</b><span class="muted small">${n} cviků${t.duration ? ' · ' + t.duration + ' min' : ''}${t.focus ? ' · ' + t.focus : ''}</span></div><span class="btn btn-primary btn-sm">Začít</span></button>`; })
      : html`<p class="muted small">Trenéři zatím žádný trénink k samostatnému cvičení nepřipravili.</p>`}
    <h2 class="pa-h">Moje odcvičené</h2>
    ${mine.length ? html`<div class="slist">${mine.slice(0, 30).map((w) => html`<button type="button" class="srow" onClick=${() => onOpen({ fid: w.fid })}><span class="srow-d"><b>${relDay(w.date)}</b><span>${w.min ? w.min + ' min' : ''}</span></span><span class="srow-t"><b>${w.title || 'Vlastní trénink'}</b><span class="muted">${(w.exs || []).map((e) => e.name).join(', ')}</span></span>${w.rpe != null && html`<${Pill} tone="mute">RPE ${w.rpe}<//>`}</button>`)}</div>`
      : html`<p class="muted small">Zatím nic. Až odcvičíš vlastní trénink, objeví se tady i u trenéra.</p>`}
    ${typeof LiftRecords === 'function' && S.d.pub && S.d.pub._rec && html`<${LiftRecords} portal me=${pid} />`}
    <${BadgesCard} />
    <${Leaderboards} me=${pid} />
  </div>`;
}

/* ---------- profil hráče: údaje, váha, výška ---------- */
function PlayerProfile({ pid, c }) {
  const px = myPx(); const pr = selfProfile(px); const inn = px.in || {};
  const [f, setF] = useState({ birth: pr.birth || '', number: pr.number || '', position: pr.position || '', hand: pr.hand || '' });
  const [kg, setKg] = useState(''); const [cm, setCm] = useState('');
  const bw = lastOf(inn.bw); const ht = lastOf(inn.h);
  const dirty = ['birth', 'number', 'position', 'hand'].some((k) => (f[k] || '') !== (pr[k] || ''));
  const saveP = () => { pxInWrite({ p: { ...cleanProfile({ ...pr, ...f, name: pr.name || c.name }), _t: Date.now() } }); toast('Profil uložen'); };
  const logBw = () => { const v = num(kg); if (!v || v < 25 || v > 180) { toast('Zadej váhu v kg (např. 68,5)', 'warn'); return; } pxInWrite({ bw: { [today()]: v } }); setKg(''); toast('Váha zapsána'); };
  const logH = () => { const v = num(cm); if (!v || v < 100 || v > 230) { toast('Zadej výšku v cm (např. 176)', 'warn'); return; } pxInWrite({ h: { [today()]: v } }); setCm(''); toast('Výška zapsána'); };
  const bwHist = Object.entries(inn.bw || {}).filter(([, v]) => num(v)).map(([date, v]) => ({ date, v: num(v) })).sort(byKey('date'));
  return html`<div class="stack">
    <div class="stats">
      <${Stat} icon="pulse" label="Moje váha" value=${bw ? fmtNum(bw.v, 1) + ' kg' : c.weight ? fmtNum(c.weight, 1) + ' kg' : '—'} sub=${bw ? 'zapsáno ' + fmtShort(bw.date) : 'zatím nezapsáno'} />
      <${Stat} icon="bar" label="Moje výška" value=${ht ? fmtNum(ht.v, 0) + ' cm' : '—'} sub=${ht ? 'zapsáno ' + fmtShort(ht.date) : 'zatím nezapsáno'} />
    </div>
    <${Card} title="Váha a výška" eyebrow="Ideálně ráno, bez bot">
      <div class="compose"><input class="inp" inputMode="decimal" value=${kg} placeholder="Váha v kg" aria-label="Váha v kg" onInput=${(e) => setKg(e.target.value.replace(',', '.'))} onKeyDown=${(e) => e.key === 'Enter' && logBw()} /><${Btn} kind="primary" onClick=${logBw} disabled=${!kg}>Zapsat váhu<//></div>
      <div class="compose"><input class="inp" inputMode="decimal" value=${cm} placeholder="Výška v cm" aria-label="Výška v cm" onInput=${(e) => setCm(e.target.value.replace(',', '.'))} onKeyDown=${(e) => e.key === 'Enter' && logH()} /><${Btn} onClick=${logH} disabled=${!cm}>Zapsat výšku<//></div>
      ${bwHist.length > 1 && html`<${LineChart} series=${[{ name: 'Váha', pts: bwHist }]} unit="kg" height=${120} />`}
    <//>
    <${Card} title="Můj profil" eyebrow=${pr.name || c.name || ''}>
      <div class="form-grid">
        <${Field} label="Datum narození"><input type="date" class="inp" value=${f.birth} max=${today()} onInput=${(e) => setF({ ...f, birth: e.target.value })} /><//>
        <${Field} label="Číslo dresu"><input class="inp" inputMode="numeric" value=${f.number} onInput=${(e) => setF({ ...f, number: e.target.value })} /><//>
        <${Field} label="Pozice"><select class="inp sel" value=${f.position} onChange=${(e) => setF({ ...f, position: e.target.value })}><option value="">—</option>${POS_OPTS.map((x) => html`<option value=${x}>${x}</option>`)}</select><//>
        <${Field} label="Hokejka"><select class="inp sel" value=${f.hand} onChange=${(e) => setF({ ...f, hand: e.target.value })}><option value="">—</option><option value="L">Levá</option><option value="P">Pravá</option></select><//>
      </div>
      <div class="row end"><${Btn} kind="primary" disabled=${!dirty} onClick=${saveP}>Uložit profil<//></div>
      <p class="muted small">Změny se propíšou trenérům do tvé karty. Jméno a tým mění trenér.</p>
    <//>
    <${NewsNudge} />
    <${ReadinessCard} pid=${pid} />
    <${StagnationCard} pid=${pid} />
    <${WellTrendCard} pid=${pid} />
    <${WeightCard} pid=${pid} />
    <div class="card stack" style="padding:12px 16px"><${WellTime} /><${ThemeSwitch} /></div>
    <${GoalsCard} pid=${pid} />
    <${ProgressList} pid=${pid} c=${c} />
    <${PlayerCardView} pid=${pid} c=${c} />
    ${typeof PushCard === 'function' && html`<${PushCard} />`}
    <${HealthCard} />
  </div>`;
}

/* ---------- hráčská aplikace ---------- */
/* po wellness: dnešní tréninky velkými kartami přes celou obrazovku (středa = dvě skupiny, hráč klepne na svou) */
function TodayFull({ list, st, onOpen, onClose }) {
  return html`<div class="pa-full" role="dialog" aria-label="Dnešní tréninky">
    <h2 class="pa-full-h">Dnes tě čeká</h2>
    ${list.map((s) => { const x = st(s); return html`<button type="button" class=${cls('pa-full-card', x === 'done' && 'done')} onClick=${() => onOpen(s)}>
      <${TypeTag} type=${s.type} /><b>${sessionTitle(s)}</b><span class="muted">${s.start || ''}${s.duration ? ' · ' + s.duration + ' min' : ''}${x === 'done' ? ' · hotovo' : ''}</span>
      <span class="btn btn-primary">${x === 'done' ? 'Upravit' : 'Začít'}</span></button>`; })}
    <button type="button" class="link" onClick=${onClose}>Teď ne, na úvod</button>
  </div>`;
}
function PlayerApp() {
  const px = myPx(); const pid = px.pid; const c = px.card || {}; const pr = selfProfile(px);
  const [tab, setTab0] = useState('dnes');
  const setTab = (t) => { setForm(null); setTab0(t); pref.set('pa-tab', t); window.scrollTo(0, 0); };
  const [flow, setFlow0] = useState(() => { const f = pref.get('pa-flow', null); return f && S.d.sessions[f.sid] ? f : null; }); // rozběhnutý trénink přežije zavření aplikace
  const setFlow = (f) => { setFlow0(f); if (f) pref.set('pa-flow', f); };
  const [well, setWell] = useState(false);
  const [pick, setPick] = useState(false); // po wellness nabídka dnešních tréninků
  const [formId, setForm] = useState(null); // otevřené rozestavení na zápas (77)
  const [self, setSelf] = useState(() => (pref.get('pself-sid', null) ? { own: true } : null)); // rozpracovaný vlastní trénink se obnoví
  const [sport, setSport] = useSport(pid);
  const t = today();
  const sess = sessionsList().filter((s) => !s.self).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const isMine = (s) => (s.playerIds || []).includes(pid) && (s.ind === 1 || (s.playerIds || []).length === 1); // individuální = trenér vybral hráče (ind); starší záznamy bez ind: jediný hráč
  const now = sess.filter((s) => s.date >= addDays(t, -2) && s.date <= addDays(t, 1)).sort((a, b) => isMine(b) - isMine(a)); // individuál nahoře
  const hasW = !!wellnessFor(pid, t);
  // každý den při prvním otevření aplikace rovnou ranní wellness (jen jednou za den, jen když ještě není vyplněné)
  useEffect(() => { if (!hasW && pid && pref.get('well-auto', '') !== t) { pref.set('well-auto', t); setTimeout(() => setWell(true), 350); } }, [pid, t]);
  const st = (s) => { const r = S.d.results[`${s.id}_${pid}`] || {}; const rp = s.rpe && s.rpe[pid] && s.rpe[pid].rpe != null; return hasStrength(s) ? (r.status === 'done' && rp ? 'done' : r.status ? 'half' : '') : rp ? 'done' : ''; };
  const fs = flow && S.d.sessions[flow.sid];
  const other = (s) => SPORT_GYM.includes(s.type) !== (sport === 'silovka'); // tréninky zvoleného sportu nahoře, druhé se neschovávají
  const nowList = now.filter((s) => !(s.date < t && st(s) === 'done')).sort((a, b) => other(a) - other(b)); // odcvičený trénink z minula z přehledu zmizí; zůstane jen ten, kde chybí RPE
  // klepnutí na oznámení v telefonu → správná záložka
  if (typeof usePushGo === 'function') usePushGo((g) => { if (g === 'chat') { setFlow(null); setTab('chat'); } else if (g === 'plan') { setFlow(null); setTab('plan'); } else if (g === 'wellness') { setFlow(null); setTab('dnes'); setWell(true); } else if (g === 'dnes') { setFlow(null); setTab('dnes'); setPick(true); } else if (g.startsWith('rozestaveni:')) { setFlow(null); setWell(false); setTab('dnes'); setForm(g.slice(12)); } });
  useEffect(() => { if (!fs && !self) stopRest(); }, [!!fs, !!self]);
  // nevyplněné RPE má přednost před vším; rozdělaný zápis v gymu z dneška se nepřerušuje
  const owed = pid && !self && !(fs && flow.step === 'gym' && fs.date === t) ? rpeDue(pid) : null;
  const unread = playerUnread();
  const cat = c.cat || (S.d.players[pid] || {}).cat;
  const back = (fn) => html`<button type="button" class="link" onClick=${fn}><${Icon} n="chevL" /> Zpět</button>`;
  const todayList = sess.filter((s) => s.date === t).sort((a, b) => isMine(b) - isMine(a));
  const shown = useRef(false);
  // nedokončený individuální trénink na dnes vyskočí hned po otevření aplikace (po wellness), jednou za otevření
  useEffect(() => { if (hasW && !shown.current && todayList.some((s) => isMine(s) && st(s) !== 'done')) { shown.current = true; setPick(true); } }, [hasW, todayList.length]);
  const openToday = (s) => { setPick(false); setFlow({ sid: s.id, step: hasStrength(s) && (S.d.results[`${s.id}_${pid}`] || {}).status !== 'done' ? 'gym' : 'rpe' }); };
  const body = owed ? html`<${RpeGate} pid=${pid} s=${owed} key=${owed.id} />`
    : pid && !hasW ? html`<div class="stack"><h2 class="pa-h">Ranní wellness</h2><p class="alert alert-info">Nejdřív vyplň dnešní wellness — pak se otevře zbytek aplikace.</p><${KioskWellness} pid=${pid} onSaved=${() => { setWell(false); setPick(true); }} /></div>`
    : self ? (self.own ? html`<${PlayerOwnFlow} pid=${pid} onClose=${() => setSelf(null)} />` : html`<${SelfWorkout} pid=${pid} init=${self} onClose=${() => setSelf(null)} key=${JSON.stringify(self)} />`)
    : fs ? html`<div class="stack">${back(() => setFlow(null))}<h2 class="pa-h">${sessionTitle(fs)}</h2>
        ${flow.step === 'gym' && hasStrength(fs) ? html`<${KioskGym} pid=${pid} s=${fs} sid=${flow.sid} onFinish=${() => setFlow({ ...flow, step: 'rpe' })} />`
          : html`${hasStrength(fs) && html`<${SessionSummary} pid=${pid} s=${fs} sid=${flow.sid} />`}<${MuscleMap} pid=${pid} s=${fs} sid=${flow.sid} /><${KioskRpe} pid=${pid} s=${fs} sid=${flow.sid} onSaved=${() => { patch('sessions', flow.sid, { attendance: { [pid]: 'present' } }); pref.set('pa-flow', null); setFlow(null); }} />`}</div>`
    : formId && !well && S.d.pub[formId] ? html`<div class="stack">${back(() => setForm(null))}<${PlayerFormations} id=${formId} pid=${pid} key=${formId} /></div>`
    : pick && todayList.length && !fs && !self && !well ? html`<${TodayFull} list=${todayList} st=${st} onOpen=${openToday} onClose=${() => setPick(false)} />`
    : well ? html`<div class="stack">${back(() => setWell(false))}<h2 class="pa-h">Ranní wellness</h2><${KioskWellness} pid=${pid} onSaved=${() => { setWell(false); setPick(true); }} /></div>`
    : tab === 'dnes' ? html`<div class="stack">
        <${SportSwitch} value=${sport} onChange=${setSport} />
        ${unread > 0 && html`<button type="button" class="alert alert-info alert-btn" onClick=${() => setTab('chat')}><${Icon} n="chat" /><div><b>${plural(unread, 'nová zpráva', 'nové zprávy', 'nových zpráv')} od trenéra</b></div></button>`}
        <${FormationTiles} pid=${pid} onOpen=${setForm} />
        <button type="button" class=${cls('pa-tile', hasW && 'done')} onClick=${() => setWell(true)}><${Icon} n=${hasW ? 'check' : 'pulse'} /><div class="grow"><b>${hasW ? 'Wellness vyplněno' : 'Vyplň ranní wellness'}</b><span class="muted small">Spánek, únava, svaly, stres, nálada · 20 s</span></div><${Icon} n="chevR" /></button>
        ${typeof WeekRecap === 'function' && html`<${WeekRecap} pid=${pid} sport=${sport} />`}
        ${typeof PushCard === 'function' && html`<${PushCard} compact />`}
        ${deloadActive() && html`<div class="alert alert-info"><${Icon} n="pulse" /><div><b>Máš lehčí týden</b> (do ${fmtShort(c.deload)}). Méně váhy, víc kvality — tělo se zregeneruje a pak poroste. <${Info} k="deload" /></div></div>`}
        <h2 class="pa-h">Tréninky</h2>
        ${nowList.map((s) => { const x = st(s); return html`<button type="button" class=${cls('pa-tile', x === 'done' && 'done', isMine(s) && 'pa-mine')} onClick=${() => setFlow({ sid: s.id, step: hasStrength(s) && (S.d.results[`${s.id}_${pid}`] || {}).status !== 'done' ? 'gym' : 'rpe' })}>
          <${TypeTag} type=${s.type} small /><div class="grow"><b>${sessionTitle(s)}</b><span class="muted small">${isMine(s) ? 'Pro tebe · ' : ''}${relDay(s.date)}${s.start ? ' · ' + s.start : ''}${x === 'done' ? ' · hotovo' : x === 'half' ? ' · rozcvičeno' : ''}</span></div>
          <span class="btn btn-primary btn-sm">${x === 'done' ? 'Upravit' : hasStrength(s) && (S.d.results[`${s.id}_${pid}`] || {}).status !== 'done' ? 'Začít' : 'Zapsat RPE'}</span></button>`; })}
        ${!nowList.length && html`<p class="muted small">Dnes ani zítra nemáš týmový trénink. Celý týden najdeš v záložce Plán.</p>`}
        ${typeof OwnIllnessCard === 'function' && html`<${OwnIllnessCard} />`}
        ${sport === 'silovka' && typeof OpenGymCard === 'function' && html`<${OpenGymCard} />`}
        ${sport === 'silovka' && html`<${TeamChallenge} pid=${pid} cat=${cat} />`}
        ${sport === 'florbal' && typeof LeagueTable === 'function' && html`<${LeagueTable} /><${PlayerStats} />`}
        ${sport === 'silovka' && html`<button type="button" class="pa-tile pa-start" onClick=${() => setTab('trenink')}><${Icon} n="dumbbell" /><div class="grow"><b>Trénuješ sám?</b><span class="muted small">Začni vlastní trénink nebo si vyber trénink od trenéra</span></div><${Icon} n="chevR" /></button>`}
      </div>`
    : tab === 'plan' ? html`<${PortalApp} fixedMe=${pid} />`
    : tab === 'trenink' ? html`<${PlayerTraining} pid=${pid} cat=${cat} onOpen=${setSelf} />`
    : tab === 'chat' ? html`<${PlayerChatTabs} />`
    : html`<${PlayerProfile} pid=${pid} c=${c} />`;
  return html`<div class="portal">
    <header class="p-h"><${Logo} /><div><b>${pr.name || c.name || playerName(pid)}</b><span>${cat ? catById(cat).name : 'Hráč'}</span></div><span class="grow"></span><${TodayBar} /><${SyncBadge} /></header>
    <main class="p-main"><div class="route-anim" key=${tab + (fs ? ':f' : '') + (well ? ':w' : '') + (self ? ':s' : '') + (formId ? ':r' : '')}><${ErrorGuard}>${body}<//></div></main>
    ${(fs || self) && html`<${RestTimer} />`}
    ${!owed && !fs && !self && !pref.get('pself-sid', null) && (pref.get('pa-flow', null) || {}).sid && S.d.sessions[pref.get('pa-flow', null).sid] && html`<${RunBar} title=${sessionTitle(S.d.sessions[pref.get('pa-flow', null).sid])} onOpen=${() => setFlow(pref.get('pa-flow', null))} />`}
    ${!fs && !self && pref.get('pself-sid', null) && html`<${RunBar} title=${(pref.get('pself-s', null) || { s: {} }).s.title} onOpen=${() => setSelf({ own: true })} />`}
    ${typeof OpenGymHost === 'function' && html`<${OpenGymHost} />`}
    ${!owed && !fs && !well && !self && (hasW || !pid) && html`<nav class="bnav pa-nav">${[['dnes', 'Dnes', 'home'], ['plan', 'Kalendář', 'cal'], ['trenink', 'Trénink', 'dumbbell'], ['chat', 'Chat', 'chat', unread], ['ja', 'Profil', 'users']].map(([id, l, i, n]) => html`<button type="button" class=${cls('bnav-i', tab === id && 'on')} onClick=${() => setTab(id)}><span class="bnav-ic"><${Icon} n=${i} size=${20} />${n > 0 && html`<span class="bnav-n">${n}</span>`}</span><span>${l}</span></button>`)}</nav>`}
  </div>`;
}

/* trenérská strana: přepis hráčem zadaného profilu, váhy, výšky a vlastních tréninků */
const pxOf = (pid) => (Object.entries(S.d.px).find(([, x]) => x && x.ok && x.pid === pid) || [])[0] || null;
function overloadList(s, log, pid) {
  const out = [];
  for (const b of (s && s.blocks) || []) for (const e0 of b.exercises || []) { const e = effectiveEx(e0, pid) || e0; (log[e0.id] || []).forEach((x, i) => { if (x && x.flag === 'hard') out.push(`${e.name} s${i + 1}: ${num(x.rir) != null ? 'RIR ' + x.rir : num(x.rpe) != null ? 'RPE ' + x.rpe : num(x.ms) != null ? x.ms + ' m/s' : ''}${e.targetRir != null && e.targetRir !== '' ? ' (plán RIR ' + e.targetRir + ')' : e.targetRpe ? ' (plán RPE ' + e.targetRpe + ')' : ''}`); }); }
  return out;
}
function syncPxSelf(uidv, px) {
  const pid = px.pid, p = S.d.players[pid]; if (!p) return;
  const inn = px.in || {};
  const pr = inn.p;
  if (pr && (pr._t || 0) > (p.selfT || 0)) {
    const f = { selfT: pr._t };
    const pos = pr.position === 'Útočník' ? 'Křídlo' : pr.position === 'Nevím' ? '' : pr.position;
    const vals = { birth: pr.birth, number: pr.number, position: pos, hand: pr.hand };
    for (const [k, v] of Object.entries(vals)) if (v && v !== p[k]) f[k] = v;
    if (f.birth) f.year = f.birth.slice(0, 4);
    patch('players', pid, f);
  }
  const ents = testEntries(pid);
  for (const [date, kg] of Object.entries(inn.bw || {})) {
    const v = num(kg); if (!v) continue; const id = 'self-bw-' + date;
    if (ents.some((e) => e.id === id && num(e.value) === v)) continue;
    saveTestEntry(pid, { id, date, mode: 'field', testId: 'bw', value: v, note: 'zapsal hráč' });
  }
  const lb = lastOf(inn.bw);
  if (lb && num(p.weight) !== lb.v && !ents.some((e) => e.testId === 'bw' && (e.date || '') > lb.date && !String(e.id).startsWith('self-'))) patch('players', pid, { weight: lb.v });
  for (const [date, cm] of Object.entries(inn.h || {})) {
    const v = num(cm); if (!v) continue; const id = 'self-h-' + date;
    if (ents.some((e) => e.id === id && num(e.heightCm) === v)) continue;
    saveTestEntry(pid, { id, date, mode: 'growth', heightCm: v, note: 'zapsal hráč' });
  }
  const lh = lastOf(inn.h);
  if (lh && num(p.height) !== lh.v && !ents.some((e) => e.mode === 'growth' && (e.date || '') > lh.date && !String(e.id).startsWith('self-'))) patch('players', pid, { height: lh.v });
  for (const [fid, w] of Object.entries(inn.f || {})) {
    if (!w) continue;
    const sid = 'self_' + fid; const s = S.d.sessions[sid];
    if (w.deleted) { if (s && s.self) { del('sessions', sid); if (S.d.results[sid + '_' + pid]) del('results', sid + '_' + pid); } continue; }
    if (!w.done || (s && (s.selfT || 0) >= (w._t || 0))) continue;
    const exs = (w.exs || []).filter((e) => e && e.name);
    const blocks = [{ id: 'b0', title: w.tplTitle ? 'Podle šablony · ' + w.tplTitle : 'Vlastní trénink hráče', notes: '', exercises: exs.map((e, i) => ({ id: 'e' + i, name: e.name, notes: e.plan || '', track: e.track || ['kg', 'reps'], sets: (e.sets || []).map((x, k) => ({ id: 's' + k, reps: x.reps != null ? String(x.reps) : '', seconds: x.sec != null ? String(x.sec) : '', weightKg: '' })) })) }];
    put('sessions', sid, { type: 'gym', cat: p.cat, date: w.date || today(), start: '', duration: num(w.min) || null, title: `${w.title || 'Vlastní trénink'} · ${pubName(p)}`, focus: w.note || '', status: 'done', published: false, playerIds: [pid], blocks, items: [], self: true, selfT: w._t, tplId: w.tplId || '', selfBy: uidv,
      rpe: num(w.rpe) != null ? { [pid]: { rpe: num(w.rpe), min: num(w.min) || 0, at: w._t, self: true } } : {}, attendance: { [pid]: 'present' }, createdAt: w._t });
    put('results', sid + '_' + pid, { sessionId: sid, pid, date: w.date || today(), status: 'done', log: Object.fromEntries(exs.map((e, i) => ['e' + i, (e.sets || []).map((x) => ({ ...x, kg: x.kg ?? '', reps: x.reps ?? '', done: x.done !== false }))])), rpe: num(w.rpe), min: num(w.min), doneAt: w._t, _t: w._t, src: 'player' });
    const sover = exs.flatMap((e) => (e.sets || []).map((x, i) => (x && x.flag === 'hard' ? `${e.name} s${i + 1}${num(x.rir) != null ? ': RIR ' + x.rir : num(x.rpe) != null ? ': RPE ' + x.rpe : ''}` : null)).filter(Boolean));
    if (!s && (w._t || 0) > Date.now() - 864e5) { muteDepth--; try { logEvent({ topic: 'sc', pid, cat: p.cat, title: `${sover.length ? 'Přetížení ve vlastním tréninku' : 'Vlastní trénink'} · ${p.name}`, text: sover.length ? sover.slice(0, 3).join(' · ') : `${w.title || ''}${num(w.rpe) != null ? ' · RPE ' + w.rpe : ''}${num(w.min) ? ' · ' + w.min + ' min' : ''}`, link: 't-' + sid, level: sover.length ? 'high' : 'normal' }, 'self/' + sid); } finally { muteDepth++; } }
  }
}
