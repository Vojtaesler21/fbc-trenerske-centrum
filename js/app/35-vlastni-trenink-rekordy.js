"use strict";
/* ============================================================
   35 · VLASTNÍ TRÉNINK, ZÁPIS SÉRIÍ, REKORDY A ŽEBŘÍČEK, MŮJ TRÉNINK (trenér)
   Převzato z aplikace BTP SERVICES a upraveno pro FBC (bez readiness a relay).
   ============================================================ */
/* náhrady za části BTP, které FBC nemá */
function gymAdj() { return { f: 1, notes: [] }; }
function ownLib() { const src = Object.keys(S.d.gymex || {}).length ? Object.entries(S.d.gymex) : Object.entries(((S.d.pub && S.d.pub._lib) || {}).items || {}); return src.filter(([, g]) => g && g.name).map(([id, g]) => ({ id, name: g.name, cat: (g.category || '').split(' · ')[0], b: typeof exBody === 'function' ? exBody(g) : '', fo: focusOf(g), fields: [...fieldsOf(g)], effort: g.effort || '', maxRef: g.maxRef || '', videoUrl: safeUrl(g.videoUrl) || '', pend: g.status === 'pending', sets: (g.defaultSets || []).slice(0, 6) })).sort((a, b) => czSort(a.name, b.name)); }
function ownSend() { toast('Uložení vlastního tréninku tu není dostupné.', 'warn'); }
const LOGF = [['kg', 'Váha', 'kg'], ['reps', 'Opakování', 'op.'], ['eff', 'RIR / RPE', ''], ['sec', 'Čas', 's'], ['ms', 'Rychlost', 'm/s'], ['band', 'Guma', ''], ['pct', '% z 1RM', '%'], ['m', 'Vzdálenost', 'm'], ['tut', 'Čas pod napětím', 's'], ['cm', 'Výška / délka skoku', 'cm'], ['hr', 'Tep', 'bpm'], ['w', 'Výkon (W)', 'W'], ['rest', 'Pauza', 's'], ['pain', 'Bolest 0–10', ''], ['note', 'Poznámka', '']];
/* co se zapisuje podle zaměření cviku (když ho trenér nenastavil ručně) */
const FOCUS_FIELDS = { me: ['kg', 'reps'], de: ['kg', 'reps', 'ms', 'band'], hyp: ['kg', 'reps', 'eff'] };
function focusFieldsOf(e) {
  if (!e || (Array.isArray(e.track) && e.track.length)) return null;
  let fo = ''; try { const g = (typeof libEx === 'function' && e.name && libEx(e.name)) || e; if (g && Array.isArray(g.fields) && g.fields.length) return null; fo = focusOf(g); } catch {}
  return FOCUS_FIELDS[fo] || null;
}
function fieldsOf(e) {
  if (e && Array.isArray(e.fields) && e.fields.length) { const f = new Set(e.fields); if (methodOf(e) === 'de') f.add('ms'); return f; } // DE vždy s m/s (i rozběhnuté tréninky)
  const ff = focusFieldsOf(e); if (ff) return new Set(ff);
  const tr = trackOf(e); const arr = Array.isArray(tr) ? tr : ['kg', 'reps']; const f = new Set(); // FBC: track = seznam polí (kg, reps, rpe, rir, pct, ms, sec)
  for (const k of arr) { if (k === 'rpe' || k === 'rir') f.add('eff'); else if (['kg', 'reps', 'pct', 'ms', 'sec'].includes(k)) f.add(k); } if (e && e.vbt) f.add('ms'); if (e && e.tut) f.add('tut'); if (!f.size) { f.add('kg'); f.add('reps'); } if (!f.has('eff') && (f.has('kg') || f.has('reps'))) f.add('eff');
  return f;
}
const trackForFbc = (set, effort) => ['kg', 'reps', 'pct', 'ms', 'sec', 'band'].filter((k) => set.has(k)).concat(set.has('eff') ? [effort === 'rir' ? 'rir' : 'rpe'] : []);
const fieldsPatch = (set, effort) => ({ fields: LOGF.map((x) => x[0]).filter((k) => set.has(k)), track: trackForFbc(set, effort), vbt: set.has('ms'), tut: set.has('tut') });
const fieldsTxt = (e) => { const f = fieldsOf(e); return LOGF.filter(([k]) => f.has(k)).map(([k, l]) => (k === 'eff' ? ((e && e.effort) === 'rir' ? 'RIR' : 'RPE') : l)).join(' · '); };
function FieldPicker({ e, onChange, label = 'Co se zapisuje' }) {
  const f = fieldsOf(e);
  const tog = (k) => { const n = new Set(f); if (n.has(k)) n.delete(k); else { n.add(k); if (k === 'pct') n.add('kg'); } if (!n.size) return toast('Nech zapnutou aspoň jednu hodnotu', 'warn'); onChange(fieldsPatch(n)); };
  return html`<div class="fpick" role="group" aria-label=${label}><span class="fpick-l">${label}</span><div class="fpick-c">${LOGF.map(([k, l]) => html`<button type="button" class=${cls('fchip', f.has(k) && 'on')} aria-pressed=${f.has(k)} onClick=${() => tog(k)}><${Icon} n=${f.has(k) ? 'check' : 'plus'} size=${12} />${l}</button>`)}</div>
    ${f.has('eff') && html`<${Seg} small value=${e.effort || 'rpe'} onChange=${(v) => onChange({ effort: v })} options=${[['rpe', 'RPE'], ['rir', 'RIR']]} />`}
    ${f.has('pct') && html`<span class="muted small">% z 1RM se dopočítá samo z váhy a maxima hráče.</span>`}</div>`;
}
const pubEx = (e) => ({ id: e.id, name: e.name, notes: e.notes || '', videoUrl: safeUrl(e.videoUrl) || '', tempo: e.tempo || '', restSeconds: e.restSeconds || null, targetRpe: e.targetRpe || null, targetVel: e.vbt ? e.targetVel || null : null, sets: (e.sets || []).map((x) => ({ reps: x.reps || '', weightKg: x.weightKg || '', pct: x.pct || '', seconds: x.seconds || '', distanceM: x.distanceM || '', label: x.label || '' })), method: methodOf(e), accom: e.accom || '', fields: [...fieldsOf(e)], track: trackOf(e), effort: e.effort || 'rpe', targetRir: e.targetRir ?? null, tut: !!e.tut, tutTarget: e.tutTarget || null, vbt: !!e.vbt, maxRef: e.maxRef || '' });
const pubBlocks = (blocks) => (blocks || []).map((b) => ({ title: b.title || '', notes: b.notes || '', exercises: (b.exercises || []).map(pubEx) }));
function cleanOwnBlocks(bl) {
  return (Array.isArray(bl) ? bl : []).slice(0, 8).map((b) => ({ id: uid(), title: String(b.title || '').slice(0, 60), notes: '', exercises: (Array.isArray(b.exercises) ? b.exercises : []).slice(0, 20).map((e) => {
    const f = new Set((Array.isArray(e.fields) ? e.fields : []).filter((k) => LOGF.some((x) => x[0] === k))); if (!f.size) { f.add('kg'); f.add('reps'); }
    return { id: String(e.id || uid()).slice(0, 40), name: String(e.name || 'Cvik').slice(0, 80), notes: String(e.notes || '').slice(0, 300), videoUrl: safeUrl(e.videoUrl) || '', maxRef: String(e.maxRef || '').slice(0, 80), effort: e.effort === 'rir' ? 'rir' : 'rpe', ...fieldsPatch(f),
      sets: (Array.isArray(e.sets) ? e.sets : []).slice(0, 12).map((x) => ({ id: uid(), reps: String(x.reps || '').slice(0, 10), pct: String(x.pct || '').slice(0, 6), weightKg: String(x.weightKg || '').slice(0, 8), seconds: String(x.seconds || '').slice(0, 6), distanceM: '' })) };
  }) }));
}

