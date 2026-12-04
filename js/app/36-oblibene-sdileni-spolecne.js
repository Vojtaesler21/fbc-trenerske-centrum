"use strict";
/* ============================================================
   36 · OBLÍBENÉ TRÉNINKY, SDÍLENÍ KAMARÁDŮM, SPOLEČNÝ TRÉNINK (2+ lidí)
   Data (Supabase, tabulka docs):
     data/users/<uid>/fav_<id>  – moje oblíbené (soukromé)
     share/<KÓD>                – sdílený trénink (přečte každý schválený)
     grp_<KÓD>/_plan            – plán společného tréninku
     grp_<KÓD>/<uid>            – průběh každého účastníka (každý zapisuje jen svůj)
   Každý zapisuje své váhy do svého tréninku jako dosud; skupina jen sdílí plán
   a ukazuje, jak jsou na tom ostatní.
   ============================================================ */
const SOC_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const socCode = (n = 6) => Array.from({ length: n }, () => SOC_ABC[Math.floor(Math.random() * SOC_ABC.length)]).join('');
const normCodeIn = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const socialOk = () => !!(DB && S.me.id && S.mode !== 'local');
const myDisplayName = () => (S.mode === 'portal' ? (myPx() && myPx().name) || S.me.name : staffName(S.me.id)) || S.me.name || 'Já';

/* co se u cviku zapisuje – jen známá pole (sdílený plán může mít „eff“, „m“… z jiné obrazovky) */
function cleanTrack(e) {
  const t = e && Array.isArray(e.track) ? e.track.filter((k) => TRACK[k]) : [];
  if (t.length) return t;
  if (e && Array.isArray(e.fields) && e.fields.length) { const f = trackForFbc(new Set(e.fields), e.effort); if (f.length) return f; }
  return ['kg', 'reps'];
}
/* plán = název + cviky s plánovanými sériemi (bez zapsaných hodnot) */
function planFromW(w) {
  return { title: String(w.title || 'Trénink').slice(0, 80), exs: (w.exs || []).filter((e) => e.name && e.name.trim()).slice(0, 25).map((e) => ({ name: e.name.trim().slice(0, 60), track: cleanTrack(e), plan: e.plan || '', sets: (e.sets || []).slice(0, 12).map((x) => ({ kg: x.kg || '', reps: x.reps || '', sec: x.sec || '' })) })) };
}
function planToW(plan) {
  return { date: today(), title: plan.title || 'Trénink', exs: (plan.exs || []).filter((e) => e && typeof e.name === 'string').map((e) => ({ name: e.name, track: cleanTrack(e), plan: e.plan || '', sets: (e.sets && e.sets.length ? e.sets : [{}]).map((x) => ({ kg: x.kg || '', reps: x.reps || '', sec: x.sec || '', done: false })) })) };
}
async function dbGet(path) { try { const s = await DB.doc(path).get(); return s.exists ? s.data() : null; } catch { return null; } }
async function dbSet(path, data) { await DB.doc(path).set(jsonClean(data)); }
async function shareText(title, code) {
  const url = location.origin + '/#kod-' + code;
  const text = `${title} – trénink z FBC Strakonice. Otevři aplikaci a zadej kód ${code}: ${url}`;
  try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(text); toast('Zkopírováno – pošli to kamarádovi'); } catch { toast('Kód: ' + code); }
}

