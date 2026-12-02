"use strict";
/* ============================================================
   23 · UPOZORNĚNÍ, TÝMOVÁ NÁSTĚNKA, ŠABLONY, ÚLOŽIŠTĚ
   ============================================================ */
function AlertsCard() {
  const t = today(); const ps = playersInScope(); const out = [];
  const past = scSessions().filter((s) => s.date && s.date < t && s.date >= addDays(t, -7));
  for (const s of past) {
    const pl = sessionPlayers(s); const miss = pl.filter((p) => s.attendance && ['present', 'late'].includes(s.attendance[p.id]) && !(s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null));
    if (miss.length) out.push(['warn', `Chybí RPE · ${sessionTitle(s)} ${fmtShort(s.date)}`, miss.map((p) => pubName(p)).join(', '), 't-' + s.id]);
    if (hasStrength(s)) { const c = compliance(s); if (c && c.total >= 3 && c.done / c.total < 0.5) out.push(['warn', `Nízké plnění · ${sessionTitle(s)}`, `${c.done}/${c.total} hráčů odevzdalo`, 't-' + s.id]); }
  }
  for (const p of ps) {
    const ls = loadSummary(p.id); if (ls.acwr != null && ls.acwr > 1.5) out.push(['bad', `Skok v zátěži · ${p.name}`, `ACWR ${fmtNum(ls.acwr, 2)} — zvaž úpravu dávky`, 'h-' + p.id]);
    const rf = readinessFlag(p.id); if (rf && rf.tone === 'bad') out.push(['bad', `Připravenost pod normálem · ${p.name}`, `${fmtNum(rf.score, 1)} / 5`, 'h-' + p.id]);
  }
  for (const r of Object.values(S.d.results)) {
    if (!r.log || (r.date || '') < addDays(t, -7)) continue; const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e of b.exercises || []) { const vt = num(e.targetVel); if (!e.vbt || !vt) continue; const low = (r.log[e.id] || []).filter((x) => num(x.ms) && num(x.ms) < vt - 0.1).length; if (low >= 2) out.push(['warn', `Pokles rychlosti · ${playerName(r.pid)}`, `${e.name}: ${low} sérií pod cílem ${fmtNum(vt, 2)} m/s`, 'h-' + r.pid]); }
  }
  const prs = recentPRs(7);
  const dls = ps.map((p) => ({ p, c: deloadCheck(p.id) })).filter((x) => x.c);
  return html`<${Card} title="Upozornění" eyebrow="Automaticky z dat · posledních 7 dní">
    ${dls.map((x) => html`<${DeloadRow} p=${x.p} c=${x.c} />`)}
    <div class="list">${prs.map((r) => html`<button type="button" class="list-row link-row" onClick=${() => go('h-' + r.pid)}><${Icon} n="trophy" cls="tone-ok" /><span class="grow"><b>Osobní rekord · ${playerName(r.pid)}</b><div class="muted small">${r.ex} ≈1RM ${fmtNum(r.kg, 1)} kg (z ${fmtNum(r.prev, 1)})</div></span></button>`)}
      ${out.slice(0, 12).map(([tone, title, sub, link]) => html`<button type="button" class="list-row link-row" onClick=${() => go(link)}><${Icon} n="alert" cls=${'tone-' + tone} /><span class="grow"><b>${title}</b><div class="muted small">${sub}</div></span></button>`)}</div>
    ${!out.length && !prs.length && !dls.length && html`<p class="muted">Vše v pořádku — žádné chybějící RPE, skoky v zátěži ani poklesy rychlosti.</p>`}
  <//>`;
}

