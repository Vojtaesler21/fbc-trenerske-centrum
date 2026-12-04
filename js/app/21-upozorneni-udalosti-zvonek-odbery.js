"use strict";
/* ============================================================
   21 · UPOZORNĚNÍ — události, zvonek, odběry, e-mailové předvolby
   ============================================================ */
const TOPICS = {
  health: { label: 'Zdraví a zranění', desc: 'Nová zranění, fáze návratu, uzavření případu', med: true },
  avail: { label: 'Dostupnost hráčů', desc: 'K dispozici / omezeně / mimo trénink' },
  wellness: { label: 'Wellness a bolest', desc: 'Hlášená bolest, připravenost pod normálem' },
  training: { label: 'Tréninky a kalendář', desc: 'Nové, změněné a smazané jednotky' },
  sc: { label: 'Programy a gym', desc: 'Programy, zásobník cviků' },
  tests: { label: 'Testy, rekordy, růst', desc: 'Nové testy, osobní rekordy, kondiční karty' },
  tactics: { label: 'Taktika a cvičení', desc: 'Playbook, zásobník, období, sestavy' },
  team: { label: 'Tým a šatna', desc: 'Šatna, materiály, noví trenéři' },
};
let muteDepth = 0;
function quiet(fn) { muteDepth++; try { return fn(); } finally { muteDepth--; } }
const recentEv = {};
function logEvent(ev, mergeKey) {
  if (S.mode === 'portal' || muteDepth > 0) return;
  const now = Date.now();
  const r = mergeKey && recentEv[mergeKey];
  if (r && now - r.at < 15 * 60000 && S.d.events[r.id]) {
    const cur = S.d.events[r.id];
    patch('events', r.id, { at: now, title: ev.title, text: ev.text || cur.text, n: (cur.n || 1) + 1 });
    recentEv[mergeKey] = { id: r.id, at: now };
    return;
  }
  const id = uid();
  put('events', id, { at: now, by: S.me.id || null, topic: ev.topic, title: ev.title || '', text: ev.text || '', pid: ev.pid || null, cat: ev.cat || null, link: ev.link || '', level: ev.level || 'normal', med: !!ev.med, n: 1 });
  if (mergeKey) recentEv[mergeKey] = { id, at: now };
}
const EV_COLS = {
  sessions: ['training', 'trénink', (d) => `${sessionTitle(d)}${d.date ? ' · ' + fmtShort(d.date) : ''}${d.start ? ' ' + d.start : ''}`, (id) => 't-' + id],
  programs: ['sc', 'program', (d) => d.title || 'Program', () => 'kondice-programy'],
  gymex: ['sc', 'cvik v zásobníku', (d) => d.name || 'Cvik', () => 'kondice-cviky'],
  tactics: ['tactics', 'taktická situace', (d) => d.title || 'Situace', () => 'taktika'],
  drills: ['tactics', 'cvičení', (d) => d.title || 'Cvičení', () => 'knihovna-cviceni'],
  periods: ['tactics', 'období', (d) => d.title || 'Období', () => 'obdobi'],
  lineups: ['tactics', 'sestava', (d) => `${d.title || 'Hrací den'}${d.opponent ? ' · ' + d.opponent : ''}`, () => 'sestavy'],
  materials: ['team', 'materiál', (d) => d.title || 'Materiál', () => 'materialy'],
  tests: ['tests', 'testy', (d, id) => playerName(id), (id) => 'h-' + id],
  cards: ['tests', 'kondiční karta', (d, id) => playerName(id), (id) => 'h-' + id],
  loads: ['training', 'samostatná zátěž', (d) => playerName(d.pid), () => 'monitoring'],
};
function autoEvent(col, id, deleted, prev) {
  if (muteDepth > 0 || S.mode === 'portal' || col === 'events') return;
  const d = deleted ? prev : S.d[col][id];
  if (!d) return;
  if (col === 'players') {
    const a0 = (prev && prev.avail && prev.avail.status) || 'ok', a1 = deleted ? a0 : (d.avail && d.avail.status) || 'ok';
    if (prev && a0 !== a1) logEvent({ topic: 'avail', pid: id, cat: d.cat, title: `${d.name}: ${AVAIL[a1].label}`, text: (d.avail && d.avail.note) || (a1 === 'ok' ? 'Znovu plně k dispozici' : ''), link: 'h-' + id, level: a1 === 'out' ? 'high' : 'normal' }, 'avail/' + id);
    else if (!prev) logEvent({ topic: 'team', pid: id, cat: d.cat, title: `Nový hráč · ${d.name}`, text: catById(d.cat).name, link: 'h-' + id }, 'newplayers/' + d.cat);
    return;
  }
  if (col === 'staff') { if (!prev && d.role === 'pending') logEvent({ topic: 'team', title: `Nový člen týmu čeká na roli · ${d.displayName || ''}`, link: 'nastaveni', level: 'high' }); return; }
  if (col === 'med') { if (deleted) logEvent({ topic: 'health', med: true, pid: d.pid, title: `Smazán zdravotní záznam · ${playerName(d.pid)}`, link: 'fyzio' }); return; }
  const meta = EV_COLS[col]; if (!meta) return;
  const [topic, noun, label, link] = meta;
  const cat = col === 'tests' || col === 'cards' ? (S.d.players[id] || {}).cat : col === 'loads' ? (S.d.players[d.pid] || {}).cat : d.cat || d.scope || null;
  const verb = deleted ? 'Smazán' : prev ? 'Upraven' : 'Nový';
  const nounF = { trénink: ['Nový', 'Upravený', 'Smazaný'], program: ['Nový', 'Upravený', 'Smazaný'] }[noun];
  const v = nounF ? nounF[deleted ? 2 : prev ? 1 : 0] : verb === 'Nový' ? 'Nové' : verb === 'Upraven' ? 'Změna' : 'Smazáno';
  let text = '';
  if (col === 'sessions' && prev && !deleted && (prev.date !== d.date || prev.start !== d.start)) text = `Přesunuto z ${fmtShort(prev.date)} ${prev.start || ''} na ${fmtShort(d.date)} ${d.start || ''}`;
  if (col === 'sessions' && prev && !deleted && prev.status !== d.status) text = 'Stav: ' + SESSION_STATUS[d.status || 'planned'];
  logEvent({ topic, cat, pid: col === 'tests' || col === 'cards' ? id : null, title: `${v} ${noun} · ${label(d, id)}`, text, link: deleted ? '' : link(id), level: col === 'sessions' && text.startsWith('Přesun') ? 'high' : 'normal' }, `${col}/${id}`);
}
/* předvolby uživatele (v dokumentu staff, aby je viděla i e-mailová úloha) */
function notifyPrefs() {
  const st = myStaff() || {};
  const n = st.notify || {};
  const topics = n.topics || Object.keys(TOPICS).filter((k) => !TOPICS[k].med || canMed());
  return { topics, own: !!n.own, email: n.email || '', emailOn: !!n.emailOn, freq: n.freq || 'hourly', browser: pref.get('notif-browser', false), seenAt: Math.max(n.seenAt || 0, pref.get('notif-seen', 0)) };
}
function saveNotifyPrefs(f) {
  const st = myStaff();
  const cur = (st && st.notify) || {};
  if (st) patch('staff', S.me.id, { notify: { ...cur, ...f } });
  else if (S.mode === 'local') { S.d.staff = { ...S.d.staff, local: { role: 'head', displayName: 'Ukázkový trenér', notify: { ...cur, ...f } } }; S.me.id = S.me.id || 'local'; notify(); saveLocal(); }
}
function canSeeEvent(e) {
  if (!e) return false;
  if (e.med && !canMed()) return false;
  if (e.cat && !myCats().includes(e.cat)) return false;
  return true;
}
function myEvents() {
  const p = notifyPrefs();
  return Object.entries(S.d.events || {}).map(([id, e]) => ({ ...e, id })).filter((e) => canSeeEvent(e) && p.topics.includes(e.topic) && (p.own || e.by !== S.me.id)).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 200);
}
const unreadCount = () => { const seen = notifyPrefs().seenAt; return myEvents().filter((e) => (e.at || 0) > seen).length; };
function markSeen() { const t = Date.now(); pref.set('notif-seen', t); if (myStaff()) patch('staff', S.me.id, { notify: { ...(myStaff().notify || {}), seenAt: t } }); }
/* příchozí události od ostatních → toast + systémová notifikace */
const seenEventIds = new Set(); let eventsPrimed = false;
function onEventsSnapshot() {
  const evs = Object.entries(S.d.events || {});
  if (!eventsPrimed) { evs.forEach(([id]) => seenEventIds.add(id)); eventsPrimed = true; return; }
  const p = notifyPrefs();
  for (const [id, e] of evs) {
    if (seenEventIds.has(id)) continue; seenEventIds.add(id);
    if (e.by === S.me.id || !canSeeEvent(e) || !p.topics.includes(e.topic) || Date.now() - (e.at || 0) > 120000) continue;
    toast(e.title, e.level === 'high' ? 'warn' : 'ok');
    if (p.browser && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification(e.title, { body: e.text || '', tag: id }); } catch {} }
  }
}
/* úklid starých událostí (správce, max 1× denně) */
function pruneEvents() {
  if (!canManage() || S.mode !== 'cloud' || pref.get('ev-pruned', '') === today()) return;
  pref.set('ev-pruned', today());
  const cut = Date.now() - 60 * 864e5;
  Object.entries(S.d.events || {}).filter(([, e]) => (e.at || 0) < cut).slice(0, 80).forEach(([id]) => quiet(() => del('events', id)));
}
function NotifyBell() {
  const [open, setOpen] = useState(false);
  const n = unreadCount();
  return html`<span class="bell-w"><${Btn} icon="bell" title=${n ? `Upozornění · ${n} nových` : 'Upozornění'} onClick=${() => setOpen(true)} />${n > 0 && html`<span class="bell-b">${n > 99 ? '99+' : n}</span>`}
    ${open && html`<${NotifyPanel} onClose=${() => { markSeen(); setOpen(false); }} />`}</span>`;
}
function NotifyPanel({ onClose }) {
  const [topic, setTopic] = useState('');
  const seen = notifyPrefs().seenAt;
  const evs = myEvents().filter((e) => !topic || e.topic === topic);
  const byDay = {}; evs.forEach((e) => { const d = toISO(new Date(e.at)); (byDay[d] = byDay[d] || []).push(e); });
  useEffect(() => resolveProfiles(evs.map((e) => e.by).filter(Boolean)), [evs.length]);
  return html`<${Modal} title="Upozornění" onClose=${onClose} footer=${html`<${Btn} small icon="gear" onClick=${() => { onClose(); pref.set('settab', 'notify'); go('nastaveni'); }}>Nastavit odběr a e-mail<//><span class="grow"></span><${Btn} kind="primary" onClick=${onClose}>Označit jako přečtené<//>`}>
    <div class="chips"><button type="button" class=${cls('chip chip-s', !topic && 'on')} onClick=${() => setTopic('')}>Vše</button>${notifyPrefs().topics.map((k) => html`<button type="button" class=${cls('chip chip-s', topic === k && 'on')} onClick=${() => setTopic(topic === k ? '' : k)}>${TOPICS[k].label}</button>`)}</div>
    ${Object.entries(byDay).map(([d, list]) => html`<div class="srch-g"><div class="eyebrow">${relDay(d)} · ${fmtDate(d)}</div>
      ${list.map((e) => html`<button type="button" class=${cls('ev', (e.at || 0) > seen && 'ev-new', 'ev-' + e.level)} onClick=${() => { if (e.link) { onClose(); go(e.link); } }}>
        <span class=${'ev-dot ev-t-' + e.topic}></span>
        <span class="grow"><b>${e.title}</b>${e.n > 1 ? html`<span class="muted small"> · ${e.n}×</span>` : ''}${e.text && html`<span class="ev-txt">${e.text}</span>`}<span class="muted small">${staffName(e.by)} · ${fmtTs(e.at)} · ${TOPICS[e.topic] ? TOPICS[e.topic].label : ''}</span></span>
      </button>`)}</div>`)}
    ${!evs.length && html`<${Empty} icon="bell" title="Žádná upozornění">Tady se objeví změny, které udělají ostatní trenéři — podle témat, která odebíráte.<//>`}
  <//>`;
}
function NotifySettings() {
  const p = notifyPrefs();
  const [email, setEmail] = useState(p.email);
  const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const toggleT = (k) => saveNotifyPrefs({ topics: p.topics.includes(k) ? p.topics.filter((x) => x !== k) : [...p.topics, k] });
  const askBrowser = async () => {
    if (typeof Notification === 'undefined') { toast('Tento prohlížeč systémová upozornění nepodporuje.', 'warn'); return; }
    try { const r = await Notification.requestPermission(); if (r === 'granted') { pref.set('notif-browser', true); toast('Systémová upozornění zapnuta'); notify(); } else toast('Prohlížeč upozornění nepovolil.', 'warn'); }
    catch { toast('Upozornění v tomto okně nejdou zapnout. Zkuste povolit upozornění v nastavení prohlížeče.', 'warn'); }
  };
  const mailer = (cfg().mailer) || {};
  return html`<div class="stack">
    <${Card} title="Co chci sledovat" eyebrow="Platí pro zvonek v aplikaci i pro e-mail">
      <div class="ntopics">${Object.entries(TOPICS).filter(([, t]) => !t.med || canMed()).map(([k, t]) => html`<label class="ntopic"><input type="checkbox" checked=${p.topics.includes(k)} onChange=${() => toggleT(k)} /><span><b>${t.label}</b><span class="muted small">${t.desc}</span></span></label>`)}</div>
      <label class="switch"><input type="checkbox" checked=${p.own} onChange=${(e) => saveNotifyPrefs({ own: e.target.checked })} /><span class="switch-t"></span><span>Zobrazovat i moje vlastní změny</span></label>
      <p class="muted small">Upozornění dostáváte jen ke svým kategoriím (${myCats().map((c) => catById(c).short).join(', ')}). Zdravotní detaily vidí jen fyzio, šéftrenér a kondiční trenér.</p>
    <//>
    ${mailer.enabled ? html`    <${Card} title="E-mailem" eyebrow="Souhrn změn do schránky">
      <div class="form-grid">
        <${Field} label="E-mail"><input class="inp" type="email" value=${email} placeholder="jmeno@klub.cz" onInput=${(e) => setEmail(e.target.value)} onChange=${() => okMail && saveNotifyPrefs({ email: email.trim() })} /><//>
        <${Field} label="Jak často"><${Sel} value=${p.freq} onChange=${(v) => saveNotifyPrefs({ freq: v })} options=${[['hourly', 'Průběžně (každou hodinu)'], ['daily', 'Denní souhrn (večer)']]} /><//>
      </div>
      <label class="switch"><input type="checkbox" checked=${p.emailOn} disabled=${!okMail} onChange=${(e) => saveNotifyPrefs({ emailOn: e.target.checked, email: email.trim() })} /><span class="switch-t"></span><span>Posílat mi upozornění e-mailem</span></label>
      <div class=${cls('alert', mailer.enabled ? 'alert-info' : 'alert-warn')}><${Icon} n="cloud" /><div>${mailer.enabled
        ? html`E-mailové rozesílání běží${mailer.lastRunAt ? html` · naposledy ${fmtTs(mailer.lastRunAt)}` : ''}. E-maily chodí z klubové adresy správce.`
        : html`E-maily zatím nerozesílá nikdo. Aplikace sama e-mail odeslat neumí — rozesílání zapne vlastník aplikace (potřebuje napojení na e-mailovou službu). Vaše nastavení se už ukládá a začne platit hned po zapnutí.`}</div></div>
    <//>
` : canManage() ? html`<p class="muted small">E-mailová upozornění nejsou zapnutá — aplikace sama e-maily posílat neumí, potřebuje napojení na e-mailovou službu. Ozvěte se, pokud je chcete.</p>` : null}
    ${typeof PushCard === 'function' && html`<${PushCard} />`}
    <${Card} title="Na tomto zařízení">
      <div class="row gap-s wrap"><${Btn} icon="bell" onClick=${askBrowser}>${p.browser ? 'Systémová upozornění zapnutá' : 'Zapnout systémová upozornění'}<//>${p.browser && html`<${Btn} small onClick=${() => { pref.set('notif-browser', false); notify(); }}>Vypnout<//>`}</div>
      <p class="muted small">Toast v aplikaci se ukáže vždy, když je aplikace otevřená. Systémové upozornění funguje jen tam, kde to prohlížeč dovolí.</p>
    <//>
    ${canManage() && mailer.enabled && html`<${Card} title="Příjemci e-mailů" eyebrow="Přehled pro správce">
      <div class="list">${Object.entries(S.d.staff).filter(([, st]) => st.notify && st.notify.emailOn && st.notify.email).map(([sid, st]) => html`<div class="list-row"><b class="grow">${staffName(sid)}</b><span class="muted small">${st.notify.email} · ${st.notify.freq === 'daily' ? 'denně' : 'průběžně'} · ${(st.notify.topics || Object.keys(TOPICS)).length} témat</span></div>`)}</div>
      ${!Object.values(S.d.staff).some((st) => st.notify && st.notify.emailOn) && html`<p class="muted small">Zatím nikdo nemá zapnuté e-maily.</p>`}
    <//>`}
  </div>`;
}
