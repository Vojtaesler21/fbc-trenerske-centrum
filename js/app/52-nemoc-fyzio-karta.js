"use strict";
/* ============================================================
   52 · ZDRAVÍ → NEMOC (čistě nemoci, ne zranění) + Fyzio v profilu
        (zranění + pohybové vyšetření) + Bod B na kondiční kartě.
   Nemoc = záznam v S.d.med s kind: 'nemoc'. Zapsat ji může kterýkoli trenér i hráč sám (přes px → syncPxIllness).
   Do zranění, bodu B ani statistik zranění se nepočítá.
   ============================================================ */
const ILLNESSES = ['Nachlazení', 'Chřipka', 'Viróza', 'Angína', 'Covid', 'Střevní potíže', 'Horečka', 'Jiné'];
const illList = (pid) => Object.entries(S.d.med || {}).map(([id, m]) => ({ ...m, id })).filter((m) => m.kind === 'nemoc' && (!pid || m.pid === pid));
const activeIllness = (pid) => illList(pid).filter((m) => m.status !== 'closed');
const illDays = (m) => Math.max(1, Math.round((fromISO(m.closedAt || today()) - fromISO(m.date)) / 864e5) + (m.closedAt ? 0 : 1));

/* nemoc → hráč mimo trénink; uzdraven → zpět, pokud nemá jiné zranění / nemoc */
function syncIllAvail(pid, skipId) {
  const p = S.d.players[pid]; if (!p) return;
  if (activeInjuries(pid).length) return; /* dostupnost řídí zranění */
  const ill = activeIllness(pid).filter((m) => m.id !== skipId);
  const st = ill.length ? 'out' : 'ok';
  const note = ill.length ? 'Nemoc: ' + ill[0].name + (ill[0].back ? ' · návrat ' + fmtShort(ill[0].back) : '') : '';
  if (!p.avail || p.avail.status !== st || (p.avail.note || '') !== note) patch('players', pid, { avail: { status: st, note, updatedAt: Date.now(), by: S.me.id } });
}
function saveIllness(id, data) {
  const prev = S.d.med[id];
  prev ? patch('med', id, data) : put('med', id, { kind: 'nemoc', ...data });
  const c = { ...(prev || {}), ...data };
  if (c.pid && typeof logEvent === 'function' && (!prev || (c.status === 'closed' && prev.status !== 'closed'))) {
    logEvent({ topic: 'health', med: true, pid: c.pid, cat: (S.d.players[c.pid] || {}).cat, title: `${prev ? 'Uzdraven' : 'Nemoc'} · ${playerName(c.pid)}`, text: prev ? `${c.name} · ${illDays(c)} dní mimo` : `${c.name}${c.back ? ' · návrat ' + fmtShort(c.back) : ''}`, link: 'fyzio', level: prev ? 'info' : 'high' });
  }
  syncIllAvail(c.pid, c.status === 'closed' ? id : null);
}

function IllnessForm({ init, onClose }) {
  const [f, setF] = useState(init);
  const u = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ps = olderInScope();
  const ok = f.pid && (f.name || '').trim() && f.date;
  const save = () => { const d = { ...f }; const id = d.id || uid(); delete d.id; saveIllness(id, d); onClose(); };
  return html`<${Modal} title=${init.id ? 'Nemoc · ' + playerName(f.pid) : 'Nová nemoc'} onClose=${onClose}>
    <div class="stack">
      ${!init.id && html`<${Field} label="Hráč"><select class="inp sel" value=${f.pid} onChange=${u('pid')}>${ps.map((p) => html`<option value=${p.id}>${p.name}</option>`)}</select><//>`}
      <${Field} label="Nemoc"><div class="chips">${ILLNESSES.map((n) => html`<button type="button" class=${cls('chip', f.name === n && 'on')} onClick=${() => setF({ ...f, name: n })}>${n}</button>`)}</div>
        ${(f.name === 'Jiné' || (f.name && !ILLNESSES.includes(f.name))) && html`<input class="inp" placeholder="Jaká nemoc" value=${f.name === 'Jiné' ? '' : f.name} onInput=${u('name')} />`}<//>
      <div class="grid2"><${Field} label="Nemocný od"><input type="date" class="inp" value=${f.date} onInput=${u('date')} /><//>
        <${Field} label="Předpokládaný návrat"><input type="date" class="inp" value=${f.back || ''} onInput=${u('back')} /><//></div>
      <${Field} label="Poznámka"><textarea class="inp" rows="2" value=${f.note || ''} onInput=${u('note')} placeholder="Teplota, antibiotika, lékař…"></textarea><//>
      <div class="row gap-s wrap end">
        ${init.id && init.status !== 'closed' && html`<${Btn} icon="check" onClick=${() => { saveIllness(init.id, { status: 'closed', closedAt: today() }); onClose(); }}>Uzdraven<//>`}
        ${init.id && html`<${Btn} kind="ghost" onClick=${() => { if (confirm('Smazat záznam nemoci?')) { del('med', init.id); syncIllAvail(init.pid, init.id); onClose(); } }}>Smazat<//>`}
        <${Btn} kind="primary" disabled=${!ok} onClick=${save}>Uložit<//>
      </div>
    </div>
  <//>`;
}