function TeamBoard() {
  const ps = playersInScope(); const t = today(); const from = addDays(t, -30);
  const [sort, setSort] = useState('lower');
  const gym = scSessions().filter((s) => s.date && s.date >= from && s.date <= t && hasStrength(s));
  const rows = ps.map((p) => {
    const mine = gym.filter((s) => sessionPlayers(s).some((q) => q.id === p.id));
    const done = mine.filter((s) => (S.d.results[`${s.id}_${p.id}`] || {}).status === 'done').length;
    const att = mine.filter((s) => s.attendance && ['present', 'late'].includes(s.attendance[p.id])).length;
    const lo = relStrength(p.id, 'lower'), up = relStrength(p.id, 'upper');
    const rp = mine.map((s) => s.rpe && s.rpe[p.id] && num(s.rpe[p.id].rpe)).filter(Boolean);
    return { p, lower: lo.rel, upper: up.rel, att: mine.length ? att / mine.length : null, comp: mine.length ? done / mine.length : null, n: mine.length, rpe: rp.length ? rp.reduce((a, b) => a + b, 0) / rp.length : null, acwr: loadSummary(p.id).acwr };
  }).sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  const pct = (v) => (v == null ? html`<span class="muted">—</span>` : html`<span class=${'pill pill-' + (v >= 0.8 ? 'ok' : v >= 0.5 ? 'warn' : 'bad')}>${Math.round(v * 100)} %</span>`);
  const rel = (v) => (v == null ? html`<span class="muted">—</span>` : html`<span class=${'pill pill-' + relBand(v).tone}>${fmtNum(v, 2)}×</span>`);
  const th = (k, l) => html`<th><button type="button" class=${cls('link', sort === k && 'strong')} onClick=${() => setSort(k)}>${l}${sort === k ? ' ↓' : ''}</button></th>`;
  return html`<div class="stack"><${Card} title="Týmová nástěnka výkonu" eyebrow="Relativní síla · docházka a plnění gymu za 30 dní · klikni na sloupec pro řazení" pad=${false}>
    <div class="tbl-w tbl-w-flat"><table class="tbl"><thead><tr><th>#</th><th>Hráč</th>${th('lower', 'Síla dolní')}${th('upper', 'Síla horní')}${th('att', 'Docházka gym')}${th('comp', 'Plnění programu')}${th('rpe', 'Prům. RPE')}${th('acwr', 'ACWR')}</tr></thead><tbody>
      ${rows.map((r, i) => html`<tr><td class="tnum muted">${i + 1}</td><td><button type="button" class="link" onClick=${() => go('h-' + r.p.id)}>${r.p.name}</button></td><td>${rel(r.lower)}</td><td>${rel(r.upper)}</td><td>${pct(r.att)}</td><td>${pct(r.comp)} <span class="muted small">${r.n ? r.n + ' j.' : ''}</span></td><td class="tnum">${r.rpe ? fmtNum(r.rpe, 1) : '—'}</td><td class="tnum">${r.acwr != null ? html`<span class=${'tone-' + acwrTone(r.acwr)}>${fmtNum(r.acwr, 2)}</span>` : '—'}</td></tr>`)}
    </tbody></table></div><//>
    <div class="row end"><${Btn} small icon="download" onClick=${() => offerDownload(`nastenka-${t}.csv`, [['Hráč', 'Síla dolní ×BW', 'Síla horní ×BW', 'Docházka %', 'Plnění %', 'RPE', 'ACWR'], ...rows.map((r) => [r.p.name, r.lower ? round(r.lower, 2) : '', r.upper ? round(r.upper, 2) : '', r.att != null ? Math.round(r.att * 100) : '', r.comp != null ? Math.round(r.comp * 100) : '', r.rpe ? round(r.rpe, 1) : '', r.acwr ? round(r.acwr, 2) : ''])].map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv')}>Export do Excelu (CSV)<//></div>
  </div>`;
}

