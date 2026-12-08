"use strict";
/* ============================================================
   55 · 28DENNÍ CYKLUS MAXKA A RYCHLOSTI, KALENDÁŘ HRÁČE (+ bulharská metoda),
        KARTA TRENÉRA (Můj trénink → Moje karta)

   Maxko: když hráč za posledních 28 dní nedal maxko (ME ≥ 90 % / ruční zápis maximálky),
   trénink mu řekne „dnes maxko“. Pak 28 dní říká, že maxko NE (ME 70–80 %, k bodu B 80–90 %).
   Rychlost stejně: 28 dní bez měření naplno (DE při 1,0 × BW, u Upper jakékoli DE) → „dnes naplno“.
   ============================================================ */
const CYCLE_DAYS = 28;

function maxCycle(pid, body) {
  const last = lastMaxHit(pid, body);
  const due = !last || last < addDays(today(), -CYCLE_DAYS);
  return { last, due, next: last ? addDays(last, CYCLE_DAYS) : today() };
}
function lastSpeedTest(pid, body) {
  const bw = playerBW(pid);
  const ev = deEvents(pid).filter((p) => p.body === body && (body !== 'lower' || !bw || (p.kg && p.kg >= 0.97 * BODB_SPEED.load * bw)));
  return ev.length ? ev[ev.length - 1].date : null;
}
function speedCycle(pid, body) {
  const last = lastSpeedTest(pid, body);
  const due = !last || last < addDays(today(), -CYCLE_DAYS);
  return { last, due, next: last ? addDays(last, CYCLE_DAYS) : today() };
}
const inBodB = (pid) => { const b = bodB(pid); return b.str.st === 'yes' && b.speed.st === 'yes'; };

/* plán pro kartu i editor tréninku — teď podle 28denního cyklu */
function sbPlan(pid, body) {
  const inB = inBodB(pid);
  const mc = maxCycle(pid, body), sc = speedCycle(pid, body);
  const r = relStrength(pid, body); const bw = playerBW(pid);
  const gap = !inB && body === 'lower' && r.rm && bw && r.rel < BODB_STR.b ? ` · chybí ${fmtNum(BODB_STR.b * bw - r.rm, 0)} kg do 1,5 × BW` : '';
  const target = bw ? fmtNum(BODB_SPEED.load * bw, 0) + ' kg' : '1,0 × BW';
  return {
    mode: inB ? 'maintain' : 'push', label: inB ? 'Bod B · udržovat' : 'Tlačit k bodu B', due: mc.due, last: mc.last, sdue: sc.due,
    me: mc.due ? `Dnes maxko: 1× ${inB ? '90–97 %' : 'nové maxko 90–100 %'}${gap}${mc.last ? '' : ' · zatím žádné'}`
      : `Maxko ${fmtShort(mc.last)} → ME ${inB ? '70–80 %' : '80–90 %'} · další maxko od ${fmtShort(mc.next)}`,
    de: sc.due ? `Dnes rychlost naplno${body === 'lower' ? ' při ' + target : ''} (m/s)`
      : `Rychlost změřená ${fmtShort(sc.last)} → DE 6×3 lehčí úsilí${inB ? ', cíl hypertrofie' : ''} · další měření od ${fmtShort(sc.next)}`,
  };
};

/* v tréninku hráče u ME / DE cviku */
function MaxCycleHint({ pid, e }) {
  const m = methodOf(e); if (m !== 'me' && m !== 'de') return null;
  const body = (e.body === 'lower' || e.body === 'upper') ? e.body : sbBody(e.name); if (!body) return null;
  if (sbBlockers(pid, e.name).length) return html`<p class="mch mch-bad"><${Icon} n="heart" size=${14} /> Pozor: zranění / bolest v zapojené oblasti — domluv se s trenérem.</p>`;
  const pl = sbPlan(pid, body);
  const due = m === 'me' ? pl.due : pl.sdue;
  return html`<p class=${cls('mch', due ? 'mch-go' : 'mch-hold')}><${Icon} n=${due ? 'flag' : 'clock'} size=${14} /> ${m === 'me' ? pl.me : pl.de}</p>`;
}