function IllRow({ m, onOpen }) {
  const open = m.status !== 'closed';
  const late = open && m.back && m.back < today();
  return html`<button type="button" class=${cls('ill-r', open && 'is-open')} onClick=${onOpen}>
    <span class=${'ill-d tone-' + (open ? 'bad' : 'ok')}></span>
    <span class="grow"><b>${playerName(m.pid)}</b> · ${m.name}<span class="muted small ill-s">${fmtShort(m.date)}${open ? (m.back ? ' → návrat ' + fmtShort(m.back) : '') : ' – ' + fmtShort(m.closedAt)} · ${illDays(m)} ${illDays(m) === 1 ? 'den' : illDays(m) < 5 ? 'dny' : 'dní'}</span></span>
    ${open ? html`<${Pill} tone=${late ? 'warn' : 'bad'}>${late ? 'návrat?' : 'nemocný'}<//>` : html`<${Pill} tone="ok">uzdraven<//>`}
  </button>`;
}

function IllnessView({ pid } = {}) {
  const [form, setForm] = useState(null);
  const [all, setAll] = useState(false);
  const pids = new Set(pid ? [pid] : olderInScope().map((p) => p.id));
  const list = illList().filter((m) => pids.has(m.pid));
  const open = list.filter((m) => m.status !== 'closed').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const closed = list.filter((m) => m.status === 'closed').sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
  const since = addDays(today(), -30);
  const month = list.filter((m) => (m.closedAt || today()) >= since);
  const add = () => setForm({ pid: pid || [...pids][0], date: today(), status: 'active', name: '' });
  return html`<div class="stack">
    <div class="row between wrap gap-s">
      ${!pid ? html`<div class="ill-sum"><span><b class="tnum">${open.length}</b> nemocných</span><span><b class="tnum">${month.length}</b> nemocí za 30 dní</span></div>` : html`<span class="muted small">Nemoci (ne zranění)</span>`}
      <${Btn} kind="primary" icon="plus" onClick=${add}>Nemoc<//>
    </div>
    <${Card} title="Teď nemocní" pad=${false}>
      ${open.length ? html`<div class="ill-l">${open.map((m) => html`<${IllRow} m=${m} onOpen=${() => setForm(clone(m))} />`)}</div>` : html`<p class="muted small ill-e">Nikdo není nemocný.</p>`}
    <//>
    ${closed.length > 0 && html`<${Card} title="Proběhlé nemoci" eyebrow=${closed.length + ' záznamů'} pad=${false}>
      <div class="ill-l">${(all ? closed : closed.slice(0, 6)).map((m) => html`<${IllRow} m=${m} onOpen=${() => setForm(clone(m))} />`)}</div>
      ${closed.length > 6 && html`<button type="button" class="duo-more ill-more" onClick=${() => setAll(!all)}>${all ? 'Méně' : 'Vše'}</button>`}
    <//>`}
    <p class="muted small">Nemocný hráč se automaticky označí jako „mimo trénink“, po uzdravení zase „k dispozici“. Nemoc se nepočítá do zranění ani do bodu B.</p>
    ${form && html`<${IllnessForm} init=${form} onClose=${() => setForm(null)} />`}
  </div>`;
}

/* ---------- profil hráče → Fyzio: zranění · nemoc · pohybové vyšetření (diagnostika) ---------- */
const _PlayerPhysio = PlayerPhysio;
PlayerPhysio = function ({ id, p }) {
  const [sub, setSub] = useState(pref.get('pfyz', 'inj'));
  const [c, save] = useCard(id);
  const nIll = activeIllness(id).length;
  const set = (v) => { pref.set('pfyz', v); setSub(v); };
  return html`<div class="stack">
    <${Seg} value=${sub} onChange=${set} options=${[['inj', 'Zranění' + (activeInjuries(id).length ? ' · ' + activeInjuries(id).length : '')], ['ill', 'Nemoc' + (nIll ? ' · ' + nIll : '')], ['diag', 'Diagnostika']]} />
    ${sub === 'inj' && html`<${_PlayerPhysio} id=${id} p=${p} />`}
    ${sub === 'ill' && html`<${IllnessView} pid=${id} />`}
    ${sub === 'diag' && html`<div class="stack">
      <p class="muted small">Pohybové vyšetření kloubů — hráč ho vidí ve své kartě (jen čtení). Výsledek se propisuje do bodu B (Klouby, Reaktivně).</p>
      ${typeof Reassessment === 'function' && html`<${Reassessment} pid=${id} />`}
      <${MovementScreen} c=${c} save=${save} />
    </div>`}
  </div>`;
};

/* ---------- kondiční karta: Bod B hráče ---------- */
function PlayerBodB({ pid }) {
  const b = bodB(pid);
  return html`<${Card} title="Bod B" eyebrow=${b.all ? 'Splněno ve všech oblastech' : `${b.count}/4 oblastí splněno · počítá se z dat`}>
    <div class="bb-xl">${BODB_PILLARS.map(([k, l]) => html`<div class=${'bb-c bb-' + b[k].st}><span class="bb-i">${BODB_ICON[b[k].st]}</span><b>${l}</b> · ${b[k].why}</div>`)}</div>
  <//>`;
}

