"use strict";
/* ============================================================
   40 · CELÁ KARTA PRO HRÁČE — pohybové vyšetření, všechny testy, všechny tréninky
   Trenérská aplikace zrcadlí data do px/<uid>.card (hráč čte jen svůj dokument).
   Hráč je vidí jen pro čtení; zdravotní záznamy fyzia se nepřenáší.
   ============================================================ */
const __buildCardBase = buildCard;
buildCard = function (pid) {
  const base = __buildCardBase(pid);
  const cardDoc = S.d.cards[pid] || {};
  const screen = cardDoc.movement ? { movement: cardDoc.movement, goalStatus: cardDoc.goalStatus || {}, at: cardDoc.updatedAt || null } : null;
  const tName = (e) => e.exercise || (e.testId === 'bw' ? 'Tělesná hmotnost' : ((testDefs().find((t) => t.id === e.testId) || {}).name || e.testId || ''));
  const testsAll = testEntries(pid).slice(0, 150).map((e) => ({ d: e.date, ex: tName(e), m: e.mode || '', kg: e.loadKg ?? null, r: e.reps ?? null, rm: e.oneRmKg ?? null, v: e.value ?? e.result ?? (e.testId === 'bw' ? e.bodyWeightKg ?? null : null), u: e.unit || (e.testId === 'bw' ? 'kg' : ''), sp: e.speedMps ?? null, n: (e.note || '').slice(0, 80) }))
    .filter((e) => e.ex && (e.kg != null || e.v != null || e.rm != null || e.sp != null));
  const t = today();
  const hist = sessionsList().filter((s) => s.date && s.date <= t && sessionPlayers(s).some((p) => p.id === pid))
    .sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))).slice(0, 80)
    .map((s) => {
      const r = S.d.results[`${s.id}_${pid}`] || {}; let done = 0, vol = 0;
      for (const sets of Object.values(r.log || {})) for (const x of sets || []) if (x && x.done) { done++; vol += (num(x.kg) || 0) * (num(x.reps) || 0); }
      const att = (s.attendance || {})[pid] || '';
      const rpe = (s.rpe || {})[pid] || null;
      return { id: s.id, d: s.date, t: sessionTitle(s), ty: s.type, done, vol: Math.round(vol), att, rpe: rpe ? rpe.v ?? rpe.rpe ?? null : null, q: (s.blocks || []).length ? sessionFocus(s) : null };
    });
  return jsonClean({ ...base, screen, testsAll, hist });
};

/* ---------- hráč: pohybové vyšetření (jen čtení) ---------- */
function PlayerScreenView({ c }) {
  if (!c.screen) return html`<${Card} title="Pohybové vyšetření" eyebrow="Kondiční karta"><p class="muted small">Trenér ti zatím pohybové vyšetření nezapsal.</p><//>`;
  return html`<${Card} title="Pohybové vyšetření" eyebrow=${c.screen.at ? 'Aktualizováno ' + fmtTs(c.screen.at) : 'Kondiční karta'}>
    <p class="muted small">Výsledky vyšetření od trenéra. Klepni na kloub a uvidíš rozsah a projevy (upravuje trenér).</p>
    <div class="ro-screen"><${MovementScreen} c=${{ movement: c.screen.movement }} save=${() => toast('Vyšetření upravuje trenér', 'warn')} /></div>
  <//>`;
}

/* ---------- hráč: všechny testy ---------- */
function PlayerTestsView({ c }) {
  const list = c.testsAll || [];
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  const val = (e) => e.m === 'strength' ? [e.kg != null && `${fmtNum(e.kg, 1)} kg`, e.r && `× ${e.r}`, e.rm && `(1RM ${fmtNum(e.rm, 1)})`].filter(Boolean).join(' ') : [e.v != null && fmtNum(num(e.v) ?? e.v, 2), e.u, e.sp && `${fmtNum(e.sp, 2)} m/s`].filter(Boolean).join(' ');
  const shown = all ? list : list.slice(0, 12);
  return html`<${Card} title="Moje testy" eyebrow=${plural(list.length, 'zápis', 'zápisy', 'zápisů')}>
    <div class="ptests">${shown.map((e) => html`<div class="ptest"><span class="ptest-d tnum">${fmtShort(e.d)}</span><span class="grow"><b>${e.ex}</b>${e.n && html`<span class="muted small"> · ${e.n}</span>`}</span><b class="tnum">${val(e) || '—'}</b></div>`)}</div>
    ${list.length > 12 && html`<${Btn} small onClick=${() => setAll(!all)}>${all ? 'Méně' : `Zobrazit všech ${list.length}`}<//>`}
  <//>`;
}