const ownEx = (g) => ({ id: 'e' + uid(), name: g.name, fields: g.fields && g.fields.length ? g.fields : FOCUS_FIELDS[g.fo] || ['kg', 'reps', 'eff'], effort: g.effort || (g.fo === 'hyp' ? 'rir' : 'rpe'), maxRef: g.maxRef || '', videoUrl: g.videoUrl || '', notes: '', sets: (g.sets && g.sets.length ? g.sets : [{ reps: '8' }, { reps: '8' }, { reps: '8' }]).map((x) => ({ reps: x.reps || '', pct: x.pct || '', seconds: x.seconds || '' })) });
function OwnWorkout({ startFlow, onCreate, open }) {
  const info = (S.d.pub && S.d.pub._info) || {}; const tpls = onCreate ? Object.entries(S.d.gymtpl || {}).filter(([, t]) => t && t.active !== false && (t.blocks || []).some((b) => (b.exercises || []).length)).map(([id, t]) => ({ id, title: t.title || 'Trénink', desc: t.desc || '', level: t.level || '', blocks: pubBlocks(t.blocks) })) : info.gymTpl || [];
  const [st, setSt] = useState(open ? { step: 'pick' } : null); // null | {step:'pick'} | {step:'build', title, blocks, tpl}
  const [pickFor, setPickFor] = useState(null);
  const letters = 'ABCDEFGH';
  if (!st) return html`<button type="button" class="own-cta" onClick=${() => setSt({ step: 'pick' })}><span class="own-cta-i"><${Icon} n="play" size=${20} /></span><span class="grow"><b>Zahájit vlastní trénink</b><span class="small">${tpls.length ? 'Připravené tréninky od trenéra, nebo si poskládej svůj' : 'Poskládej si trénink z cviků A / B / C'}</span></span><${Icon} n="chevR" /></button>`;
  const fresh = () => setSt({ step: 'build', title: 'Vlastní trénink', blocks: ['A', 'B', 'C'].map(() => ({ id: uid(), title: '', exercises: [] })) });
  const useTpl = (t) => setSt({ step: 'build', title: t.title, tpl: t.id, blocks: (t.blocks || []).map((b) => ({ id: uid(), title: b.title, exercises: (b.exercises || []).map((e) => ({ ...e, id: 'e' + uid(), sets: (e.sets || []).map((x) => ({ reps: x.reps || '', pct: x.pct || '', seconds: x.seconds || '' })) })) })) });
  if (st.step === 'pick') return html`<section class="own">
    ${!open && html`<header class="own-h"><b class="grow">Vlastní trénink</b><button type="button" class="link" onClick=${() => setSt(null)}>Zavřít</button></header>`}
    <${PlanFileOpen} onPlan=${(p) => setSt({ step: 'build', title: p.title || 'Trénink', blocks: (p.blocks || [{ title: '', exs: p.exs || [] }]).map((b) => ({ id: uid(), title: b.title || '', exercises: (b.exs || []).map((e) => ({ ...ownEx({ name: e.name, fields: e.fields, effort: e.effort }), sets: (e.sets && e.sets.length ? e.sets : [{}]).map((x) => ({ reps: x.reps || '', pct: '', seconds: x.sec || '', weightKg: x.kg || '' })) })) })) })} />
    <button type="button" class="own-new" onClick=${fresh}><${Icon} n="plus" size=${18} /><span class="grow"><b>Poskládat si sám</b><span class="muted small">Vybereš cviky do bloků A / B / C</span></span><${Icon} n="chevR" /></button>
    ${tpls.length > 0 && html`<div class="eyebrow">Připravené tréninky</div><div class="tpl-grid">${tpls.map((t, i) => html`<button type="button" class="tpl-c" style=${`--i:${i}`} onClick=${() => useTpl(t)}><b>${t.title}</b>${(t.level || t.desc) && html`<span class="muted small">${[t.level, t.desc].filter(Boolean).join(' · ')}</span>`}<span class="abc">${(t.blocks || []).map((b, bi) => html`<i title=${b.title}><b>${letters[bi]}</b>${(b.exercises || []).length}</i>`)}</span></button>`)}</div>`}
  </section>`;
  const setBlocks = (blocks) => setSt({ ...st, blocks });
  const updEx = (bi, ei, f) => setBlocks(st.blocks.map((b, i) => (i !== bi ? b : { ...b, exercises: b.exercises.map((e, j) => (j === ei ? { ...e, ...f } : e)) })));
  const n = st.blocks.reduce((a, b) => a + b.exercises.length, 0);
  const start = () => {
    if (!n) return toast('Přidej aspoň jeden cvik', 'warn');
    const id = 'own' + uid(); const d = new Date();
    const ev = { kind: 'gym', type: 'gym', date: today(), start: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), title: (st.title || 'Vlastní trénink').slice(0, 80), tpl: st.tpl || '', at: Date.now(),
      blocks: st.blocks.filter((b) => b.exercises.length).map((b) => ({ title: b.title || '', exercises: b.exercises.map((e) => ({ id: e.id, name: e.name, fields: e.fields, effort: e.effort, maxRef: e.maxRef || '', videoUrl: e.videoUrl || '', notes: e.notes || '', sets: e.sets })) })) };
    if (onCreate) { onCreate(id, ev); setSt(null); startFlow({ id }); return; }
    ownSend({ e: { [id]: ev } });
    setSt(null); const s = S.d.sessions[id]; if (s) startFlow({ ...s, id }); else toast('Trénink uložen, najdeš ho v seznamu', 'ok');
  };
  return html`<section class="own">
    <header class="own-h"><button type="button" class="link" onClick=${() => setSt({ step: 'pick' })}><${Icon} n="chevL" /> ${open ? 'Jiný trénink' : 'Zpět'}</button><span class="grow"></span><span class="muted small">${plural(n, 'cvik', 'cviky', 'cviků')}</span></header>
    <input class="inp own-t" value=${st.title} aria-label="Název tréninku" onInput=${(ev) => setSt({ ...st, title: ev.target.value })} />
    ${st.blocks.map((b, bi) => html`<div class="own-b" key=${b.id}>
      <div class="own-bh"><span class="gblock-l">${letters[bi]}</span><input class="inp own-bt" value=${b.title} placeholder=${`Blok ${letters[bi]}`} onInput=${(ev) => setBlocks(st.blocks.map((x, i) => (i === bi ? { ...x, title: ev.target.value } : x)))} /></div>
      ${b.exercises.map((e, ei) => html`<div class="own-e" key=${e.id}><span class="gex-code">${letters[bi]}${ei + 1}</span><div class="grow"><b>${e.name}</b><span class="muted small">${fieldsTxt(e)}</span></div>
        <label class="own-n"><input class="inp k-inp" inputMode="numeric" value=${e.sets.length} aria-label="Počet sérií" onChange=${(ev) => { const k = clamp(num(ev.target.value) || 1, 1, 12); updEx(bi, ei, { sets: Array.from({ length: k }, (_, i) => e.sets[i] || { ...(e.sets[e.sets.length - 1] || {}) }) }); }} /><span>sérií</span></label>
        ${fieldsOf(e).has('reps') && html`<label class="own-n"><input class="inp k-inp" value=${(e.sets[0] || {}).reps || ''} aria-label="Opakování" onChange=${(ev) => updEx(bi, ei, { sets: e.sets.map((x) => ({ ...x, reps: ev.target.value })) })} /><span>op.</span></label>`}
        <button type="button" class="btn btn-ghost btn-sm btn-icon" aria-label="Odebrat cvik" onClick=${() => setBlocks(st.blocks.map((x, i) => (i === bi ? { ...x, exercises: x.exercises.filter((_, j) => j !== ei) } : x)))}><${Icon} n="x" size=${15} /></button></div>`)}
      <button type="button" class="own-add" onClick=${() => setPickFor(bi)}><${Icon} n="plus" size=${15} />Přidat cvik do ${letters[bi]}</button>
    </div>`)}
    <div class="row gap-s wrap">${st.blocks.length < 8 && html`<${Btn} small icon="plus" onClick=${() => setBlocks([...st.blocks, { id: uid(), title: '', exercises: [] }])}>Blok ${letters[st.blocks.length]}<//>`}</div>
    <${Btn} kind="primary" full icon="play" onClick=${start}>Začít trénink<//>
    <${Btn} icon="download" onClick=${() => sharePlanFile(blocksToPlan(st.title, st.blocks))}>Uložit do souboru / poslat<//>
    ${pickFor != null && html`<${ExPickSheet} block=${pickFor} onClose=${() => setPickFor(null)} onPick=${(e) => { setBlocks(st.blocks.map((x, i) => (i === pickFor ? { ...x, exercises: [...x.exercises, e] } : x))); setPickFor(null); }} />`}
  </section>`;
}


function TrainingLog({ pid, onOpen }) {
  const t = today();
  const list = sessionsList(true).filter((s) => (s.playerIds || []).includes(pid) && s.date && s.date <= t && OFF_ICE.includes(s.type)).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
  const [sel, setSel] = useState(null);
  const day = sel || (list[0] && list[0].date) || t;
  const d0 = fromISO(day); const cells = Array.from({ length: 42 }, (_, i) => addDays(weekStart(toISO(new Date(d0.getFullYear(), d0.getMonth(), 1))), i));
  const shift = (n) => { const m = toISO(new Date(d0.getFullYear(), d0.getMonth() + n, 1)); const hit = list.find((s) => s.date.slice(0, 7) === m.slice(0, 7)); setSel(hit ? hit.date : m); };
  const byDate = {}; for (const s of list) (byDate[s.date] = byDate[s.date] || []).push(s);
  const stav = (s) => (S.d.results[`${s.id}_${pid}`] || {}).status;
  const vol = (r) => Object.values((r && r.log) || {}).flat().reduce((a, x) => a + (x && x.done && !x.wu ? (num(x.kg) || 0) * (num(x.reps) || 0) : 0), 0);
  const own = list.filter((s) => (s.src === 'client' || s.src === 'self' || s.own) && (s.blocks || []).length).length;
  return html`<${Card} title="Odcvičené tréninky" eyebrow=${`${list.length} celkem · ${own} vlastních`}>
    ${list.length ? html`<div class="calbar"><div class="row gap-s"><${Btn} icon="chevL" title="Předchozí měsíc" onClick=${() => shift(-1)} /><h2 class="calbar-t">${MONTHS[d0.getMonth()]} ${d0.getFullYear()}</h2><${Btn} icon="chevR" title="Další měsíc" onClick=${() => shift(1)} /></div></div>
    <div class="month tcal"><div class="month-h">${DAYS.map((d) => html`<span>${d}</span>`)}</div><div class="month-g">${cells.map((d) => { const items = byDate[d] || []; return html`<button type="button" class=${cls('mday', fromISO(d).getMonth() !== d0.getMonth() && 'is-out', d === t && 'is-today', d === day && 'is-sel')} aria-pressed=${d === day} aria-label=${`${fmtShort(d)}, tréninků: ${items.length}`} onClick=${() => setSel(d)}><span class="mday-n">${fromISO(d).getDate()}</span><span class="tdots">${items.map((s) => html`<i class=${stav(s) === 'done' ? 'ok' : stav(s) ? 'warn' : ''}></i>`)}</span></button>`; })}</div></div>
    <div class="tlog">${(byDate[day] || []).map((s) => { const r = S.d.results[`${s.id}_${pid}`] || {}; const rp = (s.rpe && s.rpe[pid]) || {}; const v = vol(r); const mine = (s.src === 'client' || s.src === 'self' || s.own) && (s.blocks || []).length;
      return html`<button type="button" class="tlog-i" onClick=${() => (onOpen ? onOpen(s) : go('t-' + s.id))}><span class="tlog-d"><b>${fmtShort(s.date)}</b><span>${s.start || ''}</span></span><span class="grow"><b>${sessionTitle(s)}</b><span class="muted small">${[SESSION_TYPES[s.type] && SESSION_TYPES[s.type].label, (s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0) ? plural((s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0), 'cvik', 'cviky', 'cviků') : '', v ? fmtNum(v, 0) + ' kg objem' : '', rp.rpe != null ? 'RPE ' + rp.rpe : ''].filter(Boolean).join(' · ')}</span></span>
        ${mine ? html`<${Pill} tone="info">vlastní<//>` : html`<${Pill} tone="mute">od trenéra<//>`}<${Pill} tone=${r.status === 'done' ? 'ok' : r.status ? 'warn' : 'mute'}>${r.status === 'done' ? 'zapsáno' : r.status ? 'rozepsáno' : 'bez zápisu'}<//></button>`; })}${!byDate[day] && html`<p class="muted small">${fmtShort(day)}: žádný trénink.</p>`}</div>`
      : html`<${Empty} icon="dumbbell" title="Zatím žádný odcvičený trénink">Tréninky, které hráč odcvičí (zadané i vlastní), se tu objeví automaticky.<//>`}
  <//>`;
}

