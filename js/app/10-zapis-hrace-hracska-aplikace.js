"use strict";
/* ============================================================
   10 · ZÁPIS HRÁČE (hráčská aplikace) — wellness, gym, RPE
   ============================================================ */
function KioskWellness({ pid, onSaved, onSubmit, init }) {
  const p = S.d.players[pid] || {};
  const prev = (onSubmit ? init : wellnessFor(pid, today())) || {};
  const hk = (S.mode === 'portal' && (((myPx() || {}).in || {}).hk || {})[today()]) || {}; // z Apple Zdraví (supabase/16)
  const [v, setV] = useState(() => ({ ...Object.fromEntries(WELLNESS_Q.map((q) => [q.id, prev[q.id] ?? null])), sleepH: prev.sleepH ?? hk.sleepH ?? '', pain: prev.pain || { areas: [], note: '' } }));
  const ready = WELLNESS_Q.every((q) => v[q.id] != null);
  const save = () => {
    const docId = `${today()}_${p.cat}`;
    const entry = { ...(hk.hrv ? { hrv: hk.hrv } : {}), ...(hk.rhr ? { rhr: hk.rhr } : {}), ...(hk.rec != null ? { rec: hk.rec } : {}),...v, sleepH: num(v.sleepH), at: Date.now() };
    if (onSubmit) { onSubmit(entry); toast('Uloženo.'); onSaved && onSaved(); return; } // trenér: soukromě
    if (S.d.wellness[docId]) patch('wellness', docId, { entries: { [pid]: entry } });
    else put('wellness', docId, { date: today(), cat: p.cat, entries: { [pid]: entry } });
    if (entry.pain && entry.pain.areas && entry.pain.areas.length) logEvent({ topic: 'wellness', pid, cat: p.cat, title: `Bolest · ${p.name}`, text: entry.pain.areas.join(', ') + (entry.pain.note ? ' — ' + entry.pain.note : ''), link: 'h-' + pid, level: 'high' }, 'pain/' + pid + today());
    const rf = readinessFlag(pid);
    if (rf.tone === 'bad') logEvent({ topic: 'wellness', pid, cat: p.cat, title: `Připravenost pod normálem · ${p.name}`, text: `${fmtNum(rf.score, 1)} / 5${rf.z != null ? ` (normál ${fmtNum(rf.mean, 1)}, z ${zTxt(rf.z)})` : ''}`, link: 'h-' + pid }, 'ready/' + pid + today());
    toast('Díky! Uloženo.');
    onSaved();
  };
  const togglePain = (a) => { const areas = v.pain.areas.includes(a) ? v.pain.areas.filter((x) => x !== a) : [...v.pain.areas, a]; setV({ ...v, pain: { ...v.pain, areas } }); };
  return html`<div class="k-form">
    <p class="muted small">Odpověz podle toho, jak se cítíš teď ráno. 1 = nejhorší, 5 = nejlepší. <${Info} k="wellness" /></p>
    ${WELLNESS_Q.map((q) => html`<div class="k-q-r"><div class="k-q-l"><b>${q.label}</b><span class="muted">${q.lo} → ${q.hi}</span></div>
      <div class="k-scale">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" class=${cls('k-sb', 'ks-' + n, v[q.id] === n && 'on')} aria-label=${`${q.label} ${n}`} onClick=${() => setV({ ...v, [q.id]: n })}>${n}</button>`)}</div></div>`)}
    <div class="k-q-r"><div class="k-q-l"><b>Kolik hodin jsi spal?</b><span class="muted">nepovinné</span></div><input class="inp k-inp" inputMode="decimal" value=${v.sleepH} onInput=${(e) => setV({ ...v, sleepH: e.target.value })} aria-label="Hodiny spánku" /></div>
    <div class="k-q-r k-q-col"><div class="k-q-l"><b>Bolí tě něco?</b><span class="muted">Vyber místa, nebo nech prázdné</span></div>
      <div class="chips">${BODY_AREAS.map((a) => html`<button type="button" class=${cls('chip chip-lg', v.pain.areas.includes(a) && 'on chip-bad')} onClick=${() => togglePain(a)}>${a}</button>`)}</div>
      ${v.pain.areas.length > 0 && html`<input class="inp" placeholder="Jak to bolí? (např. při sprintu, od včera)" value=${v.pain.note} onInput=${(e) => setV({ ...v, pain: { ...v.pain, note: e.target.value } })} aria-label="Popis bolesti" />`}
    </div>
    <${Btn} kind="primary" full onClick=${save} disabled=${!ready}>${ready ? 'Uložit' : 'Vyplň všech 5 otázek'}<//>
  </div>`;
}