/* ---------- hráč: všechny moje tréninky ---------- */
const ATT_TXT = { present: '✓ byl jsem', late: 'pozdě', excused: 'omluven', absent: 'chyběl', injured: 'zraněn' };
function PlayerHistoryView({ c }) {
  const list = c.hist || [];
  const [all, setAll] = useState(false);
  if (!list.length) return html`<${Card} title="Moje tréninky"><p class="muted small">Zatím tu nejsou žádné odcvičené tréninky.</p><//>`;
  const shown = all ? list : list.slice(0, 15);
  return html`<${Card} title="Moje tréninky" eyebrow=${plural(list.length, 'trénink', 'tréninky', 'tréninků')}>
    <div class="phist">${shown.map((h) => html`<div class="phist-r"><span class="phist-d"><b>${fmtShort(h.d)}</b><${TypeTag} type=${h.ty} small /></span>
      <span class="grow"><b class="phist-t">${h.t}</b><span class="muted small">${[ATT_TXT[h.att] || '', h.done ? `${h.done} sérií` : '', h.vol ? `${fmtNum(h.vol / 1000, 1)} t` : '', h.rpe != null ? `RPE ${h.rpe}` : ''].filter(Boolean).join(' · ') || 'bez zápisu'}</span>
      ${h.q && Object.values(h.q).some(Boolean) && html`<${FocusBar} f=${h.q} />`}</span></div>`)}</div>
    ${list.length > 15 && html`<${Btn} small onClick=${() => setAll(!all)}>${all ? 'Méně' : `Zobrazit všech ${list.length}`}<//>`}
  <//>`;
}
function PlayerFullCard({ c }) {
  return html`<${PlayerHealthView} c=${c} /><${PlayerScreenView} c=${c} /><${PlayerTestsView} c=${c} /><${PlayerHistoryView} c=${c} />`;
}

