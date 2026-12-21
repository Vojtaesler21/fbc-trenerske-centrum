"use strict";
/* ============================================================
   53 · JEN TO, CO OPRAVDU MĚŘÍME
   - testy: maximálka Lower / Upper body (přímo), rychlost na tyto cviky (Metric, m/s),
     diagnostika (pohybové vyšetření), tělesná hmotnost. Terénní testy (CMJ, sprinty,
     505, Yo-Yo) se skrývají — vlastní testy přidané v Nastavení zůstanou.
   - nemoc zapíše kdokoli: trenér v aplikaci, hráč ve své aplikaci (px → in.ill → syncPxIllness)
   - připomínka RPE po tréninku (oznámení do telefonu, SQL 09)
   ============================================================ */
/* filtr testů je přímo v testDefs (02) — UNMEASURED_TESTS */

if (typeof PUSH_TYPES === 'object' && !PUSH_TYPES.rpe) PUSH_TYPES.rpe = { label: 'Připomínka RPE', desc: 'Po tréninku nebo zápase, když ještě nemáš zadané, jak těžké to bylo', player: true };

/* ---------- hráč: „Jsem nemocný“ ---------- */
function pxIllWrite(date, data) {
  const px = myPx(); if (!px || !px.ok) { toast('Účet ještě není propojený s kartou hráče.', 'warn'); return; }
  const inn = { ill: { [date]: { ...data, _t: Date.now() } } };
  S.d.px = { ...S.d.px, [S.me.id]: deepMerge(clone(px), { in: inn }) };
  if (S.mode !== 'local') enqueue(`px/${S.me.id}`, { type: 'patch', data: clone({ in: inn }) });
  notify();
}
function OwnIllnessCard() {
  const px = myPx();
  const [f, setF] = useState(null);
  if (!px || !px.ok) return null;
  const ills = Object.entries((px.in && px.in.ill) || {}).map(([date, r]) => ({ date, ...r })).filter((r) => r.status !== 'closed');
  const cur = ills.sort((a, b) => b.date.localeCompare(a.date))[0];
  if (cur) return html`<${Card} cls="ill-own is-sick" title="Jsi nemocný" eyebrow=${`${cur.name} · od ${fmtShort(cur.date)}${cur.back ? ' · návrat ' + fmtShort(cur.back) : ''}`}>
    <p class="muted small">Trenéři to vidí a máš omluvené tréninky. Až budeš zdravý, klepni níž.</p>
    <${Btn} kind="primary" icon="check" full onClick=${() => pxIllWrite(cur.date, { ...cur, status: 'closed', closedAt: today() })}>Už jsem zdravý<//>
  <//>`;
  if (!f) return html`<button type="button" class="ill-own-btn" onClick=${() => setF({ name: '', back: '' })}><${Icon} n="heart" /> Jsem nemocný</button>`;
  return html`<${Card} cls="ill-own" title="Jsem nemocný" eyebrow="Trenéři se to hned dozví">
    <div class="stack">
      <div class="chips">${ILLNESSES.map((n) => html`<button type="button" class=${cls('chip chip-lg', f.name === n && 'on')} onClick=${() => setF({ ...f, name: n })}>${n}</button>`)}</div>
      ${f.name === 'Jiné' && html`<input class="inp" placeholder="Co ti je?" value=${f.other || ''} onInput=${(e) => setF({ ...f, other: e.target.value })} />`}
      <${Field} label="Kdy asi budeš zpátky?"><input type="date" class="inp" value=${f.back} min=${today()} onInput=${(e) => setF({ ...f, back: e.target.value })} /><//>
      <div class="row gap-s"><${Btn} onClick=${() => setF(null)}>Zrušit<//><${Btn} kind="primary" disabled=${!f.name || (f.name === 'Jiné' && !(f.other || '').trim())} onClick=${() => { pxIllWrite(today(), { name: f.name === 'Jiné' ? f.other.trim() : f.name, back: f.back || '', status: 'active' }); setF(null); toast('Odesláno trenérům. Brzy se uzdrav!'); }}>Odeslat<//></div>
    </div>
  <//>`;
}

/* ---------- trenérská aplikace: převzít nemoci nahlášené hráči ---------- */
function syncPxIllness() {
  if (S.mode === 'portal' || !S.d.px || !S.d.med || !canMed()) return; // bez zdravotní role zdravotní záznamy nevidí (databáze je nepustí), tak je ani nezapisuj
  for (const px of Object.values(S.d.px)) {
    const pid = px && px.ok && px.pid; const ill = px && px.in && px.in.ill;
    if (!pid || !ill || !S.d.players[pid]) continue;
    for (const [date, r] of Object.entries(ill)) {
      if (!r || !r.name) continue;
      const id = `ill-${pid}-${date}`; const m = S.d.med[id];
      if (!m) { if (r.status !== 'closed') saveIllness(id, { pid, date, name: r.name, back: r.back || '', status: 'active', by: 'hráč' }); continue; }
      if (m.status === 'closed') continue;
      if (r.status === 'closed') saveIllness(id, { status: 'closed', closedAt: r.closedAt || today() });
      else if ((r.back || '') !== (m.back || '') && (r._t || 0) > (m.pxT || 0)) saveIllness(id, { back: r.back || '', pxT: r._t || 0 });
    }
  }
}

if (typeof notify === 'function') notify();
