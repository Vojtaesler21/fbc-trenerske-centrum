/* 65 · Kotoučová kalkulačka (interaktivní nakládání osy) + graf maxima u cviku přímo v tréninku */

/* ---------- kotouče: osa + kotouče na jedné straně; součet = osa + 2 × strana ---------- */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const PLATE_CLR = { 25: '#e3122f', 20: '#2f6fe4', 15: '#f2c230', 10: '#2fa55a', 5: '#e8e8e8', 2.5: '#555', 1.25: '#999' };
/* nejméně kotoučů na jednu stranu pro cílovou váhu (hladově od nejtěžšího) */
function platesFor(total, bar) {
  let side = Math.max(0, (num(total) || 0) - bar) / 2; const out = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return out;
}
function PlateCalc({ init, onUse, onClose }) {
  const [bar, setBar] = useState(() => num(pref.get('plate-bar', 20)) ?? 20);
  const [side, setSide] = useState(() => platesFor(init, num(pref.get('plate-bar', 20)) ?? 20));
  const total = bar + 2 * side.reduce((a, b) => a + b, 0);
  const setB = (b) => { setBar(b); pref.set('plate-bar', b); };
  const sorted = side.slice().sort((a, b) => b - a);
  return html`<${Modal} title="Kotouče" onClose=${onClose} footer=${html`<${Btn} onClick=${() => setSide([])}>Vyprázdnit<//><span class="grow"></span>${onUse && html`<${Btn} kind="primary" icon="check" onClick=${() => onUse(total)}>Použít ${fmtNum(total, 2)} kg<//>`}`}>
    <div class="pc">
      <div class="pc-total"><b key=${total}>${fmtNum(total, 2)}</b> kg</div>
      <div class="pc-bar" aria-label=${'Na každé straně: ' + (sorted.join(' + ') || 'nic')}>
        <div class="pc-side pc-l">${sorted.slice().reverse().map((p) => html`<i class="pc-p" style=${`--h:${30 + p * 2.6}px;--c:${PLATE_CLR[p]}`}></i>`)}</div>
        <div class="pc-axle"></div>
        <div class="pc-side">${sorted.map((p, i) => html`<button type="button" class="pc-p" title="Sundat" aria-label=${'Sundat ' + p + ' kg'} style=${`--h:${30 + p * 2.6}px;--c:${PLATE_CLR[p]}`} onClick=${() => { const k = side.indexOf(p); setSide(side.filter((_, j) => j !== k)); }}></button>`)}</div>
      </div>
      <div class="muted small pc-hint">${sorted.length ? 'Na každé straně: ' + sorted.map((p) => fmtNum(p, 2)).join(' + ') + ' kg · ťukni na kotouč na ose = sundat' : 'Přidej kotouče – počítá se na obě strany'}</div>
      <div class="pc-add">${PLATES.map((p) => html`<button type="button" class="pc-b" style=${`--c:${PLATE_CLR[p]}`} onClick=${() => setSide([...side, p])}>+${fmtNum(p, 2)}</button>`)}</div>
      <div class="row gap-s wrap"><span class="field-l">Osa</span><${Seg} small value=${String(bar)} onChange=${(v) => setB(num(v))} options=${[['20', '20 kg'], ['15', '15 kg'], ['10', '10 kg'], ['0', 'bez osy']]} /></div>
    </div>
  <//>`;
}

/* ---------- graf maxima: nejtěžší série v každém tréninku daného cviku ---------- */
function ExMaxSpark({ pid, name }) {
  const key = (name || '').trim().toLowerCase();
  const by = {};
  for (const e of liftEvents(pid)) if (e.key === key && e.m !== 'de' && e.date) by[e.date] = Math.max(by[e.date] || 0, e.kg);
  const pts = Object.entries(by).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  if (pts.length < 2) return null;
  const best = Math.max(...pts.map((x) => x[1])), last = pts[pts.length - 1];
  const min = Math.min(...pts.map((x) => x[1])), lo = min - Math.max((best - min) * 0.25, 2.5); // osa od kousku pod minimem, ať je vidět rozdíl
  return html`<div class="exs"><div class="row between small"><span class="muted">Maximum · posledních ${pts.length} tréninků</span><span>nejvíc <b>${fmtNum(best, 1)} kg</b> · minule ${fmtNum(last[1], 1)} kg</span></div>
    <${Spark} values=${pts.map((x) => x[1] - lo)} max=${best - lo} w=${300} hgt=${44} area=${false} dots /></div>`;
}

/* ---------- živé rekordy: kdo má zrovna otevřený trénink, uvidí rekordy ostatních ----------
   Realtime broadcast na soukromém kanálu – číst i posílat smí jen schválení členové klubu (supabase/14-zive-rekordy.sql). */
