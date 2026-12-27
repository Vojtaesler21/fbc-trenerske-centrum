"use strict";
/* ============================================================
   13 · PŘEHLED + APLIKAČNÍ RÁM (navigace, router, onboarding)
   ============================================================ */
function go(route) { if (location.hash.slice(1) === route) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; } location.hash = route; window.scrollTo(0, 0); }


const NAV_GROUPS = [
  [null, [['prehled', 'Přehled', 'home'], ['kalendar', 'Kalendář', 'cal'], ['soupiska', 'Hráči', 'users'], ['muj-trenink', 'Můj trénink', 'play'], ['moje-karta', 'Moje karta', 'tablet']]],
  ['Florbal', [['taktika', 'Taktika', 'board'], ['knihovna-cviceni', 'Florbalová cvičení', 'book'], ['rozbory', 'Rozbory videí', 'play']]],
  ['Silově kondiční příprava', [['kondice', 'Kondice a fyzio', 'dumbbell'], ['knihovna-gym', 'Knihovna cviků', 'book']]],
  ['Tým', [['reporty', 'Reporty', 'flag'], ['novinky', 'Novinky', 'flag'], ['karty', 'Trenéři', 'users'], ['odkazy', 'Návody a odkazy', 'book'], ['napady', 'Nápady a chyby', 'flag'], ['chat', 'Chat', 'chat'], ['nastaveni', 'Tým a nastavení', 'gear']]],
];
/* mladší kategorie: bez kondice, taktiky a reportů (71) */
const YOUNG_NAV = [
  [null, [['prehled', 'Přehled', 'home'], ['kalendar', 'Kalendář', 'cal'], ['soupiska', 'Hráči', 'users']]],
  ['Cvičení', [['knihovna-cviceni', 'Florbalová cvičení', 'book'], ['pohybove-hry', 'Pohybové hry', 'pulse']]],
  ['Tým', NAV_GROUPS[3][1].filter(([id]) => id !== 'reporty')],
];
const NAV = NAV_GROUPS.flatMap(([, items]) => items);
const MOBILE_NAV = ['prehled', 'kalendar', 'kondice', 'soupiska'];
const MOBILE_LABEL = { kondice: 'Kondice', 'knihovna-cviceni': 'Cvičení' }; /* spodní lišta na telefonu: krátké popisky na jeden řádek */

