"use strict";
/* ============================================================
   44 · TRÉNINK VE DVOU (a víc) — pozvánka přímo v aplikaci, společné cviky,
   každý si zapisuje své váhy a opakování.
   Data (tabulka docs, stávající pravidla pro grp_*):
     grp_dir/<uid>            – kdo je v aplikaci (jméno), aby šel pozvat
     grp_in<uid>/<odesílatel>  – pozvánka pro uživatele <uid> (zapisuje odesílatel do svého dokumentu)
     grp_<KÓD>/_plan          – společný seznam cviků (kdokoli z dvojice může přidat cvik)
     grp_<KÓD>/<uid>          – průběh každého účastníka (jen jeho série)
   ============================================================ */
const PAIR_TTL = 12 * 3600 * 1000;
const pairOk = () => typeof socialOk === 'function' && socialOk();
const hhmm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const pairSetTxt = (x) => [x.wu ? 'W' : '', num(x.kg) ? fmtNum(num(x.kg), 1) + ' kg' : '', x.reps ? '× ' + x.reps : '', num(x.sec) ? x.sec + ' s' : '', num(x.ms) ? fmtNum(num(x.ms), 2) + ' m/s' : '', x.band ? 'guma ' + x.band : ''].filter(Boolean).join(' ') || '✓';
const pairPlanEx = (e) => ({ id: String(e.id), name: String(e.name || 'Cvik').slice(0, 80), fields: [...fieldsOf(e)], effort: e.effort || 'rpe', maxRef: e.maxRef || '', videoUrl: safeUrl(e.videoUrl) || '', notes: String(e.notes || '').slice(0, 300),
  sets: (e.sets || []).slice(0, 12).map((x) => ({ reps: String(x.reps || ''), pct: String(x.pct || ''), seconds: String(x.seconds || x.sec || '') })), by: myDisplayName() });

/* adresář: zapíšu se, aby mě kamarádi našli */
function pairRegister(force) {
  if (!pairOk()) return;
  if (!force && Date.now() - pref.get('pair-dir-at', 0) < 6 * 3600 * 1000) return;
  pref.set('pair-dir-at', Date.now());
  const px = typeof myPx === 'function' ? myPx() : null; const pl = px && px.pid ? S.d.players[px.pid] : null;
  dbSet(`grp_dir/${S.me.id}`, { name: myDisplayName(), role: S.mode === 'portal' ? 'hráč' : 'trenér', cat: (pl && pl.cat) || '', at: Date.now() }).catch(() => {});
}
async function pairStart(title, exs) {
  const code = socCode();
  await dbSet(`grp_${code}/_plan`, { title: String(title || 'Trénink ve dvou').slice(0, 80), exs: exs.map(pairPlanEx), by: myDisplayName(), byUid: S.me.id, pair: true, at: Date.now() });
  return code;
}
async function pairAddEx(code, e) {
  const p = await dbGet(`grp_${code}/_plan`); if (!p) return;
  if ((p.exs || []).some((x) => x.id === String(e.id))) return;
  await dbSet(`grp_${code}/_plan`, { ...p, exs: [...(p.exs || []), pairPlanEx(e)].slice(0, 40), at: Date.now() });
}
async function pairInvite(code, to, title) {
  await dbSet(`grp_in${to}/${S.me.id}`, { code, title: String(title || 'Trénink').slice(0, 80), from: myDisplayName(), at: Date.now() });
}
/* z plánu udělá trénink (bloky), který jde rovnou spustit */
function pairEvent(plan, code) {
  return { kind: 'gym', type: 'gym', date: today(), start: hhmm(), title: String(plan.title || 'Trénink ve dvou').slice(0, 80), grp: code, at: Date.now(),
    blocks: [{ title: 'Ve dvou', exercises: (plan.exs || []).map((e) => ({ ...e, sets: (e.sets && e.sets.length ? e.sets : [{}]).map((x) => ({ reps: x.reps || '', pct: x.pct || '', seconds: x.seconds || '' })) })) }] };
}