const LF_HEAD = { kg: 'KG', pct: '% 1RM', reps: 'OP.', sec: 'S', m: 'M', eff: 'RPE', ms: 'M/S', band: 'GUMA', tut: 'TUT', cm: 'CM', hr: 'BPM', w: 'W', rest: 'PAUZA', pain: 'BOLEST' };
const fmtDur = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
function prevSetsFor(pid, name, sid) {
  const key = (name || '').trim().toLowerCase(); if (!key) return null;
  const rs = resultsOf(pid).filter((r) => r && r.pid === pid && r.sessionId !== sid && r.log).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.doneAt || 0) - (a.doneAt || 0));
  for (const r of rs) {
    const s = S.d.sessions[r.sessionId]; const exs = [...((s && s.blocks) || []).flatMap((b) => b.exercises || []), ...(r.extra || [])];
    const e = exs.find((x) => ((effectiveEx(x, pid) || x).name || '').trim().toLowerCase() === key);
    if (e && (r.log[e.id] || []).some((x) => x.done)) return r.log[e.id];
  }
  return null;
}
const prevTxt = (x) => (!x || !x.done ? '—' : num(x.kg) && x.reps ? `${fmtNum(num(x.kg), 1)}kg × ${x.reps}` : x.reps ? `× ${x.reps}` : num(x.sec) ? x.sec + ' s' : num(x.m) ? x.m + ' m' : '✓');
const BODY_CZ = { upper: 'Horní polovina', lower: 'Dolní polovina', core: 'Trup', mob: 'Mobilita' };
const FOCUS_MAIN = ['me', 'de', 'hyp', 'gpp', 'joint', 'reactive'];
function liftEvents(pid) {
  const out = [];
  for (const r of resultsOf(pid)) {
    if (!r || r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId];
    const exs = [...((s && s.blocks) || []).flatMap((b) => b.exercises || []), ...(r.extra || [])];
    const date = r.date || (s && s.date) || '';
    for (const e of exs) {
      const nm = ((effectiveEx(e, pid) || e).name || '').trim(); if (!nm) continue;
      for (const x of r.log[e.id] || []) { if (!x || !x.done) continue; const kg = num(x.kg), reps = num(x.reps); if (!kg || !reps) continue; out.push({ m: methodOf(effectiveEx(e, pid) || e), date, at: r.doneAt || 0, sid: r.sessionId, name: nm, key: nm.toLowerCase(), kg, reps, e1: e1rm(kg, reps) || kg }); }
    }
  }
  if (S.mode === 'portal') { const have = new Set(out.map((e) => e.sid)); for (const row of (((S.d.pub || {})._info || {}).lev || [])) { const [date, sid, name, kg, reps] = row || []; if (!sid || have.has(sid) || !num(kg) || !num(reps)) continue; out.push({ date, at: 0, sid, name, key: String(name).toLowerCase(), kg: num(kg), reps: num(reps), e1: e1rm(kg, reps) || num(kg) }); } }
  return out.sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.at - b.at);
}
function exBests(pid, name, sid) {
  const key = (name || '').trim().toLowerCase(); const b = { kg: 0, e1: 0, reps: {} };
  for (const e of liftEvents(pid)) { if (e.key !== key || e.sid === sid) continue; b.kg = Math.max(b.kg, e.kg); b.e1 = Math.max(b.e1, e.e1); b.reps[e.kg] = Math.max(b.reps[e.kg] || 0, e.reps); }
  return b;
}
function prOf(b, x) {
  const kg = num(x.kg), reps = num(x.reps); if (!b || !kg || !reps || !(b.kg || b.e1)) return null;
  if (kg > b.kg + 0.01) return 'Váhový rekord';
  const e1 = e1rm(kg, reps) || kg; if (e1 > b.e1 + 0.1) return 'Rekord 1RM';
  const best = Math.max(0, ...Object.entries(b.reps).filter(([w]) => num(w) >= kg).map(([, r]) => r)); if (reps > best) return 'Rekord v opakováních';
  return null;
}
function prTimeline(pid) {
  const best = {}; const out = [];
  for (const e of liftEvents(pid)) { const b = best[e.key] || 0; if (b && e.e1 > b + 0.1) out.push({ ...e, prev: b, pct: ((e.e1 - b) / b) * 100 }); if (e.e1 > b) best[e.key] = e.e1; }
  return out.reverse();
}
const shortPerson = (p) => { if (p.self) { const nm = String(staffName(p.owner) || 'Trenér'); return (nm.includes('@') ? nm.split('@')[0] : nm) + ' · trenér'; } return String(p.name || 'Hráč').trim(); }; // celé jméno
let WB_CACHE = { at: 0, v: null };
function weekBoard(date = today()) {
  if (WB_CACHE.v && Date.now() - WB_CACHE.at < 30000 && WB_CACHE.d === date) return WB_CACHE.v;
  const ws = weekStart(date);
  const people = Object.entries(S.d.players).map(([id, p]) => ({ ...p, id })).filter((p) => (p.self || p.active !== false) && !p.noBoard);
  const rows = [];
  for (const p of people) {
    const ev = liftEvents(p.id); if (!ev.length) continue;
    const before = {}; const wk = {};
    for (const e of ev) { if (e.date < ws) before[e.key] = Math.max(before[e.key] || 0, e.e1); else if (e.date <= date) (wk[e.key] = wk[e.key] || []).push(e); }
    let abs = null, pct = null, up = null;
    for (const list of Object.values(wk)) {
      const top = list.reduce((m, e) => (e.e1 > m.e1 ? e : m)); const old = before[top.key];
      if (old && top.e1 > old + 0.1) { const d = top.e1 - old, pc = (d / old) * 100; if (!pct || pc > pct.v) pct = { v: pc, ex: top.name }; if (!up || d > up.v) up = { v: d, ex: top.name }; }
      const heavy = list.reduce((m, e) => (e.kg > m.kg ? e : m)); const oldKg = Math.max(0, ...ev.filter((e) => e.key === heavy.key && e.date < ws).map((e) => e.kg));
      if (heavy.kg > oldKg && (!abs || heavy.kg > abs.kg)) abs = heavy;
    }
    const wkEv = ev.filter((e) => e.date >= ws && e.date <= date);
    rows.push({ n: shortPerson(p), c: !!p.self, abs, pct, up, s: new Set(wkEv.map((e) => e.sid)).size, vol: wkEv.reduce((a, e) => a + e.kg * e.reps, 0) });
  }
  const v = { ws, we: addDays(ws, 6),
    abs: rows.filter((r) => r.abs).sort((a, b) => b.abs.kg - a.abs.kg).slice(0, 5).map((r) => ({ n: r.n, c: r.c, t: r.abs.name, v: `${fmtNum(r.abs.kg, 1)} kg × ${r.abs.reps}` })),
    pct: rows.filter((r) => r.pct).sort((a, b) => b.pct.v - a.pct.v).slice(0, 5).map((r) => ({ n: r.n, c: r.c, t: r.pct.ex, v: '+' + fmtNum(r.pct.v, 1) + ' %' })),
    up: rows.filter((r) => r.up).sort((a, b) => b.up.v - a.up.v).slice(0, 5).map((r) => ({ n: r.n, c: r.c, t: r.up.ex, v: '+' + fmtNum(r.up.v, 1) + ' kg' })),
    act: rows.filter((r) => r.s).sort((a, b) => b.s - a.s || b.vol - a.vol).slice(0, 5).map((r) => ({ n: r.n, c: r.c, t: fmtNum(r.vol / 1000, 1) + ' t objem', v: plural(r.s, 'trénink', 'tréninky', 'tréninků') })) };
  WB_CACHE = { at: Date.now(), d: date, v };
  return v;
}
const MEDAL = ['🥇', '🥈', '🥉', '4', '5'];
function WeekBoard({ b, me }) {
  if (!b) return null;
  const cats = [['abs', 'Absolutní rekord týdne', 'Nejtěžší překonaný rekord', 'trophy'], ['pct', 'Největší zlepšení', 'v procentech odhadu 1RM', 'pulse'], ['up', 'Nejvíc kil navíc', 'absolutní zlepšení 1RM', 'dumbbell'], ['act', 'Nejpilnější', 'nejvíc odcvičených tréninků', 'cal']];
  const any = cats.some(([k]) => (b[k] || []).length);
  return html`<section class="wb">
    <header class="wb-h"><div><span class="wb-e">Žebříček týdne</span><b>${fmtShort(b.ws)} – ${fmtShort(b.we)}</b></div><span class="wb-badge">🏆</span></header>
    ${any ? html`<div class="wb-g">${cats.map(([k, t, sub, ic], ci) => { const list = b[k] || []; return html`<div class="wb-c" style=${`--i:${ci}`}><div class="wb-ct"><${Icon} n=${ic} size=${16} /><span><b>${t}</b><em>${sub}</em></span></div>
      ${list.length ? html`<ol class="wb-l">${list.map((r, i) => html`<li class=${cls('wb-r', i === 0 && 'first', me && r.n === me && 'me')} style=${`--j:${i}`}><span class="wb-m">${MEDAL[i]}</span><span class="wb-n"><b>${r.n}</b><em>${r.t}</em></span><span class="wb-v">${r.v}</span></li>`)}</ol>` : html`<p class="wb-empty">Zatím nikdo. Buď první!</p>`}</div>`; })}</div>`
      : html`<p class="wb-empty">Tento týden zatím nikdo nezapsal trénink. První rekord bude tvůj!</p>`}
    <p class="wb-f">Počítá se z odcvičených sérií (váha × opakování).</p>
  </section>`;
}
function ProgressPanel({ pid, title = 'Moje zlepšení' }) {
  const ev = liftEvents(pid);
  if (!ev.length) return html`<${Card} title=${title} eyebrow="Rekordy a progres"><${Empty} icon="trophy" title="Zatím žádná data">Po prvním zapsaném tréninku tu uvidíš své rekordy a zlepšení.<//><//>`;
  const t = today(); const d28 = addDays(t, -28);
  const by = {}; for (const e of ev) { const x = (by[e.key] = by[e.key] || { name: e.name, best: 0, old: 0, n: 0, last: '' }); x.best = Math.max(x.best, e.e1); if (e.date < d28) x.old = Math.max(x.old, e.e1); x.n++; x.last = e.date; }
  const lifts = Object.values(by).sort((a, b) => b.n - a.n).slice(0, 8);
  const prs = prTimeline(pid).slice(0, 8);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(weekStart(t), -7 * (7 - i)));
  const wv = weeks.map((w) => ev.filter((e) => e.date >= w && e.date < addDays(w, 7)).reduce((a, e) => a + e.kg * e.reps, 0));
  const mx = Math.max(1, ...wv);
  return html`<${Card} title=${title} eyebrow=${`${prTimeline(pid).length} rekordů celkem`}>
    <div class="pp-vol">${wv.map((v, i) => html`<div class="pp-bar" style=${`--h:${(v / mx) * 100}%;--i:${i}`} title=${fmtNum(v, 0) + ' kg'}><i></i><span>${fmtShort(weeks[i]).replace(/\.\s*$/, '')}</span></div>`)}</div>
    <p class="muted small">Týdenní objem (kg × opakování) za posledních 8 týdnů.</p>
    <div class="pp-l">${lifts.map((x) => { const d = x.old ? ((x.best - x.old) / x.old) * 100 : null; return html`<div class="pp-r"><b>${x.name}</b><span class="tnum">≈1RM ${fmtNum(x.best, 1)} kg</span><span class=${cls('pp-d', d > 0 && 'up', d < 0 && 'down')}>${d == null ? 'nové' : (d > 0 ? '+' : '') + fmtNum(d, 1) + ' % za 4 t.'}</span></div>`; })}</div>
    ${prs.length > 0 && html`<div class="eyebrow">Poslední rekordy</div><div class="pp-prs">${prs.map((p, i) => html`<div class="pp-pr" style=${`--i:${i}`}><span class="pp-medal">🏅</span><span class="grow"><b>${p.name}</b><em>${fmtNum(p.kg, 1)} kg × ${p.reps} · ${fmtShort(p.date)}</em></span><span class="pp-up">+${fmtNum(p.pct, 1)} %</span></div>`)}</div>`}
  <//>`;
}
/* poslední osobní rekordy celého klubu */
function clubPrs(limit = 12) {
  const out = [];
  for (const [id, p] of Object.entries(S.d.players)) { if (!p || p.noBoard || (!p.self && p.active === false)) continue; for (const r of prTimeline(id).slice(0, 6)) out.push({ ...r, who: shortPerson({ ...p, id }), self: !!p.self }); }
  return out.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.pct - a.pct).slice(0, limit);
}
function ClubPrs({ limit = 12 }) {
  const list = clubPrs(limit);
  return html`<${Card} title="Poslední osobní rekordy" eyebrow="Celý klub">
    ${list.length ? html`<div class="pp-prs">${list.map((p, i) => html`<div class="pp-pr" style=${`--i:${i}`}><span class="pp-medal">🏅</span><span class="grow"><b>${p.who}</b><em>${p.name} · ${fmtNum(p.kg, 1)} kg × ${p.reps} · ${fmtShort(p.date)}</em></span><span class="pp-up">+${fmtNum(p.pct, 1)} %</span></div>`)}</div>`
      : html`<p class="muted small">Zatím žádný nový rekord.</p>`}
  <//>`;
}

