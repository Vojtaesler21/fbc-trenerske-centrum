"use strict";
/* ============================================================
   45 · REKORDY — Lower body a Upper body
   Pro každého: cvik, ve kterém zvedl nejvíc kg (spodní / horní část těla), nejtěžší zvednutá váha (absolutně) + přepočet na tělesnou
   hmotnost (kg / BW) a dvě pořadí – absolutní a na váhu.
   Zdroje: odcvičené série (výsledky), vlastní tréninky hráčů (px.in.f) a silové testy.
   Hráčům se tabulka zveřejní do pub/_rec (jen jméno, tým, váha) – vidí stejné pořadí.
   ============================================================ */
const REC_SKIP = /speed|rychlost|–|gum|řetěz|band|chain|jump|skok|hod|throw|med ?ball|medicinbal/i;
const REC_LIFTS = [
  { id: 'lower', name: 'Lower body', sub: 'všechny cviky na spodní část těla' },
  { id: 'upper', name: 'Upper body', sub: 'všechny cviky na horní část těla' },
];
/* do které kolonky cvik patří: lower / upper (trup, mobilita a rychlostní varianty se nepočítají) */
const recLiftOf = (name) => { const n = String(name || '').trim(); if (!n || REC_SKIP.test(n)) return null; let b = 'lower'; try { b = exBody({ name: n }); } catch {} return b === 'lower' || b === 'upper' ? b : null; };

/* nejlepší zvednutá váha v každém hlavním cviku pro jednoho člověka */
function recBests(pid) {
  const best = {};
  const add = (name, kg, reps, date) => {
    const id = recLiftOf(name); kg = num(kg); reps = num(reps) || 1;
    if (!id || !kg || kg <= 0 || kg > 500) return;
    const b = best[id];
    if (!b || kg > b.kg + 0.01 || (Math.abs(kg - b.kg) < 0.01 && reps > b.reps)) best[id] = { kg, reps, date: date || '', ex: String(name).trim() };
  };
  /* Dynamic Effort (rychlost) se do rekordů nepočítá */
  try { for (const e of liftEvents(pid)) if (e.m !== 'de') add(e.name, e.kg, e.reps, e.date); } catch {}
  for (const e of (S.d.tests[pid] && S.d.tests[pid].entries) || []) if (e && e.mode === 'strength') add(e.exercise, e.loadKg, e.reps || 1, e.date);
  // vlastní tréninky hráče z jeho aplikace (trenér je vidí přes px)
  if (S.mode !== 'portal') for (const x of Object.values(S.d.px || {})) {
    if (!x || !x.ok || x.pid !== pid) continue;
    for (const w of Object.values((x.in && x.in.f) || {})) {
      if (!w || !w.done || w.deleted) continue;
      for (const ex of w.exs || []) for (const st of ex.sets || []) if (st && st.done !== false) add(ex.name, st.kg, st.reps, w.date);
    }
  }
  return best;
}
/* tabulka: pro každý cvik seznam lidí s váhou, BW a oběma pořadími */
function recTables() {
  const people = Object.entries(S.d.players).map(([id, p]) => ({ ...p, id })).filter((p) => p && (p.self || p.active !== false) && !p.noBoard);
  const out = Object.fromEntries(REC_LIFTS.map((l) => [l.id, []]));
  for (const p of people) {
    const b = recBests(p.id); if (!Object.keys(b).length) continue;
    const bw = (typeof playerBW === 'function' && playerBW(p.id)) || null;
    for (const [lid, r] of Object.entries(b)) out[lid].push({ pid: p.id, n: shortPerson(p), cat: p.self ? '' : p.cat || '', coach: !!p.self, kg: r.kg, reps: r.reps, date: r.date, ex: r.ex, bw: bw ? round(bw, 1) : null });
  }
  return out;
}
/* doplní pořadí absolutně a na váhu */
function recRank(rows) {
  const list = rows.map((r) => ({ ...r, rel: r.bw ? r.kg / r.bw : null }));
  [...list].sort((a, b) => b.kg - a.kg || (b.rel || 0) - (a.rel || 0)).forEach((r, i, a) => { r.ra = i > 0 && Math.abs(a[i - 1].kg - r.kg) < 0.01 ? a[i - 1].ra : i + 1; });
  [...list].filter((r) => r.rel).sort((a, b) => b.rel - a.rel).forEach((r, i, a) => { r.rr = i > 0 && Math.abs(a[i - 1].rel - r.rel) < 0.0005 ? a[i - 1].rr : i + 1; });
  return list;
}