/* ---------- kalendář hráče: tréninky + bulharská metoda ---------- */
function BulgWeek({ pid, week }) {
  const [done, toggle] = useBulgDone();
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(week, i)).map((d) => ({ d, pr: bulgProtocol(pid, d) })).filter((x) => x.pr);
  if (!days.length) return null;
  return html`<${Card} cls="bulg" title="Izometrie · bulharská metoda" eyebrow=${`${days[0].pr.perDay}× denně · po ${BULG_GAP} h · časy se počítají podle tréninků`}>
    <div class="bulg-ex">${days[0].pr.exs.map((e) => html`<div><b>${e.name}</b> <span class="muted small">${methodLabel(e)}${bulgSets(e) ? ' · ' + bulgSets(e) : ''}</span></div>`)}</div>
    <div class="bulg-w">${days.map(({ d, pr }) => html`<div class=${cls('bulg-day', d === today() && 'is-today')}><b class="bulg-dl">${relDay(d)}</b>
      <div class="bulg-t">${bulgTimes(pid, d, pr.perDay).map((x) => { const k = `${pid}|${d}|${x.t}`; return html`<button type="button" class=${cls('bulg-d', done[k] && 'on')} onClick=${() => toggle(k)} title=${x.note}><b class="tnum">${x.t}</b><span class="small muted">${x.note || 'dávka'}</span></button>`; })}</div></div>`)}</div>
  <//>`;
}
function PlayerCalendar({ pid }) {
  const [week, setWeek] = useState(weekStart(today()));
  const ss = sessionsFor(pid).filter((s) => s.date >= week && s.date <= addDays(week, 6)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  return html`<div class="stack">
    <div class="calbar"><div class="row gap-s"><${Btn} icon="chevL" title="Předchozí týden" onClick=${() => setWeek(addDays(week, -7))} /><h2 class="calbar-t">${fmtShort(week)} – ${fmtShort(addDays(week, 6))}</h2><${Btn} icon="chevR" title="Další týden" onClick=${() => setWeek(addDays(week, 7))} /></div>${week !== weekStart(today()) && html`<${Btn} small onClick=${() => setWeek(weekStart(today()))}>Dnes<//>`}</div>
    <div class="slist">${ss.map((s) => html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}><span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small /><span class="srow-t"><b>${sessionTitle(s)}</b></span></button>`)}
      ${!ss.length && html`<${Empty} icon="cal" title="Tento týden bez tréninků" />`}</div>
    <${BulgWeek} pid=${pid} week=${week} />
  </div>`;
}

/* ---------- karta trenéra: jen maximálky, diagnostika, zdraví ---------- */
/* váha a výška: zápis + historie (stejná data jako u hráče: tests.entries mode growth + players.weight/height) */
function BodyEntry({ pid }) {
  const p = S.d.players[pid] || {};
  const [f, setF] = useState({ date: today(), w: '', h: '' });
  const es = ((S.d.tests[pid] && S.d.tests[pid].entries) || []).filter((e) => num(e.weightKg) || num(e.bodyWeightKg) || num(e.heightCm)).sort((a, b) => b.date.localeCompare(a.date));
  const save = () => {
    const w = num(f.w), h = num(f.h); if (!w && !h) { toast('Doplň váhu nebo výšku.', 'warn'); return; }
    saveTestEntry(pid, { id: uid(), date: f.date, mode: 'growth', ...(h ? { heightCm: h } : {}), ...(w ? { weightKg: w, bodyWeightKg: w } : {}), uid: S.me.id });
    patch('players', pid, { ...(h ? { height: h } : {}), ...(w ? { weight: w } : {}) });
    setF({ date: today(), w: '', h: '' }); toast('Uloženo');
  };
  return html`<div class="stack">
    <${Card} title="Zapsat měření" eyebrow=${`Teď: ${p.weight ? fmtNum(p.weight, 1) + ' kg' : '— kg'} · ${p.height ? fmtNum(p.height, 0) + ' cm' : '— cm'}`}>
      <div class="body-f">
        <${Field} label="Datum"><input type="date" class="inp" value=${f.date} max=${today()} onInput=${(e) => { const v = e.target.value; setF((o) => ({ ...o, date: v })); }} /><//>
        <${Field} label="Váha · kg"><input class="inp" inputMode="decimal" value=${f.w} onInput=${(e) => { const v = e.target.value; setF((o) => ({ ...o, w: v })); }} /><//>
        <${Field} label="Výška · cm"><input class="inp" inputMode="decimal" value=${f.h} onInput=${(e) => { const v = e.target.value; setF((o) => ({ ...o, h: v })); }} /><//>
      </div>
      <${Btn} kind="primary" icon="check" onClick=${save}>Uložit<//>
    <//>
    ${es.length > 0 && html`<${Card} title="Historie">
      <div class="list">${es.slice(0, 20).map((e) => html`<div class="list-row"><span class="tnum muted">${fmtShort(e.date)}</span><span class="grow tnum">${num(e.bodyWeightKg || e.weightKg) ? html`<b>${fmtNum(num(e.bodyWeightKg || e.weightKg), 1)} kg</b>` : ''}${num(e.heightCm) ? ` · ${fmtNum(num(e.heightCm), 0)} cm` : ''}</span></div>`)}</div>
    <//>`}
  </div>`;
}
/* odtrénované tréninky (vlastní i týmové, kde je zapsaný) */
function OwnSessions({ pid }) {
  const ss = sessionsFor(pid).filter((s) => s.date && s.date <= today()).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))).slice(0, 40);
  if (!ss.length) return html`<${Empty} icon="cal" title="Zatím žádné tréninky">Začni v Můj trénink.<//>`;
  return html`<div class="slist">${ss.map((s) => { const r = S.d.results[`${s.id}_${pid}`]; const rpe = s.rpe && s.rpe[pid] && s.rpe[pid].rpe; return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
    <span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small />
    <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${r && r.status === 'done' ? 'hotovo' : ''}${rpe ? ' · RPE ' + rpe : ''}</span></span></button>`; })}</div>`;
}
function CoachOwnCard({ pid }) {
  const [sub, setSub] = useState(pref.get('mycard', 'udaje'));
  const [c, save] = useCard(pid);
  const set = (v) => { pref.set('mycard', v); setSub(v); };
  if (!S.d.players[pid]) return html`<${Empty} icon="users" title="Karta se zakládá…" />`;
  return html`<div class="stack">
    <${Seg} value=${sub} onChange=${set} options=${[['udaje', 'Údaje'], ['telo', 'Váha a výška'], ['max', 'Maximálky'], ['trenink', 'Tréninky'], ['diag', 'Diagnostika'], ['zdravi', 'Zranění a nemoc'], ['cal', 'Kalendář']]} />
    ${sub === 'udaje' && html`<${CoachInfoForm} />`}
    ${sub === 'telo' && html`<${BodyEntry} pid=${pid} />`}
    ${sub === 'trenink' && html`<${OwnSessions} pid=${pid} />`}
    ${sub === 'max' && html`<div class="stack"><${PlayerBodB} pid=${pid} /><${PlayerTests} id=${pid} p=${S.d.players[pid]} /></div>`}
    ${sub === 'diag' && html`<div class="stack">${typeof Reassessment === 'function' && html`<${Reassessment} pid=${pid} />`}<${MovementScreen} c=${c} save=${save} /></div>`}
    ${sub === 'zdravi' && html`<${PlayerPhysio} id=${pid} p=${S.d.players[pid]} />`}
    ${sub === 'cal' && html`<${PlayerCalendar} pid=${pid} />`}
  </div>`;
}
/* Moje karta (menu): údaje pro ostatní trenéry + vlastní váha, maximálky, diagnostika, zdraví */
function MyCardPage() {
  return html`<div class="page">
    <${PageHead} eyebrow="Karta trenéra" title="Moje karta" sub="Tvoje údaje pro ostatní trenéry, váha, maximálky, diagnostika a zdraví."
      actions=${html`<${Btn} icon="users" onClick=${() => go('karty')}>Všichni trenéři<//>`} />
    <${CoachWellness} />
    <${CoachOwnCard} pid=${selfPidOf()} />
  </div>`;
}

/* wellness trenéra: dobrovolné, data jen v data/users/<já> (vidí jen on) */
const coachWellOn = () => !!(S.mine.wellcfg && S.mine.wellcfg.on);
function CoachWellness() {
  const t = today(), on = coachWellOn(), cur = S.mine['well_' + t];
  const [edit, setEdit] = useState(false);
  const hist = Object.keys(S.mine).filter((k) => k.startsWith('well_')).sort().slice(-7);
  return html`<${Card} title="Moje wellness" eyebrow="Dobrovolné · vidíš jen ty">
    <label class="switch"><input type="checkbox" checked=${on} onChange=${() => putMine('wellcfg', { ...(S.mine.wellcfg || {}), on: !on })} /><span class="switch-t"></span><span class="small">Chci vyplňovat denní wellness</span></label>
    ${on && html`<${WellTime} />`}
    ${on && (cur && !edit ? html`<p class="muted small">Dnes vyplněno · ${WELLNESS_Q.map((q) => q.label + ' ' + cur[q.id]).join(' · ')} <button type="button" class="link" onClick=${() => setEdit(true)}>Upravit</button></p>`
      : html`<${KioskWellness} pid=${null} init=${cur} onSubmit=${(e) => putMine('well_' + t, { ...e, date: t })} onSaved=${() => setEdit(false)} />`)}
    ${on && hist.length > 1 && html`<p class="muted small">Posledních ${hist.length} dní: ${hist.map((k) => { const w = S.mine[k]; const avg = WELLNESS_Q.reduce((a, q) => a + (w[q.id] || 0), 0) / WELLNESS_Q.length; return fmtShort(k.slice(5)) + ' ' + fmtNum(avg, 1); }).join(' · ')}</p>`}
  <//>`;
}
/* připomínka na Přehledu, jen když si ji trenér zapnul */
function CoachWellNudge() {
  if (!coachWellOn() || S.mine['well_' + today()]) return null;
  return html`<button type="button" class="alert alert-info alert-btn" onClick=${() => go('moje-karta')}><${Icon} n="heart" /><div><b>Tvoje ranní wellness</b> · ještě nevyplněno</div></button>`;
}

if (typeof notify === 'function') notify();

/* ---------- PWA: service worker hned po startu (aplikace se otevře i bez signálu) ---------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}); });
}
