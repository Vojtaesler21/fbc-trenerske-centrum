"use strict";
/* ============================================================
   13 · PŘEHLED + APLIKAČNÍ RÁM (navigace, router, onboarding)
   ============================================================ */
function go(route) { if (location.hash.slice(1) === route) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; } location.hash = route; window.scrollTo(0, 0); }

function Dashboard() {
  const t = today();
  const ps = playersInScope();
  const sess = sessionsList().filter((s) => inScope(s.cat));
  const todays = sess.filter((s) => s.date === t).sort(byKey('start'));
  const ws = weekStart(t);
  const week = sess.filter((s) => s.date >= ws && s.date <= addDays(ws, 6));
  const out = ps.filter((p) => availability(p.id) !== 'ok');
  const flags = ps.map((p) => { const w = wellnessFor(p.id, t); const sc = wellScore(w); const ls = loadSummary(p.id); const items = [];
    if (w && w.pain && w.pain.areas && w.pain.areas.length) items.push(['warn', 'Bolest: ' + w.pain.areas.join(', ')]);
    const rf = readinessFlag(p.id, t);
    if (rf.tone === 'bad') items.push(['bad', rf.z != null ? `Pod svým normálem (z ${zTxt(rf.z)})` : 'Nízká připravenost ' + fmtNum(sc, 1)]);
    if (acwrTone(ls.acwr) === 'bad') items.push(['bad', 'ACWR ' + fmtNum(ls.acwr, 2)]);
    if (deloadCheck(p.id)) items.push(['warn', 'Navrhuji lehčí týden']);
    return { p, items }; }).filter((x) => x.items.length);
  const missingRpe = sess.filter((s) => s.date && s.date <= t && s.date >= addDays(t, -3) && s.status !== 'draft' && ['florbal', 'gym', 'pohyb', 'kondice', 'zapas'].includes(s.type))
    .map((s) => ({ s, miss: sessionPlayers(s).filter((p) => (s.attendance ? ['present', 'late'].includes(s.attendance[p.id]) : true) && !(s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null)).length })).filter((x) => x.miss > 0);
  const pending = canManage() ? accessPendingCount() : 0;
  const empty = !Object.keys(S.d.players).length && !Object.keys(S.d.sessions).length;
  const wellDone = ps.filter((p) => wellnessFor(p.id, t)).length;
  const role = roles()[myRole()] || ROLES.pending;
  return html`<div class="page">
    <header class="hero">
      <${Logo} size=${96} cls="hero-logo" />
      <div class="hero-t">
        <div class="eyebrow eyebrow-inv">${fmtDate(t, { weekday: true })} · ${role.label}</div>
        <h1>${cfg().name || 'FBC Strakonice'}<span>Trenérské centrum</span></h1>
        <div class="row gap-s wrap"><${NewSessionMenu} kind="inv" /><${Btn} kind="inv-ghost" icon="cal" onClick=${() => go('kalendar')}>Kalendář<//></div>
      </div>
    </header>

    ${empty && html`<${Card} title="Začínáme" eyebrow="První kroky">
      <div class="start">
        ${canManage() && html`<button type="button" class="start-i" onClick=${() => go('nastaveni')}><b>1 · Přenést data ze staré aplikace</b><span>Hráči, tréninky, cvičení s diagramy, kondiční karty.</span></button>`}
        <button type="button" class="start-i" onClick=${() => go('soupiska')}><b>${canManage() ? '2' : '1'} · Doplnit soupisky</b><span>Hráči pro všechny kategorie.</span></button>
        <button type="button" class="start-i" onClick=${() => { pref.set('settab', 'lide'); go('nastaveni'); }}><b>${canManage() ? '3' : '2'} · Pozvat trenéry a hráče</b><span>Pošlete jim adresu aplikace, pak zadejte jejich kód.</span></button>
      </div>
    <//>`}
    ${pending > 0 && html`<button type="button" class="alert alert-warn alert-btn" onClick=${() => { pref.set('settab', 'players'); go('nastaveni'); }}><${Icon} n="users" /><div><b>${pending} ${pending === 1 ? 'žádost o přístup čeká' : 'žádosti o přístup čekají'} na schválení.</b> Otevřít přístupy.</div></button>`}

    <${PendingBanner} />
    <${DataGaps} />
    <div class="stats">
      <${Stat} label="Tréninků tento týden" value=${week.length} icon="cal" />
      <${Stat} label="Hráčů v rozsahu" value=${ps.length} icon="users" />
      <${Stat} label="Wellness dnes" value=${`${wellDone}/${ps.length}`} icon="pulse" />
      <${Stat} label="Omezeně / mimo" value=${out.length} tone=${out.length ? 'warn' : null} icon="cross" />
    </div>

    <${DashRecords} />


    <div class="grid2 grid-dash">
      <${Card} title="Dnes" eyebrow=${todays.length ? plural(todays.length, 'jednotka', 'jednotky', 'jednotek') : 'Volný den'} actions=${html`<${Btn} small onClick=${() => go('kalendar')}>Kalendář<//>`}>
        ${todays.length ? html`<div class="today">${todays.map((s) => { const pl = sessionPlayers(s); const att = pl.filter((p) => s.attendance && s.attendance[p.id]).length; return html`<div class="tday" style=${`--tc:${(SESSION_TYPES[s.type] || SESSION_TYPES.jine).color}`}>
          <button type="button" class="tday-b" onClick=${() => go('t-' + s.id)}><span class="tday-time">${s.start || '—'}</span><span><${TypeTag} type=${s.type} small /> <b>${sessionTitle(s)}</b><span class="muted small"> · ${catById(s.cat).name}${s.location ? ' · ' + s.location : ''}</span>${s.focus && html`<span class="tday-f">${s.focus}</span>`}</span></button>
          <div class="tday-a"><span class="muted small">${att ? `docházka ${att}/${pl.length}` : `${pl.length} hráčů`}</span><${Btn} small onClick=${() => go('t-' + s.id)}>Otevřít<//></div></div>`; })}</div>`
          : html`<p class="muted">Dnes není nic naplánované.</p><${NewSessionMenu} kind="ghost" label="Naplánovat" />`}
      <//>
      <${Card} title="Pozornost" eyebrow="Co řešit před tréninkem">
        <div class="attn">
          ${out.map((p) => html`<button type="button" class="attn-r" onClick=${() => go('h-' + p.id)}><${Pill} tone=${AVAIL[availability(p.id)].tone} dot>${AVAIL[availability(p.id)].short}<//><b>${p.name}</b><span class="muted small">${(p.avail && p.avail.note) || catById(p.cat).short}</span></button>`)}
          ${flags.map(({ p, items }) => html`<button type="button" class="attn-r" onClick=${() => go('h-' + p.id)}>${items.map(([tone, txt]) => html`<${Pill} tone=${tone}>${txt}<//>`)}<b>${p.name}</b></button>`)}
          ${missingRpe.map(({ s, miss }) => html`<button type="button" class="attn-r" onClick=${() => go('t-' + s.id)}><${Pill} tone="mute">RPE<//><b>${sessionTitle(s)}</b><span class="muted small">${relDay(s.date)} · chybí ${miss}</span></button>`)}
          ${!out.length && !flags.length && !missingRpe.length && html`<p class="muted">Vše v pořádku. Žádní zranění, žádná varování.</p>`}
        </div>
      <//>
    </div>

    <${Card} title="Tento týden" eyebrow=${`${isoWeek(ws)}. týden`} pad=${false}>
      <div class="wstrip">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(ws, i); const it = week.filter((s) => s.date === d).sort(byKey('start')); return html`<div class=${cls('wsd', d === t && 'is-today')}><div class="wsd-h">${DAYS[i]} <b>${fromISO(d).getDate()}.</b></div>${it.map((s) => html`<${SessionChip} s=${s} />`)}</div>`; })}</div>
    <//>

    <div class="cats">${categories().filter((c) => scopeCats().includes(c.id) && (playersList(c.id).length || sess.some((s) => s.cat === c.id))).map((c) => {
      const cp = playersList(c.id); const per = Object.values(S.d.periods).find((p) => p.cat === c.id && p.start <= t && p.end >= t);
      const nx = sess.filter((s) => s.cat === c.id && s.date >= t).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];
      const sc = cp.map((p) => wellScore(wellnessFor(p.id, t))).filter((x) => x != null);
      return html`<article class="cat">
        <header><span class="cat-s">${c.short}</span><div class="grow"><b>${c.name}</b><span class="muted small">${c.motto || ''}</span></div><${Btn} small icon="copy" title="Zopakovat poslední trénink" onClick=${() => repeatLast(c.id)} /></header>
        <div class="kv"><span>Zaměření období</span><b>${per ? per.title : html`<span class="muted">Zatím nenastaveno</span>`}</b></div>
        <div class="kv"><span>Hráči</span><b class="tnum">${cp.length}${cp.filter((p) => availability(p.id) !== 'ok').length ? html` <span class="tone-warn">(${cp.filter((p) => availability(p.id) !== 'ok').length} omez.)</span>` : ''}</b></div>
        <div class="kv"><span>Připravenost dnes</span><b class=${'tnum tone-' + readinessTone(sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null)}>${sc.length ? fmtNum(sc.reduce((a, b) => a + b, 0) / sc.length, 1) : '—'}</b></div>
        <div class="kv"><span>Další jednotka</span>${nx ? html`<button type="button" class="link" onClick=${() => go('t-' + nx.id)}>${relDay(nx.date)} ${nx.start || ''} · ${sessionTitle(nx)}</button>` : html`<${Btn} small icon="plus" onClick=${() => newSession('florbal', t, c.id)}>Připravit<//>`}</div>
      </article>`;
    })}</div>
  </div>`;
}

const NAV_GROUPS = [
  [null, [['prehled', 'Přehled', 'home'], ['kalendar', 'Kalendář', 'cal'], ['soupiska', 'Hráči', 'users'], ['muj-trenink', 'Můj trénink', 'play']]],
  ['Florbal', [['taktika', 'Taktika', 'board'], ['knihovna-cviceni', 'Florbalová cvičení', 'book']]],
  ['Silově kondiční příprava', [['kondice', 'Kondice a fyzio', 'dumbbell'], ['knihovna-gym', 'Knihovna cviků', 'book']]],
  ['Tým', [['odkazy', 'Návody a odkazy', 'book'], ['napady', 'Nápady a chyby', 'flag'], ['chat', 'Chat', 'chat'], ['nastaveni', 'Tým a nastavení', 'gear']]],
];
const NAV = NAV_GROUPS.flatMap(([, items]) => items);
const MOBILE_NAV = ['prehled', 'kalendar', 'kondice', 'soupiska'];

function useRoute() {
  const [r, setR] = useState(location.hash.slice(1) || 'prehled');
  useEffect(() => { const f = () => setR(location.hash.slice(1) || 'prehled'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}
function routeView(r) {
  if (r.startsWith('t-')) return html`<${SessionView} id=${r.slice(2)} key=${r} />`;
  if (r.startsWith('h-')) return html`<${PlayerView} id=${r.slice(2)} key=${r} />`;
  if (r === 'knihovna-gym' || r === 'kondice-cviky' || r === 'kondice-gymy') return typeof GymLibraryPage === 'function' ? html`<${GymLibraryPage} sub=${r === 'kondice-gymy' ? 'gymy' : null} />` : html`<${KondiceView} sub="cviky" />`;
  if (r.startsWith('knihovna')) return html`<${LibraryView} sub=${r.split('-')[1]} />`;
  if (r.startsWith('kondice')) return html`<${KondiceView} sub=${r.split('-')[1]} />`;
  switch (r) {
    case 'muj-trenink': return html`<${MyTrainingView} />`;
    case 'odkazy': return html`<${CoachLinksView} />`;
    case 'napady': return html`<${FeedbackBoard} />`;
    case 'zebricek': return html`<${KondiceView} sub="rekordy" />`;
    case 'taktika': return html`<${TacticsView} />`;
    case 'materialy': return html`<${LibraryView} sub="materialy" />`;
    case 'kalendar': return html`<${CalendarView} />`;
    case 'soupiska': return html`<${RosterView} />`;
    case 'monitoring': return html`<${KondiceView} sub="dnes" />`;
    case 'fyzio': return html`<${KondiceView} sub=${pref.get('fyztab', 'cases') === 'diag' ? 'diagnostika' : 'zraneni'} />`;
    case 'obdobi': pref.set('calmode', 'obdobi'); return html`<${CalendarView} />`;
    case 'sestavy': return html`<${LineupsView} />`;
    case 'satna': return html`<${ChatView} />`;
    case 'chat': return html`<${ChatView} />`;
    case 'karty': return html`<${CoachCardsView} />`;
    case 'nastaveni': return html`<${SettingsView} />`;
    default: return html`<${Dashboard} />`;
  }
}
const navActive = (r, id) => r === id || (id === 'chat' && r === 'satna') || (id === 'kalendar' && r.startsWith('t-')) || (id === 'soupiska' && r.startsWith('h-')) || (id === 'knihovna-cviceni' && r.startsWith('knihovna') && r !== 'knihovna-gym') || (id === 'materialy' && r === 'knihovna-materialy') || (id === 'kondice' && r.startsWith('kondice') && r !== 'kondice-cviky' && r !== 'kondice-gymy') || (id === 'kondice' && r === 'monitoring') || (id === 'knihovna-gym' && (r === 'kondice-cviky' || r === 'kondice-gymy')) || (id === 'kalendar' && r === 'obdobi');

function SyncBadge() {
  if (S.mode === 'local') return html`<span class="sync sync-local" title="Data jsou jen v tomto prohlížeči"><${Icon} n="cloud" size=${15} />Ukázka</span>`;
  if (S.writeError) return html`<span class="sync sync-bad" title=${S.writeError}><${Icon} n="alert" size=${15} />Neuloženo</span>`;
  if (S.outbox && S.offline) return html`<span class="sync sync-warn" title="Změny jsou uložené v zařízení a odešlou se po připojení. Nezavírejte prohlížeč v anonymním režimu."><${Icon} n="cloud" size=${15} />Offline · čeká ${S.outbox}</span>`;
  if (S.offline) return html`<span class="sync sync-warn" title="Bez připojení — změny se uloží v zařízení a odešlou později"><${Icon} n="cloud" size=${15} />Offline</span>`;
  if (S.saving) return html`<span class="sync sync-busy"><${Icon} n="cloud" size=${15} />Ukládám…</span>`;
  if (S.stale) return html`<span class="sync sync-warn" title="Data se nepodařilo načíst, mohou být neaktuální"><${Icon} n="cloud" size=${15} />Offline?</span>`;
  return html`<span class="sync sync-ok"><${Icon} n="cloud" size=${15} />Uloženo</span>`;
}

function Onboarding() {
  const owner = S.me.isOwner;
  const [name, setName] = useState(S.me.name || '');
  const [want, setWant] = useState(owner ? 'coach' : null);
  const [busy, setBusy] = useState(false);
  const coach = () => put('staff', S.me.id, { role: owner ? 'head' : 'pending', displayName: name.trim(), categories: [], admin: owner, joinedAt: Date.now(), ...(owner ? {} : { code: genCode() }) });
  const player = async (f) => {
    setBusy(true);
    try { await DB.doc('px/' + S.me.id).set(jsonClean(pxRequest(f))); location.reload(); }
    catch (e) { console.warn(e); toast('Žádost se nepodařilo uložit. Zkus to znovu.', 'bad'); setBusy(false); }
  };
  return html`<div class="onb"><div class="onb-c join-c">
    <${Logo} size=${76} />
    ${!want ? html`
      <h1>Kdo jsi?</h1>
      <p>Vyber, jestli jsi hráč, nebo trenér. Dostaneš kód, který pošleš trenérovi.</p>
      <div class="role-pick">
        <button type="button" class="role-b" onClick=${() => setWant('player')}><${Icon} n="users" size=${26} /><b>Hráč</b><span>Moje karta, tréninky, zápis vah, RPE a jak se cítím</span></button>
        <button type="button" class="role-b" onClick=${() => setWant('coach')}><${Icon} n="board" size=${26} /><b>Trenér</b><span>Plánování tréninků a vedení hráčů</span></button>
      </div>` : html`
      ${want === 'player' ? html`<h1>Můj profil</h1><${PlayerProfileForm} busy=${busy} onSubmit=${player} onBack=${() => setWant(null)} />` : html`
      <h1>${owner ? 'Vítej v trenérském centru' : 'Jsem trenér'}</h1>
      <p>${owner ? 'Jsi vlastník aplikace — dostaneš roli šéftrenéra a správu týmu.' : 'Po odeslání dostaneš kód. Pošli ho šéftrenérovi, ten ti přidělí roli a kategorie.'}</p>
      <${Field} label="Jméno a příjmení"><input class="inp" value=${name} placeholder="Např. Jan Novák" onInput=${(e) => setName(e.target.value)} /><//>
      <${Btn} kind="primary" full disabled=${!name.trim()} onClick=${coach}>${owner ? 'Vstoupit' : 'Získat kód pro trenéra'}<//>
      ${!owner && html`<button type="button" class="link small" onClick=${() => setWant(null)}><${Icon} n="chevL" size=${14} /> Zpět</button>`}`}`}
  </div></div>`;
}

function App() {
  useStore();
  const r = useRoute();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [menuQ, setMenuQ] = useState('');
  const mq = menuQ.trim().toLowerCase();
  useEffect(() => { setDrawer(false); setMenuQ(''); }, [r]);
  useEffect(() => { const t = setTimeout(() => autoBackup(), 20000); return () => clearTimeout(t); }, [S.phase]);
  useEffect(() => { if (typeof syncMatchFeed === 'function') syncMatchFeed(); }, [S.d.cfg && S.d.cfg.zapasy, S.loaded.sessions]);
  useEffect(() => { if (typeof syncPxIllness === 'function') syncPxIllness(); }, [S.d.px, S.loaded.med]);
  if (S.phase !== 'ready') return html`<div class="boot"><div><div class="boot-l"><${Logo} size=${72} /></div><p>Načítám klub…</p></div></div>`;
  if (S.fatal) return html`<div class="boot"><${Empty} icon="lock" title=${S.fatal} /></div>`;
  if (S.mode === 'portal') return html`${myPx() && myPx().ok && S.d.players[myPx().pid] ? html`<${PlayerApp} />` : html`<${PortalApp} />`}<${Toasts} />`;
  if (S.mode === 'cloud' && S.loaded.staff && S.me.id && !S.d.staff[S.me.id]) return html`<${Onboarding} /><${Toasts} />`;
  const pendingMe = S.mode === 'cloud' && myRole() === 'pending';
  const nav = NAV.filter(([id]) => id !== 'fyzio' || true);
  return html`<div class="shell">
    <aside class=${cls('side', drawer && 'open')}>
      <div class="brand"><${Logo} /><div><b>${cfg().name || 'FBC Strakonice'}</b><span>Trenérské centrum</span></div></div>
      <div class="menu-q"><${Icon} n="search" size=${16} /><input type="search" placeholder="Hledat v menu…" value=${menuQ} onInput=${(e) => setMenuQ(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && mq.length >= 2) setSearch(menuQ); }} /></div>
      ${!mq && html`<div class="menu-qa">
        <button type="button" class="qa-b" onClick=${() => { setDrawer(false); newSession('florbal', today()); }}><${Icon} n="plus" size=${18} /><span>Nový trénink</span></button>
        <button type="button" class="qa-b" onClick=${() => { setDrawer(false); S.ui.quick = true; notify(); }}><${Icon} n="edit" size=${18} /><span>Rychlý zápis</span></button>
        <button type="button" class="qa-b" onClick=${() => { setDrawer(false); newSession('zapas', today()); }}><${Icon} n="flag" size=${18} /><span>Zápas</span></button>
      </div>`}
      <nav class="nav">${NAV_GROUPS.map(([g, all]) => { const items = mq ? all.filter(([, label]) => label.toLowerCase().includes(mq) || (g || '').toLowerCase().includes(mq)) : all; return items.length ? html`<div class="nav-g">${g && html`<div class="nav-gl">${g}</div>`}${items.map(([id, label, icon]) => { const inj = id === 'kondice' && canMed() ? activeInjuries().filter((m) => S.d.players[m.pid] && inScope(S.d.players[m.pid].cat)).length : id === 'chat' && r !== 'chat' ? chatUnread() + allPlayerUnread() : 0; return html`<a href=${'#' + id} class=${cls('nav-i', navActive(r, id) && 'on')}><${Icon} n=${icon} />${label}${inj > 0 && html`<span class="nav-b">${inj}</span>`}</a>`; })}</div>` : null; })}
        ${mq.length >= 2 && html`<button type="button" class="nav-i menu-all" onClick=${() => setSearch(menuQ)}><${Icon} n="search" />Hledat „${menuQ.trim()}“ v hráčích, trénincích…</button>`}</nav>
      <${ThemeSwitch} />
      <div class="side-me"><${Avatar} name=${staffName(S.me.id) || 'Ty'} size=${30} /><div><b>${S.mode === 'local' ? 'Ukázkový režim' : staffName(S.me.id)}</b><span>${myRoles().map((k) => roleDef(k).label).join(' · ')}</span></div>${window.fbcSignOut && html`<button type="button" class="btn btn-sm" style="margin-left:auto" title="Odhlásit se" onClick=${() => window.fbcSignOut()}>Odhlásit</button>`}</div>
    </aside>
    ${drawer && html`<div class="scrim" onClick=${() => setDrawer(false)}></div>`}
    <div class="main">
      <header class="top">
        <button type="button" class="btn btn-ghost btn-icon top-menu" aria-label="Menu" onClick=${() => setDrawer(!drawer)}><${Icon} n="menu" /></button>
        <${CatSwitch} />
        <span class="grow"></span>
        <${SyncBadge} />
        <${NotifyBell} />
        <${Btn} icon="search" title="Hledat" onClick=${() => setSearch(true)} />
      </header>
      ${S.mode === 'local' && html`<div class="banner">Ukázkový režim: aplikace není připojená k databázi, data (ukázková) zůstávají jen v tomto prohlížeči.</div>`}
      ${pendingMe && html`<div class="banner banner-warn">Čekáš na přidělení role od šéftrenéra.${myStaff() && myStaff().code ? html` Pošli mu kód <b class="req-code">${myStaff().code}</b>.` : ''} Zatím vidíš základní přehled.</div>`}
      ${S.stale && S.mode === 'cloud' && html`<div class="banner banner-warn">Data klubu se zatím nepodařilo načíst. Zobrazený stav může být neúplný.</div>`}
      <main class="content"><div class="route-anim" key=${r}><${ErrorGuard}>${routeView(r)}<//></div></main>
    </div>
    <nav class="bnav">${MOBILE_NAV.map((id) => { const n = NAV.find((x) => x[0] === id); return html`<a href=${'#' + id} class=${cls('bnav-i', navActive(r, id) && 'on')}><${Icon} n=${n[2]} size=${20} /><span>${n[1]}</span></a>`; })}
      <button type="button" class=${cls('bnav-i', drawer && 'on')} onClick=${() => setDrawer(!drawer)}><${Icon} n="menu" size=${20} /><span>Více</span></button></nav>
    <${Fab} onSearch=${() => setSearch(true)} />
    ${search && html`<${SearchModal} initial=${typeof search === 'string' ? search : ''} onClose=${() => setSearch(false)} />`}
    <${PdfHost} />
    ${typeof OpenGymHost === 'function' && html`<${OpenGymHost} />`}
    ${S.ui.quick && html`<${QuickLog} onClose=${() => { S.ui.quick = false; notify(); }} />`}
    <${Toasts} />
  </div>`;
}
