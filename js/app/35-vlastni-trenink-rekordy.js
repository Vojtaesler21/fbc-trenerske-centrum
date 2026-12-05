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
  if (e && Array.isArray(e.fields) && e.fields.length) return new Set(e.fields);
  const ff = focusFieldsOf(e); if (ff) return new Set(ff);
  const tr = trackOf(e); const arr = Array.isArray(tr) ? tr : ['kg', 'reps']; const f = new Set(); // FBC: track = seznam polí (kg, reps, rpe, rir, pct, ms, sec)
  for (const k of arr) { if (k === 'rpe' || k === 'rir') f.add('eff'); else if (['kg', 'reps', 'pct', 'ms', 'sec'].includes(k)) f.add(k); } if (e && e.vbt) f.add('ms'); if (e && e.tut) f.add('tut'); if (!f.size) { f.add('kg'); f.add('reps'); } if (!f.has('eff') && (f.has('kg') || f.has('reps'))) f.add('eff');
  return f;
}
const trackFromFields = (f) => (f.has('pct') ? 'pct' : f.has('ms') ? 'vel' : f.has('kg') ? 'load' : f.has('sec') && f.has('m') ? 'timedist' : f.has('sec') ? 'time' : f.has('m') ? 'dist' : 'bw');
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
function ExPickSheet({ onPick, onClose }) {
  const [q, setQ] = useState(''); const [nw, setNw] = useState(null);
  const [bf, setBf] = useState(''); const [ff, setFf] = useState('');
  const lib = ownLib(); const nq = normTxt(q); const hits = lib.filter((g) => (!nq || normTxt(g.name + ' ' + (g.cat || '')).includes(nq)) && (!bf || g.b === bf) && (!ff || g.fo === ff)).slice(0, 600);
  const cnt = (k, v) => lib.filter((g) => g[k] === v).length;
  const create = () => { const name = (nw.name || '').trim(); if (name.length < 2) return toast('Napiš název cviku', 'warn'); const id = 'x' + uid(); if (S.mode !== 'portal') { put('gymex', id, { name: name.slice(0, 80), ...fieldsPatch(new Set(nw.fields || ['kg', 'reps', 'eff'])), effort: nw.effort || 'rpe', status: 'ok', category: 'Vlastní', createdBy: S.me.id, defaultSets: [{ reps: '8' }, { reps: '8' }, { reps: '8' }], createdAt: Date.now() }); toast('Cvik uložen do zásobníku', 'ok'); } else { ownSend({ e: { [id]: { kind: 'ex', name: name.slice(0, 80), fields: nw.fields || ['kg', 'reps', 'eff'], effort: nw.effort || 'rpe', at: Date.now() } } }); toast('Cvik vytvořen. Trenér ho dostane ke schválení, ty ho můžeš používat hned.', 'ok'); } onPick(ownEx({ id, ...nw, name })); };
  return html`<${Modal} sheet title=${nw ? 'Nový cvik' : 'Přidat cvik'} onClose=${onClose}>
    ${nw ? html`<div class="stack"><${Field} label="Název cviku"><input class="inp" value=${nw.name} placeholder="Např. Bulharský dřep" onInput=${(ev) => setNw({ ...nw, name: ev.target.value })} /><//>
      <${FieldPicker} e=${nw} onChange=${(f) => setNw({ ...nw, ...f })} label="Co budeš zapisovat" />
      <p class="muted small">Dokud ho trenér neschválí, uvidíš ho jen ty.</p>
      <div class="row gap-s"><${Btn} kind="primary" icon="check" onClick=${create}>Vytvořit a přidat<//><${Btn} onClick=${() => setNw(null)}>Zpět<//></div></div>`
    : html`<div class="stack"><div class="inp-ic"><${Icon} n="search" size=${16} /><input class="inp" value=${q} placeholder="Hledat cvik" onInput=${(ev) => setQ(ev.target.value)} /></div>
      <div class="exp-f">${[['', 'Všechny partie'], ...Object.entries(BODY_CZ)].filter(([k]) => !k || cnt('b', k)).map(([k, l]) => html`<button type="button" class=${cls('chip', bf === k && 'on')} onClick=${() => setBf(k)}>${l}${k ? html`<span class="chip-n">${cnt('b', k)}</span>` : ''}</button>`)}</div>
      <div class="exp-f">${[['', 'Všechna zaměření'], ...[...FOCUS_MAIN, ...Object.keys(EX_FOCUS).filter((k) => !FOCUS_MAIN.includes(k))].map((k) => [k, EX_FOCUS[k]])].filter(([k]) => !k || cnt('fo', k)).map(([k, l]) => html`<button type="button" class=${cls('chip', ff === k && 'on')} onClick=${() => setFf(k)}>${l}${k ? html`<span class="chip-n">${cnt('fo', k)}</span>` : ''}</button>`)}</div>
      <span class="muted small">${hits.length} cviků</span>
      <div class="exp-l">${hits.map((g) => html`<button type="button" class="exp-i" onClick=${() => onPick(ownEx(g))}><span class="row-t"><b>${g.name}</b>${g.fo && EX_FOCUS[g.fo] && html`<span class=${'fcs fcs-' + g.fo}>${EX_FOCUS[g.fo]}</span>`}</span><span class="muted small">${[g.cat, fieldsTxt(g)].filter(Boolean).join(' · ')}</span>${g.pend && html`<${Pill} tone="warn">čeká na schválení<//>`}</button>`)}
        ${!hits.length && html`<p class="muted small">Nic jsme nenašli.</p>`}</div>
      <${Btn} icon="plus" onClick=${() => setNw({ name: q, fields: ['kg', 'reps', 'eff'], effort: 'rpe' })}>Cvik tu není? Vytvořit nový<//></div>`}
  <//>`;
}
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

