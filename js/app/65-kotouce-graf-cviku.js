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
function WeekRecap({ pid, sport }) {
  const rec = sport !== 'florbal'; // rekordy jen v silové přípravě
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
    <div class="wr-g">${T('🏋️', n, plural(n, 'trénink', 'tréninky', 'tréninků').slice(String(n).length + 1))}${T('📦', fmtNum(v.kg / 1000, 1) + ' t', dv == null ? 'objem' : `objem · ${dv > 0 ? '+' : ''}${dv} %`)}${rec ? T('🏅', prs, plural(prs, 'rekord', 'rekordy', 'rekordů').slice(String(prs).length + 1)) : ''}${all ? T('✅', Math.round((100 * at) / all) + ' %', 'docházka') : ''}${T('🌙', wd + '/7', 'wellness')}</div>
    <div class="muted small">${rec && prs ? 'Rekordy padají – jen tak dál! 💪' : n >= 2 ? 'Dobrá práce, drž tempo.' : 'Příští týden přidej trénink navíc.'}</div></div>`;
}

/* obsazený stroj: 2–3 podobné cviky (podobný název / kategorie, stejná partie, jiné vybavení, které gym má) */
const altWords = (n) => new Set(normTxt(n).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
function altFor(e) {
  const lib = ownLib(), n0 = normName(e.name), g0 = lib.find((g) => normName(g.name) === n0);
  if (!g0) return [];
  const w0 = altWords(g0.name), eq0 = new Set(equipFor(rawEx(g0.id) || g0)), types = gymTypes(gymChoice());
  return lib.filter((g) => g.id !== g0.id && g.b === g0.b)
    .map((g) => { let w = 0; for (const x of altWords(g.name)) if (w0.has(x)) w++; return { g, s: (w ? 3 : 0) + (g.cat === g0.cat ? 2 : 0) + (g.fo === g0.fo ? 1 : 0) }; })
    .filter((x) => x.s >= 4).sort((a, b) => b.s - a.s || a.g.name.length - b.g.name.length).slice(0, 12)
    .map((x) => { const raw = rawEx(x.g.id) || x.g; return { ...x, miss: types ? missingEquip(raw, types).length : 0, s: x.s + (equipFor(raw).some((k) => !eq0.has(k)) ? 1 : 0) }; })
    .filter((x) => !x.miss).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => ownEx(x.g));
}

/* mapa svalů na konci tréninku: hotové série → partie podle názvu a kategorie cviku (zjednodušeně, ne anatomický atlas) */
const MUSCLES = [
  ['chest', 'Hrudník', /hrudn|bench|chest|klik|push.?up|\bfly|\bdip|crossover|floor press|board press|pin press|spoto/],
  ['sh', 'Ramena', /ramen|overhead|military|nad hlav|shoulder|lateral|z press|push press|upright|external rot|dislocat|jammer/],
  ['back', 'Záda', /\bzad[ay]|\brow\b|pritah|pull|shyb|chin|pulldown|veslov/],
  ['traps', 'Trapézy', /trapez|shrug/],
  ['bi', 'Biceps', /biceps|(?<!leg |nordic )curl/],
  ['tri', 'Triceps', /triceps|\bdip|skull|pushdown|kickback|francouz|bench|floor press|board press|pin press|spoto|jm press|tate|db extension/],
  ['fore', 'Předloktí', /predlokt|uchop|grip|wrist|farmer|nosen/],
  ['core', 'Trup', /trup|core|plank|bric|rotac|pallof|carry|nosen|spodni zad|hollow|dead bug|crunch|ab wheel|twist|sit.?up|hody|toss|cable lift|leg raise/],
  ['quad', 'Přední stehna', /kvadr|squat|drep|lunge|vypad|leg press|step|skok|jump|leg ext|sprint|split|skip|bound|snatch|clean|kondice|bednu|sled|letma|smer|brzd/],
  ['ham', 'Zadní stehna', /hamstr|deadlift|rdl|good morning|nordic|leg curl|\btah|hinge|swing|mrtv|reverse hyper|back ext/],
  ['glute', 'Hýždě', /hyzd|hip thrust|glute|bridge|\bmost|kycl|deadlift|squat|drep|lunge|vypad/],
  ['calf', 'Lýtka', /lytk|calf|sprint|skok|jump|plantar|vypon|skip|bound/],
];
const musclesOf = (e) => { const t = normTxt(e.name + ' ' + (e.category || (libEx(e.name) || {}).category || ''));return MUSCLES.filter(([, , re]) => re.test(t)).map(([k]) => k); };
// [partie, cx, cy, rx, ry] – vlevo zepředu, vpravo zezadu
const MM_SHAPES = [
  ['sh', 34, 30, 6, 5], ['sh', 66, 30, 6, 5], ['chest', 43, 35, 7, 6], ['chest', 57, 35, 7, 6], ['bi', 29, 45, 4, 8], ['bi', 71, 45, 4, 8],
  ['fore', 26, 63, 3.5, 8], ['fore', 74, 63, 3.5, 8], ['core', 50, 53, 7, 10], ['quad', 44, 87, 5.5, 15], ['quad', 56, 87, 5.5, 15], ['calf', 44, 122, 4, 11], ['calf', 56, 122, 4, 11],
  ['traps', 150, 26, 9, 4], ['sh', 134, 30, 6, 5], ['sh', 166, 30, 6, 5], ['back', 143, 42, 7, 11], ['back', 157, 42, 7, 11], ['tri', 129, 45, 4, 8], ['tri', 171, 45, 4, 8],
  ['fore', 126, 63, 3.5, 8], ['fore', 174, 63, 3.5, 8], ['core', 150, 58, 6, 5], ['glute', 144, 72, 6, 6], ['glute', 156, 72, 6, 6], ['ham', 144, 92, 5, 13], ['ham', 156, 92, 5, 13], ['calf', 144, 122, 4.5, 11], ['calf', 156, 122, 4.5, 11],
];
function MuscleMap({ s, sid, pid }) {
  const r = S.d.results[sid + '_' + pid];
  if (!r || !r.log) return null;
  const n = {};
  for (const e of [...(s.blocks || []).flatMap((b) => b.exercises || []), ...(r.extra || [])]) {
    const k = ((r.log[e.id] || []).filter((x) => x && x.done)).length;
    if (k) for (const m of musclesOf(e)) n[m] = (n[m] || 0) + k;
  }
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]);
  if (!top.length) return null;
  const max = top[0][1], lbl = Object.fromEntries(MUSCLES.map(([k, l]) => [k, l]));
  return html`<div class="mm"><div class="k-q">Co jsi dnes zatížil</div>
    <svg viewBox="0 0 200 140" class="mm-svg" role="img" aria-label=${'Zatížené partie: ' + top.map(([k]) => lbl[k]).join(', ')}>
      <circle cx="50" cy="12" r="7" class="mm-h" /><circle cx="150" cy="12" r="7" class="mm-h" />
      ${MM_SHAPES.map(([k, cx, cy, rx, ry], i) => html`<ellipse cx=${cx} cy=${cy} rx=${rx} ry=${ry} class=${cls('mm-p', n[k] && 'on')} style=${n[k] ? `--o:${(0.3 + 0.7 * n[k] / max).toFixed(2)};--i:${i}` : ''} />`)}
      <text x="50" y="139" class="mm-t">zepředu</text><text x="150" y="139" class="mm-t">zezadu</text>
    </svg>
    <div class="mm-l">${top.map(([k, v]) => html`<span><b>${lbl[k]}</b> ${plural(v, 'série', 'série', 'sérií')}</span>`)}</div>
  </div>`;
}

/* sdílení rekordu jako obrázek (1080×1350, sedí do příspěvku i story) – sdílí telefon, jinak se stáhne */
async function sharePR(exName, x, pid) {
  const p = S.d.players[pid || (myPx() || {}).pid] || {};
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), W = 1080, F = (w, s) => `${w} ${s}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const bg = g.createLinearGradient(0, 0, W, 1350); bg.addColorStop(0, '#1a0b10'); bg.addColorStop(1, '#5a0f1f'); g.fillStyle = bg; g.fillRect(0, 0, W, 1350);
  try { const im = new Image(); im.src = 'icons/logo.webp'; await im.decode(); g.drawImage(im, W / 2 - 110, 110, 220, 220 * im.height / im.width); } catch {}
  g.textAlign = 'center'; g.fillStyle = '#f5c542'; g.font = F(800, 64); g.fillText('🏆 NOVÝ REKORD', W / 2, 470);
  g.fillStyle = '#fff'; g.font = F(700, 56); g.fillText(String(exName || '').slice(0, 32), W / 2, 600);
  g.font = F(900, 200); g.fillText(`${fmtNum(num(x.kg), 1)} kg`, W / 2, 830);
  g.font = F(700, 80); g.fillText(`× ${num(x.reps) || 1}`, W / 2, 950);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = F(600, 44); g.fillText([pubName(p), fmtShort(today())].filter(Boolean).join(' · '), W / 2, 1110);
  g.font = F(600, 36); g.fillText(cfg().name || 'FBC Strakonice', W / 2, 1250);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')); if (!blob) return toast('Obrázek se nepovedlo vytvořit', 'warn');
  const file = new File([blob], 'rekord.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], title: 'Nový rekord' }); } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rekord.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* Apple Zdraví / WHOOP (supabase/16): zkratka v iPhonu ráno pošle spánek, HRV a klidový tep; WHOOP zapisuje do Apple Zdraví sám */
function HealthCard() {
  const [key, setKey] = useState(null), [busy, setBusy] = useState(false), [wh, setWh] = useState(null);
  useEffect(() => { if (S.mode === 'portal' && window.fbcSupabase && window.fbcSupabase.functions) window.fbcSupabase.rpc('whoop_status').then(({ data }) => setWh(data || { on: false })); }, []);
  if (S.mode !== 'portal' || !window.fbcSupabase || !(window.FBC_CONFIG || {}).supabaseUrl) return null;
  // WHOOP přímo (supabase/functions/whoop): start → přihlášení u WHOOP, sync = načíst teď, disconnect = odpojit
  const wf = async (a) => {
    setBusy(true);
    const { data, error } = await window.fbcSupabase.functions.invoke('whoop/' + a, { body: a === 'start' ? { ret: location.origin + location.pathname } : {} });
    setBusy(false);
    if (error || !data) return toast(error && error.context && error.context.status === 503 ? 'WHOOP zatím není v klubu nastavený' : 'WHOOP teď neodpovídá', 'bad');
    if (data.url) { location.href = data.url; return; }
    toast(data.msg === 'načteno' ? 'Načteno z WHOOP' : data.msg, 'ok');
    if (a === 'disconnect') setWh({ on: false }); else window.fbcSupabase.rpc('whoop_status').then(({ data: d }) => d && setWh(d));
  };
  const hk = ((myPx() || {}).in || {}).hk || {}, last = Object.keys(hk).sort().pop(), L = last && hk[last];
  const cfgS = window.FBC_CONFIG || {}, url = cfgS.supabaseUrl + '/rest/v1/rpc/health_push';
  const get = async (p_new) => { setBusy(true); const { data, error } = await window.fbcSupabase.rpc('health_token', { p_new }); setBusy(false); if (error) return toast('Klíč se nepovedlo získat', 'bad'); setKey(data); if (p_new) toast('Nový klíč – ve zkratce ho vyměň', 'ok'); };
  const cp = (t, what) => navigator.clipboard.writeText(t).then(() => toast(what + ' zkopírováno', 'ok'), () => toast('Kopírování nejde – označ text ručně', 'warn'));
  const Row = ({ l, v }) => html`<div class="hk-r"><span class="muted small">${l}</span><code>${v.length > 48 ? v.slice(0, 22) + '…' + v.slice(-10) : v}</code><${Btn} small onClick=${() => cp(v, l)}>Kopírovat<//></div>`;
  return html`<${Card} title="Apple Zdraví / WHOOP" eyebrow="Spánek se ti ráno předvyplní sám">
    ${L ? html`<p class="small">Poslední data ${fmtShort(last)}: ${[L.sleepH && fmtNum(L.sleepH, 1) + ' h spánku', L.hrv && 'HRV ' + L.hrv, L.rhr && 'tep ' + L.rhr, L.rec != null && 'recovery ' + L.rec + ' %'].filter(Boolean).join(' · ')}</p>`
      : html`<p class="small muted">WHOOP připojíš přímo. Ostatní hodinky (Garmin, Apple Watch…) přes zkratku v iPhonu, která ráno pošle spánek, HRV a klidový tep z Apple Zdraví.</p>`}
    <div class="hk-wh"><b>WHOOP</b>${wh && wh.on
      ? html`<span class="small muted grow">připojeno${wh.synced ? ' · načteno ' + fmtShort(String(wh.synced).slice(0, 10)) : ''}</span><${Btn} small disabled=${busy} onClick=${() => wf('sync')}>Načíst teď<//><${Btn} small disabled=${busy} onClick=${() => wf('disconnect')}>Odpojit<//>`
      : html`<span class="grow"></span><${Btn} small kind="primary" disabled=${busy || !wh} onClick=${() => wf('start')}>Připojit WHOOP<//>`}</div>
    ${!key ? html`<${Btn} disabled=${busy} onClick=${() => get(false)}>Apple Zdraví: nastavit zkratku<//>` : html`<div class="stack">
      <${Row} l="Adresa" v=${url} /><${Row} l="apikey" v=${cfgS.supabaseAnonKey || ''} /><${Row} l="p_token (tvůj klíč)" v=${key} />
      <ol class="hk-steps small">
        <li>Zkratky → Automatizace → Nová → <b>Denní čas</b> (např. 7:30) → Spustit okamžitě.</li>
        <li><b>Najít vzorky ze Zdraví</b>: Spánek, hodnota <i>Spánek</i> (ne V posteli / Vzhůru), začátek za posledních 14 hodin → <b>Vypočítat statistiku</b>: Součet doby trvání → vyděl 3600 (hodiny).</li>
        <li><b>Najít vzorky ze Zdraví</b>: Variabilita srdečního tepu, seřadit od nejnovějšího, limit 1. Totéž pro <b>Klidový tep</b>.</li>
        <li><b>Získat obsah URL</b>: Adresa výše, metoda POST, hlavička <code>apikey</code>, tělo JSON: <code>p_token</code>, <code>p_sleep_h</code>, <code>p_hrv</code>, <code>p_rhr</code> (čísla z kroků 2–3).</li>
      </ol>
      <p class="small muted">Klíč nikomu neposílej. Trenéři ho nevidí. Když unikne, vytvoř nový.</p>
      <${Btn} small disabled=${busy} onClick=${() => get(true)}>Vytvořit nový klíč<//></div>`}
  <//>`;
}

/* návrat z přihlášení u WHOOP (?whoop=ok|zruseno|chyba) */
if (/[?&]whoop=/.test(location.search)) setTimeout(() => {
  const m = new URLSearchParams(location.search).get('whoop');
  history.replaceState(null, '', location.pathname + location.hash);
  toast(m === 'ok' ? 'WHOOP připojen – spánek a recovery se budou načítat samy' : m === 'zruseno' ? 'Připojení WHOOP zrušeno' : 'WHOOP se nepovedlo připojit', m === 'ok' ? 'ok' : 'warn');
}, 1500);
