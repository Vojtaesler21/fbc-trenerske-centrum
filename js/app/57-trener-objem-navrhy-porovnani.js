/* 57 · Trenér: objem po týdnech, graf připravenosti, sdílené poznámky, návrhy úprav, kdo dnes necvičil, porovnání hráčů */
const doneSets = (r) => Object.values((r && r.log) || {}).flat().filter((x) => x && x.done);
/* objem po týdnech (klíč = pondělí): jen výsledky tohoto hráče, ne všechny tréninky × týdny */
const volByWeek = memoPid((pid) => { const o = {};
  for (const r of resultsOf(pid)) { const ss = S.d.sessions[r.sessionId]; if (!ss || !ss.date) continue; const ds = doneSets(r); if (!ds.length) continue;
    const w = o[weekStart(ss.date)] = o[weekStart(ss.date)] || { kg: 0, sets: 0 }; w.sets += ds.length; w.kg += ds.reduce((a, x) => a + (num(x.kg) || 0) * (num(x.reps) || 0), 0); }
  return o; });
const weekVol = (pid, ws) => ({ ...(volByWeek(pid)[ws] || { kg: 0, sets: 0 }) });
const volWeeks = (pid, n = 12) => { const ws = weekStart(today()); return [...Array(n)].map((_, i) => { const w = addDays(ws, (i - n + 1) * 7); return { w, ...weekVol(pid, w) }; }); };
function VolumeCard({ pid }) {
  const wk = volWeeks(pid), last = wk[wk.length - 1];
  return html`<${Card} title="Objem po týdnech" eyebrow=${`Tento týden ${fmtNum(last.kg / 1000, 1)} t · ${last.sets} sérií`}>
    <${Bars} data=${wk.map((x) => ({ label: fmtShort(x.w), title: `${fmtShort(x.w)} · ${x.sets} sérií`, v: x.kg }))} labelEvery=${3} hgt=${90} fmt=${(v) => fmtNum(v / 1000, 1) + ' t'} />
    <div class="muted small">Série po týdnech: ${wk.map((x) => x.sets).join(' · ')}</div>
  <//>`;
}

function ReadinessCard({ pid, days = 30 }) {
  const v = [...Array(days)].map((_, i) => wellScore(wellnessFor(pid, addDays(today(), i - days + 1))));
  const real = v.filter((x) => x != null), avg = real.length ? real.reduce((a, b) => a + b, 0) / real.length : null;
  return html`<${Card} title="Připravenost" eyebrow=${`Posledních ${days} dní · průměr ${avg == null ? '—' : fmtNum(avg, 1)} / 5 · ${real.length} vyplnění`}>
    <div class="rdy-ch"><${Spark} values=${v} w=${320} hgt=${70} max=${5} dots /></div>
    <div class="row between muted small"><span>${fmtShort(addDays(today(), 1 - days))}</span><span>dnes</span></div>
  <//>`;
}

/* poznámky vidí jen trenéři: kolekce players hráč nikdy nečte */
function CoachNotes({ pid }) {
  const list = (S.d.players[pid] || {}).cnotes || []; const [t, setT] = useState('');
  const add = () => { const x = t.trim(); if (!x) return; patch('players', pid, { cnotes: [{ id: uid(), t: x.slice(0, 2000), at: Date.now(), by: S.me.id }, ...list] }); setT(''); };
  return html`<${Card} title="Poznámky trenérů" eyebrow="Vidí jen trenéři · hráč ne">
    <div class="row gap-s"><input class="inp grow" value=${t} placeholder="Poznámka k hráči…" aria-label="Nová poznámka" onInput=${(e) => setT(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} /><${Btn} kind="primary" small onClick=${add}>Přidat<//></div>
    ${list.map((n) => html`<div class="cn-i"><div class="row between"><span class="muted small">${staffName(n.by)} · ${new Date(n.at).toLocaleDateString('cs-CZ')}</span>
      ${n.by === S.me.id && html`<button type="button" class="link small" aria-label="Smazat poznámku" onClick=${() => patch('players', pid, { cnotes: list.filter((x) => x.id !== n.id) })}>×</button>`}</div><div>${n.t}</div></div>`)}
  <//>`;
}

