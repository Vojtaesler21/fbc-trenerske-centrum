"use strict";
/* ============================================================
   31 · EVIDENCE CVIKU, VYSVĚTLIVKY, GYMY A VYBAVENÍ, VARIANTY, VIDEA
   ============================================================ */

/* ---------- vysvětlivky (otazníček u pojmů) ---------- */
const GLOSSARY = {
  rpe: { t: 'RPE — jak těžká byla série', d: 'Ohodnoť sérii číslem 1–10 podle toho, kolik ti ještě zbývalo. 10 = víc už nešlo. 9 = dal bys ještě 1 opakování. 8 = ještě 2. 7 = ještě 3. 6 a méně = lehké, rychlé.', ex: 'Udělal jsi 5 opakování a cítíš, že bys dal ještě 2 → RPE 8.' },
  rir: { t: 'RIR — kolik ti zbylo v zásobě', d: 'Kolik opakování bys ještě zvládl s dobrou technikou. 0 = selhání, 1 = ještě jedno, 2 = ještě dvě. RIR 2 je totéž co RPE 8.', ex: 'Cíl „RIR 1–2“: skonči sérii ve chvíli, kdy cítíš, že bys dal ještě 1–2 opakování.' },
  srpe: { t: 'Náročnost celého tréninku', d: 'Za 15–30 minut po tréninku ohodnoť celý trénink 0–10 (0 = klid, 10 = maximum). Trenér z toho spolu s minutami počítá tvou zátěž: minuty × číslo.' },
  onerm: { t: '1RM — maximálka', d: 'Nejvyšší váha, kterou zvládneš na 1 opakování s dobrou technikou. Aplikace ji odhaduje i z více opakování a z RIR/RPE (např. 100 kg × 5 ≈ 117 kg).' },
  pct: { t: '% z maximálky', d: 'Kolik procent ze tvého 1RM máš naložit. 75 % ze 100 kg = 75 kg. Když aplikace tvou maximálku zná, váhu ti spočítá sama.' },
  effort: { t: '% úsilí', d: 'U mobility a izometrií (FRS: CARs, PAILs/RAILs, PIMAs, HIMAs) to není váha, ale jak moc se snažíš: 50 % = polovina síly, 100 % = maximum. Vždy bez bolesti.' },
  range: { t: 'Rozsah opakování', d: '„8–10“ znamená: zvol váhu, se kterou uděláš aspoň 8 a nejvýš 10 opakování. Když dáš víc než 10, příště přidej váhu.' },
  reps: { t: 'Opakování', d: 'Kolik opakování jsi v sérii opravdu udělal. Zapiš skutečné číslo, i když se liší od plánu.' },
  kg: { t: 'Váha', d: 'Kolik kilogramů bylo na čince nebo v ruce (celkem, včetně osy 20 kg). U vlastní váhy nech prázdné.' },
  tempo: { t: 'Tempo', d: 'Čtyři čísla = sekundy jednotlivých fází pohybu: dolů · pauza dole · nahoru · pauza nahoře. X = co nejrychleji.', ex: '31X1 = 3 s dolů, 1 s dole, výbušně nahoru, 1 s nahoře.' },
  rest: { t: 'Pauza', d: 'Odpočinek mezi sériemi v sekundách. U síly a rychlosti delší (2–4 min), u objemu kratší (60–90 s).' },
  vbt: { t: 'Rychlost činky (m/s)', d: 'Číslo z aplikace Metric (nebo jiného měřiče): průměrná rychlost série (mean velocity). Když rychlost klesne pod cíl o víc než 0,1 m/s, uber váhu — trénuješ rychlost, ne únavu.' },
  sec: { t: 'Čas', d: 'Jak dlouho cvik nebo výdrž trvaly, v sekundách (např. 2 min pasivně = 120).' },
  bw: { t: '× BW (násobek tělesné hmotnosti)', d: 'Zátěž podle tvé váhy: 0,5 × BW při 70 kg = 35 kg. Proto je důležité zapisovat aktuální váhu.' },
  rel: { t: 'Relativní síla', d: 'Maximálka vydělená tělesnou hmotností. 1,5× znamená, že zvedneš jedenapůlnásobek své váhy. Pro florbal je důležitější než samotná kila.' },
  acwr: { t: 'ACWR — poměr zátěže', d: 'Zátěž posledního týdne ÷ průměrný týden za poslední 4 týdny. 0,8–1,3 je bezpečné, nad 1,5 je prudký nárůst a vyšší riziko zranění.' },
  wellness: { t: 'Ranní wellness', d: 'Pět krátkých otázek (spánek, energie, svaly, stres, nálada) na škále 1–5. Trenér podle toho upraví trénink. Odpovídej poctivě — nejde o známku.' },
  readiness: { t: 'Připravenost a normál', d: 'Průměr tvých wellness odpovědí. Aplikace ho porovnává s tvým běžným stavem za 28 dní (z-skóre): −1 = horší den, −1,5 a níž = výrazně horší.' },
  mvt: { t: 'MVT — minimální rychlost', d: 'Rychlost posledního opakování, které ještě zvládneš. Z ní a z profilu zátěž–rychlost se odhaduje 1RM bez maximálního testu.' },
  m_me: { t: 'Max Effort (Westside)', d: '3–5 přípravných sérií, 6. série na 90 %, 7. série = pokus o nové maxko. Cvik se střídá každé 1–3 týdny.' },
  m_he: { t: 'Heavy Effort', d: '2 série po 4–7 opakováních do selhání: 0 RIR / RPE 10.' },
  m_rm: { t: 'Repeated Effort', d: '1–2 série po 6–12 opakováních, 0–2 RIR (opakování v zásobě). Svalová hmota a odolnost.' },
  m_gpp: { t: 'GPP', d: 'Obecná kondice: 1–3 série po 15–50 opakováních lehce, 5+ RIR. Zlepšuje práceschopnost a regeneraci.' },
  m_de: { t: 'Dynamic Effort (Westside)', d: '6–9 sérií po 2–3 opakováních na 40 / 45 / 50 % maxima, co nejrychleji, krátké pauzy. Případně s gumami nebo řetězy.' },
  m_cars: { t: 'CARs (FRS)', d: 'Pomalé kroužení kloubem po největší možné dráze, zbytek těla zpevněný. Udržovací 40–70 % úsilí, stimulující 80–100 %.' },
  m_pails: { t: 'PAILs / RAILs (FRS)', d: 'PAILs: tlač proti podložce (zpevni natažený sval) → RAILs: aktivně táhni hlouběji do rozsahu. Každá fáze má jen % úsilí (i rozmezí) a čas. 30–70 % = udržení rozsahu, 80–100 % = zlepšení.' },
  m_pimas: { t: 'PIMAs (FRS)', d: 'Progresivní izometrie: postupně zvyšuješ úsilí v poloze uvnitř rozsahu. Zapisuj čas a % úsilí.' },
  m_himas: { t: 'HIMAs (FRS)', d: 'Izometrie na hraně rozsahu proti odporu. Zapisuj čas a % úsilí.' },
  band: { t: 'Guma', d: 'Jakou gumu jsi použil (např. lehká, střední, silná, nebo barva). Ať příště víš, s jakým odporem jsi dal jakou rychlost.' },
  accom: { t: 'Gumy a řetězy', d: 'Akomodační odpor: nahoře je zátěž těžší než dole. Učí zrychlovat celou dráhou pohybu. Obvykle ~25 % zátěže.' },
  variant: { t: 'Varianta cviku', d: 'Stejný cvik s jinou úpravou (gumy, řetězy, úchop, box, deficit, dotahy…). Eviduje se jako samostatný cvik — má vlastní maximálku i historii.' },
  equip: { t: 'Vybavení', d: 'Co cvik potřebuje (klec, lavice, osa…). V jednom bloku nemůže víc cviků používat totéž vybavení, než kolik ho v gymu je.' },
  track: { t: 'Co hráč zapisuje', d: 'Vyber, co hráč u cviku vyplňuje: váhu, opakování, RPE nebo RIR, % (maximálky nebo úsilí), rychlost z Metricu nebo čas.' },
  block: { t: 'Blok', d: 'Skupina cviků, které se dělají společně (např. superset A1 + A2 nebo kolečko). Cviky v jednom bloku běží současně, proto potřebují každý své vybavení.' },
};
const INFO = { k: null, l: null };
function openInfo(k) { INFO.k = k; INFO.l && INFO.l(); }
function Info({ k }) {
  const g = GLOSSARY[k]; if (!g) return null;
  return html`<button type="button" class="info-b" aria-label=${'Vysvětlení: ' + g.t} title=${g.t} onClick=${(ev) => { ev.preventDefault(); ev.stopPropagation(); openInfo(k); }}>?</button>`;
}
function InfoHost() {
  const [, f] = useState(0);
  useEffect(() => { INFO.l = () => f((x) => x + 1); }, []);
  const g = INFO.k && GLOSSARY[INFO.k]; if (!g) return null;
  return html`<${Modal} title=${g.t} onClose=${() => { INFO.k = null; f((x) => x + 1); }}><p class="info-d">${g.d}</p>${g.ex && html`<div class="info-ex">${g.ex}</div>`}<//>`;
}

