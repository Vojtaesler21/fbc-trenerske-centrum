"use strict";
/* ============================================================
   50 · KONDICE — Přehled = jen dlaždice se souhrnem (klik → detail),
   detailní karty jsou v záložkách:
     Připravenost dnes: Tým dnes (semafor) + Pozor dnes
     Docházka: Chybí od hráčů
     Tréninky: Gym tento týden + Co trénujeme + Zaměření
     Rekordy: Nové osobní rekordy
   ============================================================ */

/* stav hráče dnes: out (mimo) / care (pozor) / ok (naplno) / none (bez wellness) + důvody */
function kondiceStatus(p, t) {
  const why = []; const av = availability(p.id); const w = wellnessFor(p.id, t);
  let st = 'ok';
  if (av !== 'ok') { const a = AVAIL[av]; why.push([a.tone, a.short + ((p.avail || {}).note ? ' · ' + p.avail.note : '')]); st = a.tone === 'bad' ? 'out' : 'care'; }
  if (w && w.pain && (w.pain.areas || []).length) { why.push(['warn', 'Bolest: ' + w.pain.areas.join(', ')]); if (st === 'ok') st = 'care'; }
  const rf = readinessFlag(p.id, t);
  if (rf && rf.tone === 'bad') { why.push(['bad', rf.z != null ? `Pod svým normálem (z ${zTxt(rf.z)})` : 'Nízká připravenost']); if (st === 'ok') st = 'care'; }
  const ls = loadSummary(p.id);
  if (acwrTone(ls.acwr) === 'bad') { why.push(['bad', 'Skok v zátěži · ACWR ' + fmtNum(ls.acwr, 2)]); if (st === 'ok') st = 'care'; }
  if (deloadCheck(p.id)) why.push(['warn', 'Navrhuji lehčí týden']);
  if (st === 'ok' && !w) st = 'none';
  return { p, st, why };
}