const LIVE = { ch: null, n: 0 };
function liveJoin() {
  const sb = window.fbcSupabase; if (!sb || S.mode === 'local') return () => {};
  LIVE.n++;
  if (!LIVE.ch) LIVE.ch = sb.channel('live-pr', { config: { private: true, broadcast: { self: false } } })
    .on('broadcast', { event: 'pr' }, ({ payload: p }) => { if (!p || !p.name) return; buzz([30, 30, 80]); toast(`🏆 ${p.name} · ${p.ex} ${fmtNum(p.kg, 1)} kg × ${p.reps} · ${p.what}`, 'ok'); })
    .subscribe();
  return () => { if (--LIVE.n === 0 && LIVE.ch) { sb.removeChannel(LIVE.ch); LIVE.ch = null; } };
}
function livePR(pid, ex, x, what) {
  const p = S.d.players[pid]; if (!LIVE.ch || !p || (S.d.px[pxOf(pid)] || myPx() || {}).hideLb) return; // kdo se skryl ze žebříčku, nerozesílá se
  LIVE.ch.send({ type: 'broadcast', event: 'pr', payload: { name: pubName(p), ex, kg: num(x.kg), reps: num(x.reps), what } });
}
/* rekord proti historii i proti sériím odcvičeným dnes (2. série se stejnou váhou už rekord není) */
function prNow(b, today, x) {
  if (!b || !(b.kg || b.e1)) return null; // první cvičení cviku = ještě není s čím srovnat
  const t = { kg: b.kg, e1: b.e1, reps: { ...b.reps } };
  for (const y of today) { const kg = num(y.kg), r = num(y.reps); if (!kg || !r) continue; t.kg = Math.max(t.kg, kg); t.e1 = Math.max(t.e1, e1rm(kg, r) || kg); t.reps[kg] = Math.max(t.reps[kg] || 0, r); }
  return prOf(t, x);
}

/* ---------- týdenní souhrn hráče: v neděli za tento týden, v pondělí za minulý ---------- */
function WeekRecap({ pid }) {
  const dow = new Date().getDay(), ws = dow === 1 ? addDays(weekStart(today()), -7) : weekStart(today()), we = addDays(ws, 6);
  const [hid, setHid] = useState(() => pref.get('recap-x', '') === ws);
  if (!pid || (dow !== 0 && dow !== 1) || hid) return null;
  let n = 0, prs = 0;
  for (const r of resultsOf(pid)) { const s = S.d.sessions[r.sessionId], d = r.date || (s && s.date) || ''; if (d < ws || d > we) continue; const ds = doneSets(r); if (!ds.length) continue; n++; prs += ds.filter((y) => y.pr).length; }
  let at = 0, all = 0; for (const [d, a] of attIdx()[pid] || []) if (d >= ws && d <= we) { all++; if (a === 'present' || a === 'late') at++; }
  let wd = 0; for (let i = 0; i < 7; i++) if (wellnessFor(pid, addDays(ws, i))) wd++;
  const v = weekVol(pid, ws), v0 = weekVol(pid, addDays(ws, -7)), dv = v0.kg ? Math.round((v.kg / v0.kg - 1) * 100) : null;
  if (!n && !all && !wd) return null;
  const T = (ic, val, l) => html`<div class=${cls('wr-t', ic === '🏅' && val > 0 && 'wr-hot')}><span class="wr-ic">${ic}</span><b>${val}</b><span class="muted small">${l}</span></div>`;
  return html`<div class="card wr"><div class="row between"><b>Tvůj týden · ${fmtShort(ws)}–${fmtShort(we)}</b><button type="button" class="icon-btn" aria-label="Skrýt" onClick=${() => { pref.set('recap-x', ws); setHid(true); }}><${Icon} n="x" size=${16} /></button></div>
    <div class="wr-g">${T('🏋️', n, plural(n, 'trénink', 'tréninky', 'tréninků').slice(String(n).length + 1))}${T('📦', fmtNum(v.kg / 1000, 1) + ' t', dv == null ? 'objem' : `objem · ${dv > 0 ? '+' : ''}${dv} %`)}${T('🏅', prs, plural(prs, 'rekord', 'rekordy', 'rekordů').slice(String(prs).length + 1))}${all ? T('✅', Math.round((100 * at) / all) + ' %', 'docházka') : ''}${T('🌙', wd + '/7', 'wellness')}</div>
    <div class="muted small">${prs ? 'Rekordy padají – jen tak dál! 💪' : n >= 2 ? 'Dobrá práce, drž tempo.' : 'Příští týden přidej trénink navíc.'}</div></div>`;
}