/* ---------- co se u cviku eviduje ---------- */
const TRACK = {
  kg: { l: 'Váha', u: 'kg', im: 'decimal', g: 'kg' },
  reps: { l: 'Opakování', u: 'op.', im: 'numeric', g: 'reps' },
  rpe: { l: 'RPE', u: 'RPE', im: 'decimal', g: 'rpe' },
  rir: { l: 'RIR', u: 'RIR', im: 'numeric', g: 'rir' },
  pct: { l: '% max / úsilí', u: '%', im: 'decimal', g: 'pct' },
  ms: { l: 'Rychlost (Metric)', u: 'm/s', im: 'decimal', g: 'vbt' },
  sec: { l: 'Čas', u: 's', im: 'numeric', g: 'sec' },
  band: { l: 'Guma', u: 'guma', im: 'text', g: 'band' },
};
const METHOD_TRACK = { me: ['kg', 'reps', 'rpe'], he: ['kg', 'reps', 'rir'], rm: ['kg', 'reps', 'rir'], gpp: ['reps'], de: ['kg', 'reps', 'ms'], cars: ['reps', 'pct'], pails: ['sec', 'pct'], pimas: ['sec', 'pct'], himas: ['sec', 'pct'] };
function trackOf(e) {
  if (!e) return ['kg', 'reps'];
  if (Array.isArray(e.track) && e.track.length) return e.track.filter((k) => TRACK[k]);
  const g = libEx(e.name);
  if (g && Array.isArray(g.track) && g.track.length) return g.track.filter((k) => TRACK[k]);
  const m = METHOD_TRACK[methodOf(e)];
  if (m) return m;
  const sets = e.sets || [];
  const timed = sets.length && sets.every((x) => num(x.seconds) && !num(x.reps));
  const out = timed ? ['sec'] : ['kg', 'reps'];
  if (e.vbt && !out.includes('ms')) out.push('ms');
  return out;
}
const isEffort = (e) => !!(METHODS[methodOf(e)] && METHODS[methodOf(e)].effort);
/* odhad 1RM ze zapsané série — počítá i s RIR / RPE (opakování v zásobě) */
function e1rmLog(x) {
  if (!x) return null;
  const reps = num(x.reps); if (!reps) return null;
  let rir = num(x.rir);
  if (rir == null && num(x.rpe) != null && num(x.rpe) >= 6) rir = 10 - num(x.rpe);
  return e1rm(x.kg, reps + clamp(rir || 0, 0, 5));
}
function TrackChips({ value, onChange, small }) {
  const v = value || [];
  const tog = (k) => { let n = v.includes(k) ? v.filter((x) => x !== k) : [...v, k]; if (k === 'rpe' && !v.includes('rpe')) n = n.filter((x) => x !== 'rir'); if (k === 'rir' && !v.includes('rir')) n = n.filter((x) => x !== 'rpe'); onChange(n.length ? n : ['reps']); };
  return html`<div class="chips track-chips">${Object.entries(TRACK).map(([k, t]) => html`<span class=${cls('chip', small ? 'chip-s' : '', v.includes(k) && 'on')} role="checkbox" aria-checked=${v.includes(k)} tabindex="0" onClick=${() => tog(k)} onKeyDown=${(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), tog(k))}>${t.l}<${Info} k=${t.g} /></span>`)}</div>`;
}
/* řádek série pro hráče: pole podle toho, co trenér chce evidovat */
function planTxt(e, plan) {
  if (!plan) return '';
  const r = String(plan.reps || '');
  return [plan.label, r ? (r.includes('-') ? r.replace('-', '–') + ' op.' : r + '×') : plan.seconds ? plan.seconds + ' s' : '', plan.pct ? (isEffort(e) ? plan.pct + ' % úsilí' : '@' + plan.pct + ' %') : '', plan.bwx ? plan.bwx + '× BW' : ''].filter(Boolean).join(' ');
}
/* m/s: víc opakování v jedné sérii („0,82 0,79 0,75“) → ms = průměr (počítá s ním zbytek aplikace), msr = jednotlivé hodnoty */
/* m/s po opakováních: políčko na každé opakování; ms = průměr (s ním počítá zbytek aplikace), msr = hodnoty oddělené mezerou */
function MsReps({ x, reps, onChange }) {
  const n = clamp(num(String(reps || '').split(/[-–]/).pop()) || 1, 1, 10);
  if (n < 2) return null;
  const vals = String(x.msr || '').split(' ');
  const set = (i, v) => { const a = Array.from({ length: n }, (_, j) => (j === i ? v.replace(',', '.') : vals[j] || '')); const ok = a.map(num).filter((y) => y > 0); onChange({ msr: a.some((y) => y !== '') ? a.join(' ') : '', /* rozepsané „0,“ musí zůstat, jinak se políčko vymaže */ ms: ok.length ? String(Math.round((ok.reduce((p, q) => p + q, 0) / ok.length) * 100) / 100) : '' }); };
  return html`<div class="msr"><span class="msr-l">m/s po opak.</span>${Array.from({ length: n }, (_, i) => html`<label class="msr-f"><i>${i + 1}.</i><input class="lf-in" inputMode="decimal" value=${vals[i] || ''} placeholder="0,00" aria-label=${'Rychlost opakování ' + (i + 1)} onInput=${(ev) => set(i, ev.target.value)} /></label>`)}${num(x.ms) && x.msr ? html`<b class="msr-avg">Ø ${fmtNum(num(x.ms), 2)}</b>` : ''}</div>`;
}
function SetLog({ e, x, plan, k, onChange, rm, prev, tgt }) {
  const tr = trackOf(e);
  const r = String((plan && plan.reps) || '');
  const cmp = cmpSet(x, prev); const fb = setFeedback(e, x);
  const ph = { reps: tgt && tgt.reps ? String(tgt.reps) : r.includes('-') ? r.replace('-', '–') : r, rpe: e.targetRpe ? String(e.targetRpe) : '1–10', rir: e.targetRir != null && e.targetRir !== '' ? String(e.targetRir) : '0–5', sec: (plan && plan.seconds) || '', ms: e.targetVel ? String(e.targetVel) : '0,00', pct: (plan && plan.pct) || '', kg: '' };
  const vt = num(e.targetVel), vms = num(x.ms);
  const pctOf = tr.includes('kg') && !isEffort(e) && rm && num(x.kg) ? Math.round((num(x.kg) / rm) * 100) : null;
  return html`<div class=${cls('k-set2', x.done && 'done')}>
    <span class="k-set-n">${k + 1}${x.done && x.pr ? html`<button type="button" class="lf-prb" title=${x.pr + ' · sdílet'} aria-label="Sdílet rekord jako obrázek" onClick=${(ev) => { ev.stopPropagation(); sharePR(e.name, x); }}>🏅</button>` : ''}</span>
    <span class="sl-plan muted small">${planTxt(e, plan)}${r.includes('-') && html` <${Info} k="range" />`}${pctOf ? html` · ≈${pctOf} % max` : ''}</span>
    <div class="sl-in">${tr.map((key) => { const t = TRACK[key]; const tone = key === 'ms' && vms && vt ? (vms >= vt ? 'tone-ok' : vms >= vt - 0.1 ? 'tone-warn' : 'tone-bad') : ''; return html`<label class=${cls('sl-f', tone)}><input class="inp k-inp" inputMode=${t.im} value=${x[key] ?? ''} placeholder=${ph[key] || ''} aria-label=${t.l} onInput=${(ev) => onChange({ [key]: ev.target.value.replace(',', '.'), ...(key === 'ms' ? { msr: '' } : {}) })} /><span>${key === 'pct' && isEffort(e) ? '% úsilí' : t.u}<${Info} k=${key === 'pct' && isEffort(e) ? 'effort' : t.g} /></span></label>`; })}</div>
    ${tr.includes('ms') && html`<${MsReps} x=${x} reps=${x.reps || (plan && plan.reps)} onChange=${onChange} />`}
    <button type="button" class=${cls('k-done', x.done && 'on')} aria-label="Série hotová" aria-pressed=${!!x.done} onClick=${() => onChange({ done: !x.done })}><${Icon} n="check" size=${22} /></button>
    ${(cmp || fb || (prev && !x.done)) && html`<div class="sl-msg">
      ${prev && !x.done && html`<span class="muted">minule ${num(prev.kg) != null ? fmtNum(num(prev.kg), 1) + ' kg × ' : ''}${prev.reps ?? ''}${num(prev.sec) != null ? prev.sec + ' s' : ''}</span>`}
      ${cmp && html`<span class=${cmp.up ? 'tone-ok' : cmp.down ? 'tone-bad' : 'muted'}>${cmp.up ? '▲ lepší než minule' : cmp.down ? '▼ slabší než minule' : '= jako minule'}${Math.abs(cmp.d) > 0.2 ? ` (${cmp.d > 0 ? '+' : ''}${fmtNum(cmp.d, 1)} ${cmp.u})` : ''}</span>`}
      ${fb && html`<span class=${cls('sl-fb', 'sl-' + fb.kind)}><${Icon} n="alert" size=${13} /> ${fb.msg}${fb.next ? ` na ${fmtNum(fb.next, 1)} kg.` : '.'}</span>`}
    </div>`}
  </div>`;
}
const initLog = (pid, e, x) => {
  const tr = trackOf(e); const r = String(x.reps || '');
  const o = { done: false };
  if (tr.includes('kg')) o.kg = setTargetKg(pid, e.name, x) ?? (num(x.weightKg) ?? '');
  if (tr.includes('reps')) o.reps = r && !r.includes('-') && num(r) != null ? r : '';
  if (tr.includes('sec')) o.sec = x.seconds || '';
  if (tr.includes('pct') && isEffort(e)) o.pct = x.pct || '';
  return o;
};
const logSummary = (sets) => {
  const d = (sets || []).filter((x) => x && (x.done || num(x.reps) != null || num(x.kg) != null || num(x.sec) != null));
  if (!d.length) return '';
  const avg = (k) => { const v = d.map((x) => num(x[k])).filter((n) => n != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const best = Math.max(0, ...d.map((x) => num(x.kg) || 0));
  return [best ? fmtNum(best, 1) + ' kg' : '', avg('reps') != null ? 'Ø ' + fmtNum(avg('reps'), 0) + ' op.' : '', avg('rpe') != null ? 'RPE ' + fmtNum(avg('rpe'), 1) : '', avg('rir') != null ? 'RIR ' + fmtNum(avg('rir'), 1) : '', avg('ms') != null ? fmtNum(avg('ms'), 2) + ' m/s' : '', avg('sec') != null ? fmtNum(avg('sec'), 0) + ' s' : ''].filter(Boolean).join(' · ');
};

/* ---------- zásobník: vyhledání cviku, video ---------- */
/* index jméno → cvik; přestaví se jen při změně katalogu (dřív 2 ms na každé hledání → první otevření Hráčů/Rekordů 4 s) */
let LIB_IX = null, LIB_SRC = null;
const libEx = (name) => {
  const n = normName(name); if (!n) return null;
  if (LIB_SRC !== S.d.gymex) { LIB_SRC = S.d.gymex; LIB_IX = new Map(); for (const [id, g] of Object.entries(S.d.gymex || {})) { const k = g && normName(g.name); if (k && !LIB_IX.has(k)) LIB_IX.set(k, [id, g]); } }
  const hit = LIB_IX.get(n); return hit ? { ...hit[1], id: hit[0] } : null;
};
function videoFor(e) {
  if (!e) return null;
  const own = safeUrl(e.videoUrl || e.video); if (own) return own;
  const n = normName(e.name); if (!n) return null;
  const pl = S.d.pub._lib && S.d.pub._lib.v; if (pl && pl[n]) return safeUrl(pl[n]);
  const g = libEx(e.name); return g ? safeUrl(g.videoUrl) : null;
}
/* odkazy ke cviku: přidané trenérem (e.links / zásobník / pub/_lib.l) */
function linksFor(e) {
  if (!e) return []; const n = normName(e.name); const pl = n && S.d.pub._lib && S.d.pub._lib.l && S.d.pub._lib.l[n]; const g = libEx(e.name);
  const seen = new Set(); return [...(e.links || []), ...(pl || []), ...((g && g.links) || [])].filter((x) => x && safeUrl(x.u) && !seen.has(x.u) && seen.add(x.u));
}
const ytSearch = (e) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent((e.name || '') + ' exercise technique');
function addExLink(e) {
  const u = safeUrl((prompt('Odkaz (YouTube nebo https://…)') || '').trim()); if (!u) return toast('Odkaz musí začínat https://', 'warn');
  const t = (prompt('Název odkazu (nepovinné)') || '').trim().slice(0, 40); const l = { u, t };
  const g = libEx(e.name);
  if (g) patch('gymex', g.id, { links: [...(g.links || []), l].slice(0, 8) }); else put('gymex', uid(), { name: e.name, category: '', notes: '', videoUrl: '', defaultSets: [{ reps: '8' }], links: [l], createdBy: S.me.id });
  toast('Odkaz přidán — uvidí ho všichni u cviku ' + e.name, 'ok');
}
function VideoBtn({ e, small = true }) {
  const [o, setO] = useState(false); const u = videoFor(e); const sz = small ? 'btn btn-ghost btn-sm' : 'btn btn-ghost';
  const coach = S.mode === 'cloud';
  return html`<span class="exlinks">${u && html`<button type="button" class=${sz} onClick=${(ev) => { ev.preventDefault(); setO(true); }}><${Icon} n="play" size=${14} /><span>Video</span></button>`}
    <a class=${sz} href=${ytSearch(e)} target="_blank" rel="noopener" title="Hledat na YouTube"><span>▶ YouTube</span></a>
    ${linksFor(e).map((x) => html`<a class=${sz} href=${x.u} target="_blank" rel="noopener"><span>🔗 ${x.t || 'Odkaz'}</span></a>`)}
    ${coach && e.name && html`<button type="button" class=${sz} title="Přidat odkaz ke cviku" onClick=${(ev) => { ev.preventDefault(); addExLink(e); }}><span>+ odkaz</span></button>`}
  </span>${o && html`<${VideoModal} url=${u} title=${e.name} onClose=${() => setO(false)} />`}`;
}
/* hráčům zveřejníme videa a názvy cviků ze zásobníku (pub/_lib) */
function syncLib() {
  const v = {}; const names = new Set();
  for (const g of Object.values(S.d.gymex)) { if (!g || !g.name) continue; names.add(g.name.trim()); const u = safeUrl(g.videoUrl); if (u) v[normName(g.name)] = u; }
  const l = {}; for (const g of Object.values(S.d.gymex)) { if (g && g.name && Array.isArray(g.links)) { const a = g.links.filter((x) => x && safeUrl(x.u)).slice(0, 8).map((x) => ({ u: safeUrl(x.u), t: String(x.t || '').slice(0, 40) })); if (a.length) l[normName(g.name)] = a; } }
  const items = {}; for (const [id, g] of Object.entries(S.d.gymex)) { if (!g || !g.name || g.status === 'pending') continue; items[id] = { name: g.name.trim().slice(0, 80), category: (g.category || '').slice(0, 60), track: Array.isArray(g.track) ? g.track : undefined, fields: Array.isArray(g.fields) ? g.fields : undefined, effort: g.effort || undefined, focus: g.focus || undefined, kind: g.kind || undefined, method: g.method || undefined, equip: Array.isArray(g.equip) ? g.equip : undefined, reactive: g.reactive || undefined, defaultSets: (g.defaultSets || []).slice(0, 6) }; }
  const gyms = Object.entries(S.d.gyms || {}).map(([id, g]) => ({ id, name: (g.name || 'Gym').slice(0, 60), types: [...new Set((g.items || []).map((x) => x.type).filter(Boolean))] }));
  const view = { v, l, names: [...names].sort(czSort).slice(0, 1500), items: jsonClean(items), gyms }; // items: knihovna pro výběr cviků v hráčské aplikaci
  const prev = S.d.pub._lib;
  if (prev) { const { updatedAt, updatedBy, ...r } = prev; if (stableStr(r) === stableStr(view)) return; }
  put('pub', '_lib', view);
}

/* ---------- vybavení ---------- */
const EQUIP = {
  rack: { s: 'Klec', l: 'Klec / stojan', w: 1.4, h: 1.4, c: '#475569' },
  platform: { s: 'Plošina', l: 'Plošina', w: 2.4, h: 2.4, c: '#92683a' },
  bench: { s: 'Lavice', l: 'Lavice rovná', w: 1.3, h: 0.5, c: '#2b59c3' },
  adjbench: { s: 'Pol. lavice', l: 'Polohovací lavice', w: 1.4, h: 0.6, c: '#3d6fd8' },
  barbell: { s: 'Osa', l: 'Osa (olympijská)', w: 2.2, h: 0.25, c: '#1f2937' },
  trapbar: { s: 'Trap bar', l: 'Trap bar', w: 1.6, h: 0.8, c: '#4b5563' },
  ssb: { s: 'SSB', l: 'Safety squat bar', w: 2.2, h: 0.4, c: '#6b7280' },
  dumbbells: { s: 'Jednoručky', l: 'Jednoručky', w: 2.0, h: 0.6, c: '#64748b', qty: true },
  kettlebells: { s: 'KB', l: 'Kettlebelly', w: 1.2, h: 0.5, c: '#d07a1f', qty: true },
  plyobox: { s: 'Box', l: 'Plyo box', w: 0.8, h: 0.7, c: '#a16207' },
  cable: { s: 'Kladka', l: 'Kladka', w: 1.6, h: 1.0, c: '#7c4dde' },
  lat: { s: 'Stahovačka', l: 'Stahovačka / veslo vsedě', w: 1.5, h: 1.2, c: '#6d4bd0' },
  legpress: { s: 'Leg press', l: 'Leg press / stroje na nohy', w: 2.2, h: 1.3, c: '#5d6b7a' },
  ghr: { s: 'GHR', l: 'GHR / Nordic lavice', w: 1.8, h: 0.8, c: '#0d8587' },
  revhyper: { s: 'Rev. hyper', l: 'Reverse hyper / hyperextenze', w: 1.5, h: 0.9, c: '#0f766e' },
  sled: { s: 'Sáně', l: 'Sáně / prowler', w: 1.0, h: 0.8, c: '#c62828' },
  pullup: { s: 'Hrazda', l: 'Hrazda', w: 1.2, h: 0.4, c: '#374151' },
  dipbar: { s: 'Bradla', l: 'Bradla', w: 1.0, h: 0.7, c: '#475569' },
  landmine: { s: 'Landmine', l: 'Landmine', w: 0.6, h: 0.6, c: '#4b5563' },
  bands: { s: 'Gumy', l: 'Gumy', w: 0.6, h: 0.6, c: '#e11d48', qty: true },
  chains: { s: 'Řetězy', l: 'Řetězy', w: 0.6, h: 0.6, c: '#71717a', qty: true },
  medball: { s: 'Medbaly', l: 'Medicinbaly', w: 0.8, h: 0.6, c: '#b45309', qty: true },
  mats: { s: 'Podložky', l: 'Podložky', w: 2.0, h: 1.0, c: '#16a34a', qty: true },
  hurdles: { s: 'Překážky', l: 'Překážky / kužely', w: 1.0, h: 0.5, c: '#f59e0b', qty: true },
  cardio: { s: 'Kardio', l: 'Kolo / veslo / airbike', w: 1.6, h: 0.7, c: '#0891b2' },
  area: { s: 'Plocha', l: 'Volná plocha / dráha', w: 4, h: 2, c: '#94a3b8' },
};
const EQ_RULES = [
  [/trap ?bar/i, ['trapbar', 'platform']],
  [/hip thrust/i, ['bench', 'barbell']],
  [/sumo/i, ['platform', 'barbell']],
  [/med ?ball|medicinbal/i, ['medball']],
  [/ab wheel/i, ['mats']],
  [/triceps extenze|tricep/i, ['dumbbells']],
  [/safety|ssb/i, ['ssb', 'rack']],
  [/box squat/i, ['rack', 'barbell', 'plyobox']],
  [/bulhar|split squat|výpad|lunge|step.?up|výstup|step.?down|skater|cossack/i, ['dumbbells']],
  [/goblet|swing|kettlebell|turkish|windmill|\bkb\b/i, ['kettlebells']],
  [/floor press|rack pull|pin press|pin squat|block pull|good morning|anderson|zercher|overhead press|push press|z press|military|shoulder press/i, ['rack', 'barbell']],
  [/bench|tlak.*lavic|board press|close.?grip|jm press/i, ['bench', 'barbell']],
  [/squat|dřep/i, ['rack', 'barbell']],
  [/deadlift|rdl|clean|snatch|high pull|mrtv|speed pull/i, ['platform', 'barbell']],
  [/jednoruč|dumbbell|\bdb\b|rozpaž|upaž|tate press|rolling|kroc|hammer curl|biceps curl/i, ['dumbbells']],
  [/kladk|cable|face pull|pushdown|pallof/i, ['cable']],
  [/pulldown|stahov|veslování na kladce|seated row/i, ['lat']],
  [/leg press|předkop|zakopáv|leg curl|leg extension|belt squat/i, ['legpress']],
  [/ghr|glute.?ham|nordic|razor/i, ['ghr']],
  [/reverse hyper|back extension|hyperext/i, ['revhyper']],
  [/sled|sáně|prowler/i, ['sled', 'area']],
  [/pull-?up|shyb|chin|hanging|visy/i, ['pullup']],
  [/\bdip|bradla/i, ['dipbar']],
  [/landmine/i, ['landmine']],
  [/med(icin)?bal|scoop|hod/i, ['medball']],
  [/bike|kolo|veslo\b|rower|airbike/i, ['cardio']],
  [/hurdle|překážk/i, ['hurdles', 'area']],
  [/sprint|letmá|505|5-10-5|změna směru|brzd|deceler|skip|bound|shuttle|ift|tempo běh/i, ['area']],
  [/row|přítah/i, ['barbell']],
  [/box jump|plyo box|depth/i, ['plyobox']],
  [/plank|dead bug|bird dog|cars|pails|rails|kočka|lift.?off|hover|kinstretch|90\/90|pancake|copenhagen|segment/i, ['mats']],
  [/farmer|suitcase|carry/i, ['dumbbells']],
  [/band|gum/i, ['bands']],
];
function guessEquip(name) { const n = name || ''; for (const [re, eq] of EQ_RULES) if (re.test(n)) return eq.slice(); return []; }
function equipFor(e) {
  if (!e) return [];
  let base = Array.isArray(e.equip) ? e.equip : null;
  if (!base) { const g = libEx(e.name); base = g && Array.isArray(g.equip) ? g.equip : guessEquip(e.name); }
  const out = new Set(base.filter((k) => EQUIP[k]));
  if (e.accom === 'band' || e.accom === 'both' || /s gumami/i.test(e.name || '')) out.add('bands');
  if (e.accom === 'chain' || e.accom === 'both' || /s řetězy/i.test(e.name || '')) out.add('chains');
  return [...out];
}
function EquipChips({ value, auto, onChange }) {
  const v = value || [];
  const [add, setAdd] = useState('');
  return html`<div class="row gap-xs wrap">${v.map((k) => html`<button type="button" class="chip chip-s on" title="Odebrat" onClick=${() => onChange(v.filter((x) => x !== k))}>${(EQUIP[k] || { l: k }).l} ✕</button>`)}
    ${!v.length && html`<span class="muted small">bez vybavení</span>`}
    ${auto && html`<span class="muted small">(odhadnuto podle názvu)</span>`}
    <select class="inp sel body-sel" value=${add} aria-label="Přidat vybavení" onChange=${(ev) => { const k = ev.target.value; if (k && !v.includes(k)) onChange([...v, k]); setAdd(''); }}><option value="">+ vybavení</option>${Object.entries(EQUIP).filter(([k]) => !v.includes(k)).map(([k, q]) => html`<option value=${k}>${q.l}</option>`)}</select></div>`;
}
const gymSupply = (gym) => { const m = {}; for (const it of (gym && gym.items) || []) m[it.type] = (m[it.type] || 0) + (EQUIP[it.type] && EQUIP[it.type].qty ? Math.max(1, num(it.qty) || 1) : 1); return m; };
function blockCheck(block, gym, codePrefix) {
  const exs = (block.exercises || []).filter((e) => e.name);
  const need = {}, who = {};
  exs.forEach((e, i) => { for (const k of equipFor(e)) { need[k] = (need[k] || 0) + 1; (who[k] = who[k] || []).push(codePrefix + (i + 1)); } });
  const have = gym ? gymSupply(gym) : null;
  const rows = Object.keys(need).map((k) => ({ k, need: need[k], have: have ? have[k] || 0 : null, who: who[k] }));
  return { rows, bad: have ? rows.filter((r) => r.need > r.have) : [] };
}
/* rozmístění cviků bloku na konkrétní kusy vybavení v gymu */
function assignStations(block, gym, codePrefix) {
  const items = ((gym && gym.items) || []).map((it) => ({ ...it, cap: EQUIP[it.type] && EQUIP[it.type].qty ? Math.max(1, num(it.qty) || 1) : 1, used: [] }));
  (block.exercises || []).filter((e) => e.name).forEach((e, i) => {
    const code = codePrefix + (i + 1);
    for (const k of equipFor(e)) { const it = items.find((x) => x.type === k && x.used.length < x.cap && !x.used.includes(code)); if (it) it.used.push(code); }
  });
  return Object.fromEntries(items.filter((x) => x.used.length).map((x) => [x.id, x.used]));
}
function BlockGymCheck({ block, gym, prefix }) {
  const [map, setMap] = useState(false);
  const { rows, bad } = blockCheck(block, gym, prefix);
  if (!rows.length || (!gym && !Object.keys(S.d.gyms).length)) return null;
  return html`<div class=${cls('gchk', bad.length && 'gchk-bad', !gym && 'gchk-mute')}>
    <${Icon} n=${bad.length ? 'alert' : gym ? 'check' : 'dumbbell'} size=${15} />
    <span class="grow">${!gym ? html`<span class="muted">Vybavení: ${rows.map((r) => (EQUIP[r.k] || {}).l + (r.need > 1 ? ' ×' + r.need : '')).join(', ')} · vyber gym pro kontrolu</span>`
      : bad.length ? html`<b>Nestačí vybavení:</b> ${bad.map((r) => html`<span class="gchk-x">${(EQUIP[r.k] || {}).l} — ${r.who.join(', ')} potřebují ${r.need}, v gymu ${r.have}</span>`)}`
      : html`<span>Vybavení v ${gym.name || 'gymu'} stačí (${rows.map((r) => (EQUIP[r.k] || {}).l).join(', ')})</span>`}</span>
    ${gym && (gym.items || []).length > 0 && html`<${Btn} small icon="board" onClick=${() => setMap(true)}>Rozmístění<//>`}
    ${map && html`<${Modal} wide title=${`Blok ${prefix} · ${gym.name || 'gym'}`} onClose=${() => setMap(false)}><${GymMap} gym=${gym} assign=${assignStations(block, gym, prefix)} /><p class="muted small">Zvýrazněné vybavení používá tento blok. Rozmístění: Knihovna cviků → Gymy.</p><//>`}
  </div>`;
}
function GymSelect({ value, onChange }) {
  const gyms = Object.entries(S.d.gyms).map(([id, g]) => [id, g.name || 'Gym']).sort((a, b) => czSort(a[1], b[1]));
  if (!gyms.length) return html`<button type="button" class="link small" onClick=${() => go('kondice-gymy')}>+ Vytvořit gym</button>`;
  return html`<${Sel} value=${value || ''} onChange=${onChange} placeholder="Bez gymu" options=${gyms} ariaLabel="Gym" />`;
}

/* ---------- gymy: prostor a vybavení ---------- */
const GS = 40; /* px na metr v plánku */
function GymPlan({ gym, sel, onSel, onMove, assign, interactive }) {
  const W = Math.max(4, num(gym.w) || 20), H = Math.max(3, num(gym.h) || 12);
  const ref = useRef(null); const drag = useRef(null);
  const pt = (ev) => { const svg = ref.current; const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const r = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: r.x / GS, y: r.y / GS }; };
  const down = (ev) => { if (!interactive) return; const t = ev.target.closest('[data-it]'); if (!t) { onSel && onSel(null); return; } const id = t.dataset.it; const it = (gym.items || []).find((x) => x.id === id); if (!it) return; onSel && onSel(id); const p = pt(ev); drag.current = { id, dx: p.x - it.x, dy: p.y - it.y, moved: false }; ref.current.setPointerCapture(ev.pointerId); };
  const move = (ev) => { const d = drag.current; if (!d) return; const p = pt(ev); const it = (gym.items || []).find((x) => x.id === d.id); if (!it) return; const [w, h] = dims(it); const snap = (v) => Math.round(v * 4) / 4; const x = clamp(snap(p.x - d.dx), 0, Math.max(0, W - w)), y = clamp(snap(p.y - d.dy), 0, Math.max(0, H - h)); if (x !== it.x || y !== it.y) { d.moved = true; onMove(d.id, x, y, false); } };
  const up = () => { const d = drag.current; drag.current = null; if (d && d.moved) onMove(d.id, null, null, true); };
  const grid = [];
  for (let x = 0; x <= W; x++) grid.push(html`<line x1=${x * GS} y1="0" x2=${x * GS} y2=${H * GS} class=${x % 5 ? 'gp-g' : 'gp-g5'} />`);
  for (let y = 0; y <= H; y++) grid.push(html`<line x1="0" y1=${y * GS} x2=${W * GS} y2=${y * GS} class=${y % 5 ? 'gp-g' : 'gp-g5'} />`);
  return html`<svg ref=${ref} class=${cls('gplan', interactive && 'is-edit')} viewBox=${`-4 -4 ${W * GS + 8} ${H * GS + 8}`} onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} role="img" aria-label=${'Plánek ' + (gym.name || 'gymu')}>
    <rect x="0" y="0" width=${W * GS} height=${H * GS} class="gp-floor" />${grid}
    ${(gym.items || []).map((it) => { const q = EQUIP[it.type] || EQUIP.area; const [w, h] = dims(it); const codes = assign && assign[it.id]; const dim = assign && !codes; return html`<g data-it=${it.id} class=${cls('gp-it', sel === it.id && 'on', dim && 'dim')} transform=${`translate(${it.x * GS} ${it.y * GS})`}>
      <rect width=${w * GS} height=${h * GS} rx="4" fill=${q.c} class="gp-r" />
      <text x=${(w * GS) / 2} y=${(h * GS) / 2 + 4} class="gp-t" text-anchor="middle">${(it.name || q.s || q.l).slice(0, Math.max(4, Math.floor((w * GS) / 6.5)))}${q.qty && num(it.qty) > 1 ? ' ×' + it.qty : ''}</text>
      ${codes && html`<g><rect x="2" y="2" width=${Math.max(26, codes.join(' ').length * 8 + 8)} height="18" rx="9" class="gp-code" /><text x="7" y="15" class="gp-ct">${codes.join(' ')}</text></g>`}
    </g>`; })}
    <text x="4" y=${H * GS - 6} class="gp-dim">${fmtNum(W, 1)} × ${fmtNum(H, 1)} m</text>
  </svg>`;
}
const dims = (it) => { const q = EQUIP[it.type] || EQUIP.area; const w = num(it.w) || q.w, h = num(it.h) || q.h; return it.rot ? [h, w] : [w, h]; };
const GymMap = ({ gym, assign }) => html`<${GymPlan} gym=${gym} assign=${assign} />`;
function GymEditor({ id, onBack }) {
  const g = S.d.gyms[id];
  const [sel, setSel] = useState(null);
  const [items, setItems] = useState(() => clone((g && g.items) || []));
  useEffect(() => { if (g && !g._dragging) setItems(clone(g.items || [])); }, [g && stableStr(g.items)]);
  if (!g) return null;
  const P = (k) => (v) => patch('gyms', id, { [k]: v });
  const save = (n) => { setItems(n); put('gyms', id, { ...S.d.gyms[id], items: n }); };
  const add = (type) => { const q = EQUIP[type]; const n = items.length; const it = { id: uid().slice(0, 8), type, name: '', qty: q.qty ? 1 : null, x: clamp((n % 6) * 1.5 + 0.5, 0, Math.max(0, (num(g.w) || 20) - q.w)), y: clamp(Math.floor(n / 6) * 1.6 + 0.5, 0, Math.max(0, (num(g.h) || 12) - q.h)), rot: 0 }; save([...items, it]); setSel(it.id); };
  const onMove = (iid, x, y, commit) => { if (commit) { save(items); return; } setItems(items.map((it) => (it.id === iid ? { ...it, x, y } : it))); };
  const cur = items.find((x) => x.id === sel);
  const updCur = (f) => save(items.map((x) => (x.id === sel ? { ...x, ...f } : x)));
  const sup = gymSupply({ items });
  const used = sessionsList().filter((s) => s.gymId === id).length;
  return html`<div class="stack">
    <div class="crumbs"><button type="button" class="link" onClick=${onBack}><${Icon} n="chevL" size=${14} /> Gymy</button></div>
    <${Card}>
      <${TF} cls="sess-title" value=${g.name} placeholder="Název gymu (např. KingKong)" onCommit=${P('name')} />
      <div class="form-grid">
        <${Field} label="Šířka prostoru · m"><${TF} value=${g.w} inputMode="decimal" onCommit=${(v) => P('w')(clamp(num(v) || 20, 4, 80))} /><//>
        <${Field} label="Délka prostoru · m"><${TF} value=${g.h} inputMode="decimal" onCommit=${(v) => P('h')(clamp(num(v) || 12, 3, 80))} /><//>
        <${Field} label="Adresa / poznámka"><${TF} value=${g.notes} placeholder="Kde to je, otevírací doba…" onCommit=${P('notes')} /><//>
      </div>
    <//>
    <${Card} title="Prostor a vybavení" eyebrow="Klepni na vybavení dole a přetáhni ho na místo · mřížka = 1 m">
      <div class="gplan-w"><${GymPlan} gym=${{ ...g, items }} sel=${sel} onSel=${setSel} onMove=${onMove} interactive /></div>
      ${cur ? html`<div class="gprops">
        <${Field} label="Vybavení"><${Sel} value=${cur.type} onChange=${(v) => updCur({ type: v, w: null, h: null })} options=${Object.entries(EQUIP).map(([k, q]) => [k, q.l])} /><//>
        <${Field} label="Vlastní název"><input class="inp" value=${cur.name || ''} placeholder=${(EQUIP[cur.type] || {}).l} onChange=${(ev) => updCur({ name: ev.target.value.slice(0, 30) })} /><//>
        ${(EQUIP[cur.type] || {}).qty && html`<${Field} label="Počet (souprav / kusů)"><input class="inp inp-xs" inputMode="numeric" value=${cur.qty ?? 1} onChange=${(ev) => updCur({ qty: clamp(num(ev.target.value) || 1, 1, 99) })} /><//>`}
        <${Field} label="Rozměr · m"><div class="row gap-xs"><input class="inp inp-xs" inputMode="decimal" value=${num(cur.w) || EQUIP[cur.type].w} aria-label="Šířka" onChange=${(ev) => updCur({ w: clamp(num(ev.target.value) || 1, 0.2, 40) })} /><span class="muted">×</span><input class="inp inp-xs" inputMode="decimal" value=${num(cur.h) || EQUIP[cur.type].h} aria-label="Délka" onChange=${(ev) => updCur({ h: clamp(num(ev.target.value) || 1, 0.2, 40) })} /></div><//>
        <div class="row gap-s wrap"><${Btn} small icon="copy" onClick=${() => { const c = { ...cur, id: uid().slice(0, 8), x: clamp(cur.x + 0.5, 0, (num(g.w) || 20) - 0.5), y: clamp(cur.y + 0.5, 0, (num(g.h) || 12) - 0.5) }; save([...items, c]); setSel(c.id); }}>Duplikovat<//><${Btn} small onClick=${() => updCur({ rot: cur.rot ? 0 : 1 })}>Otočit o 90°<//><${Btn} small kind="danger" icon="trash" onClick=${() => { save(items.filter((x) => x.id !== sel)); setSel(null); }}>Odebrat<//></div>
      </div>` : html`<p class="muted small">Vybavení jde přejmenovat, změnit počet, rozměr nebo otočit.</p>`}
      <div class="chips gpal">${Object.entries(EQUIP).map(([k, q]) => html`<button type="button" class="chip chip-s" onClick=${() => add(k)}><i class="gp-dot" style=${'background:' + q.c}></i>${q.l}${sup[k] ? html`<span class="chip-n">${sup[k]}</span>` : ''}</button>`)}</div>
    <//>
    <div class="row between wrap gap-s"><span class="muted small">${used ? `Používá ${used} tréninků. ` : ''}Při plánování gym tréninku vyber tento gym — v každém bloku se zkontroluje, jestli vybavení stačí.</span><${ConfirmBtn} small confirm="Smazat gym?" onConfirm=${() => { del('gyms', id); onBack(); }}>Smazat gym<//></div>
  </div>`;
}
function GymsView() {
  const [open, setOpen] = useState(null);
  const list = Object.entries(S.d.gyms).map(([id, g]) => ({ ...g, id })).sort((a, b) => czSort(a.name || '', b.name || ''));
  if (open && S.d.gyms[open]) return html`<${GymEditor} id=${open} onBack=${() => setOpen(null)} key=${open} />`;
  const create = () => { const id = uid(); put('gyms', id, { name: '', w: 20, h: 12, notes: '', items: [], createdBy: S.me.id, createdAt: Date.now() }); setOpen(id); };
  return html`<div class="stack">
    <div class="row between wrap gap-s"><p class="muted small" style="max-width:62ch">Gym = prostor a vybavení. Aplikace pak hlídá, aby blok nepotřeboval víc vybavení, než je.</p><${Btn} kind="primary" icon="plus" onClick=${create}>Nový gym<//></div>
    <div class="ccgrid">${list.map((g) => { const sup = gymSupply(g); return html`<button type="button" class="ccx" onClick=${() => setOpen(g.id)}>
      <div class="ccx-h"><${Icon} n="dumbbell" /><div class="grow"><b>${g.name || 'Bez názvu'}</b><span class="muted small">${fmtNum(num(g.w) || 20, 0)} × ${fmtNum(num(g.h) || 12, 0)} m · ${(g.items || []).length} kusů vybavení</span></div></div>
      <div class="gmini"><${GymPlan} gym=${g} /></div>
      <div class="dtags">${Object.entries(sup).slice(0, 8).map(([k, n]) => html`<span class="dtag">${(EQUIP[k] || {}).l} ${n > 1 ? '×' + n : ''}</span>`)}</div>
    </button>`; })}</div>
    ${!list.length && html`<${Empty} icon="dumbbell" title="Zatím žádný gym">Založ např. KingKong a Lidickou, doplň vybavení a rozmísti ho v prostoru.<//>`}
  </div>`;
}

/* ---------- varianty cviků (každá se eviduje samostatně) ---------- */
const VARIANT_MODS = [
  ['bands', 's gumami', null, 'bands'], ['chains', 's řetězy', null, 'chains'],
  ['closegrip', 'úzký úchop'], ['widegrip', 'široký úchop'], ['narrow', 'úzký postoj'], ['wide', 'široký postoj'], ['sumo', 'sumo'],
  ['box', 'na box', 'cm', 'plyobox'], ['deficit', 'deficit', 'cm'], ['lockout', 'dotahy (lockout)', 'cm'], ['board', 'board', 'desky'],
  ['pause', 's pauzou', 's'], ['tempo', 'tempo', 'txt'], ['floor', 'z podlahy'], ['incline', 'šikmo nahoru'], ['decline', 'šikmo dolů'],
  ['ssb', 'safety bar', null, 'ssb'], ['single', 'jednonož / jednoruč'], ['iso', 'izometricky'], ['ecc', 'excentricky'],
];
const UNIT_TXT = { cm: ' cm', s: ' s', desky: ' desky', txt: '' };
function variantLabel(mods) {
  return VARIANT_MODS.filter(([id]) => mods[id] != null && mods[id] !== false).map(([id, l, u]) => (u && mods[id] !== true && String(mods[id]).trim() ? `${l} ${String(mods[id]).trim()}${UNIT_TXT[u]}` : l)).join(', ');
}
const rootOf = (g) => (g && g.parent && S.d.gymex[g.parent] ? { ...S.d.gymex[g.parent], id: g.parent } : g);
function ensureVariant(root, mods) {
  const label = variantLabel(mods); if (!label) return null;
  const name = `${root.name} · ${label}`;
  const ex = libEx(name); if (ex) return ex;
  const id = uid();
  const extra = VARIANT_MODS.filter(([k, , , eq]) => eq && mods[k] != null && mods[k] !== false).map(([, , , eq]) => eq);
  const data = { name, parent: root.id || null, vmods: mods, category: root.category || '', notes: root.notes || '', videoUrl: root.videoUrl || '', tempo: mods.tempo || root.tempo || '', body: root.body || '', method: root.method || '', track: root.track || null, equip: [...new Set([...(Array.isArray(root.equip) ? root.equip : guessEquip(root.name)), ...extra])], defaultSets: clone(root.defaultSets || []), createdBy: S.me.id, createdAt: Date.now() };
  put('gymex', id, data);
  return { ...data, id };
}
function VariantPicker({ name, onPick, onClose }) {
  let base = libEx(name);
  const root0 = base ? rootOf(base) : { name: (name || '').split(' · ')[0], id: null };
  const [mods, setMods] = useState(() => clone((base && base.parent && base.vmods) || {}));
  const kids = Object.entries(S.d.gymex).filter(([, g]) => g && root0.id && g.parent === root0.id).map(([id, g]) => ({ ...g, id })).sort((a, b) => czSort(a.name, b.name));
  const tog = (k, u) => { const n = { ...mods }; if (n[k] != null) delete n[k]; else n[k] = u ? '' : true; setMods(n); };
  const label = variantLabel(mods);
  const pick = () => {
    let root = root0;
    if (!root.id) { const id = uid(); const d = { name: root.name, category: '', notes: '', videoUrl: '', defaultSets: [], equip: guessEquip(root.name), createdBy: S.me.id, createdAt: Date.now() }; put('gymex', id, d); root = { ...d, id }; }
    const v = ensureVariant(root, mods); if (!v) return;
    onPick(v.name, v); toast('Varianta: ' + v.name);
  };
  return html`<${Modal} title=${'Varianta · ' + root0.name} onClose=${onClose} footer=${html`<span class="muted small grow">${label ? root0.name + ' · ' + label : 'Vyber úpravu'}</span><${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" disabled=${!label} onClick=${pick}>Použít variantu<//>`}>
    <p class="muted small">Varianta = samostatný cvik s vlastním maximem a rekordy. <${Info} k="variant" /></p>
    <div class="chips">${VARIANT_MODS.map(([k, l, u]) => html`<button type="button" class=${cls('chip', mods[k] != null && 'on')} onClick=${() => tog(k, u)}>${l}</button>`)}</div>
    ${VARIANT_MODS.filter(([k, , u]) => u && mods[k] != null).map(([k, l, u]) => html`<${Field} label=${l + (u === 'txt' ? '' : ' (' + u + ')')}><input class="inp inp-xs" value=${mods[k] === true ? '' : mods[k]} placeholder=${u === 'cm' ? '5' : u === 's' ? '2' : u === 'desky' ? '2' : '31X1'} onInput=${(ev) => setMods({ ...mods, [k]: ev.target.value.slice(0, 12) })} /><//>`)}
    ${kids.length > 0 && html`<div class="stack-s"><div class="field-l">Existující varianty</div><div class="list">${kids.map((g) => html`<button type="button" class="list-i list-row" onClick=${() => { onPick(g.name, g); }}><b class="grow">${g.name}</b><${Icon} n="chevR" /></button>`)}</div></div>`}
  <//>`;
}

/* ---------- rozšíření klubového zásobníku ---------- */
EXERCISE_SEED.push(
  // Westside · Max Effort varianty
  EX('Pin Press', 'Westside · Max Effort', [{ reps: '3' }, { reps: '2' }, { reps: '1' }], 'Bench z pinů v kleci (dotahy). Výška pinů určuje fázi, kterou posiluješ.', { method: 'me' }),
  EX('Pin Squat', 'Westside · Max Effort', [{ reps: '3' }, { reps: '2' }, { reps: '1' }], 'Dřep z pinů, start ze zastavené pozice.', { method: 'me' }),
  EX('Anderson Squat', 'Westside · Max Effort', S3('3'), 'Dřep startující zespodu z pinů — síla ze startu.', { method: 'me' }),
  EX('Zercher Squat', 'Westside · Max Effort', S3('5'), 'Osa v loktech. Trup, horní záda, kyčle.', { method: 'he' }),
  EX('Safety Bar Good Morning', 'Westside · Max Effort', S3('5'), 'Zadní řetězec, neutrální páteř.', { method: 'he' }),
  EX('Block Pull', 'Westside · Max Effort', S3('3'), 'Mrtvý tah z bloků (dotahy).', { method: 'me' }),
  EX('Sumo Deadlift', 'Westside · Max Effort', S4('3', { pct: '80' }), '', { method: 'he' }),
  EX('Overhead Press', 'Westside · Max Effort', S4('5', { pct: '75' }), 'Tlak nad hlavu ve stoje, zpevněný trup.', { method: 'he' }),
  EX('Push Press', 'Westside · Max Effort', S4('3'), 'Tlak s podřepem — přenos síly z nohou.', { method: 'he' }),
  EX('Z Press', 'Westside · Max Effort', S3('6'), 'Tlak nad hlavu vsedě na zemi — stabilita trupu.', { method: 'rm' }),
  // Westside · Dynamic Effort
  EX('DE Box Squat (s řetězy)', 'Westside · Dynamic Effort', Array.from({ length: 8 }, () => ({ reps: '2', pct: '50' })), 'Řetězy ~25 % zátěže, maximální rychlost, pauza 45–60 s.', { method: 'de', accom: 'chain' }),
  EX('DE Bench Press (s řetězy)', 'Westside · Dynamic Effort', Array.from({ length: 9 }, () => ({ reps: '3', pct: '50' })), '3 šířky úchopu po 3 sériích.', { method: 'de', accom: 'chain' }),
  EX('Speed Sumo Pulls', 'Westside · Dynamic Effort', Array.from({ length: 6 }, () => ({ reps: '1', pct: '60' })), '', { method: 'de' }),
  EX('Jump Squat s osou', 'Westside · Dynamic Effort', S4('3', { pct: '20' }), 'Výskok s lehkou osou, měkký doskok.', { method: 'de' }),
  // Westside · doplňky
  EX('Tate Press', 'Westside · doplňky', S3('12'), 'Triceps s jednoručkami, lokty ven.', { method: 'rm' }),
  EX('Rolling DB Extension', 'Westside · doplňky', S3('12'), 'Triceps, lockout benche.', { method: 'rm' }),
  EX('Band Pushdown', 'Westside · doplňky', S3('25'), 'Triceps s gumou, GPP objem.', { method: 'gpp', equip: ['bands'] }),
  EX('Chest Supported Row', 'Westside · doplňky', S3('10'), 'Přítah s oporou hrudníku — horní záda bez zatížení beder.', { method: 'rm', equip: ['adjbench', 'dumbbells'] }),
  EX('Kroc Row', 'Westside · doplňky', S3('15'), 'Jednoruč těžký přítah na vysoký počet.', { method: 'rm' }),
  EX('Pendlay Row', 'Westside · doplňky', S4('6'), 'Přítah ze země, záda rovnoběžně.', { method: 'he' }),
  EX('Y-T-W raises', 'Westside · doplňky', S3('8'), 'Lopatky a rotátory, lehké jednoručky.', { method: 'rm', equip: ['adjbench', 'dumbbells'] }),
  EX('Band External Rotation', 'Westside · doplňky', S3('15'), 'Zevní rotace ramene s gumou.', { method: 'rm', equip: ['bands'] }),
  EX('Sled Push', 'Westside · doplňky', S4('20 m'), 'GPP, bez excentriky — vhodné i den po zápase.', { method: 'gpp' }),
  EX('Plate Pinch', 'Westside · doplňky', S3('30 s'), 'Úchop prsty.', { method: 'gpp', equip: [] }),
  // Olympijské a výbušné
  EX('Hang Power Clean', 'Výbušnost · olympijské', S4('3', { pct: '65' }), 'Z visu nad koleny, rychlý záškub kyčlí.', { method: 'de' }),
  EX('Power Clean', 'Výbušnost · olympijské', S4('2', { pct: '70' }), '', { method: 'de' }),
  EX('Clean Pull', 'Výbušnost · olympijské', S3('3', { pct: '80' }), 'Tah s výponem a pokrčením ramen.', { method: 'he' }),
  EX('Dumbbell Snatch', 'Výbušnost · olympijské', S3('4/ruka'), 'Jednoruč trh — koordinace a výbušnost.', { method: 'de' }),
  EX('Kettlebell Swing těžký', 'Výbušnost · olympijské', S4('10'), 'Výbušný záškub kyčlí.', { method: 'de' }),
  EX('Med Ball Scoop Toss', 'Výbušnost · olympijské', S3('5'), 'Hod medicinbalem vzad přes hlavu z podřepu.', { method: 'de' }),
  EX('Med Ball Chest Pass', 'Výbušnost · olympijské', S3('6'), 'Výbušný hod od hrudníku o zeď.', { method: 'de' }),
  // Jednostranné
  EX('Split Squat', 'Jednostranné', S3('8/noha'), '', { method: 'rm' }),
  EX('Single-leg RDL', 'Jednostranné', S3('8/noha'), 'Rovnováha a zadní řetězec.', { method: 'rm' }),
  EX('Lateral Lunge', 'Jednostranné', S3('6/strana'), 'Výpad stranou — třísla a změna směru.', { method: 'rm' }),
  EX('Cossack Squat', 'Jednostranné', S3('6/strana'), 'Mobilita třísel v hlubokém dřepu stranou.', { method: 'rm' }),
  EX('Step-down', 'Jednostranné', S3('8/noha'), 'Pomalý sestup z bedny, koleno nad špičkou.', { method: 'rm', equip: ['plyobox'] }),
  EX('Single-leg Hip Thrust', 'Jednostranné', S3('10/noha'), '', { method: 'rm', equip: ['bench'] }),
  EX('Single-arm DB Press', 'Jednostranné', S3('8/ruka'), 'Antirotace trupu.', { method: 'rm' }),
  EX('Skater Squat', 'Jednostranné', S3('6/noha'), 'Dřep na jedné noze, zadní koleno k zemi.', { method: 'rm', equip: [] }),
  // Florbal · prevence
  EX('Adductor Squeeze izometrie', 'Florbal · prevence', S3('20 s'), 'Stisk míče mezi koleny — třísla.', { method: 'pimas', equip: ['medball'] }),
  EX('Hip Airplane', 'Florbal · prevence', S3('5/noha'), 'Rotace pánve na jedné noze.', { method: 'rm', equip: [] }),
  EX('Side Plank s přítahem kolena', 'Florbal · prevence', S3('20 s/strana'), '', { method: 'pimas' }),
  EX('Ankle hops', 'Florbal · prevence', S3('20'), 'Krátký kontakt, tuhý kotník.', { method: 'gpp', equip: [] }),
  EX('Rotační hod medicinbalem (střela)', 'Florbal · prevence', S3('6/strana'), 'Přenos síly z kyčlí do trupu jako při střele.', { method: 'de' }),
  EX('Reverse Nordic', 'Florbal · prevence', S3('6'), 'Přední stehno excentricky.', { method: 'rm', equip: ['mats'] }),
  EX('Hamstring Slider Curl', 'Florbal · prevence', S3('8'), '', { method: 'rm', equip: ['mats'] }),
  EX('Tibialis + Calf komplex', 'Florbal · prevence', S3('15'), 'Lýtko + přední holeň, prevence holení.', { method: 'gpp', equip: [] }),
  // Kondice a rychlost
  EX('Tempo běhy 100 m', 'Kondice a rychlost', [{ reps: '10' }], '70 % rychlosti, chůze zpět.', { method: 'gpp', track: ['reps', 'sec'] }),
  EX('30-15 IFT', 'Kondice a rychlost', [{ seconds: '30' }], 'Intermitentní test/trénink: 30 s běh, 15 s chůze.', { track: ['sec', 'reps'] }),
  EX('Opakované sprinty 6 × 30 m', 'Kondice a rychlost', [{ reps: '6' }], 'Pauza 20–30 s, maximální úsilí.', { track: ['reps', 'sec'] }),
  EX('Airbike intervaly 20/40', 'Kondice a rychlost', Array.from({ length: 8 }, () => ({ seconds: '20' })), '20 s naplno, 40 s volně.', { track: ['sec', 'rpe'] }),
  EX('Veslo 500 m', 'Kondice a rychlost', S3('1'), 'Zapiš čas.', { track: ['sec', 'rpe'] }),
  EX('Sprint s gumou', 'Kondice a rychlost', S4('15 m'), 'Odporový sprint, akcelerace.', { track: ['reps'], equip: ['bands', 'area'] }),
  EX('A-skip', 'Kondice a rychlost', S3('20 m'), 'Technika běhu.', { track: ['reps'] }),
  EX('Wall drill', 'Kondice a rychlost', S3('10 s'), 'Akcelerační postoj u zdi.', { track: ['sec'] }),
  // FRS doplnění
  EX('90/90 hip switches', 'FRS · aktivní rozsah', S3('8'), 'Přepínání kolen v sedu 90/90 bez rukou.', { kind: 'liftoff', joint: 'hip' }),
  EX('Pancake (Kinstretch)', 'FRS · aktivní rozsah', S3('60 s'), 'Sed roznožmo, aktivní předklon.', { kind: 'liftoff', joint: 'hip', track: ['sec', 'pct'] }),
  EX('Ramenní kapsle – sleeper PAILs/RAILs', 'FRS · PAILs/RAILs', [{ label: 'Pasivně', seconds: '120' }, { label: 'PAILs', pct: '50', seconds: '10' }, { label: 'RAILs', pct: '50', seconds: '10' }], 'Vnitřní rotace ramene vleže na boku.', { kind: 'pails', joint: 'shoulder', method: 'pails' }),
);

/* zásobník: řádek s variantami pod rodičem */
function libSorted(list) {
  const byId = Object.fromEntries(list.map((g) => [g.id, g]));
  const rootName = (g) => (g.parent && byId[g.parent] ? byId[g.parent].name : g.name) || '';
  return list.slice().sort((a, b) => czSort(rootName(a), rootName(b)) || (a.parent ? 1 : 0) - (b.parent ? 1 : 0) || czSort(a.name || '', b.name || ''));
}