/* zveřejnění pro hráče (pub/_rec) – jen když se něco změnilo */
let REC_TIMER = null;
function scheduleRecSync() { clearTimeout(REC_TIMER); REC_TIMER = setTimeout(syncRec, 5000); }
function syncRec() {
  if (S.mode !== 'cloud' || !S.loaded.results || !S.loaded.players || !S.loaded.pub) return;
  if (!myStaff() || myStaff().role === 'pending') return;
  const t = recTables();
  const lifts = Object.fromEntries(Object.entries(t).map(([k, rows]) => [k, rows.map((r) => [r.pid, r.coach ? r.n : pubName(S.d.players[r.pid] || { name: r.n }), r.cat, r.kg, r.reps, r.date, r.bw, r.coach ? 1 : 0, r.ex || ''])]));
  const prev = S.d.pub._rec;
  if (prev && stableStr(prev.lifts) === stableStr(lifts)) return;
  put('pub', '_rec', { lifts, at: Date.now() });
}
function recFromPub() {
  const l = ((S.d.pub || {})._rec || {}).lifts || {};
  return Object.fromEntries(REC_LIFTS.map((x) => [x.id, (l[x.id] || []).map(([pid, n, cat, kg, reps, date, bw, coach, ex]) => ({ pid, n, cat, kg: num(kg), reps: num(reps), date, bw: num(bw), coach: !!coach, ex: ex || '' }))]));
}