/* šablony programů (Westside a další) */
const SX = (name, sets, notes = '') => ({ id: uid(), name, notes, sets: sets.map((x) => ({ id: uid(), ...x })) });
const PS = (n, reps, pct) => Array.from({ length: n }, () => ({ reps: String(reps), pct: pct ? String(pct) : '' }));
const BL = (title, exercises) => ({ id: uid(), title, notes: '', exercises });
const PROGRAM_PRESETS = [
  { id: 'westside', title: 'Westside · Max Effort + Dynamic Effort', goal: 'Den A maximální síla (rotace cviku každý týden), den B rychlost s 50–60 % 1RM.', weeks: 4, prog: [0, 5, 10, -10],
    days: () => [
      { name: 'Den A · Max Effort', weekday: 1, blocks: [BL('Zahřátí a aktivace', [SX('Mobilita kyčle + CARs', PS(1, 1))]), BL('Max Effort', [SX('Trap Bar Deadlift', [...PS(3, 3, 70), ...PS(2, 1, 85)], 'Rotuj cvik každé 1–2 týdny (TBDL / Rack Pull / Box Squat). Poslední série = nejtěžší technicky čistá.')]), BL('Doplňková část', [SX('Bulharský dřep', PS(3, 8)), SX('Nordic Hamstring', PS(3, 5)), SX('Bench Row', PS(3, 10))]), BL('Zklidnění', [SX('Strečink + dýchání', PS(1, 1))])] },
      { name: 'Den B · Dynamic Effort', weekday: 4, blocks: [BL('Zahřátí a aktivace', [SX('Skoky přes překážky', PS(3, 5))]), BL('Dynamic Effort', [SX('Back Squat', PS(8, 2, 55), 'Max. rychlost, pauza 60 s. Ideálně měř rychlost (VBT).'), SX('Bench Press', PS(8, 3, 50), 'Výbušně nahoru.')]), BL('Doplňková část', [SX('Pull-up (+kg)', PS(3, 6)), SX('Pallof Press', PS(3, 10))]), BL('Zklidnění', [SX('Strečink', PS(1, 1))])] }] },
  { id: 'base', title: 'Základní síla · 2× týdně', goal: 'Technika a absolutní síla, vhodné pro starší žáky a dorost mimo sezónu.', weeks: 4, prog: [0, 2.5, 5, -10],
    days: () => [
      { name: 'Den A · spodní polovina', weekday: 1, blocks: [BL('Zahřátí a aktivace', [SX('Glute bridge + mobilita', PS(2, 10))]), BL('Hlavní část', [SX('Trap Bar Deadlift', PS(4, 5, 75)), SX('Front Squat', PS(3, 6, 70))]), BL('Doplňková část', [SX('Výpady vzad', PS(3, 8)), SX('Copenhagen plank', PS(3, 1))])] },
      { name: 'Den B · horní polovina', weekday: 3, blocks: [BL('Zahřátí a aktivace', [SX('Band pull-apart', PS(2, 15))]), BL('Hlavní část', [SX('Bench Press', PS(4, 5, 75)), SX('Bench Row', PS(4, 8, 70))]), BL('Doplňková část', [SX('Shoulder Press', PS(3, 8)), SX('Pull-up (+kg)', PS(3, 5))])] }] },
  { id: 'inseason', title: 'Udržovací v sezóně · 1× týdně', goal: 'Udržet sílu s malou únavou — nízký objem, vysoká kvalita, 48 h před zápasem nedávat.', weeks: 6, prog: [0, 0, 2.5, 0, 2.5, -10],
    days: () => [{ name: 'Gym · celé tělo', weekday: 3, blocks: [BL('Zahřátí a aktivace', [SX('Mobilita + skoky', PS(2, 5))]), BL('Hlavní část', [SX('Trap Bar Deadlift', PS(3, 3, 80)), SX('Bench Press', PS(3, 4, 75))]), BL('Doplňková část', [SX('Nordic Hamstring', PS(2, 4)), SX('Pallof Press', PS(2, 10))])] }] },
];
function PresetBtn({ onCreated }) {
  const [open, setOpen] = useState(false);
  const make = (pr) => {
    const id = uid();
    put('programs', id, { title: pr.title, cat: S.ui.cat !== 'all' ? S.ui.cat : (categories().find((c) => playersList(c.id).length) || categories()[0]).id, weeks: pr.weeks, start: weekStart(addDays(today(), 7)), goal: pr.goal, playerIds: [],
      days: pr.days().map((d) => ({ id: uid(), start: '16:00', ...d })), progression: pr.prog.map((pct, i) => ({ week: i + 1, pct, note: pct < 0 ? 'Odlehčení' : '' })), createdBy: S.me.id, createdAt: Date.now(), preset: pr.id });
    setOpen(false); onCreated(id); toast('Šablona vytvořena — uprav ji podle sebe a nasaď.');
  };
  return html`<${Btn} icon="layers" onClick=${() => setOpen(true)}>Ze šablony<//>
    ${open && html`<${Modal} title="Vyber šablonu programu" onClose=${() => setOpen(false)}>
      <p class="muted small">Šablona se zkopíruje jako nový program. Cviky, série, % i dny můžeš libovolně upravit — a po nasazení i každý jednotlivý trénink nebo dávku pro konkrétního hráče.</p>
      <div class="list">${PROGRAM_PRESETS.map((pr) => html`<button type="button" class="list-row link-row" onClick=${() => make(pr)}><${Icon} n="layers" /><span class="grow"><b>${pr.title}</b><div class="muted small">${pr.weeks} týdnů × ${pr.days().length} · ${pr.goal}</div></span><${Icon} n="chevR" /></button>`)}</div>
    <//>`}`;
}
function DeployedList({ id }) {
  const list = sessionsList().filter((s) => s.programId === id).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (!list.length) return null;
  return html`<${Card} title="Nasazené tréninky" eyebrow="Každý můžeš upravit zvlášť — šablona zůstane beze změny">
    <div class="slist slist-flat">${list.map((s) => { const c = compliance(s); const edited = s.updatedAt && s.createdAt && s.updatedAt - s.createdAt > 60000; return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <span class="srow-d"><b>${fmtShort(s.date)}</b><span>${s.start || ''}</span></span><span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${edited ? 'upraveno · ' : ''}${s.status === 'done' ? 'odtrénováno' : 'klikni pro úpravu'}</span></span>
      ${c && html`<${Pill} tone=${c.done === c.total ? 'ok' : c.done ? 'warn' : 'mute'}>${c.done}/${c.total}<//>`}<${Icon} n="edit" size=${15} /></button>`; })}</div>
  <//>`;
}

