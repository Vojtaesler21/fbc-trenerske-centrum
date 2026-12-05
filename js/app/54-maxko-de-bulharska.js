"use strict";
/* ============================================================
   54 · AKTUÁLNÍ MAXIMÁLKA A RYCHLOST, ME / DE, DOPORUČENÍ PODLE BODU B,
        BULHARSKÁ METODA (izometrie 2–3× denně po 6 h)

   Aktuální maximálka = nejlepší odhad 1RM z POSLEDNÍHO měření (okno 6 dní),
   ne nejlepší v historii. Září 100 kg, říjen 80 kg → maximálka 80 kg.
   Zdroje: ruční zápis maximálky + série z tréninku u cviku s metodou Max Effort.
   Dynamic Effort se do maximálky NIKDY nepočítá → jde jen do rychlosti (m/s).
   ============================================================ */
const SB_WIN = 6;           /* dní: sety v jednom „měření“ */
const SB_SPEED_WEEKS = 16;  /* rychlost starší než 16 týdnů se nebere */
const BULG_GAP = 6;         /* hodin mezi dávkami */
const BULG_DAY = [7, 22];   /* dávky jen mezi 7:00 a 22:00 */

const sbBody = (name) => { try { const b = exBody({ name }); return b === 'lower' || b === 'upper' ? b : null; } catch { return null; } };
const sbEx = (e0, pid) => (typeof effectiveEx === 'function' && effectiveEx(e0, pid)) || e0;