function GymSummary({ exs, log, pid, sid, prs }) {
  const vol = (lg, names) => { let v = 0, n = 0; for (const [eid, sets] of Object.entries(lg || {})) { if (names && !names.has(eid)) continue; for (const x of sets || []) if (x.done) { n++; v += (num(x.kg) || 0) * (num(x.reps) || 0); } } return { v, n }; };
  const cur = vol(log);
  const total = exs.reduce((a, e) => a + (log[e.id] || []).length, 0);
  const myNames = new Map(exs.map((e) => [(e.name || '').trim().toLowerCase(), e.id]));
  let prev = null;
  const others = Object.values(S.d.results).filter((r) => r && r.pid === pid && r.sessionId !== sid && r.log && r.status === 'done').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  for (const r of others) { const s = S.d.sessions[r.sessionId]; if (!s) continue; const ids = new Set(); const curIds = new Set(); for (const b of s.blocks || []) for (const e of b.exercises || []) { const k = (e.name || '').trim().toLowerCase(); if (myNames.has(k)) { ids.add(e.id); curIds.add(myNames.get(k)); } } if (!ids.size) continue; prev = { p: vol(r.log, ids), c: vol(log, curIds), date: r.date }; break; }
  const diff = prev && prev.p.v ? Math.round(((prev.c.v - prev.p.v) / prev.p.v) * 100) : null;
  return html`<section class="k-sum"><div class="k-sum-h"><b>Shrnutí tréninku</b><span class="muted small">${cur.n} z ${total} sérií hotovo</span></div>
    <div class="k-sum-g"><div><span>Objem</span><b>${fmtNum(cur.v, 0)} kg</b></div><div><span>Série</span><b>${cur.n}</b></div><div><span>Osobní rekordy</span><b>${Object.keys(prs || {}).length}</b></div>
      <div class=${diff == null ? '' : diff >= 0 ? 'tone-ok' : 'tone-warn'}><span>Vs. minule${prev ? ' · ' + fmtShort(prev.date) : ''}</span><b>${diff == null ? '—' : (diff > 0 ? '+' : '') + diff + ' %'}</b></div></div>
  </section>`;
}