/* společná data pro přehled i detaily */
function kondiceData() {
  const t = today(); const ws = weekStart(t);
  const ps = playersInScope();
  const all = ps.map((p) => kondiceStatus(p, t));
  const by = (k) => all.filter((x) => x.st === k);
  const scores = ps.map((p) => wellScore(wellnessFor(p.id, t))).filter((x) => x != null);
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const ORD = { out: 0, care: 1, none: 2, ok: 3 };
  const attn = all.filter((x) => x.why.length).sort((a, b) => ORD[a.st] - ORD[b.st]);
  const sc = scSessions();
  const week = sc.filter((s) => s.date >= ws && s.date <= addDays(ws, 6)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const openDays = typeof isOpenGymDay === 'function' ? [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(ws, i)).filter(isOpenGymDay) : [];
  const noWell = by('none').map((x) => x.p);
  const past = sc.filter((s) => s.date && s.date < t && s.date >= addDays(t, -7));
  const missRpe = past.map((s) => ({ s, miss: sessionPlayers(s).filter((p) => (!s.attendance || ['present', 'late'].includes(s.attendance[p.id])) && !(s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null)) })).filter((x) => x.miss.length);
  const past14 = sc.filter((s) => s.date && s.date < t && s.date >= addDays(t, -14));
  const comp = past14.map(compliance).filter(Boolean);
  const compPct = comp.length ? comp.reduce((a, c) => a + c.done, 0) / Math.max(1, comp.reduce((a, c) => a + c.total, 0)) : null;
  const loads = ps.map((p) => ({ p, ls: loadSummary(p.id) }));
  const highLoad = loads.filter((x) => acwrTone(x.ls.acwr) === 'bad');
  const acwrs = loads.map((x) => x.ls.acwr).filter((x) => x != null);
  return { t, ws, ps, all, by, scores, avg, attn, week, openDays, noWell, missRpe, compPct, highLoad, avgAcwr: acwrs.length ? acwrs.reduce((a, b) => a + b, 0) / acwrs.length : null, prs: recentPRs() };
}
const surname = (p) => (p.name || '').split(' ').slice(-1)[0];
const openGymCount = (d) => ogDay(d).slots.reduce((a, s) => a + grList(d, s).length, 0);

/* ---------- detailní karty (v záložkách) ---------- */
function AttentionCard() {
  const D = kondiceData();
  return html`<${Card} title="Pozor dnes" eyebrow="Než je zatížíš">
    <div class="attn">${D.attn.map(({ p, st, why }) => html`<button type="button" class="attn-r" onClick=${() => go('h-' + p.id)}><span class=${'kdot kd-' + st}></span><b>${p.name}</b>${why.map(([tone, txt]) => html`<${Pill} tone=${tone}>${txt}<//>`)}</button>`)}
      ${!D.attn.length && html`<p class="muted">Nikdo nehlásí omezení, bolest ani přetížení. Můžou všichni naplno.</p>`}</div>
  <//>`;
}
/* Tréninky: dobrovolný gym — obsazenost tento a příští týden (týmové tréninky jsou v seznamu nad tím) */
function GymWeekCard() {
  if (typeof useGymRes !== 'function') return null;
  useGymRes();
  const t = today(); const ws = weekStart(t);
  const days = Array.from({ length: 14 }, (_, i) => addDays(ws, i)).filter((d) => isOpenGymDay(d) && d >= t);
  return html`<${Card} title="Dobrovolný gym" eyebrow="Rezervace · tento a příští týden">
    <div class="slist slist-flat">${days.map((d) => { const sl = ogDay(d).slots; const n = openGymCount(d); return html`<button type="button" class="srow" onClick=${() => openGym(d)}>
      <span class="srow-d"><b>${relDay(d)}</b><span>${ogDay(d).from}–${ogDay(d).to}</span></span>
      <span class="srow-t"><b>${sl.map((s) => `${s} ${grList(d, s).length}/${OPEN_GYM.cap}`).join(' · ')}</b><span class="muted">${n ? sl.flatMap((s) => grList(d, s).map((r) => r.name)).join(', ') : 'zatím nikdo'}</span></span>
      <${Pill} tone=${n ? 'ok' : 'mute'}>${n}/${sl.length * OPEN_GYM.cap}<//></button>`; })}</div>
  <//>`;
}
function MissingCard() {
  const D = kondiceData();
  return html`<${Card} title="Chybí od hráčů" eyebrow=${D.compPct != null ? `Odevzdáno za 14 dní: ${Math.round(D.compPct * 100)} %` : 'Wellness a RPE'}>
    <div class="todo">
      ${D.noWell.length > 0 && html`<div class="todo-r"><span class="todo-d"></span><span class="grow"><b>Wellness dnes (${D.noWell.length})</b><span class="muted small"> · ${D.noWell.map(surname).join(', ')}</span></span><${Btn} small onClick=${() => go('kondice-dnes')}>Otevřít<//></div>`}
      ${D.missRpe.map(({ s, miss }) => html`<div class="todo-r"><span class="todo-d"></span><span class="grow"><b>RPE · ${sessionTitle(s)} ${fmtShort(s.date)} (${miss.length})</b><span class="muted small"> · ${miss.map(surname).join(', ')}</span></span><${Btn} small onClick=${() => go('t-' + s.id)}>Otevřít<//></div>`)}
      ${!D.noWell.length && !D.missRpe.length && html`<p class="muted">Vše odevzdané. Wellness i RPE jsou kompletní.</p>`}
    </div>
  <//>`;
}

/* ---------- PŘEHLED: jen dlaždice se souhrnem ---------- */
/* krátký důvod do přehledu */
function shortWhy(t) { return /^Bolest/.test(t) ? 'bolest' : /^Pod svým|^Nízká/.test(t) ? 'nízká připravenost' : /^Skok/.test(t) ? 'skok v zátěži' : /^Navrhuji/.test(t) ? 'lehčí týden' : t.split(' · ')[0].toLowerCase(); }
/* skloňování: cz(1,'hráč','hráči','hráčů') */
const cz = (n, a, b, c) => n === 1 ? a : n >= 2 && n <= 4 ? b : c;
/* dlaždice: malá, minimalistická — popisek, číslo v barvě stavu, jeden řádek */
function KTile({ to, tone = 'mute', label, value, unit, text, children, wide }) {
  return html`<button type="button" class=${cls('kt', 'kt-' + tone, wide && 'kt-w')} onClick=${() => go(to)}>
    <span class="kt-l">${label}<span class="kt-go">›</span></span>
    ${value != null && html`<span class="kt-v"><b class="tnum">${value}</b>${unit && html`<span>${unit}</span>`}</span>`}
    ${text && html`<span class="kt-x">${text}</span>`}
    ${children}
  </button>`;
}
function KondiceHome() {
  if (typeof useGymRes === 'function') useGymRes();
  const D = kondiceData();
  const n = (k) => D.by(k).length;
  const total = D.ps.length;
  const nextGym = [...D.week.filter((s) => s.date >= D.t).map((s) => [s.date + (s.start || ''), `${relDay(s.date)}${s.start ? ' ' + s.start : ''}`]),
    ...D.openDays.filter((d) => d >= D.t).map((d) => [d + ogDay(d).from, `${relDay(d)} ${ogDay(d).from}`])].sort((a, b) => a[0].localeCompare(b[0]))[0];
  const openRes = D.openDays.reduce((a, d) => a + openGymCount(d), 0);
  const openCap = D.openDays.reduce((a, d) => a + ogDay(d).slots.length * OPEN_GYM.cap, 0);
  const rpeMiss = D.missRpe.reduce((a, x) => a + x.miss.length, 0);
  const compTone = D.compPct == null ? 'mute' : D.compPct >= 0.8 ? 'ok' : D.compPct >= 0.5 ? 'warn' : 'bad';
  const teamTone = n('out') || n('care') > total / 3 ? 'warn' : 'ok';
  /* Zdraví: aktivní zranění v rozsahu (jen pro ty, kdo vidí zdravotní záznamy) */
  const pidsIn = new Set(D.ps.map((p) => p.id));
  const inj = canMed() ? activeInjuries().filter((m) => pidsIn.has(m.pid)) : [];
  const seg = (k, txt) => html`<span class=${'kseg kd-' + k}><b class="tnum">${n(k)}</b> ${txt}</span>`;
  return html`<div class="kts">
    <${KTile} to="kondice-dnes" tone=${teamTone} label=${html`Tým dnes <span class="kt-r">připravenost <b class=${'tone-' + readinessTone(D.avg)}>${D.avg != null ? fmtNum(D.avg, 1) : '—'}</b>/5</span>`} wide>
      <span class="ksegs">${seg('ok', 'naplno')}${seg('care', 'opatrně')}${seg('out', 'nemůže')}${seg('none', 'bez wellness')}</span>
      <span class="kl-bar">${['ok', 'care', 'out', 'none'].map((k) => n(k) ? html`<i class=${'kb-' + k} style=${`flex:${n(k)}`}></i>` : null)}</span>
    <//>
    <${KTile} to="kondice-dnes" tone=${D.attn.length ? 'warn' : 'ok'} label="Pozor dnes"
      value=${D.attn.length} unit=${cz(D.attn.length, 'hráč', 'hráči', 'hráčů')}
      text=${D.attn.length ? D.attn.slice(0, 2).map((x) => surname(x.p)).join(', ') + (D.attn.length > 2 ? ` +${D.attn.length - 2}` : '') : 'všichni v pořádku'} />
    <${KTile} to="kondice-zraneni" tone=${inj.length ? (inj.some((m) => (m.stage || 1) <= 2) ? 'bad' : 'warn') : 'ok'} label="Zdraví"
      value=${inj.length} unit=${cz(inj.length, 'zranění', 'zranění', 'zranění')}
      text=${inj.length ? `${inj.filter((m) => (m.stage || 1) >= 4).length} se vrací · ${inj.filter((m) => (m.stage || 1) < 4).length} v rehabilitaci` : 'nikdo není zraněný'} />
    <${KTile} to="kondice-zatez" tone=${D.highLoad.length ? 'bad' : 'ok'} label="Zátěž"
      value=${D.highLoad.length} unit="skok"
      text=${`ACWR ${D.avgAcwr != null ? fmtNum(D.avgAcwr, 2) : '—'} · ideál 0,8–1,3`} />
    <${KTile} to="kondice-dochazka" tone=${compTone} label="Odevzdáno"
      value=${D.compPct != null ? Math.round(D.compPct * 100) + ' %' : '—'} unit="14 dní"
      text=${D.noWell.length || rpeMiss ? `chybí ${D.noWell.length} wellness · ${rpeMiss} RPE` : 'vše odevzdané'} />
    <${KTile} to="kondice-treninky" tone="mute" label="Gym týden"
      value=${D.week.length} unit="týmové"
      text=${nextGym ? 'další ' + nextGym[1] : D.openDays.length ? `dobrovolný ${openRes}/${openCap} míst` : 'tento týden už nic'} />
    ${typeof bodB === 'function' && (() => { const bb = D.ps.map((p) => bodB(p.id)); const k = (x) => bb.filter((b) => b[x].st === 'yes').length; const all = bb.filter((b) => b.all).length;
      return html`<${KTile} to="kondice-bodb" tone=${!total ? 'mute' : all / total >= 0.7 ? 'ok' : all / total >= 0.3 ? 'warn' : 'bad'} label="Bod B"
        value=${`${all}/${total}`} unit="splněno"
        text=${`síla ${k('str')} · rychl. ${k('speed')} · klouby ${k('joint')} · reakt. ${k('reactive')}`} />`; })()}
  </div>`;
}

if (typeof notify === 'function') notify();