/* ---------- pozvánky (nahoře v „Můj trénink“) ---------- */
function PairInvites({ onJoin }) {
  const [rows, setRows] = useState([]);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(() => pref.get('pair-hidden', []));
  useEffect(() => {
    if (!pairOk()) return;
    pairRegister();
    const un = DB.collection(`grp_in${S.me.id}`).onSnapshot((snap) => setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
    return () => { try { un && un(); } catch {} };
  }, []);
  if (!pairOk()) return null;
  const join = async (c) => {
    c = normCodeIn(c); if (c.length < 4) return toast('Zadej kód od kamaráda', 'warn');
    setBusy(true); const plan = await dbGet(`grp_${c}/_plan`); setBusy(false);
    if (!plan) return toast('Trénink s tímto kódem nenalezen', 'warn');
    hide(c); setCode(''); toast('Jsi ve dvojici — trénujte! 💪', 'ok'); onJoin(pairEvent(plan, c));
  };
  const hide = (c) => { const n = [...new Set([...hidden, c])].slice(-30); setHidden(n); pref.set('pair-hidden', n); };
  const live = rows.filter((r) => r.code && Date.now() - (r.at || 0) < PAIR_TTL && !hidden.includes(r.code)).sort((a, b) => (b.at || 0) - (a.at || 0));
  return html`<section class="pair-inv">
    ${live.map((r) => html`<div class="pair-card" key=${r.id}>
      <span class="av" style="--s:38px">${initials(r.from || '?')}</span>
      <div class="grow"><b>${r.from || 'Kamarád'} tě zve na trénink ve dvou</b><span class="muted small">${r.title}${r.at ? ' · ' + fmtTs(r.at) : ''}</span></div>
      <div class="row gap-xs"><${Btn} small kind="primary" disabled=${busy} onClick=${() => join(r.code)}>Přidat se<//><${Btn} small kind="ghost" onClick=${() => hide(r.code)}>Ne<//></div>
    </div>`)}
    <details class="pair-code"><summary><${Icon} n="users" size=${15} /> Mám kód od kamaráda</summary>
      <div class="soc-code"><input class="inp" value=${code} placeholder="Kód tréninku ve dvou" aria-label="Kód tréninku ve dvou" autocapitalize="characters" onInput=${(e) => setCode(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && join(code)} /><${Btn} kind="primary" disabled=${busy} onClick=${() => join(code)}>${busy ? '…' : 'Přidat se'}<//></div>
    </details>
  </section>`;
}

/* ---------- výběr kamaráda a odeslání pozvánky ---------- */
function PairInviteSheet({ code, title, onClose }) {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [sent, setSent] = useState({});
  const [cat, setCat] = useState('');
  useEffect(() => { pairRegister(true); const sb = window.fbcSupabase; (sb ? sb.rpc('grp_people').then(({ data, error }) => { if (error || !Array.isArray(data)) throw error; setList(data.filter((x) => x.id !== S.me.id)); }) : Promise.reject()).catch(() => DB.collection('grp_dir').get().then((snap) => setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.id !== S.me.id && x.name))).catch(() => setList([]))); }, []);
  const nq = normTxt(q);
  const cats = categories().filter((c) => (list || []).some((x) => x.cat === c.id));
  const hits = (list || []).filter((x) => (!cat || x.cat === cat) && (!nq || normTxt(x.name).includes(nq))).sort((a, b) => (b.at || 0) - (a.at || 0));
  const sendAll = async () => { const to = hits.filter((x) => !sent[x.id]); const ok = {}; for (const x of to) { try { await pairInvite(code, x.id, title); ok[x.id] = true; } catch {} } setSent({ ...sent, ...ok }); toast(`Pozváno: ${Object.keys(ok).length}`, 'ok'); };
  const send = async (x) => { try { await pairInvite(code, x.id, title); setSent({ ...sent, [x.id]: true }); toast('Pozvánka odeslána: ' + x.name, 'ok'); } catch { toast('Pozvánku se nepodařilo odeslat', 'bad'); } };
  return html`<${Modal} sheet title="Pozvat do tréninku ve dvou" onClose=${onClose}>
    <div class="stack">
      <p class="muted small">Kamarád dostane pozvánku. Stejné cviky, každý své váhy, nové cviky uvidíte oba.</p>
      <div class="inp-ic"><${Icon} n="search" size=${16} /><input class="inp" value=${q} placeholder="Hledat jméno" onInput=${(e) => setQ(e.target.value)} /></div>
      <div class="chips"><button type="button" aria-pressed=${!cat} class=${cls('chip', !cat && 'on')} onClick=${() => setCat('')}>Všichni</button>${cats.map((c) => html`<button type="button" aria-pressed=${cat === c.id} class=${cls('chip', cat === c.id && 'on')} onClick=${() => setCat(c.id)}>${c.short || c.name}</button>`)}</div>
      ${hits.some((x) => !sent[x.id]) && html`<${Btn} kind="primary" icon="users" onClick=${sendAll}>Pozvat všechny${cat ? ' · ' + catById(cat).short : ''} (${hits.filter((x) => !sent[x.id]).length})<//>`}
      <div class="pair-list">
        ${list == null ? html`<p class="muted small">Načítám…</p>` : hits.map((x) => html`<div class="pair-p" key=${x.id}><span class="av" style="--s:34px">${initials(x.name)}</span><div class="grow"><b>${x.name}</b><span class="muted small">${[x.role, x.cat && catById(x.cat) ? catById(x.cat).short : ''].filter(Boolean).join(' · ')}</span></div>
          <${Btn} small kind=${sent[x.id] ? 'ghost' : 'primary'} icon=${sent[x.id] ? 'check' : 'plus'} disabled=${sent[x.id]} onClick=${() => send(x)}>${sent[x.id] ? 'Pozván' : 'Pozvat'}<//></div>`)}
        ${list && !hits.length && html`<p class="muted small">${list.length ? 'Nikoho takového nevidím.' : 'Zatím tu nikdo není. Kamarád se objeví, až si v aplikaci otevře Můj trénink — nebo mu pošli kód.'}</p>`}
      </div>
      <div class="pair-codebox"><span class="muted small">Nebo mu pošli kód</span><button type="button" class="grp-code" onClick=${() => shareText((title || 'Trénink') + ' (ve dvou)', code)}>${code}<${Icon} n="copy" size=${13} /></button></div>
    </div>
  <//>`;
}