function logSetTxt(x) {
  if (!x) return '';
  const p = [];
  if (num(x.kg)) p.push(fmtNum(num(x.kg), 1) + ' kg'); if (x.reps) p.push('× ' + x.reps); if (num(x.sec)) p.push(x.sec + ' s'); if (num(x.m)) p.push(x.m + ' m');
  if (x.rpe) p.push('RPE ' + x.rpe); if (x.rir) p.push('RIR ' + x.rir); if (num(x.ms)) p.push(fmtNum(num(x.ms), 2) + ' m/s');
  if (num(x.tut)) p.push('TUT ' + x.tut + ' s'); if (num(x.cm)) p.push(x.cm + ' cm'); if (num(x.hr)) p.push(x.hr + ' bpm'); if (num(x.w)) p.push(x.w + ' W'); if (num(x.rest)) p.push('pauza ' + x.rest + ' s');
  if (x.pain !== undefined && x.pain !== '') p.push('bolest ' + x.pain); if (x.note) p.push('„' + x.note + '“');
  return p.join(' · ');
}
function GymResultDetail({ s, players }) {
  const exs = (s.blocks || []).flatMap((b, bi) => (b.exercises || []).map((e, ei) => ({ e, code: 'ABCDEFGH'[bi] + (ei + 1) })));
  return html`${players.map((p) => { const r = S.d.results[`${s.id}_${p.id}`]; if (!r || !r.log) return null; return html`<${Card} title=${'Zapsané série · ' + p.name} eyebrow=${r.status === 'done' ? 'Odevzdáno' + (r.doneAt ? ' ' + fmtTs(r.doneAt) : '') : 'Rozepsáno'}>
    <div class="res-d">${r.note ? html`<p class="muted small">Poznámka: ${r.note}</p>` : ''}${[...exs, ...(r.extra || []).map((e, i) => ({ e, code: '+' + (i + 1) }))].map(({ e, code }) => { const lg = r.log[e.id] || []; if (!lg.length) return null; return html`<div class="res-e"><div class="res-h"><span class="gex-code">${code}</span><b>${(effectiveEx(e, p.id) || e).name}</b><span class="muted small">${lg.filter((x) => x.done).length}/${lg.length} sérií</span></div>
      <ol class="res-s">${lg.map((x, k) => html`<li class=${x.done ? 'done' : ''}><span class="res-n">${k + 1}</span><span>${[logSetTxt(x), ...Object.values(r.xf || {}).flat().filter((c) => c && c.k && String(c.k).startsWith('c_') && x[c.k] !== undefined && x[c.k] !== '').map((c) => c.l + ' ' + x[c.k] + (c.u ? ' ' + c.u : ''))].filter(Boolean).join(' · ') || html`<span class="muted">nezapsáno</span>`}</span></li>`)}</ol></div>`; })}</div>
  <//>`; })}`;
}
function TrainingLog({ pid, onOpen }) {
  const t = today();
  const list = sessionsList(true).filter((s) => (s.playerIds || []).includes(pid) && s.date && s.date <= t && OFF_ICE.includes(s.type)).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))).slice(0, 60);
  const vol = (r) => Object.values((r && r.log) || {}).flat().reduce((a, x) => a + (x && x.done ? (num(x.kg) || 0) * (num(x.reps) || 0) : 0), 0);
  const own = list.filter((s) => (s.src === 'client' || s.src === 'self' || s.own) && (s.blocks || []).length).length;
  return html`<${Card} title="Odcvičené tréninky" eyebrow=${`${list.length} za poslední dobu · ${own} vlastních`}>
    ${list.length ? html`<div class="tlog">${list.map((s) => { const r = S.d.results[`${s.id}_${pid}`] || {}; const rp = (s.rpe && s.rpe[pid]) || {}; const v = vol(r); const mine = (s.src === 'client' || s.src === 'self' || s.own) && (s.blocks || []).length;
      return html`<button type="button" class="tlog-i" onClick=${() => (onOpen ? onOpen(s) : go('t-' + s.id))}><span class="tlog-d"><b>${fmtShort(s.date)}</b><span>${s.start || ''}</span></span><span class="grow"><b>${sessionTitle(s)}</b><span class="muted small">${[SESSION_TYPES[s.type] && SESSION_TYPES[s.type].label, (s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0) ? plural((s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0), 'cvik', 'cviky', 'cviků') : '', v ? fmtNum(v, 0) + ' kg objem' : '', rp.rpe != null ? 'RPE ' + rp.rpe : ''].filter(Boolean).join(' · ')}</span></span>
        ${mine ? html`<${Pill} tone="info">vlastní<//>` : html`<${Pill} tone="mute">od trenéra<//>`}<${Pill} tone=${r.status === 'done' ? 'ok' : r.status ? 'warn' : 'mute'}>${r.status === 'done' ? 'zapsáno' : r.status ? 'rozepsáno' : 'bez zápisu'}<//></button>`; })}</div>`
      : html`<${Empty} icon="dumbbell" title="Zatím žádný odcvičený trénink">Tréninky, které hráč odcvičí (zadané i vlastní), se tu objeví automaticky.<//>`}
  <//>`;
}

const LF_HEAD = { kg: 'KG', pct: '% 1RM', reps: 'OP.', sec: 'S', m: 'M', eff: 'RPE', ms: 'M/S', band: 'GUMA', tut: 'TUT', cm: 'CM', hr: 'BPM', w: 'W', rest: 'PAUZA', pain: 'BOLEST' };
const fmtDur = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
function prevSetsFor(pid, name, sid) {
  const key = (name || '').trim().toLowerCase(); if (!key) return null;
  const rs = Object.values(S.d.results).filter((r) => r && r.pid === pid && r.sessionId !== sid && r.log).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.doneAt || 0) - (a.doneAt || 0));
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
  for (const r of Object.values(S.d.results)) {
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
      : html`<p class="muted small">Zatím žádný překonaný rekord. Objeví se tu, jakmile někdo zvedne víc než dřív.</p>`}
  <//>`;
}
/* záložka Kondice → Rekordy */
function RecordsTab() {
  return html`<div class="stack"><${WeekBoard} b=${weekBoard()} /><${ClubPrs} /></div>`;
}
/* karta na Přehled: žebříček týdne + odkaz */
function DashRecords() {
  return html`<div class="dash-rec"><${WeekBoard} b=${weekBoard()} /><div class="row end"><${Btn} small icon="trophy" onClick=${() => go('kondice-rekordy')}>Všechny rekordy<//></div></div>`;
}
function LeaderboardPage() {
  const b = weekBoard();
  return html`<div class="page"><${PageHead} eyebrow="Pro všechny" title="Žebříček týdne" sub="Rekordy, zlepšení a píle hráčů i trenérů. Hráči vidí stejný žebříček ve své aplikaci se zkrácenými jmény." />
    <div class="stack" style="max-width:900px"><${WeekBoard} b=${b} /><${Card} title="Kdo není v žebříčku"><p class="muted small">Hráče z žebříčku vyřadíte v jeho kartě: Údaje a přístup → „Nezobrazovat v žebříčku“.</p><//></div></div>`;
}