function useRoute() {
  const [r, setR] = useState(location.hash.slice(1) || 'prehled');
  useEffect(() => { const f = () => setR(location.hash.slice(1) || 'prehled'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}
function routeView(r) {
  if (r.startsWith('t-')) return html`<${SessionView} id=${r.slice(2)} key=${r} />`;
  if (r.startsWith('h-')) return html`<${PlayerView} id=${r.slice(2)} key=${r} />`;
  if (r === 'knihovna-gym' || r === 'kondice-cviky' || r === 'kondice-gymy') return html`<${GymLibraryPage} sub=${r === 'kondice-gymy' ? 'gymy' : null} />`;
  if (r.startsWith('knihovna')) return html`<${LibraryView} sub=${r.split('-')[1]} />`;
  if (r.startsWith('kondice')) return html`<${KondiceView} sub=${r.split('-')[1]} />`;
  switch (r) {
    case 'muj-trenink': return html`<${MyTrainingView} />`;
    case 'odkazy': return html`<${CoachLinksView} />`;
    case 'rozbory': return html`<${RozboryPage} />`;
    case 'reporty': return html`<${ReportsPage} />`;
    case 'novinky': return html`<${NewsPage} />`;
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
    case 'moje-karta': return html`<${MyCardPage} />`;
    case 'nastaveni': return html`<${SettingsView} />`;
    case 'pohybove-hry': return html`<div class="page"><${PageHead} eyebrow="Všesportovní příprava" title="Pohybové hry" sub="Zásobník her a cvičení pro pohybovku." /><${DrillLibrary} domain="pohyb" /></div>`;
    default: return youngCat() ? html`<${YoungHome} cat=${youngCat()} key=${youngCat()} />` : html`<${Dashboard} />`;
  }
}
const navActive = (r, id) => r === id || (id === 'chat' && r === 'satna') || (id === 'kalendar' && r.startsWith('t-')) || (id === 'soupiska' && r.startsWith('h-')) || (id === 'knihovna-cviceni' && r.startsWith('knihovna') && r !== 'knihovna-gym') || (id === 'materialy' && r === 'knihovna-materialy') || (id === 'kondice' && r.startsWith('kondice') && r !== 'kondice-cviky' && r !== 'kondice-gymy') || (id === 'kondice' && r === 'monitoring') || (id === 'knihovna-gym' && (r === 'kondice-cviky' || r === 'kondice-gymy')) || (id === 'kalendar' && r === 'obdobi');

function SyncBadge() {
  if (S.mode === 'local') return html`<span class="sync sync-local" title="Data jsou jen v tomto prohlížeči"><${Icon} n="cloud" size=${15} />Ukázka</span>`;
  if (S.writeError) return html`<span class="sync sync-bad" title=${S.writeError}><${Icon} n="alert" size=${15} />Neuloženo</span>`;
  if (S.outbox && S.offline) return html`<span class="sync sync-warn" title="Změny jsou uložené v zařízení a odešlou se po připojení. Nezavírej prohlížeč v anonymním režimu."><${Icon} n="cloud" size=${15} />Offline · čeká ${S.outbox}</span>`;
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
      <div class="brand"><${Logo} /><div class="grow"><b>${cfg().name || 'FBC Strakonice'}</b><span>Trenérské centrum</span></div><button type="button" class="side-x" aria-label="Zavřít menu" onClick=${() => setDrawer(false)}><${Icon} n="x" size=${20} /></button></div>
      <div class="menu-q"><${Icon} n="search" size=${16} /><input type="search" placeholder="Hledat v menu…" value=${menuQ} onInput=${(e) => setMenuQ(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && mq.length >= 2) setSearch(menuQ); }} /></div>
      ${!mq && html`<div class="menu-qa">
        <button type="button" class="qa-b" onClick=${() => { setDrawer(false); newSession('florbal', today()); }}><${Icon} n="plus" size=${18} /><span>Nový trénink</span></button>
        ${!youngCat() && html`<button type="button" class="qa-b" onClick=${() => { setDrawer(false); S.ui.quick = true; notify(); }}><${Icon} n="edit" size=${18} /><span>Rychlý zápis</span></button>`}
        <button type="button" class="qa-b" onClick=${() => { setDrawer(false); newSession('zapas', today()); }}><${Icon} n="flag" size=${18} /><span>Zápas</span></button>
      </div>`}
      <nav class="nav"><${SportNav} mq=${mq} render=${(groups) => groups.map(([g, all]) => { const items = mq ? all.filter(([, label]) => label.toLowerCase().includes(mq) || (g || '').toLowerCase().includes(mq)) : all; return items.length ? html`<div class="nav-g">${g && html`<div class="nav-gl">${g}</div>`}${items.map(([id, label, icon]) => { const inj = id === 'kondice' && canMed() ? activeInjuries().filter((m) => S.d.players[m.pid] && inScope(S.d.players[m.pid].cat)).length : id === 'chat' && r !== 'chat' ? chatUnread() + allPlayerUnread() : 0; return html`<a href=${'#' + id} class=${cls('nav-i', navActive(r, id) && 'on')}><${Icon} n=${icon} />${label}${inj > 0 && html`<span class="nav-b">${inj}</span>`}</a>`; })}</div>` : null; })} />
        ${mq.length >= 2 && html`<button type="button" class="nav-i menu-all" onClick=${() => setSearch(menuQ)}><${Icon} n="search" />Hledat „${menuQ.trim()}“ v hráčích, trénincích…</button>`}</nav>
      <${ThemeSwitch} />
      <div class="side-me"><${Avatar} name=${staffName(S.me.id) || 'Ty'} size=${30} /><div><b>${S.mode === 'local' ? 'Ukázkový režim' : staffName(S.me.id)}</b><span>${myRoles().map((k) => roleDef(k).label).join(' · ')}</span></div>${window.fbcSignOut && html`<button type="button" class="btn btn-sm" style="margin-left:auto" title="Odhlásit se" onClick=${() => window.fbcSignOut()}>Odhlásit</button>`}</div>
    </aside>
    ${drawer && html`<div class="scrim" onClick=${() => setDrawer(false)}></div>`}
    <div class="main">
      <header class="top">
        <button type="button" class="btn btn-ghost btn-icon top-menu" aria-label="Menu" onClick=${() => setDrawer(!drawer)}><${Icon} n="menu" /></button>
        <${CatSwitch} />
        <${TodayBar} />
        <span class="grow"></span>
        <${SyncBadge} />
        <${NotifyBell} />
        <${Btn} icon="search" title="Hledat" onClick=${() => setSearch(true)} />
      </header>
      ${S.mode === 'local' && html`<div class="banner">Ukázkový režim: bez databáze, data jen v tomto prohlížeči.</div>`}
      ${pendingMe && html`<div class="banner banner-warn">Čekáš na přidělení role od šéftrenéra.${myStaff() && myStaff().code ? html` Pošli mu kód <b class="req-code">${myStaff().code}</b>.` : ''} Zatím vidíš základní přehled.</div>`}
      ${S.stale && S.mode === 'cloud' && html`<div class="banner banner-warn">Data klubu se zatím nepodařilo načíst. Zobrazený stav může být neúplný.</div>`}
      <main class="content"><div class="route-anim" key=${r}><${ErrorGuard}>${routeView(r)}<//></div></main>
    </div>
    ${r !== 'muj-trenink' && pref.get('own-run', null) && S.d.sessions[pref.get('own-run', null)] && html`<${RunBar} title=${sessionTitle(S.d.sessions[pref.get('own-run', null)])} onOpen=${() => go('muj-trenink')} />`}
    <nav class="bnav">${(youngCat() ? ['prehled', 'kalendar', 'knihovna-cviceni', 'soupiska'] : MOBILE_NAV).map((id) => { const n = NAV.find((x) => x[0] === id); return html`<a href=${'#' + id} class=${cls('bnav-i', navActive(r, id) && 'on')}><${Icon} n=${n[2]} size=${20} /><span>${MOBILE_LABEL[id] || n[1]}</span></a>`; })}
      <button type="button" class=${cls('bnav-i', drawer && 'on')} onClick=${() => setDrawer(!drawer)}><${Icon} n="menu" size=${20} /><span>Více</span></button></nav>
    <${Fab} onSearch=${() => setSearch(true)} />
    ${search && html`<${SearchModal} initial=${typeof search === 'string' ? search : ''} onClose=${() => setSearch(false)} />`}
    <${PdfHost} />
    ${typeof OpenGymHost === 'function' && html`<${OpenGymHost} />`}
    ${S.ui.quick && html`<${QuickLog} onClose=${() => { S.ui.quick = false; notify(); }} />`}
    <${Toasts} />
  </div>`;
}