/* návrhy úprav: trenér jen potvrdí, hráči se sníží zátěž o 20 % (exMod 'pct') */
function adjReasons(pid) {
  const r = [], f = readinessFlag(pid), ls = loadSummary(pid);
  if (f.tone === 'bad') r.push('nízká připravenost ' + fmtNum(f.score, 1));
  if (ls.acwr != null && ls.acwr > 1.5) r.push('ACWR ' + fmtNum(ls.acwr, 2));
  if (canMed() && activeInjuries(pid).length) r.push('zdravotní omezení');
  const w = wellnessFor(pid, today()); if (w && (num(w.sleepH) != null && num(w.sleepH) > 0 && num(w.sleepH) < 6 || (num(w.sleep) != null && num(w.sleep) <= 2))) r.push(num(w.sleepH) ? 'spal jen ' + fmtNum(num(w.sleepH), 1) + ' h' : 'špatný spánek');
  return r;
}
const adjPct = (why) => (why.every((x) => /spán|spal/.test(x)) ? '-10' : '-20'); // jen málo spánku → mírnější úprava
function AdjustSuggest() {
  const [, re] = useState(0), t = today(), hid = pref.get('adj-x', {});
  const items = [];
  for (const s of sessionsList()) {
    if (!inScope(s.cat) || (s.date !== t && s.date !== addDays(t, 1)) || !hasStrength(s)) continue;
    const exs = s.blocks.flatMap((b) => b.exercises || []);
    for (const p of sessionPlayers(s)) {
      const k = s.id + '_' + p.id;
      if (hid[k] || (S.d.results[k] || {}).status === 'done' || exs.some((e) => exMod(e, p.id))) continue;
      const why = adjReasons(p.id); if (why.length) items.push({ s, p, k, why });
    }
  }
  if (!items.length) return null;
  const hide = (k) => { pref.set('adj-x', { ...hid, [k]: 1 }); re((x) => x + 1); };
  const apply = ({ s, p, k, why }) => { patch('sessions', s.id, { blocks: s.blocks.map((b) => ({ ...b, exercises: (b.exercises || []).map((e) => (exMod(e, p.id) ? e : { ...e, mods: { ...e.mods, [p.id]: { mode: 'pct', pct: adjPct(why), note: 'Sníženo: ' + (why.filter((x) => x !== 'zdravotní omezení').join(', ') || 'domluv se s trenérem') } } })) })) }); hide(k); toast('Upraveno: ' + p.name + ' ' + adjPct(why).replace('-', '−') + ' %'); };
  return html`<${Card} fold title="Návrhy úprav" eyebrow="Stačí potvrdit · −20 %, jen spánek −10 %">
    <div class="adj-l">${items.map((x) => html`<div class="adj-i"><div class="grow"><b>${x.p.name}</b><div class="muted small">${sessionTitle(x.s)} · ${x.s.date === t ? 'dnes' : 'zítra'} · ${x.why.join(', ')}</div></div>
      <${Btn} small kind="primary" onClick=${() => apply(x)}>${adjPct(x.why).replace('-', '−')} %<//><${Btn} small onClick=${() => hide(x.k)}>Ne<//></div>`)}</div>
  <//>`;
}