function KioskGym({ pid, s, sid, onFinish }) {
  const rid = `${sid}_${pid}`;
  const existing = S.d.results[rid] || {};
  const [extra, setExtra] = useState(() => clone(existing.extra || []));
  const [xf, setXf] = useState(() => clone(existing.xf || {}));
  const base = (s.blocks || []).flatMap((b, bi) => (b.exercises || []).map((e0, ei) => { const e = effectiveEx(e0, pid); return e ? { ...e, code: 'ABCDEFGHIJ'[bi] + (ei + 1), block: b.title, modNote: exMod(e0, pid) ? exMod(e0, pid).note || 'upraveno pro tebe' : '' } : null; }).filter(Boolean));
  const exs = [...base, ...extra.map((e, i) => ({ ...e, code: '+' + (i + 1), block: 'Navíc' }))];
  const rms = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, best1RM(pid, maxRefOf(e))])), [pid, extra.length]);
  const adj = useMemo(() => Object.fromEntries(base.map((e) => [e.id, gymAdj(pid, s, e)])), [pid]);
  const prev = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, prevSetsFor(pid, e.name, sid)])), [pid, extra.length]);
  const bests = useMemo(() => Object.fromEntries(exs.map((e) => [e.id, exBests(pid, e.name, sid)])), [pid, extra.length]);
  const mkSets = (e) => (e.sets && e.sets.length ? e.sets : [{}]).map((x) => ({ kg: adjKg(setTargetKg(pid, maxRefOf(e), x), (adj[e.id] || {}).f || 1) ?? '', reps: fieldsOf(e).has('reps') ? x.reps || '' : '', sec: x.seconds || '', m: x.distanceM || '', done: false }));
  const [log, setLog] = useState(() => { const b0 = Object.fromEntries(exs.map((e) => [e.id, mkSets(e)])); return existing.log ? { ...b0, ...clone(existing.log) } : b0; });
  const [startedAt] = useState(() => existing.startedAt || Date.now());
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(() => { const f = exs.find((e) => (log[e.id] || []).some((x) => !x.done)); return f ? f.id : null; });
  const [menu, setMenu] = useState(null); // eid | 'more'
  const [rest, setRest] = useState(null); // {until, total}
  const [adding, setAdding] = useState(false);
  const [prs, setPrs] = useState({});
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
  useEffect(() => { if (rest && now >= rest.until) { setRest(null); buzz && buzz([60, 40, 60]); toast('Pauza skončila · další série', 'ok'); } }, [now]);
  const timer = useRef(null);
  const save = (next, f = {}, status = 'started') => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { const st = (S.d.results[rid] || {}).status === 'done' ? 'done' : status; const data = { log: next, extra: f.extra || extra, xf: f.xf || xf, note: f.note ?? note, startedAt, status: st }; S.d.results[rid] ? patch('results', rid, data) : put('results', rid, { sessionId: sid, pid, date: s.date, ...data }); }, 700);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const upd = (eid, k, f) => {
    let next = { ...log, [eid]: log[eid].map((x, i) => (i === k ? { ...x, ...f } : x)) };
    if (('rir' in f || 'rpe' in f) && !log[eid][k].adjApplied) { const exo = exs.find((x) => x.id === eid); const d = exo ? inSessionAdj(exo, next[eid][k]) : 0; if (d) { next = { ...next, [eid]: next[eid].map((x, i) => (i === k ? { ...x, adjApplied: true } : i > k && !x.done && num(x.kg) != null ? { ...x, kg: String(roundPlate(num(x.kg) * (1 + d / 100))) } : x)) }; toast(`Další série ${d > 0 ? '+' : ''}${fmtNum(d, 1)} % podle ${'rir' in f ? 'RIR' : 'RPE'}`, d > 0 ? 'ok' : 'warn'); } }
    setLog(next); save(next);
    const st = next[eid][k]; const ex = exs.find((x) => x.id === eid);
    if (f.done === false && log[eid][k].pr) { next = { ...next, [eid]: next[eid].map((y, i) => (i === k ? { ...y, pr: null } : y)) }; setLog(next); save(next); }
    if (f.done && st.done) {
      const prl = prOf(bests[eid], st);
      if (!prl && ex && focusOf(libEx(ex.name) || ex) === 'me' && num(st.kg)) { const b = bests[eid] || {}; const goal = roundPlate(Math.max(num(st.kg), b.kg || 0) + 2.5); const ni = next[eid].findIndex((y, i) => i > k && !y.done); if (ni >= 0) { next = { ...next, [eid]: next[eid].map((y, i) => (i === ni ? { ...y, kg: String(goal), reps: y.reps || '1' } : y)) }; setLog(next); save(next); toast(b.kg ? `Rekord ${fmtNum(b.kg, 1)} kg zatím nepadl — další série ${fmtNum(goal, 1)} kg. Jdi na to! 💪` : `Další série ${fmtNum(goal, 1)} kg — stupňuj k maximu 💪`, b.kg ? 'warn' : 'ok'); } else if (b.kg) toast(`Rekord ${fmtNum(b.kg, 1)} kg zatím stojí. Přidej sérii a zkus ${fmtNum(goal, 1)} kg.`, 'warn'); }
      if (prl) { next = { ...next, [eid]: next[eid].map((y, i) => (i === k ? { ...y, pr: prl } : y)) }; setLog(next); save(next); setPrs({ ...prs, [eid + '_' + k]: prl }); buzz && buzz([30, 30, 80]); toast('🏅 ' + prl + ' · ' + (ex ? ex.name : '') + ' ' + fmtNum(num(st.kg), 1) + ' kg × ' + st.reps, 'ok'); logEvent({ topic: 'tests', pid, cat: (S.d.players[pid] || {}).cat, title: `${prl} · ${playerName(pid)}`, text: `${ex ? ex.name : ''}: ${fmtNum(num(st.kg), 1)} kg × ${st.reps}`, link: 'h-' + pid }); }
      const rs = num(ex && ex.restSeconds) || num(pref.get('rest-default', 90)); const left = (next[eid] || []).some((y) => !y.done) || exs.some((x) => (next[x.id] || []).some((y) => !y.done)); if (rs && left) setRest({ until: Date.now() + rs * 1000, total: rs });
      if (next[eid].every((x) => x.done)) { const i = exs.findIndex((x) => x.id === eid); const nx = exs.slice(i + 1).find((x) => (next[x.id] || []).some((y) => !y.done)); if (nx) setTimeout(() => setOpen(nx.id), 350); }
    }
  };
  const setSets = (eid, arr) => { const next = { ...log, [eid]: arr }; setLog(next); save(next); };
  const fieldsFor = (e) => { const f = fieldsOf(e); const extraF = (xf[e.id] || []); return { cols: [...LF_ORDER.filter((k) => f.has(k) || extraF.some((c) => c.k === k)), ...extraF.filter((c) => c.k.startsWith('c_')).map((c) => c.k)], note: f.has('note') || extraF.some((c) => c.k === 'note') }; };
  const custom = (e) => Object.fromEntries((xf[e.id] || []).filter((c) => c.k.startsWith('c_')).map((c) => [c.k, c]));
  const addField = (eid, c) => { const cur = xf[eid] || []; if (cur.some((x) => x.k === c.k)) return; const n = { ...xf, [eid]: [...cur, c] }; setXf(n); save(log, { xf: n }); toast('Přidáno: ' + (c.l || LF_HEAD[c.k] || c.k), 'ok'); };
  const vol = exs.reduce((a, e) => a + (log[e.id] || []).reduce((b, x) => b + (x.done ? (num(x.kg) || 0) * (num(x.reps) || 0) : 0), 0), 0);
  const total = exs.reduce((a, e) => a + (log[e.id] || []).length, 0);
  const done = exs.reduce((a, e) => a + (log[e.id] || []).filter((x) => x.done).length, 0);
  const finish = () => { clearTimeout(timer.current); const data = { log, extra, xf, note, startedAt, status: 'done', doneAt: Date.now(), min: Math.round((Date.now() - startedAt) / 60000) }; S.d.results[rid] ? patch('results', rid, data) : put('results', rid, { sessionId: sid, pid, date: s.date, ...data }); onFinish(); };
  const cell = (e, x, k, c, kidx) => {
    if (k === 'pct') return html`<span class="lf-ro">${rms[e.id] && num(x.kg) ? Math.round((num(x.kg) / rms[e.id]) * 100) + '%' : '—'}</span>`;
    const key = k === 'eff' ? (e.effort === 'rir' ? 'rir' : 'rpe') : k;
    const pvx = ((prev[e.id] || [])[kidx]) || null;
    const ph = k === 'eff' ? (e.effort === 'rir' ? e.targetRir ?? '' : e.targetRpe ?? '') : k === 'tut' ? e.tutTarget ?? '' : k === 'kg' && pvx && pvx.done ? pvx.kg || '' : k === 'reps' && pvx && pvx.done && num(pvx.reps) ? num(pvx.reps) + 1 : '';
    if (k === 'band') return html`<input class="lf-in lf-band" value=${x.band ?? ''} placeholder=${(pvx && pvx.band) || 'guma'} aria-label="Guma" list="lf-bands" onInput=${(ev) => upd(e.id, kidx, { band: ev.target.value.slice(0, 20) })} />`;
    return html`<input class="lf-in" inputMode=${k === 'reps' || k === 'hr' || k === 'w' || k === 'rest' || k === 'pain' || k === 'tut' ? 'numeric' : 'decimal'} value=${x[key] ?? ''} placeholder=${String(ph)} aria-label=${(c && c.l) || LF_HEAD[k] || k} onInput=${(ev) => upd(e.id, kidx, { [key]: ev.target.value.replace(',', '.') })} />`;
  };
  const restLeft = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  return html`<div class="lf">
    <datalist id="lf-bands">${['mini', 'lehká', 'střední', 'silná', 'extra silná', 'dvojitá lehká', 'dvojitá střední'].map((b) => html`<option value=${b} />`)}</datalist>
    <div class="lf-bar"><span class="lf-clock"><${Icon} n="clock" size=${18} />${fmtDur(now - startedAt)}</span><span class="grow"></span><button type="button" class="lf-finish" onClick=${finish}>Hotovo</button></div>
    <div class="lf-prog"><i style=${`width:${total ? (done / total) * 100 : 0}%`}></i></div>
    <div class="lf-stats"><div><span>Délka</span><b class="lf-acc">${fmtDur(now - startedAt)}</b></div><div><span>Objem</span><b>${fmtNum(vol, 0)} kg</b></div><div><span>Série</span><b>${done}</b></div><div><span>Rekordy</span><b>${(() => { const c = Object.values(log).flat().filter((x) => x && x.done && x.pr).length; return (c ? '🏅 ' : '') + c; })()}</b></div></div>
    ${s.focus && html`<p class="lf-focus">${s.focus}</p>`}
    ${grp ? html`<${PairPanel} code=${grp} title=${s.title} exs=${exs} log=${log} onPlan=${(p) => fromPlan.current(p)} onMates=${setMates} />`
      : pairable && pairOk() && html`<button type="button" class="pair-start" disabled=${pairBusy} onClick=${startPair}><span class="pair-start-i">👥</span><span class="grow"><b>Trénink ve dvou</b><span class="muted small">Pozvi kamaráda — stejné cviky, každý své váhy</span></span><${Icon} n="chevR" /></button>`}
    ${exs.map((e) => { const sets = log[e.id] || []; const isOpen = open === e.id; const F = fieldsFor(e); const cus = custom(e); const pv = prev[e.id] || [];
      const sumTxt = (x) => [num(x.kg) ? fmtNum(num(x.kg), 1) + ' kg' : '', x.reps ? x.reps + ' op.' : '', num(x.sec) ? x.sec + ' s' : '', num(x.m) ? x.m + ' m' : '', num(x.ms) ? fmtNum(num(x.ms), 2) + ' m/s' : '', x.band ? 'guma ' + x.band : '', x.rpe ? 'RPE ' + x.rpe : x.rir ? 'RIR ' + x.rir : ''].filter(Boolean).join(' • ') || 'nezapsáno';
      return html`<section class=${cls('lf-ex', isOpen && 'open')} key=${e.id}>
        <header class="lf-eh"><button type="button" class="lf-thumb" onClick=${() => setOpen(isOpen ? null : e.id)} aria-label="Rozbalit cvik"><b>${e.code}</b></button>
          <button type="button" class="lf-et" onClick=${() => setOpen(isOpen ? null : e.id)}><b>${e.name}</b>${!isOpen && html`<span class="lf-mini">${sets.map((x, k) => html`<span class=${cls('lf-ml', x.done && 'done')}>${x.done ? html`<i class="lf-ok"><${Icon} n="check" size=${12} /></i>` : ''}<em>${k + 1}</em>${sumTxt(x)}${x.done && x.pr ? ' 🏅' : ''}</span>`)}</span>`}</button>
          ${(log[e.id] || []).some((x) => x.done && x.pr) && html`<span class="lf-pr">PR</span>`}<button type="button" class="lf-dots" aria-label="Možnosti cviku" onClick=${() => setMenu(e.id)}>•••</button></header>
        ${isOpen && html`<div class="lf-body">
          ${(e.notes || e.modNote) && html`<p class="lf-notes">${[e.modNote, e.notes].filter(Boolean).join(' · ')}</p>`}
          ${typeof MaxCycleHint === 'function' && html`<${MaxCycleHint} pid=${pid} e=${e} />`}
          ${(adj[e.id] || {}).notes && adj[e.id].notes.length > 0 && html`<p class="lf-adj"><${Icon} n="pulse" size=${14} />${adj[e.id].notes.join(' · ')}</p>`}
          <div class="lf-meta">${num(e.restSeconds) ? html`<span class="lf-rt"><${Icon} n="clock" size=${15} />Pauza ${e.restSeconds >= 60 ? fmtNum(e.restSeconds / 60, 1) + ' min' : e.restSeconds + ' s'}</span>` : ''}${e.tempo && html`<span>Tempo ${e.tempo}</span>`}${rms[e.id] ? html`<span>1RM ${fmtNum(rms[e.id], 1)} kg</span>` : ''}${safeUrl(e.videoUrl) && html`<a href=${safeUrl(e.videoUrl)} target="_blank" rel="noopener"><${Icon} n="play" size=${14} />Video</a>`}</div>
          ${focusOf(libEx(e.name) || e) === 'me' && html`<${MePrGoal} b=${bests[e.id]} sets=${sets} />`}
          ${focusOf(libEx(e.name) || e) !== 'me' && (() => { const top = (pv || []).filter((x) => x && x.done && num(x.kg) && num(x.reps)).sort((a, b) => (e1rm(b.kg, b.reps) || 0) - (e1rm(a.kg, a.reps) || 0))[0]; if (!top) return bests[e.id] && bests[e.id].kg ? html`<p class="lf-goal">🎯 <span>Tvůj rekord: <b>${fmtNum(bests[e.id].kg, 1)} kg</b> · ≈1RM ${fmtNum(bests[e.id].e1, 1)} kg</span></p>` : null; const kg = num(top.kg), r = num(top.reps); return html`<p class="lf-goal">🎯 <span>Minule <b>${fmtNum(kg, 1)} kg × ${r}</b>. Dnes zkus <b>${fmtNum(kg, 1)} kg × ${r + 1}</b> nebo <b>${fmtNum(kg + 2.5, 1)} kg × ${r}</b>.</span></p>`; })()}
          ${grp && html`<${PairMateSets} mates=${mates} eid=${e.id} />`}
          <div class="lf-tbl" style=${`--cols:${F.cols.length}`}>
            <div class="lf-row lf-head"><span>SÉRIE</span><span>MINULE</span>${F.cols.map((k) => html`<span>${cus[k] ? cus[k].l.toUpperCase() : k === 'eff' && e.effort === 'rir' ? 'RIR' : LF_HEAD[k]}</span>`)}<span></span></div>
            ${sets.map((x, k) => { const plan = (e.sets || [])[k] || {}; return html`<div class=${cls('lf-row', x.done && 'done', x.done && x.pr && 'pr')}>
              <span class="lf-n">${plan.label ? plan.label.slice(0, 2) : k + 1}${x.done && x.pr ? html`<span class="lf-prb" title=${x.pr}>🏅</span>` : ''}</span><span class="lf-prev">${prevTxt(pv[k])}</span>
              ${F.cols.map((c) => cell(e, x, c, cus[c], k))}
              <button type="button" class=${cls('lf-chk', x.done && 'on')} aria-pressed=${!!x.done} aria-label="Série hotová" onClick=${() => upd(e.id, k, { done: !x.done })}><${Icon} n="check" size=${20} /></button>
              <button type="button" class="lf-del" aria-label="Smazat sérii" onClick=${() => { setSets(e.id, sets.filter((_, i) => i !== k)); toast('Série smazána'); }}><${Icon} n="trash" size=${18} /><span>Smazat</span></button>
              ${F.note && html`<input class="lf-in lf-note" value=${x.note || ''} placeholder="Poznámka k sérii" onInput=${(ev) => upd(e.id, k, { note: ev.target.value.slice(0, 200) })} />`}
            </div>`; })}
          </div>
          <button type="button" class="lf-add" onClick=${() => setSets(e.id, [...sets, { ...(sets[sets.length - 1] || {}), done: false, adjApplied: false, note: '' }])}>+ Přidat sérii</button>
        </div>`}
      </section>`; })}
    <button type="button" class="lf-big lf-big-w" onClick=${() => setAdding(true)}>Přidat cvik</button>
    <button type="button" class="lf-big" onClick=${() => setMenu('more')}>Další</button>
    ${rest && html`<div class="lf-rest" role="status"><span>Pauza</span><b>${fmtDur(restLeft * 1000)}</b><i style=${`width:${(restLeft / rest.total) * 100}%`}></i><button type="button" onClick=${() => setRest({ ...rest, until: rest.until + 15000, total: rest.total + 15 })}>+15 s</button><button type="button" onClick=${() => setRest(null)}>Přeskočit</button></div>`}
    ${menu && html`<div class="lf-sheet-bg" onClick=${() => setMenu(null)}><div class="lf-sheet" onClick=${(ev) => ev.stopPropagation()}>${menu === 'more' ? html`
        <label class="lf-sh-note"><span>Poznámka k tréninku</span><textarea class="inp" rows="3" value=${note} placeholder="Jak ses cítil, co bolelo, co bylo těžké…" onInput=${(ev) => { setNote(ev.target.value.slice(0, 1000)); save(log, { note: ev.target.value.slice(0, 1000) }); }}></textarea></label>
        <button type="button" class="lf-sh-i" onClick=${() => { setMenu(null); setAdding(true); }}><span class="lf-sh-ic"><${Icon} n="plus" size=${20} /></span>Přidat cvik</button>
        <button type="button" class="lf-sh-i" onClick=${() => { setMenu(null); finish(); }}><span class="lf-sh-ic"><${Icon} n="check" size=${20} /></span>Dokončit trénink</button>`
      : (() => { const e = exs.find((x) => x.id === menu); if (!e) return null; const have = new Set(fieldsFor(e).cols.concat(fieldsFor(e).note ? ['note'] : []));
        return html`<div class="lf-sh-t">${e.name}</div><div class="lf-sh-l">Přidat hodnotu k zápisu</div>
          <div class="lf-chips">${LOGF.filter(([k]) => !have.has(k) && k !== 'pct' || (k === 'pct' && !have.has('pct'))).filter(([k]) => !have.has(k)).map(([k, l]) => html`<button type="button" class="fchip" onClick=${() => addField(e.id, { k })}><${Icon} n="plus" size=${12} />${l}</button>`)}</div>
          <form class="lf-own" onSubmit=${(ev) => { ev.preventDefault(); const l = ev.target.elements.l.value.trim().slice(0, 24); const u = ev.target.elements.u.value.trim().slice(0, 8); if (!l) return; addField(e.id, { k: 'c_' + normTxt(l).replace(/[^a-z0-9]+/g, '').slice(0, 16) + (Object.keys(xf).length + 1), l, u }); ev.target.reset(); }}><input name="l" class="inp" placeholder="Vlastní hodnota (např. Úhel, Výška boxu)" /><input name="u" class="inp lf-u" placeholder="jedn." /><button class="btn btn-primary btn-sm">Přidat</button></form>
          <button type="button" class="lf-sh-i" onClick=${() => { setSets(e.id, [...(log[e.id] || []), { done: false }]); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="plus" size=${20} /></span>Přidat sérii</button>
          ${(log[e.id] || []).length > 1 && html`<button type="button" class="lf-sh-i" onClick=${() => { setSets(e.id, (log[e.id] || []).slice(0, -1)); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="x" size=${20} /></span>Odebrat poslední sérii</button>`}
          ${e.block === 'Navíc' && html`<button type="button" class="lf-sh-i lf-del" onClick=${() => { const n = extra.filter((x) => x.id !== e.id); setExtra(n); const nl = { ...log }; delete nl[e.id]; setLog(nl); save(nl, { extra: n }); setMenu(null); }}><span class="lf-sh-ic"><${Icon} n="trash" size=${20} /></span>Odebrat cvik</button>`}`; })()}
      <button type="button" class="lf-sh-close" onClick=${() => setMenu(null)}>Zavřít</button></div></div>`}
    ${adding && html`<${ExPickSheet} onClose=${() => setAdding(false)} onPick=${(e) => { const ne = { id: e.id, name: e.name, fields: e.fields, effort: e.effort, maxRef: e.maxRef || '', videoUrl: e.videoUrl || '', notes: '', restSeconds: null, sets: e.sets }; const n = [...extra, ne]; setExtra(n); const nl = { ...log, [ne.id]: mkSets(ne) }; setLog(nl); save(nl, { extra: n }); setAdding(false); setOpen(ne.id); if (grp) pairAddEx(grp, ne).then(() => toast('Cvik přidán i kamarádovi', 'ok')).catch(() => toast('Kamarádovi se cvik nepřidal', 'warn')); }} />`}
  </div>`;
}

const selfPidOf = () => 'self_' + (S.me.id || 'me');
function ensureSelf() { const id = selfPidOf(); if (!S.d.players[id]) put('players', id, { name: (staffName(S.me.id) || 'Trenér') + ' · můj trénink', cat: 'sen', catAuto: false, active: false, self: true, owner: S.me.id, createdAt: Date.now() }); return id; }
function MyTrainingView() {
  const pid = selfPidOf();
  const [sid, setSid] = useState(null);
  useEffect(() => { ensureSelf(); }, []);
  const s = sid && S.d.sessions[sid];
  const create = (id, ev) => { ensureSelf(); put('sessions', id, { type: 'gym', date: ev.date, start: ev.start, title: ev.title, focus: 'Můj trénink', status: 'done', published: false, playerIds: [pid], items: [], src: 'self', owner: S.me.id, blocks: cleanOwnBlocks(ev.blocks), ...(ev.grp ? { grp: ev.grp } : {}), createdAt: Date.now() }); };
  if (s) return html`<div class="page"><button type="button" class="link" onClick=${() => setSid(null)}><${Icon} n="chevL" /> Moje tréninky</button><h2 class="calbar-t">${sessionTitle(s)}</h2><${KioskGym} pid=${pid} s=${s} sid=${sid} onFinish=${() => { toast('Trénink uložen do tvé historie', 'ok'); setSid(null); }} /></div>`;
  return html`<div class="page">
    <${PageHead} eyebrow="Pro trenéry" title="Můj trénink" sub="Tvoje vlastní tréninky. Evidují se jen tobě, hráči je nevidí." />
    <div class="stack" style="max-width:760px"><${PairInvites} onJoin=${(ev) => { const id = 'own' + uid(); create(id, ev); setSid(id); }} /><${OwnWorkout} startFlow=${(x) => setSid(x.id)} onCreate=${create} /><${ProgressPanel} pid=${pid} /><${WeekBoard} b=${weekBoard()} me=${shortPerson({ self: true, owner: S.me.id })} /><${TrainingLog} pid=${pid} onOpen=${(x) => setSid(x.id)} /></div>
  </div>`;
}

function KioskRpe({ pid, s, sid, onSaved }) {
  const cur = (s.rpe && s.rpe[pid]) || {};
  const [v, setV] = useState(cur.rpe ?? null);
  /* minuty na hřišti měříme jen u zápasu; u tréninku se bere délka tréninku */
  const isMatch = s.type === 'zapas';
  const [min, setMin] = useState(cur.min ?? s.duration ?? 60);
  const save = () => {
    const m = null; /* minuty nikdo neměří → AU = délka tréninku / zápasu × RPE */
    patch('sessions', sid, { rpe: { [pid]: { rpe: v, min: m, at: Date.now(), self: true } } });
    const rid = `${sid}_${pid}`; if (S.d.results[rid]) patch('results', rid, { rpe: v, min: m });
    toast('Uloženo. Dobrá práce!'); onSaved();
  };
  return html`<div class="k-form">
    <h3 class="k-q">${isMatch ? 'Jak náročný byl zápas?' : 'Jak náročný byl celý trénink?'}</h3>
    <div class="k-rpe">${RPE_SCALE.map(([n, l]) => html`<button type="button" class=${cls('k-rpe-b', 'rpe-' + n, v === n && 'on')} onClick=${() => setV(n)}><b>${n}</b><span>${l}</span></button>`)}</div>
    <${Btn} kind="primary" full disabled=${v == null} onClick=${save}>Uložit<//>
  </div>`;
}
function KioskLeaderboard({ s, sid, onClose }) {
  const exs = (s.blocks || []).flatMap((b) => b.exercises || []).filter((e) => (e.sets || []).some((x) => num(x.pct) || num(x.weightKg) || num(x.reps)));
  const [eid, setEid] = useState(exs[0] && exs[0].id);
  const e = exs.find((x) => x.id === eid);
  const rows = sessionPlayers(s).map((p) => {
    const log = ((S.d.results[`${sid}_${p.id}`] || {}).log || {})[eid] || [];
    const best = log.filter((x) => x.done).map((x) => e1rm(x.kg, x.reps)).filter(Boolean).sort((a, b) => b - a)[0];
    const bw = num((S.d.players[p.id] || {}).weight);
    return { p, best, rel: best && bw ? best / bw : null };
  }).filter((r) => r.best).sort((a, b) => (b.rel ?? 0) - (a.rel ?? 0) || b.best - a.best);
  return html`<${Modal} title="Žebříček dne" onClose=${onClose}>
    <${Sel} value=${eid} onChange=${setEid} options=${exs.map((x) => [x.id, x.name])} ariaLabel="Cvik" />
    <p class="muted small">Odhad 1RM z dnešních hotových sérií${rows.some((r) => r.rel) ? ', řazeno podle poměru k vlastní váze' : ''}.</p>
    <div class="lb">${rows.map((r, i) => html`<div class="lb-r"><span class="lb-i tnum">${i + 1}</span><b class="lb-n">${pubName(r.p)}</b><span class="tnum">${fmtNum(r.best, 1)} kg</span><span class="muted tnum">${r.rel ? fmtNum(r.rel, 2) + '×' : ''}</span></div>`)}</div>
    ${!rows.length && html`<p class="muted">Zatím nikdo nezapsal hotovou sérii.</p>`}
  <//>`;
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