/* ---------- zobrazení ---------- */
function LiftRecords({ portal, me, compact }) {
  const [lift, setLift] = useState(() => { const v = pref.get('rec-lift', 'lower'); return REC_LIFTS.some((x) => x.id === v) ? v : 'lower'; });
  const [sort, setSort] = useState(() => pref.get('rec-sort', 'abs'));
  const [cat, setCat] = useState('');
  const [lim, setLim] = useState(5);
  useEffect(() => setLim(5), [lift, sort, cat]);
  const data = useMemo(() => (portal ? recFromPub() : recTables()), [portal, S.d.results, S.d.tests, S.d.players, S.d.px, S.d.pub]);
  const setL = (v) => { setLift(v); pref.set('rec-lift', v); };
  const setS = (v) => { setSort(v); pref.set('rec-sort', v); };
  const cats = [...new Set((data[lift] || []).map((r) => r.cat).filter(Boolean))];
  const rows = recRank((data[lift] || []).filter((r) => !cat || r.cat === cat || (cat === '_c' && r.coach)));
  const all = sort === 'rel' ? rows.filter((r) => r.rel).sort((a, b) => a.rr - b.rr) : rows.sort((a, b) => a.ra - b.ra);
  const shown = all.slice(0, lim);
  const rest = all.length - shown.length;
  const noBw = sort === 'rel' ? rows.filter((r) => !r.rel).length : 0;
  const L = REC_LIFTS.find((x) => x.id === lift) || REC_LIFTS[0];
  const medal = (i) => (i <= 3 ? ['', '🥇', '🥈', '🥉'][i] : String(i));
  return html`<${Card} title="Rekordy · Lower a Upper body" eyebrow="Absolutně i na tělesnou váhu">
    <div class="rec-lifts">${REC_LIFTS.map((x) => html`<button type="button" class=${cls('chip', lift === x.id && 'on')} onClick=${() => setL(x.id)}>${x.name}${(data[x.id] || []).length ? html`<span class="chip-n">${data[x.id].length}</span>` : ''}</button>`)}</div>
    <div class="row gap-s wrap rec-tools">
      <${Seg} value=${sort} onChange=${setS} options=${[['abs', 'Pořadí: kg'], ['rel', 'Pořadí: na váhu']]} />
      ${!compact && cats.length > 1 && html`<select class="inp sel rec-cat" value=${cat} aria-label="Tým" onChange=${(e) => setCat(e.target.value)}><option value="">Všechny týmy</option>${cats.map((c) => html`<option value=${c}>${catById(c).name || c}</option>`)}<option value="_c">Trenéři</option></select>`}
    </div>
    ${shown.length ? html`<ol class="rec-l" key=${lift + sort + cat}>${shown.map((r, j) => { const rank = sort === 'rel' ? r.rr : r.ra; const mine = me && r.pid === me;
      const top = sort === 'rel' ? Math.max(...shown.map((x) => x.rel || 0)) : Math.max(...shown.map((x) => x.kg)); const p = top ? Math.round(((sort === 'rel' ? r.rel || 0 : r.kg) / top) * 100) : 0;
      return html`<li class=${cls('rec-r', rank === 1 && 'first', mine && 'me')} style=${`--j:${Math.min(j, 12)}`}>
        <span class="rec-m">${medal(rank)}</span>
        <span class="rec-n"><b>${r.n}</b><em>${[r.coach ? (/trenér/.test(r.n) ? '' : 'trenér') : r.cat && catById(r.cat).name, r.date && fmtShort(r.date), r.ex || ''].filter(Boolean).join(' · ')}</em><span class="rec-bar"><i style=${`--p:${p}%;--j:${Math.min(j, 12)}`}></i></span></span>
        <span class="rec-v"><b class="tnum">${fmtNum(r.kg, 1)} kg</b><em>${r.reps > 1 ? '× ' + r.reps + ' · ' : ''}#${r.ra} abs.</em></span>
        <span class="rec-v rec-rel"><b class="tnum">${r.rel ? fmtNum(r.rel, 2) + '× BW' : '—'}</b><em>${r.rel ? '#' + r.rr + ' na váhu' : r.bw ? '' : 'chybí váha'}</em></span>
      </li>`; })}</ol>`
      : null}
    ${shown.length > 0 && (rest > 0 || lim > 5) && html`<div class="row gap-s rec-more">${rest > 0 && html`<${Btn} small kind="ghost" icon="down" onClick=${() => setLim(lim + 10)}>Zobrazit další (${rest})<//>`}${lim > 5 && html`<${Btn} small kind="ghost" icon="up" onClick=${() => setLim(5)}>Jen top 5<//>`}</div>`}
    ${!shown.length && html`<p class="muted small">${L.name}: zatím žádný zápis. Rekord se objeví, jakmile někdo odcvičí sérii s váhou.</p>`}
    ${noBw > 0 && html`<p class="muted small">${plural(noBw, 'člověk nemá', 'lidé nemají', 'lidí nemá')} zapsanou tělesnou váhu, proto nejsou v pořadí na váhu.${portal ? ' Váhu si zapíšeš v Profilu.' : ' Doplníš ji v kartě hráče (Údaje nebo Růst).'}</p>`}
    <p class="wb-f">${L.name}: u každého cvik, ve kterém zvedl nejvíc kg (${L.sub}). Na váhu = zvednutá váha ÷ tělesná hmotnost. Varianty s gumami, řetězy a rychlostní série se nepočítají.</p>
  <//>`;
}

/* Kondice → Rekordy a Přehled: tabulka nahoře */
function RecordsTab() {
  return html`<div class="stack"><${LiftRecords} /><${WeekBoard} b=${weekBoard()} /><${ClubPrs} /></div>`;
};

/* Přehled: všechny rekordy v hlavních cvicích + žebříček týdne — jen v silové přípravě (68), ve florbalu nic */
function DashRecords() {
  const [sport] = useSport();
  if (sport !== 'silovka') return null;
  return html`<${Card} title="Rekordy" eyebrow="Lower body · Upper body"><div class="dash-rec stack"><${LiftRecords} /><${WeekBoard} b=${weekBoard()} /><div class="row end"><${Btn} small icon="trophy" onClick=${() => go('kondice-rekordy')}>Všechny rekordy<//></div></div><//>`;
};
recTables = memo(recTables);
recBests = memoPid(recBests);