let KG_FLUSH = null; // uloží rozepsanou sérii otevřeného tréninku hned
function KioskGym({ pid, s, sid, onFinish, coach }) {
  const rid = `${sid}_${pid}`;
  const existing = S.d.results[rid] || {};
  const [extra, setExtra] = useState(() => clone(existing.extra || []));
  const [xf, setXf] = useState(() => clone(existing.xf || {}));
  const [em, setEm] = useState(() => existing.em || {}); /* změněná metoda cviku (ME → HE, RM, DE…) */
  const [hid, setHid] = useState(() => existing.hid || []); /* odebrané/vyměněné cviky z plánu */
  const base = (s.blocks || []).flatMap((b, bi) => (b.exercises || []).map((e0, ei) => { const e = effectiveEx(e0, pid); return e ? { ...e, code: 'ABCDEFGHIJ'[bi] + (ei + 1), block: b.title, modNote: exMod(e0, pid) ? exMod(e0, pid).note || 'upraveno pro tebe' : '' } : null; }).filter((e) => e && !hid.includes(e.id)));
  const exs = [...base, ...extra.map((e, i) => ({ ...e, code: '+' + (i + 1), block: 'Navíc' }))].map((e) => (em[e.id] ? { ...e, method: em[e.id] } : e));
  const addEx = (e, h = hid) => { const ne = { id: e.id, name: e.name, fields: e.fields, effort: e.effort, maxRef: e.maxRef || '', videoUrl: e.videoUrl || '', notes: '', restSeconds: null, sets: e.sets }; const n = [...extra, ne]; setExtra(n); const nl = { ...log, [ne.id]: mkSets(ne) }; setLog(nl); save(nl, { extra: n, hid: h }); setAdding(false); setOpen(ne.id); if (grp) pairAddEx(grp, ne).then(() => toast('Cvik přidán i kamarádovi', 'ok')).catch(() => toast('Kamarádovi se cvik nepřidal', 'warn')); };
  const rms = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, best1RM(pid, maxRefOf(e))])), [pid, extra.length]);
  const adj = useMemo(() => Object.fromEntries(base.map((e) => [e.id, gymAdj(pid, s, e)])), [pid]);
  const prev = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, prevSetsFor(pid, e.name, sid)])), [pid, extra.length]);
  const bests = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, exBests(pid, e.name, sid)])), [pid, extra.length]);
  const mkSets0 = (e) => (e.sets && e.sets.length ? e.sets : [{}]).map((x) => ({ kg: '', reps: '', pkg: adjKg(setTargetKg(pid, maxRefOf(e), x), (adj[e.id] || {}).f || 1) ?? '', preps: fieldsOf(e).has('reps') ? normRange(x.reps) : '', sec: x.seconds || '', m: x.distanceM || '', done: false }));
  /* zahřívací série (W) před pracovními: Heavy Effort 2, Repetition Method 1 */
  const WU = { he: [0.5, 0.7], rm: [0.6] };
  const mkSets = (e) => { const a = mkSets0(e); const p = num(a[0] && a[0].pkg); return [...(WU[methodOf(e)] || []).map((q) => ({ kg: '', reps: '', pkg: p ? roundPlate(p * q) : '', preps: '5', sec: '', m: '', done: false, wu: true })), ...a]; };
  const [log, setLog] = useState(() => { const b0 = Object.fromEntries(exs.map((e) => [e.id, mkSets(e)])); return existing.log ? { ...b0, ...clone(existing.log) } : b0; });
  /* režim trenéra: úpravy jdou rovnou do plánu tréninku (hráči je uvidí hned), ne do osobních úprav hráče */
  const planEdit = (e, fn) => {
    const raw = (s.blocks || []).flatMap((b) => b.exercises || []).find((x) => x.id === e.id); if (!raw) return;
    const ne = fn(raw);
    patch('sessions', sid, { blocks: (s.blocks || []).map((b) => ({ ...b, exercises: (b.exercises || []).flatMap((x) => (x.id !== e.id ? [x] : ne ? [ne] : [])) })) });
    setLog((l) => { const n = { ...l }; delete n[e.id]; if (ne) n[ne.id] = mkSets(ne); return n; });
    if (ne) setOpen(ne.id);
  };
  /* trenér: série hráčů u cviku živě (z jejich výsledků) */
  const liveOf = (e) => { const rows = sessionPlayers(s).map((p) => ({ p, log: ((S.d.results[`${sid}_${p.id}`] || {}).log || {})[e.id] || [] })).filter((x) => x.log.some((y) => y.done)); return rows.length > 0 && html`<div class="live-res small"><b>Hráči živě</b>${rows.map(({ p, log }) => html`<div><b>${p.name}</b> ${log.filter((y) => y.done).map(pairSetTxt).join(' · ')}</div>`)}</div>`; };
  const planAddSet = (e) => planEdit(e, (r) => ({ ...r, sets: [...(r.sets || []), { ...((r.sets || [])[(r.sets || []).length - 1] || {}), id: uid() }] }));
  const rmSet = (e, k) => { const L = log[e.id] || []; const x = L[k]; if (!x) return; if (coach && !x.wu) { const wb = L.slice(0, k).filter((y) => y.wu).length; planEdit(e, (r) => ({ ...r, sets: (r.sets || []).filter((_, i) => i !== k - wb) })); } else setSets(e.id, L.filter((_, i) => i !== k)); };
  const coachPick = (p) => {
    const mk = (r) => ({ id: 'x' + uid(), name: p.name, fields: p.fields, effort: p.effort, maxRef: p.maxRef || '', videoUrl: p.videoUrl || '', notes: '', restSeconds: null, track: p.track, method: r && r.method, sets: ((r && r.sets && r.sets.length ? r.sets : p.sets) || [{}]).map((x) => ({ ...x, id: x.id || uid() })) });
    if (adding === true) { const bl = s.blocks || []; if (!bl.length) return setAdding(false); const ne = mk(null); patch('sessions', sid, { blocks: bl.map((b, i) => (i === bl.length - 1 ? { ...b, exercises: [...(b.exercises || []), ne] } : b)) }); setLog((l) => ({ ...l, [ne.id]: mkSets(ne) })); setOpen(ne.id); }
    else { const o = exs.find((x) => x.id === adding); if (o) planEdit(o, (r) => mk(r)); }
    setAdding(false);
  };
  const [startedAt] = useState(() => existing.startedAt || Date.now());
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(() => { const f = exs.find((e) => (log[e.id] || []).some((x) => !x.done)); return f ? f.id : null; });
  const [menu, setMenu] = useState(null); // eid | 'more'
  const [rest, setRest] = useState(null); // {until, total}
  const [adding, setAdding] = useState(false);
  const [prs, setPrs] = useState({});
  useEffect(() => liveJoin(), []);
  const [plates, setPlates] = useState(null); // {eid, k, init} – kotoučová kalkulačka pro sérii
  const [note, setNote] = useState(existing.note || '');
  /* trénink ve dvou */
  const [grp, setGrp] = useState(() => s.grp || pref.get('pair-' + sid, ''));
  const [mates, setMates] = useState([]);
  const [pairBusy, setPairBusy] = useState(false);
  const pairable = ['self', 'pself'].includes(s.src) || !!s.grp;
  const startPair = async () => { if (pairBusy) return; setPairBusy(true); try { const c = await pairStart(s.title, exs); pref.set('pair-' + sid, c); setGrp(c); toast('Trénink ve dvou založen — pozvi kamaráda', 'ok'); } catch { toast('Nepodařilo se založit trénink ve dvou', 'bad'); } setPairBusy(false); };
  const fromPlan = useRef(null);
  fromPlan.current = (plan) => {
    const have = new Set(exs.map((x) => String(x.id)));
    const add = (plan.exs || []).filter((x) => x && x.id && !have.has(String(x.id)));
    if (!add.length) return;
    const ne = add.map((x) => ({ id: x.id, name: x.name, fields: x.fields, effort: x.effort, maxRef: x.maxRef || '', videoUrl: x.videoUrl || '', notes: x.notes || '', restSeconds: null, sets: x.sets || [{}], by: x.by || '' }));
    const n = [...extra, ...ne]; setExtra(n);
    const nl = { ...log }; ne.forEach((x) => { nl[x.id] = mkSets(x); }); setLog(nl); save(nl, { extra: n });
    toast(ne.length === 1 ? `${ne[0].by || 'Kamarád'} přidal cvik: ${ne[0].name}` : `Přibylo ${ne.length} cviků od kamaráda`, 'ok');
  };
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (rest && now >= rest.until) { setRest(null); buzz && buzz([250, 120, 250]); typeof restBeep === 'function' && restBeep(); toast('Pauza skončila · další série', 'ok'); } }, [now]);
  const timer = useRef(null), waiting = useRef(null);
  const save = (next, f = {}, status = 'started') => {
    if (coach) return; // trenér si v živém pohledu hraje, nic se neukládá
    clearTimeout(timer.current);
    waiting.current = () => { waiting.current = null; clearTimeout(timer.current); const st = (S.d.results[rid] || {}).status === 'done' ? 'done' : status; const data = { log: next, lastAt: Date.now(), extra: f.extra || extra, xf: f.xf || xf, hid: f.hid || hid, em: f.em || em, note: f.note ?? note, startedAt, status: st }; S.d.results[rid] ? patch('results', rid, data) : put('results', rid, { sessionId: sid, pid, date: s.date, ...data }); };
    timer.current = setTimeout(waiting.current, 700);
  };
  /* odchod z tréninku nebo zhasnutí telefonu do 0,7 s po odškrtnutí: poslední série se uloží hned */
  useEffect(() => { const flush = () => waiting.current && waiting.current(); const hide = () => document.hidden && flush(); KG_FLUSH = flush; document.addEventListener('visibilitychange', hide); return () => { flush(); document.removeEventListener('visibilitychange', hide); if (KG_FLUSH === flush) KG_FLUSH = null; }; }, []);
  const upd = (eid, k, f) => {
    let next = { ...log, [eid]: log[eid].map((x, i) => (i === k ? { ...x, ...f } : x)) };
    if (('rir' in f || 'rpe' in f) && !log[eid][k].adjApplied) { const exo = exs.find((x) => x.id === eid); const d = exo ? inSessionAdj(exo, next[eid][k]) : 0; if (d) { next = { ...next, [eid]: next[eid].map((x, i) => (i === k ? { ...x, adjApplied: true } : i > k && !x.done && num(x.kg || phOf(exo, x, 'kg', i)) != null ? { ...x, kg: String(roundPlate(num(x.kg || phOf(exo, x, 'kg', i)) * (1 + d / 100))) } : x)) }; toast(`Další série ${d > 0 ? '+' : ''}${fmtNum(d, 1)} % podle ${'rir' in f ? 'RIR' : 'RPE'}`, d > 0 ? 'ok' : 'warn'); } }
    setLog(next); save(next);
    const st = next[eid][k]; const ex = exs.find((x) => x.id === eid);
    if (f.done === false && log[eid][k].pr) { next = { ...next, [eid]: next[eid].map((y, i) => (i === k ? { ...y, pr: null } : y)) }; setLog(next); save(next); }
    if (f.done && st.done && !st.wu) { // zahřívací série nehledá rekord ani nespouští pauzu
      const prl = prNow(bests[eid], next[eid].filter((y, i) => i !== k && y.done), st);
      if (!prl && ex && focusOf(libEx(ex.name) || ex) === 'me' && num(st.kg)) { const b = bests[eid] || {}; const goal = roundPlate(Math.max(num(st.kg), b.kg || 0) + 2.5); const ni = next[eid].findIndex((y, i) => i > k && !y.done); if (ni >= 0) { next = { ...next, [eid]: next[eid].map((y, i) => (i === ni ? { ...y, kg: String(goal), reps: y.reps || '1' } : y)) }; setLog(next); save(next); toast(b.kg ? `Rekord ${fmtNum(b.kg, 1)} kg zatím nepadl — další série ${fmtNum(goal, 1)} kg. Jdi na to! 💪` : `Další série ${fmtNum(goal, 1)} kg — stupňuj k maximu 💪`, b.kg ? 'warn' : 'ok'); } else if (b.kg) toast(`Rekord ${fmtNum(b.kg, 1)} kg zatím stojí. Přidej sérii a zkus ${fmtNum(goal, 1)} kg.`, 'warn'); }
      if (prl) { next = { ...next, [eid]: next[eid].map((y, i) => (i === k ? { ...y, pr: prl } : y)) }; setLog(next); save(next); setPrs({ ...prs, [eid + '_' + k]: prl }); buzz && buzz([30, 30, 80]); toast('🏅 ' + prl + ' · ' + (ex ? ex.name : '') + ' ' + fmtNum(num(st.kg), 1) + ' kg × ' + st.reps, 'ok'); livePR(pid, ex ? ex.name : '', st, prl); logEvent({ topic: 'tests', pid, cat: (S.d.players[pid] || {}).cat, title: `${prl} · ${playerName(pid)}`, text: `${ex ? ex.name : ''}: ${fmtNum(num(st.kg), 1)} kg × ${st.reps}`, link: 'h-' + pid }); }
      const rs = num(ex && ex.restSeconds) || num(pref.get('rest-default', 90)); const left = (next[eid] || []).some((y) => !y.done) || exs.some((x) => (next[x.id] || []).some((y) => !y.done)); if (rs && left) setRest({ until: Date.now() + rs * 1000, total: rs });
      if (next[eid].every((x) => x.done)) { const i = exs.findIndex((x) => x.id === eid); const nx = exs.slice(i + 1).find((x) => (next[x.id] || []).some((y) => !y.done)); if (nx) setTimeout(() => setOpen(nx.id), 350); }
    }
  };
  const setSets = (eid, arr) => { const next = { ...log, [eid]: arr }; setLog(next); save(next); };
  const fieldsFor = (e) => { const f = fieldsOf(e); const extraF = (xf[e.id] || []); return { cols: [...LF_ORDER.filter((k) => f.has(k) || extraF.some((c) => c.k === k)), ...extraF.filter((c) => c.k.startsWith('c_')).map((c) => c.k)], note: f.has('note') || extraF.some((c) => c.k === 'note') }; };
  const custom = (e) => Object.fromEntries((xf[e.id] || []).filter((c) => c.k.startsWith('c_')).map((c) => [c.k, c]));
  const addField = (eid, c) => { const cur = xf[eid] || []; if (cur.some((x) => x.k === c.k)) return; const n = { ...xf, [eid]: [...cur, c] }; setXf(n); save(log, { xf: n }); toast('Přidáno: ' + (c.l || LF_HEAD[c.k] || c.k), 'ok'); };
  const vol = exs.reduce((a, e) => a + (log[e.id] || []).reduce((b, x) => b + (x.done && !x.wu ? (num(x.kg) || 0) * (num(x.reps) || 0) : 0), 0), 0);
  const total = exs.reduce((a, e) => a + (log[e.id] || []).filter((x) => !x.wu).length, 0);
  const done = exs.reduce((a, e) => a + (log[e.id] || []).filter((x) => x.done && !x.wu).length, 0);
  const finish = () => { if (coach) return; clearTimeout(timer.current); waiting.current = null; const data = { log, extra, xf, hid, em, note, startedAt, status: 'done', doneAt: Date.now(), min: Math.round((Date.now() - startedAt) / 60000) }; S.d.results[rid] ? patch('results', rid, data) : put('results', rid, { sessionId: sid, pid, date: s.date, ...data }); onFinish(); };
  /* šedá nápověda v poli (jako Lyfta): kolik bylo minule, jinak plán trenéra; při psaní zmizí, při odškrtnutí se doplní */
  const phOf = (e, x, k, kidx) => { const pvx = ((prev[e.id] || [])[kidx]) || null; const pd = pvx && pvx.done ? pvx : null;
    return k === 'eff' ? (e.effort === 'rir' ? e.targetRir ?? '' : e.targetRpe ?? '') : k === 'tut' ? e.tutTarget ?? '' : k === 'kg' ? (pd && num(pd.kg) ? pd.kg : x.pkg ?? '') : k === 'reps' ? (pd && num(pd.reps) ? pd.reps : x.preps ?? '') : ''; };
  // u rozsahu „8–12“ se doplní spodní hranice (do opakování patří číslo, ne text)
  const fillPh = (e, x, kidx) => { const f = {}; for (const k of ['kg', 'reps']) { if ((x[k] ?? '') !== '') continue; const ph = String(phOf(e, x, k, kidx)); const m = ph.match(/^(\d+)\s*[-–]/); const v = num(ph) != null ? ph : m ? m[1] : ''; if (v !== '') f[k] = v; } return f; };
  const cell = (e, x, k, c, kidx) => {
    if (k === 'pct') return html`<span class="lf-ro">${rms[e.id] && num(x.kg) ? Math.round((num(x.kg) / rms[e.id]) * 100) + '%' : '—'}</span>`;
    const key = k === 'eff' ? (e.effort === 'rir' ? 'rir' : 'rpe') : k;
    const pvx = ((prev[e.id] || [])[kidx]) || null;
    const ph = phOf(e, x, k, kidx);
    if (k === 'band') return html`<input class="lf-in lf-band" value=${x.band ?? ''} placeholder=${(pvx && pvx.band) || 'guma'} aria-label="Guma" list="lf-bands" onInput=${(ev) => upd(e.id, kidx, { band: ev.target.value.slice(0, 20) })} />`;
    if (k === 'ms') return html`<input class="lf-in" inputMode="decimal" value=${x.ms ?? ''} placeholder=${String(ph)} aria-label="Rychlost m/s" onInput=${(ev) => upd(e.id, kidx, { ms: ev.target.value.replace(',', '.'), msr: '' })} />`;
    return html`<input class="lf-in" inputMode=${k === 'reps' || k === 'hr' || k === 'w' || k === 'rest' || k === 'pain' || k === 'tut' ? 'numeric' : 'decimal'} value=${x[key] ?? ''} placeholder=${String(ph)} aria-label=${(c && c.l) || LF_HEAD[k] || k} onInput=${(ev) => upd(e.id, kidx, { [key]: ev.target.value.replace(',', '.') })} />`;
  };
  const restLeft = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  return html`<div class="lf">
    <datalist id="lf-bands">${['mini', 'lehká', 'střední', 'silná', 'extra silná', 'dvojitá lehká', 'dvojitá střední'].map((b) => html`<option value=${b} />`)}</datalist>
    <div class="lf-bar"><span class="lf-clock"><${Icon} n="clock" size=${18} />${fmtDur(now - startedAt)}</span><span class="grow"></span><button type="button" class="lf-finish" onClick=${finish}>Hotovo</button></div>
    <div class="lf-prog"><i style=${`width:${total ? (done / total) * 100 : 0}%`}></i></div>
    <div class="lf-stats"><div><span>Délka</span><b class="lf-acc">${fmtDur(now - startedAt)}</b></div><div><span>Objem</span><b>${fmtNum(vol, 0)} kg</b></div><div><span>Série</span><b>${done}</b></div><div><span>Rekordy</span><b>${(() => { const c = Object.values(log).flat().filter((x) => x && x.done && x.pr).length; return (c ? '🏅 ' : '') + c; })()}</b></div></div>
    ${s.focus && html`<p class="lf-focus">${s.focus}</p>`}
    ${s.notesForPlayers && html`<div class="lf-msg" role="note"><b>📣 Vzkaz od trenéra</b><p>${s.notesForPlayers}</p></div>`}
    ${grp ? html`<${PairPanel} code=${grp} title=${s.title} exs=${exs} log=${log} onPlan=${(p) => fromPlan.current(p)} onMates=${setMates} />`
      : pairable && pairOk() && html`<button type="button" class="pair-start" disabled=${pairBusy} onClick=${startPair}><span class="pair-start-i">👥</span><span class="grow"><b>Trénink ve dvou</b><span class="muted small">Pozvi kamaráda — stejné cviky, každý své váhy</span></span><${Icon} n="chevR" /></button>`}
    ${exs.map((e) => { const sets = log[e.id] || []; const isOpen = open === e.id; const F = fieldsFor(e); const cus = custom(e); const pv = prev[e.id] || [];
      const sumTxt = (x) => [num(x.kg) ? fmtNum(num(x.kg), 1) + ' kg' : '', x.reps ? x.reps + ' op.' : '', num(x.sec) ? x.sec + ' s' : '', num(x.m) ? x.m + ' m' : '', num(x.ms) ? fmtNum(num(x.ms), 2) + ' m/s' : '', x.band ? 'guma ' + x.band : '', x.rpe ? 'RPE ' + x.rpe : x.rir ? 'RIR ' + x.rir : ''].filter(Boolean).join(' • ') || 'nezapsáno';
      return html`<section class=${cls('lf-ex', isOpen && 'open')} key=${e.id}>
        <header class="lf-eh"><button type="button" class="lf-thumb" onClick=${() => setOpen(isOpen ? null : e.id)} aria-label="Rozbalit cvik"><b>${e.code}</b></button>
          <button type="button" class="lf-et" onClick=${() => setOpen(isOpen ? null : e.id)}><b>${e.name}${typeof MethodChip === 'function' && html` <${MethodChip} e=${e} />`}</b>${!isOpen && html`<span class="lf-mini">${sets.map((x, k) => html`<span class=${cls('lf-ml', x.done && 'done')}>${x.done ? html`<i class="lf-ok"><${Icon} n="check" size=${12} /></i>` : ''}<em>${k + 1}</em>${sumTxt(x.done ? x : { ...x, kg: x.kg || x.pkg, reps: x.reps || x.preps })}${x.done && x.pr ? ' 🏅' : ''}</span>`)}</span>`}</button>
          ${(log[e.id] || []).some((x) => x.done && x.pr) && html`<span class="lf-pr">PR</span>`}<button type="button" class="lf-dots" aria-label="Možnosti cviku" onClick=${() => setMenu(e.id)}>•••</button></header>
        ${isOpen && html`<div class="lf-body">
          ${(e.notes || e.modNote) && html`<p class="lf-notes">${[e.modNote, e.notes].filter(Boolean).join(' · ')}</p>`}
          ${typeof MaxCycleHint === 'function' && html`<${MaxCycleHint} pid=${pid} e=${e} />`}
          ${(adj[e.id] || {}).notes && adj[e.id].notes.length > 0 && html`<p class="lf-adj"><${Icon} n="pulse" size=${14} />${adj[e.id].notes.join(' · ')}</p>`}
          <div class="lf-meta">${num(e.restSeconds) ? html`<span class="lf-rt"><${Icon} n="clock" size=${15} />Pauza ${e.restSeconds >= 60 ? fmtNum(e.restSeconds / 60, 1) + ' min' : e.restSeconds + ' s'}</span>` : ''}${e.tempo && html`<span>Tempo ${e.tempo}</span>`}${rms[e.id] ? html`<span>1RM ${fmtNum(rms[e.id], 1)} kg</span>` : ''}${repRangeOf(e) && html`<span class="lf-rr" title="Rozsah opakování">🎯 ${repRangeOf(e).join('–')} opak.</span>`}${safeUrl(e.videoUrl) && html`<a href=${safeUrl(e.videoUrl)} target="_blank" rel="noopener"><${Icon} n="play" size=${14} />Video</a>`}${F.cols.includes('kg') && typeof PlateCalc === 'function' && html`<button type="button" class="lf-plates" onClick=${() => { const k = Math.max(0, sets.findIndex((x) => !x.done)); const x = sets[k] || {}; setPlates({ eid: e.id, k, init: num(x.kg || phOf(e, x, 'kg', k)) || 20 }); }}>🏋️ Kotouče</button>`}<${PainBtn} ex=${e.name} /></div>
          ${typeof ExMaxSpark === 'function' && F.cols.includes('kg') && html`<${ExMaxSpark} pid=${pid} name=${e.name} />`}
          ${focusOf(libEx(e.name) || e) === 'me' && html`<${MePrGoal} b=${bests[e.id]} sets=${sets} />`}
          ${focusOf(libEx(e.name) || e) !== 'me' && (() => { const top = (pv || []).filter((x) => x && x.done && num(x.kg) && num(x.reps)).sort((a, b) => (e1rm(b.kg, b.reps) || 0) - (e1rm(a.kg, a.reps) || 0))[0]; if (!top) return bests[e.id] && bests[e.id].kg ? html`<p class="lf-goal">🎯 <span>Tvůj rekord: <b>${fmtNum(bests[e.id].kg, 1)} kg</b> · ≈1RM ${fmtNum(bests[e.id].e1, 1)} kg</span></p>` : null; const kg = num(top.kg), r = num(top.reps); return html`<p class="lf-goal">🎯 <span>Minule <b>${fmtNum(kg, 1)} kg × ${r}</b>. Dnes zkus <b>${fmtNum(kg, 1)} kg × ${r + 1}</b> nebo <b>${fmtNum(kg + 2.5, 1)} kg × ${r}</b>.</span></p>`; })()}
          ${grp && html`<${PairMateSets} mates=${mates} eid=${e.id} />`}
          <div class="lf-tbl" style=${`--cols:${F.cols.length}`}>
            <div class="lf-row lf-head"><span>#</span><span>MINULE</span>${F.cols.map((k) => html`<span>${cus[k] ? cus[k].l.toUpperCase() : k === 'eff' && e.effort === 'rir' ? 'RIR' : LF_HEAD[k]}</span>`)}<span></span></div>
            ${sets.map((x, k) => { const wb = sets.slice(0, k).filter((y) => y.wu).length; const plan = x.wu ? {} : (e.sets || [])[k - wb] || {}; return html`<div class=${cls('lf-row', x.done && 'done', x.done && x.pr && 'pr')}>
              <span class=${cls('lf-n', x.wu && 'is-wu')} role="button" tabindex="0" title="Klepni: zahřívací série ↔ pracovní" aria-label=${x.wu ? 'Zahřívací série, klepni pro pracovní' : 'Série ' + (k + 1 - wb) + ', klepni pro zahřívací'} onClick=${() => upd(e.id, k, { wu: !x.wu })}>${x.wu ? 'W' : plan.label ? plan.label.slice(0, 2) : k + 1 - wb}${x.done && x.pr ? html`<button type="button" class="lf-prb" title=${x.pr + ' · sdílet'} aria-label="Sdílet rekord jako obrázek" onClick=${(ev) => { ev.stopPropagation(); sharePR(e.name, x, pid); }}>🏅</button>` : ''}</span><span class="lf-prev">${prevTxt(pv[k])}</span>
              ${F.cols.map((c) => cell(e, x, c, cus[c], k))}
              <button type="button" class=${cls('lf-chk', x.done && 'on')} aria-pressed=${!!x.done} aria-label="Série hotová" onClick=${() => upd(e.id, k, x.done ? { done: false } : { ...fillPh(e, x, k), done: true })}><${Icon} n="check" size=${20} /></button>
              <button type="button" class="lf-del" aria-label="Smazat sérii" onClick=${() => { rmSet(e, k); toast('Série smazána'); }}><${Icon} n="trash" size=${18} /><span>Smazat</span></button>
              ${num(plan.pct) && (() => { const t = adjKg(setTargetKg(pid, maxRefOf(e), plan), (adj[e.id] || {}).f || 1); return html`<div class="lf-pctl"><b>${plan.pct} %</b>${num(t) ? html` = <b>${fmtNum(num(t), 1)} kg</b> podle tvého maxima` : html` <span class="muted">– zatím neznáme tvoje maximum</span>`}</div>`; })()}
              ${F.cols.includes('ms') && html`<${MsReps} x=${x} reps=${x.reps || plan.reps} onChange=${(v) => upd(e.id, k, v)} />`}
              ${F.note && html`<input class="lf-in lf-note" value=${x.note || ''} placeholder="Poznámka k sérii" onInput=${(ev) => upd(e.id, k, { note: ev.target.value.slice(0, 200) })} />`}
            </div>`; })}
          </div>
          <div class="lf-vid"><${VideoBtn} e=${e} /></div>
          ${coach && liveOf(e)}
          <button type="button" class="lf-add" onClick=${() => (coach ? planAddSet(e) : setSets(e.id, [...sets, { ...(sets[sets.length - 1] || {}), done: false, adjApplied: false, note: '' }]))}>+ Přidat sérii</button>
        </div>`}
      </section>`; })}
    <button type="button" class="lf-big lf-big-w" onClick=${() => setAdding(true)}>Přidat cvik</button>
    <button type="button" class="lf-big" onClick=${() => setMenu('more')}>Další</button>
    ${rest && html`<div class=${cls('lf-rest', restLeft <= 3 && 'end')} role="status"><span>Pauza</span><b>${fmtDur(restLeft * 1000)}</b><i style=${`width:${(restLeft / rest.total) * 100}%`}></i><button type="button" onClick=${() => setRest({ ...rest, until: rest.until + 15000, total: rest.total + 15 })}>+15 s</button><button type="button" onClick=${() => setRest(null)}>Přeskočit</button></div>`}
    ${plates && html`<${PlateCalc} init=${plates.init} onClose=${() => setPlates(null)} onUse=${(kg) => { upd(plates.eid, plates.k, { kg: String(kg) }); setPlates(null); }} />`}
    ${menu && html`<div class="lf-sheet-bg" onClick=${() => setMenu(null)}><div class="lf-sheet" onClick=${(ev) => ev.stopPropagation()}>${menu === 'more' ? html`
        <label class="lf-sh-note"><span>Poznámka k tréninku</span><textarea class="inp" rows="3" value=${note} placeholder="Jak ses cítil, co bolelo, co bylo těžké…" onInput=${(ev) => { setNote(ev.target.value.slice(0, 1000)); save(log, { note: ev.target.value.slice(0, 1000) }); }}></textarea></label>
        <button type="button" class="lf-sh-i" onClick=${() => { setMenu(null); setAdding(true); }}><span class="lf-sh-ic"><${Icon} n="plus" size=${20} /></span>Přidat cvik</button>
        ${!coach && html`<button type="button" class="lf-sh-i" onClick=${() => { setMenu(null); finish(); }}><span class="lf-sh-ic"><${Icon} n="check" size=${20} /></span>Dokončit trénink</button>`}`
      : (() => { const e = exs.find((x) => x.id === menu); if (!e) return null; const have = new Set(fieldsFor(e).cols.concat(fieldsFor(e).note ? ['note'] : []));
        return html`<div class="lf-sh-t">${e.name}</div><div class="lf-sh-l">Přidat hodnotu k zápisu</div>
          <div class="lf-chips">${LOGF.filter(([k]) => !have.has(k) && k !== 'pct' || (k === 'pct' && !have.has('pct'))).filter(([k]) => !have.has(k)).map(([k, l]) => html`<button type="button" class="fchip" onClick=${() => addField(e.id, { k })}><${Icon} n="plus" size=${12} />${l}</button>`)}</div>
          <form class="lf-own" onSubmit=${(ev) => { ev.preventDefault(); const l = ev.target.elements.l.value.trim().slice(0, 24); const u = ev.target.elements.u.value.trim().slice(0, 8); if (!l) return; addField(e.id, { k: 'c_' + normTxt(l).replace(/[^a-z0-9]+/g, '').slice(0, 16) + (Object.keys(xf).length + 1), l, u }); ev.target.reset(); }}><input name="l" class="inp" placeholder="Vlastní hodnota (např. Úhel, Výška boxu)" /><input name="u" class="inp lf-u" placeholder="jedn." /><button class="btn btn-primary btn-sm">Přidat</button></form>
          ${e.block !== 'Navíc' && (() => { const alt = altFor(e); return alt.length > 0 && html`<div class="lf-sh-l">Stroj obsazený? Náhrada</div><div class="lf-chips">${alt.map((a) => html`<button type="button" class="fchip alt-chip" onClick=${() => { addEx({ ...a, id: 'x' + uid(), sets: e.sets || a.sets }); setMenu(null); toast('Místo ' + e.name + ' cvičíš ' + a.name, 'ok'); }}>⇄ ${a.name}</button>`)}</div>`; })()}
          <button type="button" class="lf-sh-i" onClick=${() => { if (coach) planAddSet(e); else setSets(e.id, [...(log[e.id] || []), { done: false }]); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="plus" size=${20} /></span>Přidat sérii</button>
          ${(log[e.id] || []).length > 1 && html`<button type="button" class="lf-sh-i" onClick=${() => { rmSet(e, (log[e.id] || []).length - 1); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="x" size=${20} /></span>Odebrat poslední sérii</button>`}
          <div class="lf-sh-l">Metoda cviku</div><div class="lf-chips">${['me', 'he', 'rm', 'de', 'gpp'].map((m) => html`<button type="button" aria-pressed=${methodOf(e) === m} class=${cls('fchip', methodOf(e) === m && 'on')} onClick=${() => { if (coach) planEdit(e, (r) => ({ ...r, method: m })); else { const n = { ...em, [e.id]: m }; setEm(n); save(log, { em: n }); } toast(e.name + ': ' + METHODS[m].label, 'ok'); }}>${METHODS[m].label}</button>`)}</div>
          <div class="lf-sh-l">Rozsah opakování (nedokončené série)</div><input class="inp" inputmode="text" placeholder="např. 8-10" aria-label="Rozsah opakování" defaultValue=${((log[e.id] || []).find((x) => !x.done && !x.wu) || {}).preps || ''} onChange=${(ev) => { const v = ev.target.value.trim().slice(0, 10); if (coach) planEdit(e, (r) => ({ ...r, sets: (r.sets || []).map((x) => ({ ...x, reps: v })) })); else setSets(e.id, (log[e.id] || []).map((x) => (x.done ? x : { ...x, preps: v }))); }} />
          <button type="button" class="lf-sh-i" onClick=${() => { setMenu(null); setAdding(e.id); }}><span class="lf-sh-ic"><${Icon} n="edit" size=${20} /></span>Vyměnit cvik za jiný</button>
          ${e.block !== 'Navíc' && html`<button type="button" class="lf-sh-i lf-del" onClick=${() => { if (!confirm('Odebrat ' + e.name + ' z tréninku' + (coach ? ' pro všechny hráče' : '') + '?')) return; if (coach) { planEdit(e, () => null); setMenu(null); return; } const h = [...hid, e.id]; setHid(h); const nl = { ...log }; delete nl[e.id]; setLog(nl); save(nl, { hid: h }); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="trash" size=${20} /></span>Odebrat cvik</button>`}
          ${e.block === 'Navíc' && html`<button type="button" class="lf-sh-i lf-del" onClick=${() => { const n = extra.filter((x) => x.id !== e.id); setExtra(n); const nl = { ...log }; delete nl[e.id]; setLog(nl); save(nl, { extra: n }); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="trash" size=${20} /></span>Odebrat cvik</button>`}`; })()}
      <button type="button" class="lf-sh-close" onClick=${() => setMenu(null)}>Zavřít</button></div></div>`}
    ${adding && html`<${ExPickSheet} onClose=${() => setAdding(false)} onPick=${(p) => { if (coach) return coachPick(p); if (adding === true) return addEx(p); const o = exs.find((x) => x.id === adding); if (o && o.block === 'Navíc') { const n = extra.filter((x) => x.id !== o.id); setExtra(n); return addEx({ ...p, id: 'x' + uid(), sets: o.sets || p.sets }); } const h = [...hid, adding]; setHid(h); addEx({ ...p, id: 'x' + uid(), sets: (o && o.sets) || p.sets }, h); }} />`}
  </div>`;
}

const selfPidOf = () => 'self_' + (S.me.id || 'me');
function ensureSelf() { const id = selfPidOf(); if (!S.d.players[id]) put('players', id, { name: (staffName(S.me.id) || 'Trenér') + ' · můj trénink', cat: 'sen', catAuto: false, active: false, self: true, owner: S.me.id, createdAt: Date.now() }); return id; }
/* trénink / fyzio pro sebe nebo jiného trenéra: jednotka s playerIds [self_<uid>], trenér ji najde v Můj trénink */
function ensureSelfFor(u) { const id = 'self_' + u; if (!S.d.players[id]) put('players', id, { name: (staffName(u) || 'Trenér') + ' · můj trénink', cat: 'sen', catAuto: false, active: false, self: true, owner: u, createdAt: Date.now() }); return id; }
/* výběr trenérů do programu / tréninku: přidá jejich self_<uid> do playerIds (najdou to v Můj trénink) */
function CoachPick({ value, onChange, cat }) {
  const me = S.me.id || 'me';
  const coaches = [me, ...Object.entries(S.d.staff || {}).filter(([id, s]) => id !== me && s.role && s.role !== 'pending').map(([id]) => id)];
  const tog = (u) => { const id = u === me ? ensureSelf() : ensureSelfFor(u); const base = value.length || !cat ? value : playersList(cat).map((p) => p.id); onChange(base.includes(id) ? base.filter((x) => x !== id) : [...base, id]); };
  return html`<div class="ppick">${coaches.map((u) => html`<button type="button" aria-pressed=${value.includes('self_' + u)} class=${cls('chip', value.includes('self_' + u) && 'on')} onClick=${() => tog(u)}>${u === me ? 'Já' : staffName(u) || 'Trenér'}</button>`)}</div>`;
}
function CoachPlans({ pid, onStart }) {
  const [f, setF] = useState(null);
  const me = S.me.id || 'me';
  const coaches = [me, ...Object.entries(S.d.staff || {}).filter(([id, s]) => id !== me && s.role && s.role !== 'pending').map(([id]) => id)];
  const mineAll = sessionsList().filter((s) => (s.playerIds || []).includes(pid) && s.src !== 'self' && (S.d.results[`${s.id}_${pid}`] || {}).status !== 'done').sort(byKey('date'));
  const mine = onePerProgram(mineAll), hid = mineAll.length - mine.length;
  const make = () => {
    const to = f.to, p2 = to === me ? ensureSelf() : ensureSelfFor(to), id = uid(), fy = f.type === 'fyzio';
    put('sessions', id, { type: f.type, cat: 'sen', date: f.date, start: '', duration: 60, title: (fy ? 'Fyzio trénink' : 'Trénink') + (to === me ? '' : ' · ' + staffName(to)), focus: 'Pro trenéra', status: 'planned', published: false, playerIds: [p2],
      blocks: fy ? [{ id: uid(), title: 'Fyzio cvičení', notes: '', exercises: [] }] : GYM_TEMPLATE(), assignedBy: me, createdBy: me, createdAt: Date.now() });
    setF(null); go('t-' + id);
  };
  return html`<${Card} title="Naplánováno pro mě" eyebrow="Trénink nebo fyzio – od sebe nebo od jiného trenéra">
    ${hid > 0 && html`<p class="muted small">+ ${hid} dalších jednotek programu je v kalendáři</p>`}
    ${mine.length ? html`<div class="list">${mine.map((s) => html`<div class="list-row"><${TypeTag} type=${s.type} /><b class="grow">${sessionTitle(s)}</b><span class="muted small">${s.date ? fmtShort(s.date) : ''}${s.assignedBy && s.assignedBy !== me ? ' · od ' + staffName(s.assignedBy) : ''}</span><${Btn} small icon="play" onClick=${() => onStart(s.id)}>Začít<//></div>`)}</div>` : html`<p class="muted small">Nic naplánovaného.</p>`}
    ${f ? html`<div class="form-grid">
        <${Field} label="Pro koho"><${Sel} value=${f.to} onChange=${(v) => setF({ ...f, to: v })} options=${coaches.map((u) => [u, u === me ? 'Pro mě' : staffName(u) || 'Trenér'])} /><//>
        <${Field} label="Typ"><${Seg} small value=${f.type} onChange=${(v) => setF({ ...f, type: v })} options=${[['gym', 'Trénink'], ['fyzio', 'Fyzio']]} /><//>
        <${Field} label="Den"><input type="date" class="inp" value=${f.date} onChange=${(e) => setF({ ...f, date: e.target.value })} /><//>
      </div><div class="row end gap-s"><${Btn} onClick=${() => setF(null)}>Zrušit<//><${Btn} kind="primary" icon="plus" onClick=${make}>Vytvořit a vybrat cviky<//></div>`
      : html`<div class="row end"><${Btn} icon="plus" onClick=${() => setF({ to: me, type: 'gym', date: today() })}>Naplánovat trénink / fyzio<//></div>`}
  <//>`;
}
function MyTrainingView() {
  const pid = selfPidOf();
  const run = pref.get('own-run', null) && S.d.sessions[pref.get('own-run', null)] ? pref.get('own-run', null) : null;
  const [sid, setSid] = useState(run);
  const start = (id) => { pref.set('own-run', id); setSid(id); }; // spuštěný trénink si pamatujeme, dokud ho nedokončíš
  useEffect(() => { ensureSelf(); }, []);
  const s = sid && S.d.sessions[sid];
  const create = (id, ev) => { ensureSelf(); put('sessions', id, { type: 'gym', date: ev.date, start: ev.start, title: ev.title, focus: 'Můj trénink', status: 'done', published: false, playerIds: [pid], items: [], src: 'self', owner: S.me.id, blocks: cleanOwnBlocks(ev.blocks), ...(ev.grp ? { grp: ev.grp } : {}), createdAt: Date.now() }); };
  if (s) return html`<div class="page"><button type="button" class="link" onClick=${() => setSid(null)}><${Icon} n="chevL" /> Moje tréninky</button><h2 class="calbar-t">${sessionTitle(s)}</h2><${KioskGym} pid=${pid} s=${s} sid=${sid} onFinish=${() => { toast('Trénink uložen do tvé historie', 'ok'); if (pref.get('own-run', null) === sid) pref.set('own-run', null); setSid(null); }} /></div>`;
  return html`<div class="page">
    <${PageHead} eyebrow="Pro trenéry" title="Můj trénink" sub="Tvoje vlastní tréninky. Evidují se jen tobě, hráči je nevidí." />
    <div class="stack" style="max-width:760px">${run && html`<${RunBar} title=${sessionTitle(S.d.sessions[run])} onOpen=${() => setSid(run)} />`}<${CoachPlans} pid=${pid} onStart=${start} /><${PairInvites} onJoin=${(ev) => { const id = 'own' + uid(); create(id, ev); start(id); }} /><${OwnWorkout} startFlow=${(x) => start(x.id)} onCreate=${create} /><${ProgressPanel} pid=${pid} /><${WeekBoard} b=${weekBoard()} me=${shortPerson({ self: true, owner: S.me.id })} /><${TrainingLog} pid=${pid} onOpen=${(x) => setSid(x.id)} /></div>
  </div>`;
}

function KioskRpe({ pid, s, sid, onSaved }) {
  const cur = (s.rpe && s.rpe[pid]) || {};
  const [v, setV] = useState(cur.rpe ?? null);
  /* minuty na hřišti měříme jen u zápasu; u tréninku se bere délka tréninku */
  const isMatch = s.type === 'zapas';
  const [mf, setMf] = useState({ feel: cur.feel || null, good: cur.good || '', better: cur.better || '' });
  const [af, setAf] = useState({ r: null, t: '' }); // anonymní hodnocení tréninku (trenér nevidí kdo)
  const needGrade = !isMatch && S.mode === 'portal'; // známku trenérovi dává jen hráč ve své aplikaci
  const save = () => {
    const m = null; /* minuty nikdo neměří → AU = délka tréninku / zápasu × RPE */
    patch('sessions', sid, { rpe: { [pid]: { rpe: v, min: m, at: Date.now(), self: true, ...(isMatch ? mf : {}) } } });
    const rid = `${sid}_${pid}`; if (S.d.results[rid]) patch('results', rid, { rpe: v, min: m });
    if (needGrade && af.r) fbSend(sid, af.r, af.t);
    toast('Uloženo. Dobrá práce!'); onSaved();
  };
  return html`<div class="k-form">
    <h3 class="k-q">${isMatch ? 'Jak náročný byl zápas?' : 'Jak náročný byl celý trénink?'}</h3>
    <p class="muted small">RPE = jak moc tě to zmohlo. 1 = skoro vůbec, 5 = těžké, 10 = úplně naplno, víc to nešlo.</p>
    <div class="k-rpe">${RPE_SCALE.filter(([n]) => n > 0).map(([n, l]) => html`<button type="button" class=${cls('k-rpe-b', 'rpe-' + n, v === n && 'on')} onClick=${() => setV(n)}><b>${n}</b><span>${l}</span></button>`)}</div>
    ${isMatch && html`<h3 class="k-q">Jak se ti hrálo?</h3>
    <div class="chips">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" aria-pressed=${mf.feel === n} class=${cls('chip', mf.feel === n && 'on')} onClick=${() => setMf({ ...mf, feel: n })}>${FEEL[n]}</button>`)}</div>
    <textarea class="inp" rows="2" placeholder="Co se ti povedlo?" value=${mf.good} onInput=${(e) => setMf({ ...mf, good: e.target.value.slice(0, 500) })}></textarea>
    <textarea class="inp" rows="2" placeholder="Co chceš zlepšit?" value=${mf.better} onInput=${(e) => setMf({ ...mf, better: e.target.value.slice(0, 500) })}></textarea>`}
    ${needGrade && html`<h3 class="k-q">Známka pro trenéra (jako ve škole)</h3>
    <p class="muted small">Jak trenér trénink vedl: vysvětlil, co a proč, byl připravený, pomohl ti? 1 = nejlepší, 5 = nejhorší. ${(s.playerIds || []).length === 1 ? 'U individuálu trenér pozná, od koho známka je.' : 'Je anonymní, trenér vidí jen průměr.'}</p>
    <div class="chips">${GRADES.map(([n, l, d]) => html`<button type="button" aria-pressed=${af.r === n} class=${cls('chip chip-lg', af.r === n && 'on')} onClick=${() => setAf({ ...af, r: n })}><b>${n}</b> ${l} · <span class="small">${d}</span></button>`)}</div>
    ${af.r && html`<textarea class="inp" rows="2" placeholder="Co zlepšit? (nepovinné)" value=${af.t} onInput=${(e) => setAf({ ...af, t: e.target.value.slice(0, 500) })}></textarea>`}`}
    <${Btn} kind="primary" full disabled=${v == null || (needGrade && !af.r)} onClick=${save}>Uložit<//>
  </div>`;
}

const adjKg = (kg, f) => (num(kg) != null && f !== 1 ? String(roundPlate(num(kg) * f)) : kg);
function inSessionAdj(e, x) {
  const tr = num(e.targetRir), tp = num(e.targetRpe);
  if (num(x.rir) != null) { const t = tr ?? 2; if (num(x.rir) <= t - 2) return -5; if (num(x.rir) >= t + 2) return 2.5; }
  else if (num(x.rpe) != null) { const t = tp ?? 8; if (num(x.rpe) >= t + 2) return -5; if (num(x.rpe) <= t - 2) return 2.5; }
  return 0;
}
const OFF_ICE = ['gym', 'pohyb', 'kondice', 'regen', 'fyzio'];
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
const EX_FOCUS = { me: 'Max Effort', de: 'Dynamic Effort', hyp: 'Hypertrofie', gpp: 'GPP', joint: 'Joint Function', reactive: 'Reactive Strength', cardio: 'Cardio', plyo: 'Plyometrie', iso: 'Isometric', ecc: 'Eccentric' };
const maxRefOf = (e) => (e && e.maxRef && e.maxRef.trim()) || (e && e.name) || '';

/* doplněno z BTP */
const LF_ORDER = ['kg', 'pct', 'reps', 'sec', 'm', 'eff', 'ms', 'band', 'tut', 'cm', 'hr', 'w', 'rest', 'pain'];
function focusOf(g) {
  if (g.focus && EX_FOCUS[g.focus]) return g.focus;
  const c = `${g.category || ''} ${g.name || ''}`;
  if (/Max Effort/i.test(c)) return 'me'; if (/Dynamic Effort|Speed /i.test(c)) return 'de';
  if (g.kind === 'ecc' || /excentri|eccentric|Nordic|Inverse Curl/i.test(c)) return 'ecc';
  if (g.kind === 'iso' || /izometri|isometr|PIMAs|HIMAs|plank|hold/i.test(c)) return 'iso';
  if (g.kind === 'cars' || g.kind === 'pails' || g.kind === 'liftoff' || /FRS|CARs|PAILs|mobilit/i.test(c)) return 'joint';
  if (g.reactive && g.kind === 'plyo') return 'reactive'; if (/Plyometri|jump|skok|bound|pogo|hop/i.test(c)) return 'plyo';
  if (/Kondice|Sprint|bike|rotoped|veslo|SkiErg|Run|švihadl|Rope/i.test(c)) return 'cardio';
  if (/Kulturistik|Hypertrof|curl|extenze|raise|Row|Pulldown/i.test(c)) return 'hyp';
  return 'gpp';
}

/* Max Effort: rekord je cíl — ukazuje ho a hlídá, jestli dnes padl */
function MePrGoal({ b, sets }) {
  const best = b && b.kg ? b : null;
  const todayBest = Math.max(0, ...(sets || []).filter((x) => x.done).map((x) => num(x.kg) || 0));
  const broke = (sets || []).some((x) => x.done && x.pr);
  if (broke) return html`<p class="lf-goal lf-goal-me ok">🏆 <span><b>Nový rekord!</b> Max Effort splněn — dnes ${fmtNum(todayBest, 1)} kg.</span></p>`;
  if (!best) return html`<p class="lf-goal lf-goal-me">🔥 <span><b>Max Effort</b> — stupňuj váhu do 1–3 opakování. Dnešní nejtěžší série bude tvůj první rekord.</span></p>`;
  const goal = roundPlate(best.kg + 2.5);
  return html`<p class="lf-goal lf-goal-me">🔥 <span><b>Max Effort — překonej rekord ${fmtNum(best.kg, 1)} kg</b> (≈1RM ${fmtNum(best.e1, 1)} kg). Cíl dnes: <b>${fmtNum(goal, 1)} kg</b>${todayBest ? ` · zatím ${fmtNum(todayBest, 1)} kg` : ''}.</span></p>`;
}
liftEvents = memoPid(liftEvents);
ownLib = memo(ownLib);

/* rozepsaný trénink bez jediného zápisu 5 h se sám ukončí (hráč v portálu / trenér u svého tréninku); čas konce = poslední zápis */
const IDLE_END_MS = 5 * 3600 * 1000;
function autoCloseIdle() {
  const px = typeof myPx === 'function' ? myPx() : null; const mine = S.mode === 'portal' ? px && px.pid : S.mode === 'cloud' ? selfPidOf() : null;
  if (!mine) return;
  for (const [id, r] of Object.entries(S.d.results || {})) {
    if (!r || r.pid !== mine || r.status !== 'started') continue;
    const last = r.lastAt || num(r.updatedAt) || r.startedAt || 0;
    if (!last || Date.now() - last < IDLE_END_MS) continue;
    patch('results', id, { status: 'done', doneAt: last, min: Math.max(1, Math.round((last - (r.startedAt || last)) / 60000)), auto: true });
    const own = S.mode === 'portal' ? pref.get('pself-s', null) : null; // vlastní trénink hráče žije jen v telefonu → uložit do historie, jinak by zmizel
    const kept = !!own && own.id === r.sessionId;
    if (kept) { pselfExport(mine, own.id, own.s, last); const n = { ...S.d.sessions }; delete n[own.id]; S.d.sessions = n; pref.set('pself-s', null); }
    for (const k of ['own-run', 'pself-sid']) if (pref.get(k, null) === r.sessionId) pref.set(k, null);
    const f = pref.get('pa-flow', null); if (f && f.sid === r.sessionId) pref.set('pa-flow', null);
    if (typeof toast === 'function') toast(kept ? 'Vlastní trénink se po 5 h bez zápisu sám uložil do historie' : 'Trénink se po 5 h bez zápisu sám odevzdal – můžeš se k němu vrátit a upravit ho', 'ok');
  }
}
setInterval(autoCloseIdle, 5 * 60 * 1000); setTimeout(autoCloseIdle, 8000);
