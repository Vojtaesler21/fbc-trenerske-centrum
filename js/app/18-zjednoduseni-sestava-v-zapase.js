"use strict";
/* ============================================================
   18 · ZJEDNODUŠENÍ — sestava v zápase, dnes udělat, tlačítko +,
        hledání, zopakovat poslední trénink, motiv
   ============================================================ */

/* sestava přímo v tréninku typu Zápas */
function MatchLineup({ s, id }) {
  const lid = Object.keys(S.d.lineups).find((k) => S.d.lineups[k].sessionId === id);
  if (lid) return html`<${Card} title="Sestava na zápas" eyebrow="Lajny, brankáři, principy"><${LineupEditor} id=${lid} /><//>`;
  const create = () => put('lineups', uid(), { sessionId: id, cat: s.cat, date: s.date || today(), opponent: s.title || '', title: 'Hrací den', lines: newLineNos(s.cat).map((n) => ({ id: uid(), name: n + '. lajna', slots: {} })), goalie: '', reserveGoalie: '', pp: [], pk: [], notes: '', attackPrinciple: '', defensePrinciple: '' });
  return html`<${Card} title="Sestava na zápas"><p class="muted small">Rozestav lajny a brankáře přímo k tomuto zápasu.</p><${Btn} kind="primary" icon="users" onClick=${create}>Vytvořit sestavu<//><//>`;
}


/* zopakovat poslední trénink kategorie */
function repeatLast(cat) {
  const last = sessionsList().filter((s) => s.cat === cat && s.date && s.date <= today() && !['zapas'].includes(s.type)).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')))[0];
  if (!last) { toast('Kategorie zatím nemá žádný proběhlý trénink', 'warn'); return; }
  const nid = uid();
  put('sessions', nid, cloneSessionTo(last, last.date < today() ? today() : addDays(today(), 1)));
  toast('Zkopírováno: ' + sessionTitle(last));
  go('t-' + nid);
}

/* hledání přes celou aplikaci */
function SearchModal({ onClose, initial }) {
  const [q, setQ] = useState(initial || '');
  const n = q.trim().toLowerCase();
  const hit = (txt) => n.length >= 2 && (txt || '').toLowerCase().includes(n);
  const groups = n.length < 2 ? [] : [
    ['Hráči', playersList(null).filter((p) => hit(p.name) && (inScope(p.cat) || medExtra(p))).slice(0, 8).map((p) => [p.name, catById(p.cat).name, () => go('h-' + p.id)])],
    ['Tréninky', sessionsList().filter((s) => inScope(s.cat) && hit(`${s.title} ${s.focus}`)).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8).map((s) => [sessionTitle(s), `${s.date ? fmtShort(s.date) : 'bez data'} · ${catById(s.cat).short}`, () => go('t-' + s.id)])],
    ['Cvičení', Object.entries(S.d.drills).filter(([, d]) => drillLive(d) && hit(`${d.title} ${d.focus} ${d.folder}`)).slice(0, 8).map(([, d]) => [d.title || 'Bez názvu', d.folder || '', () => go('knihovna-cviceni')])],
    ['Taktika', Object.entries(S.d.tactics).filter(([, t]) => hit(`${t.title} ${t.principles}`)).slice(0, 6).map(([, t]) => [t.title || 'Bez názvu', (TACTIC_CATS[t.category] || {}).label || '', () => go('taktika')])],
    ['Gym cviky', Object.values(S.d.gymex).filter((g) => hit(`${g.name} ${g.category}`)).slice(0, 8).map((g) => [g.name, g.category || '', () => go('kondice-cviky')])],
  ].filter(([, r]) => r.length);
  return html`<${Modal} title="Hledat" onClose=${onClose}>
    <input class="inp srch-i" autoFocus placeholder="Hráč, trénink, cvičení, cvik…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat" />
    ${groups.map(([g, rows]) => html`<div class="srch-g"><div class="eyebrow">${g}</div>${rows.map(([t, sub, fn]) => html`<button type="button" class="list-i list-row" onClick=${() => { onClose(); fn(); }}><b class="grow">${t}</b><span class="muted small">${sub}</span></button>`)}</div>`)}
    ${n.length >= 2 && !groups.length && html`<p class="muted">Nic nenalezeno.</p>`}
    ${n.length < 2 && html`<p class="muted small">Napiš aspoň 2 písmena.</p>`}
  <//>`;
}

/* plovoucí tlačítko + (mobil) */
function Fab({ onSearch }) {
  const [open, setOpen] = useState(false);
  const act = (fn) => () => { setOpen(false); fn(); };
  return html`<div class=${cls('fab-w', open && 'open')}>
    ${open && html`<div class="fab-scrim" onClick=${() => setOpen(false)}></div><div class="fab-menu">
      <button type="button" onClick=${act(() => newSession(isYoung(defaultCat()) ? 'pohyb' : pref.get('lasttype', 'florbal'), today()))}><${Icon} n="cal" />Nový trénink</button>
      <button type="button" onClick=${act(() => repeatLast(defaultCat()))}><${Icon} n="copy" />Zopakovat poslední trénink</button>
      <button type="button" onClick=${act(() => { S.ui.quick = true; notify(); })}><${Icon} n="edit" />Rychlý zápis</button>
      ${canMed() && html`<button type="button" onClick=${act(() => { pref.set('fyztab', 'cases'); go('fyzio'); })}><${Icon} n="cross" />Hlásit zranění</button>`}
    </div>`}
    <button type="button" class="fab" aria-label="Rychlé akce" aria-expanded=${open} onClick=${() => setOpen(!open)}><${Icon} n=${open ? 'x' : 'plus'} size=${24} /></button>
  </div>`;
}

/* světlý / tmavý režim */
function applyTheme() {
  const t = pref.get('theme', 'system');
  if (t === 'system') { if (!document.documentElement.dataset.hostTheme) delete document.documentElement.dataset.theme; }
  else document.documentElement.dataset.theme = t;
}
function ThemeSwitch() {
  const [t, setT] = useState(pref.get('theme', 'system'));
  const set = (v) => { setT(v); pref.set('theme', v); applyTheme(); };
  return html`<div class="seg seg-sm theme-sw" role="group" aria-label="Vzhled">${[['system', 'Auto'], ['light', 'Světlý'], ['dark', 'Tmavý']].map(([v, l]) => html`<button type="button" class=${cls('seg-b', t === v && 'on')} onClick=${() => set(v)}>${l}</button>`)}</div>`;
}