/* kdo dnes ještě necvičil (trénink už začal) + připomínka zprávou do hráčovy aplikace */
function MissedToday() {
  const [, re] = useState(0), t = today(), now = new Date().toTimeString().slice(0, 5), sent = pref.get('miss-' + t, {});
  const rows = [];
  for (const s of sessionsList()) {
    if (s.date !== t || !inScope(s.cat) || !hasStrength(s) || (s.start && s.start > now && (s.playerIds || []).length !== 1)) continue; // individuál (1 hráč) je na seznamu celý den, čas se neřeší
    for (const p of sessionPlayers(s)) if (!['absent', 'excused', 'injured'].includes((s.attendance || {})[p.id]) && (S.d.results[`${s.id}_${p.id}`] || {}).status !== 'done') rows.push({ s, p });
  }
  if (!rows.length) return null;
  const remind = ({ s, p }) => { const px = pxOf(p.id); if (!px) return; patch('px', px, { cm: { [uid()]: { t: `Připomínka: dnes máš ${sessionTitle(s)}${s.start ? ' (' + s.start + ')' : ''}. Až odcvičíš, zapiš ho prosím.`, at: Date.now(), by: S.me.id, name: staffName(S.me.id) } } }); pref.set('miss-' + t, { ...pref.get('miss-' + t, {}), [s.id + p.id]: 1 }); re((x) => x + 1); };
  const open = rows.filter((x) => pxOf(x.p.id) && !sent[x.s.id + x.p.id]);
  return html`<${Card} fold title="Dnes ještě necvičili" eyebrow=${rows.length + ' hráčů bez zápisu'} actions=${open.length > 1 && html`<${Btn} small onClick=${() => { open.forEach(remind); toast('Připomenuto ' + open.length + ' hráčům'); }}>Připomenout všem<//>`}>
    <div class="adj-l">${rows.map((x) => html`<div class="adj-i"><div class="grow"><b>${x.p.name}</b><div class="muted small">${sessionTitle(x.s)}${x.s.start ? ' · ' + x.s.start : ''}</div></div>
      ${!pxOf(x.p.id) ? html`<span class="muted small">bez účtu</span>` : sent[x.s.id + x.p.id] ? html`<${Pill} tone="ok">připomenuto<//>` : html`<${Btn} small onClick=${() => remind(x)}>Připomenout<//>`}</div>`)}</div>
  <//>`;
}

/* porovnání hráčů: napříč kategoriemi, filtr pozice, řazení podle sloupce */
function CompareCard() {
  const [cat, setCat] = useState('all'), [pos, setPos] = useState(''), [sort, setSort] = useState('lo');
  const cats = categories().filter((c) => myCats().includes(c.id));
  const avgW = (pid) => { const v = [...Array(28)].map((_, i) => wellScore(wellnessFor(pid, addDays(today(), -i)))).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const rows = useMemo(() => playersList().filter((p) => p.active !== false && (cat === 'all' ? cats.some((c) => c.id === p.cat) : p.cat === cat) && (!pos || p.position === pos)).map((p) => ({
    p, lo: relStrength(p.id, 'lower').rel, up: relStrength(p.id, 'upper').rel, at: attendanceStats(p.id).pct, w: avgW(p.id), v: volWeeks(p.id, 4).reduce((a, x) => a + x.kg, 0) / 1000 })), [cat, pos, S.d.players, S.d.results, S.d.sessions, S.d.wellness, S.d.tests]); // přepočet jen když se změní data
  rows.sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  const th = (k, l) => html`<th><button type="button" class=${cls('liga-s', sort === k && 'on')} onClick=${() => setSort(k)}>${l}</button></th>`;
  const f = (v, d, suf = '') => (v == null ? '—' : fmtNum(v, d) + suf);
  return html`<${Card} title="Porovnání hráčů" eyebrow="Relativní síla · docházka 60 dní · wellness 28 dní · objem 4 týdny">
    <div class="row gap-s wrap"><${Sel} value=${cat} onChange=${setCat} options=${[['all', 'Všechny kategorie'], ...cats.map((c) => [c.id, c.name])]} /><${Sel} value=${pos} onChange=${setPos} placeholder="Všechny pozice" options=${POSITIONS} /></div>
    <div class="liga-wrap"><table class="liga"><thead><tr><th class="liga-t">Hráč</th>${th('lo', 'Spodní ×BW')}${th('up', 'Horní ×BW')}${th('at', 'Docházka')}${th('w', 'Wellness')}${th('v', 'Objem t')}</tr></thead>
      <tbody>${rows.map((r) => html`<tr><td class="liga-t"><button type="button" class="link" onClick=${() => go('h-' + r.p.id)}>${shortName(r.p.name)}</button> <span class="muted small">${catById(r.p.cat).short}${r.p.position ? ' · ' + r.p.position : ''}</span></td>
        <td class="tnum">${f(r.lo, 2)}</td><td class="tnum">${f(r.up, 2)}</td><td class="tnum">${r.at == null ? '—' : Math.round(r.at * 100) + ' %'}</td><td class="tnum">${f(r.w, 1)}</td><td class="tnum">${f(r.v, 1)}</td></tr>`)}
      ${!rows.length && html`<tr><td colspan="6" class="muted">Žádní hráči pro tento výběr.</td></tr>`}</tbody></table></div>
  <//>`;
}