/* ---------- zdraví: zranění, fáze návratu, plán, poznámky (vlastní případy hráče) ---------- */
const __buildCardFull = buildCard;
buildCard = function (pid) {
  const base = __buildCardFull(pid);
  const p = S.d.players[pid] || {};
  const med = Object.entries(S.d.med || {}).map(([id, m]) => ({ ...m, id })).filter((m) => m.pid === pid && m.kind !== 'nemoc')
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 20)
    .map((m) => ({ id: m.id, d: m.date || '', area: m.area || '', side: m.side || '', type: m.type || '', dg: m.diagnosis || '', sev: m.severity || '', st: m.status || 'active', stage: m.stage || null, ret: m.expectedReturn || '', closed: m.closedAt || '', plan: (m.plan || '').slice(0, 1500), mech: m.mechanism || '',
      notes: (m.notes || []).slice(-12).map((n) => ({ d: n.date || '', t: (n.text || '').slice(0, 500), pain: n.pain ?? null })) }));
  let av = 'ok'; try { av = availability(pid); } catch {}
  return jsonClean({ ...base, med, avail: { k: av, note: (p.avail && p.avail.note) || '' } });
};
function PlayerHealthView({ c }) {
  const med = c.med || [];
  const act = med.filter((m) => m.st !== 'closed'), old = med.filter((m) => m.st === 'closed');
  const av = c.avail && AVAIL[c.avail.k] ? AVAIL[c.avail.k] : null;
  const Case = ({ m, open }) => html`<details class=${cls('hcase', m.st !== 'closed' && 'act')} open=${open}>
    <summary><span class="grow"><b>${m.area}${m.side ? ' · ' + (m.side === 'L' ? 'levá' : m.side === 'P' ? 'pravá' : m.side) : ''}</b><span class="muted small">${[m.dg || m.type, fmtShort(m.d)].filter(Boolean).join(' · ')}</span></span>
      <span class=${'pill pill-' + (m.st === 'closed' ? 'ok' : 'bad')}>${m.st === 'closed' ? 'Vyléčeno' : 'Aktivní'}</span></summary>
    <div class="hcase-b">
      ${m.st !== 'closed' && m.stage && html`<div class="hstage"><div class="hstage-bar">${RTP_STAGES.map((s) => html`<i class=${cls(s.n < m.stage && 'done', s.n === m.stage && 'cur')}></i>`)}</div>
        <b>Fáze ${m.stage}/6 · ${(RTP_STAGES[m.stage - 1] || {}).label || ''}</b><span class="muted small">${(RTP_STAGES[m.stage - 1] || {}).desc || ''}</span>
        ${m.ret && html`<span class="small">Předpokládaný návrat: <b>${fmtDate(m.ret)}</b></span>`}</div>`}
      ${m.sev && html`<span class="small muted">Závažnost: ${m.sev}${m.mech ? ' · ' + m.mech : ''}</span>`}
      ${m.plan && html`<div class="hplan"><span class="eyebrow">Co dělat</span><p>${m.plan}</p></div>`}
      ${m.notes.length > 0 && html`<div class="hnotes"><span class="eyebrow">Průběh</span>${m.notes.slice().reverse().map((n) => html`<div class="hnote"><span class="tnum muted small">${fmtShort(n.d)}</span><span class="grow">${n.t}</span>${n.pain != null && html`<span class="pill pill-${n.pain >= 5 ? 'bad' : n.pain >= 3 ? 'warn' : 'ok'}">bolest ${n.pain}</span>`}</div>`)}</div>`}
      ${m.closed && html`<span class="small muted">Uzavřeno ${fmtDate(m.closed)}</span>`}
    </div></details>`;
  return html`<${Card} title="Moje zdraví" eyebrow=${act.length ? plural(act.length, 'aktivní zranění', 'aktivní zranění', 'aktivních zranění') : 'Bez aktivního zranění'}>
    ${av && html`<div class=${'alert alert-' + (av.tone === 'ok' ? 'info' : av.tone === 'warn' ? 'warn' : 'bad')}><${Icon} n="cross" size=${16} /><div><b>${av.label}</b>${c.avail.note ? ' · ' + c.avail.note : ''}</div></div>`}
    ${act.map((m) => html`<${Case} m=${m} open=${true} />`)}
    ${!med.length && html`<p class="muted small">Nemáš zapsané žádné zranění. Když tě něco bolí, napiš to v ranním dotazníku nebo trenérovi.</p>`}
    ${old.length > 0 && html`<details class="howto"><summary>Starší zranění (${old.length})</summary><div class="stack-s">${old.map((m) => html`<${Case} m=${m} open=${false} />`)}</div></details>`}
  <//>`;
}

/* ---------- Profil hráče rozdělený na záložky: Diagnostika · Karta · Tréninky · Údaje ---------- */
const __PlayerProfileBase = PlayerProfile;
PlayerProfile = function ({ pid, c }) {
  const [sec, setSec] = useState(() => pref.get('pp-sec', 'diag'));
  const set = (v) => { setSec(v); pref.set('pp-sec', v); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const actInj = (c.med || []).filter((m) => m.st !== 'closed').length;
  return html`<div class="stack">
    <div class="pp-tabs" role="tablist">${[['diag', 'Diagnostika', actInj], ['karta', 'Karta'], ['treninky', 'Tréninky'], ['udaje', 'Údaje']].map(([k, l, n]) => html`<button type="button" role="tab" aria-selected=${sec === k} class=${cls('pp-tab', sec === k && 'on')} onClick=${() => set(k)}>${l}${n ? html`<b>${n}</b>` : ''}</button>`)}</div>
    ${sec === 'diag' && html`<${PlayerHealthView} c=${c} /><${PlayerScreenView} c=${c} />`}
    ${sec === 'karta' && html`<${PlayerCardView} pid=${pid} c=${c} />`}
    ${sec === 'treninky' && html`<${PlayerHistoryView} c=${c} /><${PlayerTestsView} c=${c} />`}
    ${sec === 'udaje' && html`<${__PlayerProfileBase} pid=${pid} c=${c} />`}
  </div>`;
};