/* ---------- panel v běžícím tréninku: kamarád, synchronizace cviků, můj průběh ---------- */
function PairPanel({ code, title, exs, log, onPlan, onMates }) {
  const [rows, setRows] = useState([]);
  const [inv, setInv] = useState(false);
  const planCb = useRef(onPlan); planCb.current = onPlan;
  const matesCb = useRef(onMates); matesCb.current = onMates;
  useEffect(() => {
    if (!pairOk()) return;
    const u1 = DB.doc(`grp_${code}/_plan`).onSnapshot((snap) => { if (snap.exists) planCb.current && planCb.current(snap.data()); }, () => {});
    const u2 = DB.collection(`grp_${code}`).onSnapshot((snap) => { const r = snap.docs.filter((d) => d.id !== '_plan').map((d) => ({ id: d.id, ...d.data() })); setRows(r); matesCb.current && matesCb.current(r.filter((x) => x.id !== S.me.id)); }, () => {});
    return () => { try { u1 && u1(); u2 && u2(); } catch {} };
  }, [code]);
  /* můj průběh — jen moje série */
  const mine = useMemo(() => {
    const ex = {}, pl = {}; let done = 0, total = 0, cur = '';
    for (const e of exs) { const sets = log[e.id] || []; total += sets.length; pl[e.id] = sets.map((x) => (x.wu ? 'W ' : '') + (x.preps || '·')); const d = sets.filter((x) => x.done && !x.wu); done += d.length; if (sets.some((x) => x.done)) { ex[e.id] = sets.filter((x) => x.done).map(pairSetTxt); cur = e.name; } }
    return { name: myDisplayName(), done, total, ex, pl, cur };
  }, [JSON.stringify(log), exs.length]);
  useEffect(() => { if (!pairOk()) return; const t = setTimeout(() => { dbSet(`grp_${code}/${S.me.id}`, { ...mine, at: Date.now() }).catch(() => {}); }, 700); return () => clearTimeout(t); }, [JSON.stringify(mine)]);
  const others = rows.filter((r) => r.id !== S.me.id && Date.now() - (r.at || 0) < PAIR_TTL);
  return html`<section class="grp pair">
    <header class="grp-h"><span class="grp-live"></span><b class="grow">Trénink ve dvou</b><button type="button" class="grp-code" title="Sdílet kód" onClick=${() => shareText((title || 'Trénink') + ' (ve dvou)', code)}>${code}<${Icon} n="copy" size=${13} /></button></header>
    <div class="grp-l">
      ${[{ ...mine, id: S.me.id, me: true }, ...others].map((r) => { const p = r.total ? Math.round((r.done / r.total) * 100) : 0;
        return html`<div class=${cls('grp-r', r.me && 'me')}><span class="av" style="--s:34px">${initials(r.name)}</span><div class="grow"><b>${r.me ? 'Ty' : r.name}</b><span class="muted small">${r.cur ? r.cur : 'zatím nic'}</span><span class="meter meter-ok"><i style=${`width:${p}%`}></i></span></div><span class="grp-n tnum">${r.done || 0}/${r.total || 0}</span></div>`; })}
      ${!others.length && html`<p class="muted small">Čekám na kamaráda…</p>`}
    </div>
    <div class="row gap-s wrap"><${Btn} small kind="primary" icon="users" onClick=${() => setInv(true)}>Pozvat kamaráda<//><span class="muted small grow">Cvik přidaný kýmkoli uvidí oba. Váhy si každý píše své.</span></div>
    ${inv && html`<${PairInviteSheet} code=${code} title=${title} onClose=${() => setInv(false)} />`}
  </section>`;
}
/* série kamaráda u konkrétního cviku */
function PairMateSets({ mates, eid }) {
  const list = (mates || []).filter((m) => (m.ex && m.ex[eid] && m.ex[eid].length) || (m.pl && m.pl[eid]));
  if (!list.length) return null;
  return html`<div class="pair-mate">${list.map((m) => html`<span><b>${String(m.name || 'Kamarád').split(' ')[0]}</b> ${((m.ex || {})[eid] || []).join(' · ')}${m.pl && m.pl[eid] ? html` <i class="muted">plán: ${m.pl[eid].join(' · ')}</i>` : ''}</span>`)}</div>`;
}

/* zapsat do adresáře každého přihlášeného, ať jde pozvat kdokoliv z klubu */
(() => { let n = 0; const b = () => { if (S.mode === 'cloud' || S.mode === 'portal') pairRegister(); else if (++n < 40) setTimeout(b, 500); }; setTimeout(b, 2500); })();
