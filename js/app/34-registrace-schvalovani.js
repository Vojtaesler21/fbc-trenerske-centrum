"use strict";
/* ============================================================
   34 · REGISTRACE — žádosti o přístup, schválení / zamítnutí v aplikaci
   Data: tabulka app_members v Supabase (přes window.fbcAccess z js/backend.js)
   ============================================================ */
const ACCESS_ROLES = { owner: 'Vlastník', editor: 'Trenér', player: 'Hráč' };
const ACCESS_STATUS = { pending: 'Čeká', approved: 'Schváleno', rejected: 'Zamítnuto' };

function AccessRequests() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    try { setRows(await window.fbcAccess.list()); setErr(null); } catch (e) { setErr('Seznam se nepodařilo načíst.'); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const [uids, setUids] = useState({});
  useEffect(() => {
    if (!rows || !window.fbcAccess) return;
    const need = rows.filter((r) => r.role === 'player' && r.status === 'approved' && !(r.email in uids));
    if (!need.length) return;
    Promise.all(need.map((r) => window.fbcAccess.uidOf(r.email).then((u) => [r.email, u || null], () => [r.email, null]))).then((l) => setUids((m) => ({ ...m, ...Object.fromEntries(l) })));
  }, [rows]);
  if (!window.fbcAccess) return null;

  const act = async (email, fn, msg) => {
    setBusy(email);
    try { await fn(); toast(msg); await load(); } catch (e) { toast('Nepodařilo se uložit: ' + ((e && e.message) || ''), 'bad'); }
    setBusy('');
  };
  const me = window.fbcAccess.myEmail();
  const linkOf = (r) => { const u = uids[r.email]; const x = u && S.d.px[u]; return x && x.pid ? x : null; };
  const list = rows || [];
  const pending = list.filter((r) => r.status === 'pending');
  const approved = list.filter((r) => r.status === 'approved');
  const rejected = list.filter((r) => r.status === 'rejected');
  const who = (r) => html`<span class="grow"><b>${r.name || r.email.split('@')[0]}</b> <span class="muted small">${r.email}</span>${r.requested_at && html`<span class="muted small"> · ${fmtTs(r.requested_at)}</span>`}</span>`;
  const decideBtns = (r) => html`
    <${Btn} small kind="primary" icon="check" disabled=${busy === r.email} onClick=${() => act(r.email, () => window.fbcAccess.decide(r.email, 'approved', 'editor'), 'Schváleno jako trenér')}>Trenér<//>
    <${Btn} small icon="check" disabled=${busy === r.email} onClick=${() => act(r.email, () => window.fbcAccess.decide(r.email, 'approved', 'player'), 'Schváleno jako hráč')}>Hráč<//>`;

  return html`<${Card} title="Účty v aplikaci" eyebrow=${pending.length ? plural(pending.length, "čeká na schválení", "čekají na schválení", "čeká na schválení") : "Kdo se zaregistruje, čeká tady, dokud ho neschválíš a nezařadíš do týmu"}>
    ${err && html`<div class="alert alert-bad">${err}</div>`}
    ${rows == null ? html`<p class="muted small">Načítám…</p>` : html`
      ${pending.length ? html`<div class="appr-l">${pending.map((r) => html`<${ApproveRow} key=${r.email} r=${r} who=${who} busy=${busy === r.email} onDone=${(fn, msg) => act(r.email, fn, msg)} />`)}</div>`
        : ""}
      <details class="howto" open><summary>Lidé v aplikaci (${approved.length})</summary><div class="list">
        ${approved.map((r) => html`<div class="list-row wrap">${who(r)}${r.role === 'player' && html`<span class="muted small">${linkOf(r) ? html`karta: <button type="button" class="link small" onClick=${() => go('h-' + linkOf(r).pid)}>${playerName(linkOf(r).pid) || 'smazaná karta'}</button>` : uids[r.email] !== undefined ? 'bez karty' : ''}</span>`}<span class="pill ${r.role === 'player' ? 'pill-info' : 'pill-accent'}">${ACCESS_ROLES[r.role] || r.role}</span>
          ${r.role !== 'owner' && r.email !== me && html`<div class="row gap-s wrap">${r.role === 'player' && html`<${LinkCardBtn} r=${r} linked=${!!linkOf(r)} onDone=${(fn, msg) => act(r.email, fn, msg)} />`}
            ${r.role === 'player' && linkOf(r) && html`<${ConfirmBtn} small kind="danger" icon="x" confirm="Odpojit účet od karty? Hráč přestane kartu vidět. Karta, testy a tréninky zůstanou." onConfirm=${() => unlinkPx(uids[r.email], r.name)}>Odpojit od karty<//>`}
            <${Btn} small disabled=${busy === r.email} onClick=${() => act(r.email, () => window.fbcAccess.decide(r.email, 'approved', r.role === 'player' ? 'editor' : 'player'), 'Role změněna')}>${r.role === 'player' ? 'Udělat trenérem' : 'Udělat hráčem'}<//>
            <${ConfirmBtn} small confirm="Odebrat přístup?" onConfirm=${() => act(r.email, () => window.fbcAccess.decide(r.email, 'rejected'), 'Přístup odebrán')}>Odebrat<//></div>`}
        </div>`)}</div></details>
      ${rejected.length > 0 && html`<details class="howto"><summary>Zamítnuté (${rejected.length})</summary><div class="list">
        ${rejected.map((r) => html`<div class="list-row wrap">${who(r)}<div class="row gap-s wrap">${decideBtns(r)}
          <${ConfirmBtn} small confirm="Smazat žádost? Člověk si pak může požádat znovu." onConfirm=${() => act(r.email, () => window.fbcAccess.remove(r.email), 'Žádost smazána')}>Smazat<//></div></div>`)}</div></details>`}
    `}
  <//>`;
}

/* Nastavení / změna hesla přihlášeného uživatele (bez e-mailu) */
function PasswordCard() {
  const [p1, setP1] = useState(''); const [p2, setP2] = useState(''); const [busy, setBusy] = useState(false);
  if (!window.fbcSetPassword) return null;
  const save = async () => {
    if (p1.length < 8) { toast('Heslo musí mít aspoň 8 znaků.', 'warn'); return; }
    if (p1 !== p2) { toast('Hesla se neshodují.', 'warn'); return; }
    setBusy(true);
    try { await window.fbcSetPassword(p1); setP1(''); setP2(''); toast('Heslo uloženo. Teď se můžeš přihlásit e-mailem a heslem kdekoli.'); }
    catch (e) { toast('Heslo se nepodařilo uložit: ' + ((e && e.message) || ''), 'bad'); }
    setBusy(false);
  };
  return html`<${Card} title="Heslo" eyebrow="Přihlášení e-mailem a heslem">
    <p class="muted small">Nastav si heslo a přihlásíš se z jakéhokoli zařízení. ${window.fbcAccess ? 'Účet: ' + window.fbcAccess.myEmail() : ''}</p>
    <div class="form-grid">
      <label class="field"><span class="field-l">Nové heslo (min. 8 znaků)</span><input class="inp" type="password" autocomplete="new-password" value=${p1} onInput=${(e) => setP1(e.target.value)} /></label>
      <label class="field"><span class="field-l">Heslo znovu</span><input class="inp" type="password" autocomplete="new-password" value=${p2} onInput=${(e) => setP2(e.target.value)} /></label>
    </div>
    <div><${Btn} kind="primary" icon="check" disabled=${busy} onClick=${save}>${busy ? 'Ukládám…' : 'Uložit heslo'}<//></div>
  <//>`;
}

/* schválení: role (hráč/trenér) + tým; hráč dostane kartu v soupisce a propojený účet, trenér roli a tým */
function ApproveRow({ r, who, busy, onDone }) {
  const cats = categories();
  const [kind, setKind] = useState('player');
  const [cat, setCat] = useState(cats[0] ? cats[0].id : '');
  const [card, setCard] = useState('');
  const approve = () => onDone(async () => {
    const u = await window.fbcAccess.uidOf(r.email);
    if (!u) throw new Error('Účet nenalezen');
    const name = (r.name || r.email.split('@')[0]).trim();
    if (kind === 'player') {
      let pid = card && card !== '__new' ? card : '';
      if (!pid) { pid = uid(); put('players', pid, { name, cat, active: true, createdAt: Date.now() }); }
      else if (S.d.players[pid].cat !== cat) patch('players', pid, { cat });
      await DB.doc('px/' + u).set(jsonClean({ pid, ok: true, name, cat, at: Date.now(), code: '' }));
      await window.fbcAccess.decide(r.email, 'approved', 'player');
    } else {
      put('staff', u, { ...(S.d.staff[u] || {}), ...rolesPatch(['coach']), categories: cat ? [cat] : [], displayName: name, joinedAt: (S.d.staff[u] && S.d.staff[u].joinedAt) || Date.now(), code: null });
      await window.fbcAccess.decide(r.email, 'approved', 'editor');
    }
  }, `Schváleno · ${kind === 'player' ? 'hráč' : 'trenér'} · ${catById(cat).name || ''}`);
  return html`<div class="appr">
    <div class="appr-h"><span class="av" style="--s:40px">${initials(r.name || r.email)}</span>${who(r)}</div>
    <${Seg} value=${kind} onChange=${setKind} options=${[['player', 'Hráč'], ['coach', 'Trenér']]} />
    <label class="field"><span class="field-l">Tým</span><select class="inp sel" value=${cat} onChange=${(e) => setCat(e.target.value)}>${cats.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
    ${kind === 'player' && html`<${CardSelect} cat=${cat} name=${r.name || r.email} value=${card} onChange=${setCard} />`}
    <div class="appr-a"><${Btn} kind="primary" icon="check" disabled=${busy} onClick=${approve}>Schválit<//><${Btn} kind="danger" icon="x" disabled=${busy} onClick=${() => onDone(() => window.fbcAccess.decide(r.email, 'rejected'), 'Žádost zamítnuta')}>Zamítnout<//></div>
  </div>`;
}

/* upozornění na Přehledu: kolik lidí čeká na schválení */
function PendingBanner() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!window.fbcAccess || !canManage()) return;
    let alive = true;
    const load = () => window.fbcAccess.list().then((l) => alive && setN(l.filter((r) => r.status === 'pending').length)).catch(() => {});
    load(); const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!n) return null;
  return html`<button type="button" class="alert alert-warn alert-btn pend-banner" onClick=${() => { pref.set('settab', 'lide'); go('nastaveni'); }}><${Icon} n="users" /><div class="grow"><b>${plural(n, 'člověk čeká', 'lidé čekají', 'lidí čeká')} na schválení</b><div class="small">Klepni, vyber jim roli a tým.</div></div><${Icon} n="chevR" /></button>`;
}