/* ---------- oblíbené ---------- */
function useFavs() {
  const [favs, setFavs] = useState(null);
  const load = useCallback(async () => {
    if (!socialOk()) { setFavs([]); return; }
    try { const snap = await DB.collection(`data/users/${S.me.id}`).get(); setFavs(snap.docs.filter((d) => d.id.startsWith('fav_')).map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.at || 0) - (a.at || 0))); } catch { setFavs([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return [favs, load];
}

/* ---------- start: oblíbené + otevřít kód (sdílený nebo společný trénink) ---------- */
function SocialStart({ onOpen }) {
  const [favs, reload] = useFavs();
  const [code, setCode] = useState(() => { const m = /^#kod-([A-Z0-9]+)/i.exec(location.hash); return m ? m[1].toUpperCase() : ''; });
  const [busy, setBusy] = useState(false);
  if (!socialOk()) return null;
  const open = async () => {
    const c = normCodeIn(code); if (c.length < 4) return toast('Zadej kód od kamaráda', 'warn');
    setBusy(true);
    const grp = await dbGet(`grp_${c}/_plan`);
    if (grp) { setBusy(false); setCode(''); toast('Připojeno ke společnému tréninku'); return onOpen({ plan: grp, grp: c }); }
    const sh = await dbGet(`share/${c}`);
    setBusy(false);
    if (sh) { setCode(''); return onOpen({ plan: sh }); }
    toast('Kód nenalezen. Zkontroluj ho.', 'warn');
  };
  const remove = async (f) => { try { await DB.doc(`data/users/${S.me.id}/${f.id}`).delete(); toast('Odebráno z oblíbených'); reload(); } catch { toast('Nepodařilo se odebrat', 'bad'); } };
  return html`<div class="soc-start">
    <div class="soc-code"><${Icon} n="users" size=${18} /><input class="inp" value=${code} placeholder="Kód od kamaráda" aria-label="Kód tréninku" autocapitalize="characters" onInput=${(e) => setCode(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && open()} /><${Btn} kind="primary" disabled=${busy} onClick=${open}>${busy ? '…' : 'Otevřít'}<//></div>
    <${PlanFileOpen} onPlan=${(p) => onOpen({ plan: { title: p.title, exs: planExsFlat(p) } })} />
    ${favs && favs.length > 0 && html`<h2 class="pa-h">⭐ Oblíbené</h2><div class="soc-favs">${favs.map((f) => html`<div class="soc-fav"><button type="button" class="grow" onClick=${() => onOpen({ plan: f })}><b>${f.title}</b><span class="muted small">${plural((f.exs || []).length, 'cvik', 'cviky', 'cviků')}</span></button><button type="button" class="soc-x" aria-label="Odebrat z oblíbených" onClick=${() => remove(f)}><${Icon} n="x" size=${15} /></button></div>`)}</div>`}
  </div>`;
}

/* ---------- lišta v tréninku: oblíbit, sdílet, trénovat společně ---------- */
function SocialBar({ w, setW }) {
  const [busy, setBusy] = useState('');
  if (!socialOk()) return null;
  const plan = planFromW(w);
  const need = () => { if (!plan.exs.length) { toast('Nejdřív přidej cviky', 'warn'); return false; } return true; };
  const fav = async () => { if (!need()) return; setBusy('fav'); try { await dbSet(`data/users/${S.me.id}/fav_${uid().replace(/-/g, '').slice(0, 12)}`, { ...plan, at: Date.now() }); toast('⭐ Uloženo do oblíbených'); } catch { toast('Nepodařilo se uložit', 'bad'); } setBusy(''); };
  const share = async () => { if (!need()) return; setBusy('share'); const c = socCode(); try { await dbSet(`share/${c}`, { ...plan, by: myDisplayName(), at: Date.now() }); await shareText(plan.title, c); } catch { toast('Nepodařilo se sdílet', 'bad'); } setBusy(''); };
  const together = async () => {
    if (!need()) return; setBusy('grp'); const c = socCode();
    try { await dbSet(`grp_${c}/_plan`, { ...plan, by: myDisplayName(), byUid: S.me.id, at: Date.now() }); setW({ ...w, grp: c }); await shareText(plan.title + ' (společně)', c); } catch { toast('Nepodařilo se založit', 'bad'); }
    setBusy('');
  };
  return html`<div class="soc-bar">
    <button type="button" class="soc-b" disabled=${!!busy} onClick=${fav}><span>⭐</span>Oblíbit</button>
    <button type="button" class="soc-b" disabled=${!!busy} onClick=${share}><${Icon} n="upload" size=${16} />Sdílet kód</button>
    <button type="button" class="soc-b" disabled=${!!busy} onClick=${() => need() && sharePlanFile(plan)}><${Icon} n="download" size=${16} />Do souboru</button>
    ${!w.grp && html`<button type="button" class="soc-b soc-b-main" disabled=${!!busy} onClick=${together}><${Icon} n="users" size=${16} />Trénovat společně</button>`}
  </div>
  ${w.grp && html`<${GroupPanel} code=${w.grp} w=${w} />`}`;
}

/* ---------- společný trénink: kdo je jak daleko ---------- */
function GroupPanel({ code, w }) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    if (!socialOk()) return;
    const un = DB.collection(`grp_${code}`).onSnapshot((snap) => setRows(snap.docs.filter((d) => d.id !== '_plan').map((d) => ({ id: d.id, ...d.data() }))), () => {});
    return () => { try { un && un(); } catch {} };
  }, [code]);
  // můj průběh (jen moje série) – zapisuje se do vlastního dokumentu
  const mine = useMemo(() => {
    const exs = (w.exs || []).filter((e) => e.name && e.name.trim());
    const total = exs.reduce((a, e) => a + e.sets.length, 0), done = exs.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
    const ex = exs.map((e) => ({ name: e.name, sets: e.sets.filter((x) => x.done).map((x) => [x.kg && x.kg + ' kg', x.reps && '× ' + x.reps, x.sec && x.sec + ' s'].filter(Boolean).join(' ')).filter(Boolean) }));
    return { name: myDisplayName(), done, total, ex, at: Date.now() };
  }, [JSON.stringify(w.exs)]);
  useEffect(() => { const t = setTimeout(() => { dbSet(`grp_${code}/${S.me.id}`, mine).catch(() => {}); }, 600); return () => clearTimeout(t); }, [mine.done, JSON.stringify(mine.ex)]);
  const others = rows.filter((r) => r.id !== S.me.id);
  return html`<section class="grp">
    <header class="grp-h"><span class="grp-live"></span><b class="grow">Společný trénink</b><button type="button" class="grp-code" onClick=${() => shareText(w.title || 'Trénink', code)}>${code}<${Icon} n="copy" size=${13} /></button></header>
    <p class="muted small">Každý zapisuje jen svoje váhy. Kamarádi se připojí kódem v záložce Trénink.</p>
    <div class="grp-l">
      ${[{ ...mine, id: S.me.id, me: true }, ...others].map((r) => { const p = r.total ? Math.round((r.done / r.total) * 100) : 0; const last = (r.ex || []).filter((e) => e.sets && e.sets.length).slice(-1)[0];
        return html`<div class=${cls('grp-r', r.me && 'me')}><span class="av" style="--s:34px">${initials(r.name)}</span><div class="grow"><b>${r.me ? 'Ty' : r.name}</b><span class="muted small">${last ? `${last.name}: ${last.sets.slice(-1)[0]}` : 'zatím nic'}</span>
          <span class="meter meter-ok"><i style=${`width:${p}%`}></i></span></div><span class="grp-n tnum">${r.done || 0}/${r.total || 0}</span></div>`; })}
      ${!others.length && html`<p class="muted small">Čekám na kamarády… pošli jim kód <b>${code}</b>.</p>`}
    </div>
  </section>`;
}