/* úložiště: automatická týdenní záloha do souborů artefaktu + export výsledků */
let backupRunning = false;
async function autoBackup(force) {
  if (backupRunning || !ASSETS || S.mode !== 'cloud' || !canManage() || !COLS.every((c) => S.loaded[c])) return;
  const c = cfg(); const list = c.backups || [];
  if (!force && (c.autoBackup === false || (list[0] && Date.now() - list[0].at < 7 * 864e5))) return;
  backupRunning = true;
  try {
    const json = JSON.stringify({ kind: 'fbc-backup', version: 1, at: new Date().toISOString(), d: Object.fromEntries(COLS.filter((x) => x !== 'pub' && x !== 'px').map((x) => [x, S.d[x]])) });
    const r = await ASSETS.upload(new Blob([json], { type: 'application/json' }));
    const next = [{ id: r.id, url: r.url, at: Date.now(), size: r.sizeBytes || json.length, by: S.me.id }, ...list];
    for (const old of next.slice(8)) { try { await ASSETS.delete(old.id); } catch {} }
    patch('cfg', 'club', { backups: next.slice(0, 8) });
    if (force) toast('Záloha uložena do úložiště aplikace');
  } catch (e) { console.warn('backup', e); if (force) toast('Zálohu se nepodařilo uložit', 'bad'); }
  backupRunning = false;
}
function StorageCard() {
  const c = cfg(); const list = c.backups || [];
  const csvL = (rows) => rows.map((l) => l.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
  const exTests = () => offerDownload(`testy-${today()}.csv`, csvL([['Hráč', 'Kategorie', 'Datum', 'Cvik / test', 'kg', 'opak.', '≈1RM', 'Hodnota', 'Pozn.'], ...playersList().flatMap((p) => testEntries(p.id).map((e) => [p.name, catById(p.cat).short, e.date, e.exercise || (testDefs().find((d) => d.id === e.testId) || {}).name || e.testId, e.loadKg, e.reps, e.oneRmKg ? round(num(e.oneRmKg), 1) : '', e.value, e.note]))]), 'text/csv');
  const exGym = () => offerDownload(`gym-vysledky-${today()}.csv`, csvL([['Datum', 'Trénink', 'Hráč', 'Cvik', 'Série', 'kg', 'opak.', 'hotovo', 'RPE'], ...Object.values(S.d.results).flatMap((r) => { const s = S.d.sessions[r.sessionId]; if (!s) return []; return (s.blocks || []).flatMap((b) => (b.exercises || []).flatMap((e) => ((r.log || {})[e.id] || []).map((x, k) => [r.date, sessionTitle(s), playerName(r.pid), e.name, k + 1, x.kg, x.reps, x.done ? 'ano' : '', r.rpe ?? '']))); })]), 'text/csv');
  return html`<${Card} title="Úložiště a zálohy" eyebrow="Automaticky každý týden · posledních 8 záloh">
    <div class="row gap-s wrap"><label class="switch"><input type="checkbox" checked=${c.autoBackup !== false} disabled=${!canManage()} onChange=${(e) => patch('cfg', 'club', { autoBackup: e.target.checked })} /><span class="switch-t"></span><span>Automatická týdenní záloha</span></label>
      ${ASSETS && canManage() && html`<${Btn} small icon="upload" onClick=${() => autoBackup(true)}>Zálohovat teď<//>`}</div>
    <div class="list">${list.map((b) => html`<div class="list-row"><${Icon} n="cloud" /><span class="grow">${fmtTs(b.at)} <span class="muted small">· ${Math.round((b.size || 0) / 1024)} kB · ${staffName(b.by)}</span></span><a class="btn btn-ghost btn-sm" href=${b.url || '/_blob/' + b.id} target="_blank" rel="noopener">Otevřít</a></div>`)}</div>
    ${!list.length && html`<p class="muted small">První záloha se vytvoří automaticky při příští návštěvě šéftrenéra.</p>`}
    <div class="row gap-s wrap"><${Btn} small icon="download" onClick=${exTests}>Testy → Excel (CSV)<//><${Btn} small icon="download" onClick=${exGym}>Výsledky z gymu → Excel (CSV)<//></div>
    <p class="muted small">Videa techniky nahrajete přímo u cviku v gym tréninku, dokumenty a PDF v Materiálech. Hráči vidí videa ve svém plánu.</p>
  <//>`;
}
function VideoUpload({ onDone }) {
  const [busy, setBusy] = useState(false);
  if (!ASSETS) return null;
  return html`<label class="btn btn-ghost btn-sm"><${Icon} n="upload" size=${14} /><span>${busy ? 'Nahrávám…' : 'Nahrát video'}</span><input type="file" accept="video/*,image/*" hidden disabled=${busy} onChange=${async (e) => { const f = e.target.files[0]; if (!f) return; setBusy(true); try { const r = await ASSETS.upload(f); onDone(r.url || '/_blob/' + r.id); toast('Video nahráno'); } catch (err) { toast('Nahrání se nepovedlo (max 20 MB)', 'bad'); } setBusy(false); }} /></label>`;
}