/* ---------- maximálka ---------- */
function meEvents(pid) {
  const out = [];
  for (const e of testEntries(pid)) {
    if (e.mode !== 'strength' || !num(e.loadKg)) continue;
    const rm = num(e.oneRmKg) || e1rm(e.loadKg, e.reps || 1); const body = e.body || sbBody(e.exercise);
    if (rm && body) out.push({ date: e.date || '', body, ex: e.exercise, kg: num(e.loadKg), reps: num(e.reps) || 1, rm, src: 'ruční zápis' });
  }
  for (const r of Object.values(S.d.results || {})) {
    if (!r || r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    const date = r.date || s.date || '';
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = sbEx(e0, pid); if (!e || methodOf(e) !== 'me') continue;
      const body = (e.body === 'lower' || e.body === 'upper') ? e.body : sbBody(e.name); if (!body) continue;
      for (const x of r.log[e0.id] || []) { if (!x || !x.done) continue; const rm = e1rmLog(x); if (rm) out.push({ date, body, ex: e.name, kg: num(x.kg), reps: num(x.reps), rm, pct: num(x.pct), src: 'trénink (ME)' }); }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function curMax(pid, body) {
  const ev = meEvents(pid).filter((x) => x.body === body); if (!ev.length) return null;
  const last = ev[ev.length - 1].date;
  const win = last ? ev.filter((x) => x.date >= addDays(last, -SB_WIN)) : ev.slice(-1);
  const top = win.reduce((a, b) => (b.rm > a.rm ? b : a));
  const best = ev.reduce((a, b) => (b.rm > a.rm ? b : a));
  return { ...top, best, lastDate: last };
}
/* relativní síla teď všude = AKTUÁLNÍ maximálka / BW */
relStrength = function (pid, body) {
  const c = curMax(pid, body); if (!c) return { entry: null, rel: null };
  const bw = playerBW(pid) || null;
  return { entry: { exercise: c.ex, date: c.date, loadKg: c.kg, reps: c.reps, src: c.src }, rm: c.rm, bw, rel: bw ? c.rm / bw : null, cur: c };
};

/* ---------- rychlost (DE) ---------- */
function deEvents(pid) {
  const out = [];
  for (const t of testEntries(pid)) if (t.mode === 'de' && num(t.speedMps)) out.push({ date: t.date || '', body: t.body || sbBody(t.exercise) || 'lower', ex: t.exercise || '', kg: num(t.loadKg), ms: num(t.speedMps) });
  for (const r of Object.values(S.d.results || {})) {
    if (!r || r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = sbEx(e0, pid); if (!e) continue;
      const body = (e.body === 'lower' || e.body === 'upper') ? e.body : sbBody(e.name); if (!body) continue;
      for (const x of r.log[e0.id] || []) if (x && x.done && num(x.ms)) out.push({ date: r.date || s.date || '', body, ex: e.name, kg: num(x.kg), ms: num(x.ms) });
    }
  }
  return out.filter((p) => !p.date || p.date >= addDays(today(), -SB_SPEED_WEEKS * 7)).sort((a, b) => a.date.localeCompare(b.date));
}
/* poslední naměřená rychlost; s cílovou zátěží = rychlost při ní (poslední měření, jinak odhad z profilu) */
function curSpeed(pid, body, targetKg) {
  const ev = deEvents(pid).filter((p) => p.body === body); if (!ev.length) return null;
  const pick = (list) => { const d = list[list.length - 1].date; const w = list.filter((p) => p.date >= addDays(d, -SB_WIN)); return w.reduce((a, b) => (b.ms > a.ms ? b : a)); };
  if (!targetKg) return pick(ev);
  const at = ev.filter((p) => p.kg && p.kg >= targetKg * 0.97);
  if (at.length) return pick(at);
  const last = ev[ev.length - 1].date; const w = ev.filter((p) => p.kg && p.date >= addDays(last, -42));
  if (w.length >= 2 && new Set(w.map((p) => p.kg)).size >= 2) {
    const n = w.length, mx = w.reduce((a, p) => a + p.kg, 0) / n, my = w.reduce((a, p) => a + p.ms, 0) / n;
    const sxx = w.reduce((a, p) => a + (p.kg - mx) ** 2, 0); const k = sxx ? w.reduce((a, p) => a + (p.kg - mx) * (p.ms - my), 0) / sxx : 0;
    if (k < 0) return { date: last, body, kg: targetKg, ms: my + k * (targetKg - mx), est: true };
  }
  return null;
}
/* Bod B · Rychlostně: z POSLEDNÍHO měření při 1,0 × BW */
bodbSpeed = function (pid) {
  const bw = playerBW(pid);
  if (!deEvents(pid).some((p) => p.body === 'lower')) return { st: 'none', why: 'zatím bez DE rychlosti' };
  if (!bw) return { st: 'none', why: 'chybí tělesná hmotnost' };
  const target = BODB_SPEED.load * bw; const c = curSpeed(pid, 'lower', target);
  if (!c) return { st: 'none', why: `chybí DE při ${fmtNum(target, 0)} kg (1,0 × BW)` };
  return { st: c.ms >= BODB_SPEED.ms ? 'yes' : c.ms >= BODB_SPEED.near ? 'near' : 'no', val: c.ms, why: `${fmtNum(c.ms, 2)} m/s při ${fmtNum(c.kg || target, 0)} kg · ${c.date ? fmtShort(c.date) : ''}${c.est ? ' · odhad z profilu' : ''}` };
};

/* ---------- doporučení podle bodu B a zranění ---------- */
function sbBlockers(pid, exName) {
  const joints = typeof exerciseJoints === 'function' ? exerciseJoints({ name: exName }) : [];
  if (!joints.length) return [];
  const out = activeInjuries(pid).filter((m) => (AREA_JOINT[m.area] || []).some((j) => joints.includes(j))).map((m) => m.area || m.diagnosis || 'zranění');
  const mv = (S.d.cards[pid] || {}).movement || {};
  for (const j of JOINTS) if (joints.includes(j.id) && jointStatus(mv, j).status === 'pain') out.push(j.label + ' – bolest při vyšetření');
  return [...new Set(out)];
}
function lastMaxHit(pid, body) {
  /* „trefené maxko“ = ruční zápis maximálky nebo ME série na 90 % a víc (bez % se bere jako maxko) */
  const ev = meEvents(pid).filter((x) => x.body === body && (x.src === 'ruční zápis' || x.pct == null || x.pct >= 90));
  return ev.length ? ev[ev.length - 1].date : null;
}
/* mode: maintain (v bodě B) | push (tlačit maxko / rychlost) */
function sbPlan(pid, body) {
  const b = bodB(pid);
  const inB = b.str.st === 'yes' && b.speed.st === 'yes';
  const last = lastMaxHit(pid, body);
  const due = !last || last < addDays(today(), -28);
  if (inB) return { mode: 'maintain', label: 'Bod B · udržovat', due, last,
    me: due ? 'Tento měsíc ještě nebylo maxko → 1× trefit 90–97 %' : `Maxko splněno (${fmtShort(last)}) → ME jen 70–80 %`,
    de: 'DE např. 6×3 s menším úsilím · zbytek týdne cílit na hypertrofii' };
  const r = relStrength(pid, body); const bw = playerBW(pid);
  const gap = body === 'lower' && r.rm && bw && r.rel < BODB_STR.b ? ` · chybí ${fmtNum(BODB_STR.b * bw - r.rm, 0)} kg do 1,5 × BW` : '';
  const sp = body === 'lower' ? bodbSpeed(pid) : null;
  return { mode: 'push', label: 'Tlačit k bodu B', due: true, last,
    me: `Nové maxko (90–100 %)${gap}`,
    de: sp && sp.st !== 'yes' ? `Lepší rychlost: cíl 1,0 m/s při 1,0 × BW${sp.val ? ' (teď ' + fmtNum(sp.val, 2) + ')' : ''}` : 'Rychlost: držet ≥ 1,0 m/s' };
}

/* v editoru tréninku pod metodou: kam jde záznam + rozdělení hráčů + bulharská metoda */
function ExSbExtras({ e, players, onChange }) {
  const m = methodOf(e);
  const body = (e.body === 'lower' || e.body === 'upper') ? e.body : sbBody(e.name);
  const iso = ['pimas', 'himas'].includes(m) || /izometri|isometr|holding|pushing|\biso\b/i.test(e.name || '');
  const ps = (players || []).filter((p) => p && p.id && S.d.players[p.id]);
  let rows = null;
  if ((m === 'me' || m === 'de') && body && e.name) {
    const g = { maintain: [], push: [], block: [] };
    for (const p of ps) { const bl = sbBlockers(p.id, e.name); if (bl.length) { g.block.push([p, bl.join(', ')]); continue; } g[sbPlan(p.id, body).mode].push([p, sbPlan(p.id, body)]); }
    const nm = (p) => surnameOf(p.name);
    rows = html`<div class="sbx">
      <p class="small"><b>${m === 'me' ? 'Záznam → maximálka' : 'Záznam → rychlost (m/s)'}</b><span class="muted"> · ${m === 'me' ? 'aktuální maximálka se přepíše podle tohoto tréninku' : 'do maximálky se NEpočítá'}</span></p>
      ${g.maintain.length > 0 && html`<div class="sbx-r"><${Pill} tone="ok">Bod B · udržovat<//><span class="small">${m === 'me' ? 'maxko 1× za 28 dní (90–97 %), jinak 70–80 %' : 'naplno 1× za 28 dní, jinak 6×3 lehčí úsilí · hypertrofie'}</span><span class="small muted">${g.maintain.map(([p, pl]) => nm(p) + (m === 'me' ? (pl.due ? ' (dnes maxko)' : '') : (pl.sdue ? ' (dnes naplno)' : ''))).join(', ')}</span></div>`}
      ${g.push.length > 0 && html`<div class="sbx-r"><${Pill} tone="warn">Tlačit<//><span class="small">${m === 'me' ? 'nové maxko 1× za 28 dní, jinak 80–90 %' : 'lepší rychlost · naplno 1× za 28 dní'}</span><span class="small muted">${g.push.map(([p, pl]) => nm(p) + (m === 'me' ? (pl.due ? ' (dnes maxko)' : '') : (pl.sdue ? ' (dnes naplno)' : ''))).join(', ')}</span></div>`}
      ${g.block.length > 0 && html`<div class="sbx-r"><${Pill} tone="bad">Nedávat<//><span class="small">zranění / bolest v zapojené oblasti</span><span class="small muted">${g.block.map(([p, why]) => `${nm(p)} (${why})`).join(', ')}</span></div>`}
    </div>`;
  }
  const bg = e.bulg || {};
  return html`<div class="stack-s">
    ${rows}
    ${iso && html`<div class="sbx">
      <label class="row gap-s small"><input type="checkbox" checked=${!!bg.on} onChange=${(ev) => onChange({ bulg: { perDay: 3, days: 14, ...bg, on: ev.target.checked } })} /> <b>Bulharská metoda</b><span class="muted">2–3× denně, vždy po 6 h před/po tréninku · rozpis se počítá sám</span></label>
      ${bg.on && html`<div class="row gap-s wrap"><${Seg} small value=${String(bg.perDay || 3)} onChange=${(v) => onChange({ bulg: { ...bg, perDay: num(v) } })} options=${[['2', '2× denně'], ['3', '3× denně']]} />
        <${Seg} small value=${String(bg.days || 14)} onChange=${(v) => onChange({ bulg: { ...bg, days: num(v) } })} options=${[['7', '7 dní'], ['10', '10 dní'], ['14', '14 dní'], ['21', '21 dní']]} /></div>`}
    </div>`}
  </div>`;
}
function surnameOf(n) { const p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || n; }

/* ---------- bulharská metoda: rozpis dávek ---------- */
const hm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const toH = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? num(m[1]) + num(m[2]) / 60 : null; };
function sessionsFor(pid) {
  return sessionsList().filter((s) => s.date && (S.mode === 'portal' || sessionPlayers(s).some((p) => p.id === pid)));
}
/* platný protokol k datu = poslední trénink (≤ datum) s izometrií označenou „Bulharská metoda“ — nový ho nahradí */
function bulgProtocol(pid, date) {
  const withB = sessionsFor(pid).filter((s) => s.date <= date && (s.blocks || []).some((b) => (b.exercises || []).some((e) => e.bulg && e.bulg.on)))
    .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const s = withB[withB.length - 1]; if (!s) return null;
  const exs = (s.blocks || []).flatMap((b) => b.exercises || []).filter((e) => e.bulg && e.bulg.on);
  const days = Math.max(...exs.map((e) => num(e.bulg.days) || 14)); const perDay = Math.max(...exs.map((e) => num(e.bulg.perDay) || 3));
  if (date > addDays(s.date, days - 1)) return null;
  return { s, exs, perDay, from: s.date, to: addDays(s.date, days - 1), day: diffDays(date, s.date) + 1, days };
}
/* časy dávek: každých 6 h, ukotvené na začátek tréninku (dávka v rozcvičce před tréninkem), jen 7–22 h */
function bulgTimes(pid, date, perDay) {
  const tr = sessionsFor(pid).filter((s) => s.date === date && toH(s.start) != null && !['fyzio', 'regen'].includes(s.type)).sort(byKey('start'));
  const anchor = tr.length ? toH(tr[0].start) : 14;
  const c = [];
  for (let k = -3; k <= 3; k++) { const h = anchor + k * BULG_GAP; if (h >= BULG_DAY[0] && h <= BULG_DAY[1]) c.push(h); }
  /* když se 3 dávky po 6 h kolem tréninku nevejdou mezi 7 a 22 h, ten den se dělají jen 2 (rozestup 6 h má přednost) */
  const pick = c.sort((a, b) => Math.abs(a - anchor) - Math.abs(b - anchor)).slice(0, perDay).sort((a, b) => a - b);
  return pick.map((h) => ({ h, t: hm(h), note: tr.length && Math.abs(h - anchor) < 0.01 ? 'před tréninkem (rozcvička)' : tr.length ? (h < anchor ? `${fmtNum(anchor - h, 0)} h před tréninkem` : `${fmtNum(h - anchor, 0)} h po začátku tréninku`) : '' }));
}
const bulgSets = (e) => (e.sets || []).map((x) => `${x.seconds ? x.seconds + ' s' : x.reps || ''}${x.pct ? ' @ ' + x.pct + ' %' : ''}`).filter(Boolean).join(' · ');
const BULG_DONE_KEY = 'fbc-bulg-done';
function useBulgDone() {
  const [d, setD] = useState(() => { try { return JSON.parse(localStorage.getItem(BULG_DONE_KEY) || '{}'); } catch { return {}; } });
  const toggle = (k) => { const n = { ...d, [k]: !d[k] }; setD(n); try { localStorage.setItem(BULG_DONE_KEY, JSON.stringify(n)); } catch {} };
  return [d, toggle];
}
function BulgCard({ pid, date = today(), compact }) {
  const pr = bulgProtocol(pid, date);
  const [done, toggle] = useBulgDone();
  if (!pr) return null;
  const times = bulgTimes(pid, date, pr.perDay);
  return html`<${Card} cls="bulg" title="Bulharská metoda · izometrie" eyebrow=${`den ${pr.day}/${pr.days} · ${pr.perDay}× denně · po ${BULG_GAP} h`}>
    <div class="bulg-ex">${pr.exs.map((e) => html`<div><b>${e.name}</b> <span class="muted small">${methodLabel(e)}${bulgSets(e) ? ' · ' + bulgSets(e) : ''}</span></div>`)}</div>
    <div class="bulg-t">${times.map((x) => { const k = `${pid}|${date}|${x.t}`; return html`<button type="button" class=${cls('bulg-d', done[k] && 'on')} onClick=${() => toggle(k)}><b class="tnum">${x.t}</b><span class="small muted">${x.note || 'dávka'}</span>${done[k] ? html`<${Icon} n="check" size=${14} />` : ''}</button>`; })}</div>
    ${!compact && html`<p class="muted small">Časy se přepočítají samy podle tréninků v kalendáři. Nový trénink s bulharskou metodou nahradí tenhle rozpis.</p>`}
  <//>`;
}

/* ---------- karta hráče: doporučení + bulharská metoda ---------- */
function SbPlanCard({ pid }) {
  const rows = ['lower', 'upper'].map((b) => [b, sbPlan(pid, b), relStrength(pid, b), curSpeed(pid, b)]);
  return html`<${Card} title="Co teď trénovat" eyebrow="Podle bodu B, aktuální maximálky a zdraví">
    <div class="sbp">${rows.map(([b, pl, r, sp]) => html`<div class="sbp-r">
      <div class="row between"><b>${b === 'lower' ? 'Lower body' : 'Upper body'}</b><${Pill} tone=${pl.mode === 'maintain' ? 'ok' : 'warn'}>${pl.label}<//></div>
      <div class="small">Maxko: <b class="tnum">${r.rm ? fmtNum(r.rm, 1) + ' kg' : '—'}</b>${r.rel ? html` · <b class="tnum">${fmtNum(r.rel, 2)} × BW</b>` : ''}${r.cur ? html`<span class="muted"> · ${r.cur.ex} · ${fmtShort(r.cur.date)}${r.cur.best && r.cur.best.rm > r.cur.rm + 0.5 ? ` · dřív ${fmtNum(r.cur.best.rm, 0)} kg` : ''}</span>` : ''}</div>
      <div class="small">Rychlost: <b class="tnum">${sp ? fmtNum(sp.ms, 2) + ' m/s' : '—'}</b>${sp && sp.kg ? html`<span class="muted"> při ${fmtNum(sp.kg, 0)} kg · ${fmtShort(sp.date)}</span>` : ''}</div>
      <div class="small">ME: ${pl.me}</div><div class="small">DE: ${pl.de}</div>
    </div>`)}</div>
  <//>`;
}

/* karta: Bod B → Co teď trénovat (bulharská metoda je jen v kalendáři hráče) */
const _PlayerBodB = PlayerBodB;
PlayerBodB = function ({ pid }) {
  return html`<${_PlayerBodB} pid=${pid} /><${SbPlanCard} pid=${pid} />`;
};

/* ---------- profil hráče: jen maximálky (bez terénních testů) ---------- */
PlayerTests = function ({ id, p }) {
  const [form, setForm] = useState(null);
  const es = testEntries(id).filter((e) => ['strength', 'de'].includes(e.mode) || e.testId === 'bw');
  const bw = playerBW(id);
  return html`<div class="stack">
    <div class="row between wrap gap-s"><span class="muted small">Tělesná hmotnost: <b>${bw ? fmtNum(bw, 1) + ' kg' : 'nevyplněno'}</b> · maximálka se počítá z posledního měření, ne z nejlepšího v historii</span>
      <div class="row gap-s wrap">
        <${Btn} kind="primary" icon="plus" onClick=${() => setForm({ id: uid(), date: today(), mode: 'strength', body: 'lower', exercise: STRENGTH_LIFTS.lower[0], loadKg: '', reps: 1, bodyWeightKg: bw || '' })}>Maximálka<//>
        <${Btn} icon="plus" onClick=${() => setForm({ id: uid(), date: today(), mode: 'de', body: 'lower', exercise: STRENGTH_LIFTS.lower[0], loadKg: '', speedMps: '' })}>Rychlost<//>
        <${Btn} icon="plus" onClick=${() => setForm({ id: uid(), date: today(), mode: 'field', testId: 'bw', value: '' })}>Váha<//>
      </div></div>
    <div class="grid2">${['lower', 'upper'].map((b) => { const r = relStrength(id, b); const sp = curSpeed(id, b); const band = relBand(r.rel); return html`<${Card} eyebrow="Aktuální maximálka" title=${b === 'lower' ? 'Lower body' : 'Upper body'}>
      <div class="big tnum">${r.rm ? fmtNum(r.rm, 1) : '—'}<span class="big-u">kg</span>${r.rel ? html` <span class="big-u">· ${fmtNum(r.rel, 2)} × BW</span>` : ''}</div>
      ${band && html`<${Pill} tone=${band.tone}>${band.label}<//>`}
      <p class="muted small">${r.cur ? `${r.cur.ex} · ${fmtShort(r.cur.date)} · ${r.cur.src}${r.cur.best && r.cur.best.rm > r.cur.rm + 0.5 ? ` · nejlepší v historii ${fmtNum(r.cur.best.rm, 1)} kg (${fmtShort(r.cur.best.date)})` : ''}` : 'Zatím bez maximálky'}</p>
      <div class="kv"><span>Rychlost (poslední DE)</span><b class=${'tnum tone-' + (sp ? (sp.ms >= 1 ? 'ok' : 'warn') : 'mute')}>${sp ? `${fmtNum(sp.ms, 2)} m/s${sp.kg ? ' · ' + fmtNum(sp.kg, 0) + ' kg' : ''}` : '—'}</b></div>
    <//>`; })}</div>
    <${ProgressCharts} pid=${id} />
    <${VbtCard} pid=${id} />
    <${Card} title="Ruční záznamy" eyebrow=${es.length + ' záznamů · ze tréninku se maximálka a rychlost berou samy'}>
      <div class="list">${es.slice().reverse().map((e) => html`<div class="list-i list-row">
        <span class="tnum muted">${fmtShort(e.date)}</span>
        <span class="grow">${e.mode === 'strength' ? html`<b>Maximálka · ${e.exercise}</b> · ${e.loadKg} kg × ${e.reps || 1}` : e.mode === 'de' ? html`<b>Rychlost · ${e.exercise || ''}</b> · ${e.loadKg ? e.loadKg + ' kg · ' : ''}${e.speedMps} m/s` : html`<b>Váha</b> · ${e.value} kg`}</span>
        <${Btn} small icon="edit" title="Upravit" onClick=${() => setForm(clone(e))} />
      </div>`)}${!es.length && html`<p class="muted">Zatím nic. Maximálky se berou i z tréninku u cviků s metodou Max Effort.</p>`}</div>
    <//>
    ${form && html`<${TestForm} pid=${id} form=${form} onClose=${() => setForm(null)} />`}
  </div>`;
};

/* ---------- PDF: kondiční údaje (diagnostika, maximálka + BW, rychlost, váha, výška, věk, spánek, zátěž, bolest, tréninky) ---------- */
const PDF_DAYS = 14;
function pdfStats(pid, days = PDF_DAYS) {
  const from = addDays(today(), -(days - 1));
  const ws = []; for (let d = from; d <= today(); d = addDays(d, 1)) { const w = wellnessFor(pid, d); if (w) ws.push({ d, w }); }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const sleepH = avg(ws.map((x) => num(x.w.sleepH)).filter((v) => v != null && v > 0));
  const sleepQ = avg(ws.map((x) => num(x.w.sleep)).filter((v) => v != null));
  const painDays = ws.filter((x) => x.w.pain && (x.w.pain.areas || []).length);
  const painAreas = [...new Set(painDays.flatMap((x) => x.w.pain.areas))];
  const le = loadEntries(pid).filter((e) => e.date >= from && e.date <= today());
  const au = le.reduce((a, e) => a + (e.min || 0) * (e.rpe || 0), 0);
  const att = new Set();
  for (const s of sessionsList()) if (s.date >= from && s.date <= today() && s.attendance && ['present', 'late'].includes(s.attendance[pid])) att.add(s.id);
  for (const e of le) att.add(e.sessionId || e.loadId || e.date + e.type);
  return { days, from, nW: ws.length, sleepH, sleepQ, painDays: painDays.length, painAreas, au, rpe: avg(le.map((e) => e.rpe)), trainings: att.size, ls: loadSummary(pid) };
}
function PdfCondition({ pid, audience }) {
  const p = S.d.players[pid] || {};
  const age = p.birth && typeof ageAt === 'function' ? ageAt(p.birth, today()) : null;
  const bw = playerBW(pid);
  const st = pdfStats(pid);
  const b = bodB(pid);
  const mv = (S.d.cards[pid] || {}).movement || {};
  const joints = JOINTS.map((j) => ({ j, ...jointStatus(mv, j) })).filter((x) => x.status !== 'none');
  const JS = { ok: 'v pořádku', limited: 'omezený rozsah', pain: 'bolest' };
  const row = (body) => { const r = relStrength(pid, body); const sp = curSpeed(pid, body); return html`<tr><td>${body === 'lower' ? 'Lower body' : 'Upper body'}</td><td>${r.rm ? fmtNum(r.rm, 1) + ' kg' : '—'}</td><td>${r.rel ? fmtNum(r.rel, 2) + ' × BW' : '—'}</td><td>${r.cur ? r.cur.ex + ' · ' + fmtShort(r.cur.date) : ''}</td><td>${sp ? fmtNum(sp.ms, 2) + ' m/s' + (sp.kg ? ' · ' + fmtNum(sp.kg, 0) + ' kg' : '') : '—'}</td></tr>`; };
  return html`<div>
    <div class="pdf-kpis pdf-blk">
      <div><b>${age != null ? Math.floor(age) + ' let' : '—'}</b><span>Věk</span></div>
      <div><b>${num(p.height) ? fmtNum(num(p.height), 0) + ' cm' : '—'}</b><span>Výška</span></div>
      <div><b>${bw ? fmtNum(bw, 1) + ' kg' : '—'}</b><span>Váha</span></div>
      <div><b>${b.count}/4</b><span>Bod B${b.all ? ' · splněn' : ''}</span></div>
    </div>
    <${PSec} title="Síla a rychlost (aktuální, z posledního měření)"><table class="pdf-t"><thead><tr><th></th><th>Maximálka</th><th>Relativně</th><th>Cvik · datum</th><th>Rychlost (DE)</th></tr></thead><tbody>${row('lower')}${row('upper')}</tbody></table><//>
    <${PSec} title=${`Posledních ${st.days} dní`}><div class="pdf-kpis">
      <div><b>${st.trainings}</b><span>Počet tréninků</span></div>
      <div><b>${st.sleepH != null ? fmtNum(st.sleepH, 1) + ' h' : st.sleepQ != null ? fmtNum(st.sleepQ, 1) + ' / 5' : '—'}</b><span>Průměrný spánek${st.sleepH != null && st.sleepQ != null ? ' · kvalita ' + fmtNum(st.sleepQ, 1) + '/5' : ''}</span></div>
      <div><b>${st.au ? fmtNum(st.au, 0) + ' AU' : '—'}</b><span>Zatížení${st.rpe != null ? ' · průměr RPE ' + fmtNum(st.rpe, 1) : ''}${audience !== 'parents' && st.ls.acwr ? ' · ACWR ' + fmtNum(st.ls.acwr, 2) : ''}</span></div>
      <div><b>${st.painDays} ${st.painDays === 1 ? 'den' : st.painDays > 1 && st.painDays < 5 ? 'dny' : 'dní'}</b><span>S bolestí${st.painAreas.length ? ' · ' + st.painAreas.join(', ') : ''}</span></div>
    </div><p class="pdf-m">Wellness vyplněno ${st.nW}× z ${st.days} dní.</p><//>
    <${PSec} title="Diagnostika (pohybové vyšetření)">${joints.length ? html`<table class="pdf-t"><thead><tr><th>Kloub</th><th>Stav</th><th>Poznámka</th></tr></thead><tbody>${joints.map((x) => html`<tr><td>${x.j.label}</td><td>${JS[x.status] || x.status}</td><td>${[...x.pain, ...x.limited.filter((k) => !x.pain.includes(k))].map(moveLabel).map((t) => t.replace(x.j.label + ' ', '')).slice(0, 4).join(', ')}</td></tr>`)}</tbody></table>` : html`<p>Zatím bez vyšetření.</p>`}<//>
  </div>`;
}

if (typeof notify === 'function') notify();