/* výběr karty hráče v soupisce, se kterou se účet propojí */
function cardOptions(cat) {
  const taken = new Set(Object.values(S.d.px || {}).filter((x) => x && x.ok && x.pid).map((x) => x.pid));
  return playersList(cat).filter((p) => !p.self).map((p) => ({ id: p.id, name: p.name, taken: taken.has(p.id) }));
}
function CardSelect({ cat, name, value, onChange }) {
  const opts = cardOptions(cat);
  useEffect(() => { const m = opts.find((o) => !o.taken && normTxt(o.name) === normTxt(name)); onChange(m ? m.id : '__new'); }, [cat]);
  return html`<label class="field"><span class="field-l">Karta v soupisce</span><select class="inp sel" value=${value} onChange=${(e) => onChange(e.target.value)}>
    <option value="__new">+ Založit novou kartu (${name})</option>
    ${opts.map((o) => html`<option value=${o.id} disabled=${o.taken}>${o.name}${o.taken ? ' · už má účet' : ''}</option>`)}
  </select></label>`;
}
/* propojení už schváleného hráče s kartou */
function LinkCardBtn({ r, linked, onDone }) {
  const cats = categories();
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(cats[0] ? cats[0].id : '');
  const [card, setCard] = useState('');
  const link = () => onDone(async () => {
    const u = await window.fbcAccess.uidOf(r.email); if (!u) throw new Error('Účet nenalezen');
    const name = (r.name || r.email.split('@')[0]).trim();
    let pid = card && card !== '__new' ? card : '';
    if (!pid) { pid = uid(); put('players', pid, { name, cat, active: true, createdAt: Date.now() }); }
    await DB.doc('px/' + u).set(jsonClean({ pid, ok: true, name, cat, at: Date.now(), code: '' }));
    setOpen(false);
  }, 'Účet propojen s kartou');
  return html`<${Btn} small icon="link" onClick=${() => setOpen(true)}>${linked ? 'Změnit kartu' : 'Propojit s kartou'}<//>
    ${open && html`<${Modal} title=${'Propojit · ' + (r.name || r.email)} onClose=${() => setOpen(false)} footer=${html`<${Btn} onClick=${() => setOpen(false)}>Zrušit<//><span class="grow"></span><${Btn} kind="primary" icon="check" onClick=${link}>Propojit<//>`}>
      <label class="field"><span class="field-l">Tým</span><select class="inp sel" value=${cat} onChange=${(e) => setCat(e.target.value)}>${cats.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      <${CardSelect} cat=${cat} name=${r.name || r.email} value=${card} onChange=${setCard} />
    <//>`}`;
}

/* odpojení hráčského účtu od karty v soupisce — smaže propojení px/<uid>; karta i data trenérů zůstanou */
function unlinkPx(uidv, label) {
  del('px', uidv);
  if (S.pxRm) delete S.pxRm[uidv];
  toast((label ? label + ' · ' : '') + 'účet odpojen od karty');
}
const pxEntriesFor = (pid) => Object.entries(S.d.px || {}).filter(([, x]) => x && x.pid === pid);
function AccountLinkCard({ pid }) {
  if (!canManage()) return null;
  const list = pxEntriesFor(pid);
  useEffect(() => { if (list.length && typeof resolveProfiles === 'function') resolveProfiles(list.map(([id]) => id)); }, [list.length]);
  const acct = (id) => (S.profiles && S.profiles[id] && (S.profiles[id].name || S.profiles[id].email)) || 'hráčský účet';
  return html`<${Card} title="Účet hráče v aplikaci" eyebrow=${list.length ? 'Karta je propojená s účtem hráče' : 'Karta zatím není propojená s žádným účtem'}>
    ${list.length ? html`<div class="list">${list.map(([id, x]) => html`<div class="list-row wrap">
      <span class="grow"><b>${acct(id)}</b> <span class="muted small">${x.ok ? 'propojeno' : 'čeká na schválení'}${x.at ? ' · od ' + fmtTs(x.at) : ''}</span></span>
      <${ConfirmBtn} small kind="danger" icon="x" confirm="Odpojit účet od této karty? Hráč přestane kartu vidět. Karta, testy a tréninky zůstanou." onConfirm=${() => unlinkPx(id, (S.d.players[pid] || {}).name)}>Odpojit<//>
    </div>`)}</div>
    <p class="muted small">Po odpojení můžeš účet propojit s jinou kartou v Nastavení → Lidé a přístupy → Propojit s kartou.</p>`
    : html`<p class="muted small">Propojíš ho v Nastavení → Lidé a přístupy → u hráče „Propojit s kartou“.</p>`}
  <//>`;
}
