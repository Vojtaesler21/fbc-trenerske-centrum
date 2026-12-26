/* 60 · Hráč: cíle se schválením trenéra, „Bolí mě to" u cviku, žebříčky (síla, zlepšení, docházka) s možností se skrýt, měsíční odznaky, displej svítí během pauzy */

/* ---------- cíle: hráč píše do px.in.goals, trenér schvaluje do px.gok ---------- */
const goalsOf = (px) => Object.entries(((px || {}).in || {}).goals || {}).map(([id, g]) => ({ id, ...g, st: ((px || {}).gok || {})[id] || 'wait' })).filter((g) => g.t && !g.del).sort((a, b) => b.at - a.at);
const GOAL_ST = { wait: ['Čeká na schválení', 'warn'], ok: ['Schváleno', 'ok'], no: ['Neschváleno', 'bad'] };
function GoalsCard({ pid }) {
  const portal = S.mode === 'portal', pxid = portal ? S.me.id : pxOf(pid), px = S.d.px[pxid];
  const [t, setT] = useState(''), [due, setDue] = useState('');
  if (!px) return null;
  const list = goalsOf(px);
  const add = () => { const x = t.trim(); if (!x) return; pxInWrite({ goals: { [uid()]: { t: x.slice(0, 300), due: due || null, at: Date.now() } } }); setT(''); setDue(''); toast('Cíl odeslán trenérovi ke schválení'); };
  const setSt = (id, st) => patch('px', pxid, { gok: { [id]: st } });
  return html`<${Card} title=${portal ? 'Moje cíle' : 'Cíle hráče'} eyebrow=${portal ? 'Trenér je schválí' : list.filter((g) => g.st === 'wait').length + ' čeká na schválení'}>
    ${portal && html`<div class="row gap-s wrap"><input class="inp grow" value=${t} placeholder="Např. dřep 1,5× váhy do března" aria-label="Nový cíl" onInput=${(e) => setT(e.target.value)} /><input class="inp" type="date" value=${due} aria-label="Termín" onInput=${(e) => setDue(e.target.value)} /><${Btn} kind="primary" small onClick=${add}>Přidat<//></div>`}
    ${list.map((g) => html`<div class="adj-i"><div class="grow"><b>${g.t}</b>${g.due && html`<div class="muted small">do ${fmtDate(g.due)}</div>`}</div>
      ${portal || g.st !== 'wait' ? html`<${Pill} tone=${GOAL_ST[g.st][1]}>${GOAL_ST[g.st][0]}<//>` : ''}
      ${!portal && g.st === 'wait' && html`<${Btn} small kind="primary" onClick=${() => setSt(g.id, 'ok')}>Schválit<//><${Btn} small onClick=${() => setSt(g.id, 'no')}>Ne<//>`}
      ${portal && html`<button type="button" class="link small" aria-label="Smazat cíl" onClick=${() => pxInWrite({ goals: { [g.id]: { del: 1 } } })}>×</button>`}</div>`)}
    ${!list.length && html`<div class="muted small">${portal ? 'Napiš si cíl, trenér ho schválí.' : 'Hráč zatím nemá cíle.'}</div>`}
  <//>`;
}
/* Přehled: cíle ke schválení napříč hráči */
function GoalsPending() {
  const rows = Object.entries(S.d.px).filter(([, x]) => x && x.ok && x.pid && S.d.players[x.pid] && inScope(S.d.players[x.pid].cat)).flatMap(([id, x]) => goalsOf(x).filter((g) => g.st === 'wait').map((g) => ({ id, x, g })));
  if (!rows.length) return null;
  return html`<${Card} title="Cíle ke schválení" eyebrow=${rows.length + ' čeká'}>
    <div class="adj-l">${rows.map(({ id, x, g }) => html`<div class="adj-i"><div class="grow"><b>${playerName(x.pid)}</b><div class="small">${g.t}${g.due ? ' · do ' + fmtDate(g.due) : ''}</div></div>
      <${Btn} small kind="primary" onClick=${() => patch('px', id, { gok: { [g.id]: 'ok' } })}>Schválit<//><${Btn} small onClick=${() => patch('px', id, { gok: { [g.id]: 'no' } })}>Ne<//></div>`)}</div>
  <//>`;
}

/* ---------- „Bolí mě to" u cviku: zpráva trenérům (a fyziu) z hráčovy aplikace ---------- */
function PainBtn({ ex }) {
  const [open, setOpen] = useState(false), [t, setT] = useState('');
  if (S.mode !== 'portal') return null;
  const send = () => { const x = t.trim(); if (!x) return; pxInWrite({ m: { [uid()]: { t: `🩹 Bolest u cviku ${ex}: ${x.slice(0, 500)}`, at: Date.now() } } }); setOpen(false); setT(''); toast('Trenéři to vědí. Cvik vynech nebo uber váhu.'); };
  return open ? html`<span class="pain-f"><input class="inp" value=${t} placeholder="Co tě bolí?" aria-label=${'Co tě bolí u cviku ' + ex} onInput=${(e) => setT(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && send()} /><${Btn} small kind="primary" onClick=${send}>Poslat<//></span>`
    : html`<button type="button" class="link small pain-b" onClick=${() => setOpen(true)}>Bolí mě to</button>`;
}

/* ---------- žebříčky + odznaky: počítá trenérova aplikace, zveřejní do pub/_rec (jen jméno, kategorie, čísla) ---------- */
function rmGain(pid, from, to) {
  const ev = meEvents(pid).filter((x) => x.body === 'lower' && x.date);
  const before = Math.max(0, ...ev.filter((x) => x.date < from).map((x) => x.rm)), now = Math.max(0, ...ev.filter((x) => x.date >= from && x.date <= to).map((x) => x.rm));
  return before && now ? Math.round((now / before - 1) * 1000) / 10 : null;
}
function lbRows() {
  return playersList().filter((p) => p.active !== false && !(S.d.px[pxOf(p.id)] || {}).hideLb).map((p) => {
    const at = attendanceStats(p.id, addDays(today(), -30));
    return [pubName(p), p.cat, relStrength(p.id, 'lower').rel ? round(relStrength(p.id, 'lower').rel, 2) : null, rmGain(p.id, addDays(today(), -60), today()), at.total >= 3 ? Math.round(at.pct * 100) : null];
  });
}
/* odznaky za minulý měsíc; „nejmenší zlepšení / zhoršení" vidí jen trenér */
function monthBadges(priv) {
  const d = fromISO(today()), from = toISO(new Date(d.getFullYear(), d.getMonth() - 1, 1)), to = addDays(toISO(new Date(d.getFullYear(), d.getMonth(), 1)), -1);
  const ps = playersList().filter((p) => p.active !== false && (priv || !(S.d.px[pxOf(p.id)] || {}).hideLb));
  const sess = sessionsList(true).filter((s) => s.date >= from && s.date <= to);
  const st = ps.map((p) => {
    let kg = 0, done = 0;
    for (const s of sess) { const r = S.d.results[`${s.id}_${p.id}`]; if (!r) continue; if (r.status === 'done') done++; doneSets(r).forEach((x) => (kg = Math.max(kg, num(x.kg) || 0))); }
    let wd = 0; for (let x = from; x <= to; x = addDays(x, 1)) if (wellnessFor(p.id, x)) wd++;
    const at = attendanceStats(p.id, from, to);
    return { p, kg, done, wd, gain: rmGain(p.id, from, to), att: at.total >= 4 ? at.pct : null };
  });
  const top = (k, min = 0.0001) => st.filter((x) => x[k] != null && x[k] >= min).sort((a, b) => b[k] - a[k])[0];
  const out = [];
  const b = (icon, title, x, val) => x && out.push([icon, title, pubName(x.p), x.p.cat, val]);
  const bk = top('kg'); b('🏋️', 'Nejvyšší váha', bk, bk && fmtNum(bk.kg, 1) + ' kg');
  const g = top('gain'); b('📈', 'Největší zlepšení', g, g && '+' + fmtNum(g.gain, 1) + ' %');
  const dn = top('done'); b('🔥', 'Nejvíc tréninků', dn, dn && dn.done + '×');
  const wl = top('wd'); b('💚', 'Wellness každý den', wl, wl && wl.wd + ' dní');
  st.filter((x) => x.att === 1).slice(0, 5).forEach((x) => b('✅', 'Docházka 100 %', x, ''));
  if (priv) { const lo = st.filter((x) => x.gain != null).sort((a, c) => a.gain - c.gain)[0]; if (lo && lo.gain <= 1) b('⚠️', lo.gain < 0 ? 'Zhoršení síly' : 'Nejmenší zlepšení', lo, fmtNum(lo.gain, 1) + ' %'); }
  return { from, rows: out };
}
const _syncRec = syncRec;
syncRec = function () {
  _syncRec();
  if (S.mode !== 'cloud' || !S.d.pub._rec || !myStaff() || myStaff().role === 'pending') return;
  const lb = lbRows(), badges = monthBadges(false);
  const prev = S.d.pub._rec;
  if (stableStr(prev.lb || []) === stableStr(lb) && stableStr(prev.badges || {}) === stableStr(badges)) return;
  patch('pub', '_rec', { lb, badges });
};
const LB_TABS = [['s', 'Síla ×BW', 2, ''], ['g', 'Zlepšení', 3, ' %'], ['a', 'Docházka', 4, ' %']];
function Leaderboards({ me }) {
  const rec = S.d.pub._rec || {}, [tab, setTab] = useState('s'), [all, setAll] = useState(false);
  const local = S.mode !== 'portal', lb = local ? lbRows() : rec.lb || [], myCat = local ? null : (S.d.players[me] || {}).cat;
  const [, , col, suf] = LB_TABS.find((x) => x[0] === tab);
  const rows = lb.filter((r) => r[col] != null && (all || !myCat || r[1] === myCat)).sort((a, b) => b[col] - a[col]).slice(0, 15);
  const px = S.mode === 'portal' && S.d.px[S.me.id];
  return html`<${Card} title="Žebříčky" eyebrow=${all || !myCat ? 'Celý klub' : catById(myCat).name}>
    <div class="row between wrap gap-s"><${Seg} small value=${tab} onChange=${setTab} options=${LB_TABS.map((x) => [x[0], x[1]])} />${myCat && html`<button type="button" class="link small" onClick=${() => setAll(!all)}>${all ? 'Jen můj tým' : 'Celý klub'}</button>`}</div>
    <ol class="lb">${rows.map((r, i) => html`<li class=${cls(i < 3 && 'lb-top')}><span class="tnum">${i + 1}.</span><span class="grow">${r[0]}</span><b class="tnum">${tab === 'g' && r[col] > 0 ? '+' : ''}${fmtNum(r[col], tab === 's' ? 2 : tab === 'g' ? 1 : 0)}${suf}</b></li>`)}</ol>
    ${!rows.length && html`<div class="muted small">Zatím málo dat.</div>`}
    ${px && html`<label class="switch"><input type="checkbox" checked=${!!px.hideLb} onChange=${(e) => patch('px', S.me.id, { hideLb: e.target.checked })} /><span class="switch-t"></span><span>Nezobrazovat mě v žebříčcích</span></label>`}
  <//>`;
}
function BadgesCard({ priv }) {
  const bd = priv ? monthBadges(true) : (S.d.pub._rec || {}).badges;
  if (!bd || !bd.rows.length) return null;
  return html`<${Card} title="Odznaky měsíce" eyebrow=${new Date(fromISO(bd.from)).toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' })}>
    <div class="bdg-l">${bd.rows.map(([ic, t, n, cat, v]) => html`<div class="bdg"><span class="bdg-i" aria-hidden="true">${ic}</span><div><b>${t}</b><div class="small">${n} · ${(catById(cat) || {}).short || ''}${v ? ' · ' + v : ''}</div></div></div>`)}</div>
  <//>`;
}

/* ---------- pauza: displej nezhasne (jinak telefon uspí odpočet i zvuk) ---------- */
let REST_LOCK = null, REST_T = 0;
const _startRest = startRest, _stopRest = stopRest;
startRest = function (sec, label) { _startRest(sec, label); clearTimeout(REST_T); if (sec) REST_T = setTimeout(() => REST_LOCK && REST_LOCK.release().catch(() => {}), (sec + 15) * 1000); if (sec && navigator.wakeLock && !REST_LOCK) navigator.wakeLock.request('screen').then((l) => { REST_LOCK = l; l.addEventListener('release', () => (REST_LOCK = null)); }).catch(() => {}); };
stopRest = function () { _stopRest(); if (REST_LOCK) REST_LOCK.release().catch(() => {}); };
rmGain = memoPid(rmGain);

lbRows = memo(lbRows); monthBadges = memo(monthBadges);