/* ---------- Hráči → Kondiční karty: místo starých teček Bod B ---------- */
CardsOverview = function () {
  const ps = playersInScope().map((p) => ({ p, b: bodB(p.id) })).sort((a, b) => b.b.count - a.b.count || a.p.name.localeCompare(b.p.name));
  return html`<div class="stack">
    <p class="muted small"><${Icon} n="lock" size=${13} /> Interní karty pro trenéry. Klepni na hráče pro celou kartu.</p>
    <div class="ccgrid">${ps.map(({ p, b }) => {
      const c = S.d.cards[p.id] || {};
      const av = availability(p.id);
      return html`<button type="button" class="ccx" onClick=${() => { pref.set('ptab', 'card'); go('h-' + p.id); }}>
        <div class="ccx-h"><${Avatar} name=${p.name} size=${34} tone=${AVAIL[av].tone} /><div class="grow"><b>${p.name}</b><span class="muted small">${p.position || ''}${p.weight ? ' · ' + fmtNum(p.weight, 1) + ' kg' : ''}${av !== 'ok' ? ' · ' + AVAIL[av].label : ''}</span></div>${b.all ? html`<${Pill} tone="ok">bod B<//>` : html`<span class="tnum small muted">${b.count}/4</span>`}</div>
        <div class="ccx-bb">${BODB_PILLARS.map(([k, l]) => html`<span class=${'bb-c bb-' + b[k].st} title=${b[k].why}><span class="bb-i">${BODB_ICON[b[k].st]}</span>${l}</span>`)}</div>
        ${c.note && html`<p class="ccx-n">${c.note.slice(0, 110)}${c.note.length > 110 ? '…' : ''}</p>`}
      </button>`;
    })}</div>
    ${!ps.length && html`<${Empty} icon="users" title="Žádní hráči v rozsahu" />`}
  </div>`;
};

if (typeof notify === 'function') notify();

/* ---------- Silově kondiční příprava → Knihovna cviků (samostatná stránka v menu) ---------- */
function GymLibraryPage({ sub }) {
  const [tab, setTab] = useState(sub || pref.get('gymlib', 'cviky'));
  const set = (v) => { pref.set('gymlib', v); setTab(v); };
  const nEx = Object.keys(S.d.gymex || {}).length, nG = Object.keys(S.d.gyms || {}).length;
  return html`<div class="page">
    <${PageHead} eyebrow="Silově kondiční příprava" title="Knihovna cviků" sub="Cviky pro gym a hotové gymy, ze kterých se skládají tréninky a programy." />
    <${Seg} value=${tab} onChange=${set} options=${[['cviky', 'Cviky' + (nEx ? ' · ' + nEx : '')], ['gymy', 'Gymy' + (nG ? ' · ' + nG : '')]]} />
    ${tab === 'cviky' ? html`<${GymLibrary} />` : html`<${GymsView} />`}
  </div>`;
}
if (typeof notify === 'function') notify();
