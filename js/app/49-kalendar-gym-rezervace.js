"use strict";
/* ============================================================
   49 · KALENDÁŘ — přidání (florbal, týmový gym, zápas), povinný gym každou středu,
   DOBROVOLNÝ GYM s rezervací (Po 15:00–17:00 a Pá 12:30–17:00, max 5 lidí na hodinu),
   zápasy z automatizace (cfg/zapasy → sessions/m-<id>).
   Rezervace: tabulka gym_res + funkce gym_reserve/gym_cancel (supabase/08-rezervace-gym.sql);
   v ukázkovém režimu se drží jen v tomto prohlížeči.
   ============================================================ */
/* rozvrh dobrovolného gymu podle dne v týdnu (1 = pondělí, 5 = pátek) — musí sedět se supabase/08-rezervace-gym.sql */
const OPEN_GYM = { cap: 5, min: 2, ahead: 28, days: {
  1: { from: '15:00', to: '17:00', slots: ['15:00', '16:00'] },
  5: { from: '12:30', to: '17:00', slots: ['12:30', '13:30', '14:30', '15:30', '16:30'] },
} };
const ogDay = (d) => OPEN_GYM.days[fromISO(d).getDay()] || { from: '', to: '', slots: [] };
const OG_TXT = 'Po 15:00–17:00 · Pá 12:30–17:00';
const slotEnd = (s) => { const [h, m] = s.split(':').map(Number); const e = `${h + 1}:${String(m).padStart(2, '0')}`; return e > '17:00' ? '17:00' : e; }; // gym končí v 17:00
const isOpenGymDay = (d) => !!OPEN_GYM.days[fromISO(d).getDay()];

/* ---------- týmový (povinný) gym ---------- */
function teamGymBase(date, cat) {
  return { type: 'gym', cat: cat || defaultCat(), date, start: '16:00', duration: 60, title: 'Týmový gym', team: true, mandatory: true, focus: '', location: '', status: 'planned', published: true, playerIds: [], createdBy: S.me.id, createdAt: Date.now(), blocks: GYM_TEMPLATE() };
}
function newTeamGym(date, cat) { const id = uid(); put('sessions', id, teamGymBase(date || today(), cat)); go('t-' + id); return id; }
function seasonEnd() { const m = /(\d{4})\s*\/\s*(\d{2,4})/.exec(cfg().season || ''); const y = m ? (m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2])) : fromISO(today()).getFullYear() + 1; return `${y}-06-30`; }
function planWednesdays(cat) {
  const c = cat || defaultCat();
  let d = today(); while (fromISO(d).getDay() !== 3) d = addDays(d, 1);
  const end = seasonEnd(); const have = new Set(sessionsList().filter((s) => s.team && s.type === 'gym' && s.cat === c).map((s) => s.date));
  const dates = []; for (; d <= end; d = addDays(d, 7)) if (!have.has(d)) dates.push(d);
  if (!dates.length) { toast('Týmový gym už je naplánovaný na všechny středy do ' + fmtDate(end)); return; }
  if (!window.confirm(`Naplánovat povinný týmový gym na ${dates.length} ${dates.length < 5 ? 'středy' : 'střed'} (${fmtShort(dates[0])} – ${fmtShort(dates[dates.length - 1])}), vždy 16:00? Čas a obsah jde u každého upravit.`)) return;
  dates.forEach((x) => put('sessions', uid(), teamGymBase(x, c)));
  toast(`Naplánováno ${dates.length}× týmový gym (každá středa)`);
}

/* ---------- nový trénink: den → skupina → typ → Vytvořit (obsah se doplní až v tréninku) ---------- */
function QuickPlan({ date, cat, onClose }) {
  const cats = categories().filter((c) => myCats().includes(c.id));
  const [d, setD] = useState(date || today());
  const [c, setC] = useState(cat || defaultCat());
  const types = typesFor(c).map(([k]) => k);
  const last = pref.get('lasttype', 'florbal');
  const [t, setT0] = useState(last);
  const tt = types.includes(t) ? t : types[0];
  const T = (k) => (SESSION_TYPES[k] || SESSION_TYPES.jine).color;
  const create = () => { pref.set('lasttype', tt); onClose(); newSession(tt, d, c); };
  const nextOpen = () => { let x = d < today() ? today() : d; while (!isOpenGymDay(x)) x = addDays(x, 1); return x; };
  return html`<${Modal} title="Nový trénink" onClose=${onClose} footer=${html`<${Btn} kind="primary" icon="plus" onClick=${create}>Vytvořit<//>`}>
    <div class="qp">
      <${Field} label="Den"><input type="date" class="inp" value=${d} onChange=${(e) => e.target.value && setD(e.target.value)} /><//>
      <div class="qp-l">Skupina</div>
      <div class="qp-chips">${cats.map((x) => html`<button type="button" class=${cls('chip', x.id === c && 'on')} onClick=${() => setC(x.id)}>${x.name}</button>`)}</div>
      <div class="qp-l">Typ</div>
      <div class="qp-chips">${types.map((k) => html`<button type="button" class=${cls('chip', k === tt && 'on')} onClick=${() => setT0(k)}><span class="ttag-dot" style=${`--tc:${T(k)}`}></span> ${SESSION_TYPES[k].label}</button>`)}</div>
      <div class="qp-more"><button type="button" class="link" onClick=${() => { onClose(); planWednesdays(c); }}>Týmový gym každou středu…</button><button type="button" class="link" onClick=${() => { onClose(); openGym(nextOpen()); }}>Dobrovolný gym (rezervace)</button></div>
    </div>
  <//>`;
}
function NewSessionMenu({ date, cat, label = 'Nový trénink', kind = 'primary' }) {
  const [open, setOpen] = useState(false);
  return html`<div class="menu-w"><${Btn} kind=${kind} icon="plus" onClick=${() => setOpen(true)}>${label}<//>${open && html`<${QuickPlan} date=${date} cat=${cat} onClose=${() => setOpen(false)} />`}</div>`;
};

/* ---------- rezervace dobrovolného gymu ---------- */
const GR = { data: {}, range: null, err: null, busy: false, ch: null };
const grKey = (d, s) => d + '|' + s;
const grCloud = () => S.mode !== 'local' && !!window.fbcSupabase;
function grMeName() { if (S.mode === 'portal' && myPx()) { const p = S.d.players[myPx().pid] || {}; return playerName(myPx().pid) + (p.cat && catById(p.cat) ? ' · ' + catById(p.cat).short : ''); } return staffName(S.me.id) || 'Trenér'; }
function grLocal() { try { return JSON.parse(localStorage.getItem('fbc-gymres') || '{}'); } catch { return {}; } }
async function grLoad() {
  const from = today(), to = addDays(from, OPEN_GYM.ahead);
  if (!grCloud()) { GR.data = grLocal(); GR.err = null; notify(); return; }
  const { data, error } = await window.fbcSupabase.from('gym_res').select('day,slot,uid,name,approved').gte('day', from).lte('day', to).order('created_at');
  if (error) { GR.err = /gym_res|relation|schema cache/i.test(error.message) ? 'Rezervace ještě nejsou zapnuté v databázi (supabase/08-rezervace-gym.sql).' : error.message; notify(); return; }
  const m = {}; for (const r of data) (m[grKey(r.day, r.slot)] = m[grKey(r.day, r.slot)] || []).push({ uid: r.uid, name: r.name, ok: !!r.approved });
  GR.data = m; GR.err = null; notify();
  if (!GR.ch) GR.ch = window.fbcSupabase.channel('gym_res').on('postgres_changes', { event: '*', schema: 'public', table: 'gym_res' }, () => grLoad()).subscribe();
}
function useGymRes() { useEffect(() => { if (!GR.range) { GR.range = today(); grLoad(); } }, []); return GR; }
const grList = (d, s) => GR.data[grKey(d, s)] || [];
/* hodina platí od 2 lidí, nebo když ji trenér schválí */
const grState = (d, s) => { const l = grList(d, s); return !l.length ? 'free' : l.length >= OPEN_GYM.min ? 'go' : l.some((r) => r.ok) ? 'ok' : 'wait'; };
async function grApprove(d, s, on) {
  if (!grCloud()) { const all = grLocal(); (all[grKey(d, s)] || []).forEach((r) => { r.ok = on; }); localStorage.setItem('fbc-gymres', JSON.stringify(all)); }
  else { const { error } = await window.fbcSupabase.rpc('gym_approve', { p_day: d, p_slot: s, p_on: on }); if (error) { toast(error.message, 'bad'); return; } }
  toast(on ? 'Schváleno – může přijít' : 'Schválení zrušeno'); await grLoad();
}
const grMine = (d, s) => grList(d, s).some((r) => r.uid === S.me.id);
const grPast = (d, s) => d < today() || (d === today() && s <= new Date().toTimeString().slice(0, 5));
async function grReserve(d, s) {
  if (GR.busy) return; GR.busy = true;
  try {
    if (!grCloud()) {
      const all = grLocal(); const l = all[grKey(d, s)] || [];
      if (l.length >= OPEN_GYM.cap) throw new Error('Hodina je plná (max 5 lidí)');
      if (!l.some((r) => r.uid === S.me.id)) l.push({ uid: S.me.id, name: grMeName() });
      all[grKey(d, s)] = l; localStorage.setItem('fbc-gymres', JSON.stringify(all));
    } else { const { error } = await window.fbcSupabase.rpc('gym_reserve', { p_day: d, p_slot: s, p_name: grMeName() }); if (error) throw error; }
    toast(`Rezervováno: ${fmtShort(d)} ${s}–${slotEnd(s)}`);
  } catch (e) { toast(e.message || 'Rezervace se nepovedla', 'bad'); }
  GR.busy = false; await grLoad();
}
async function grCancel(d, s, who) {
  if (GR.busy) return; GR.busy = true;
  try {
    const target = who || S.me.id;
    if (!grCloud()) { const all = grLocal(); all[grKey(d, s)] = (all[grKey(d, s)] || []).filter((r) => r.uid !== target); localStorage.setItem('fbc-gymres', JSON.stringify(all)); }
    else { const { error } = await window.fbcSupabase.rpc('gym_cancel', { p_day: d, p_slot: s, p_uid: who || null }); if (error) throw error; }
    toast('Rezervace zrušena');
  } catch (e) { toast(e.message || 'Zrušení se nepovedlo', 'bad'); }
  GR.busy = false; await grLoad();
}

function SlotRow({ d, s, names }) {
  const l = grList(d, s); const mine = grMine(d, s); const full = l.length >= OPEN_GYM.cap; const past = grPast(d, s);
  const coach = S.mode !== 'portal' && canManage();
  const st = grState(d, s);
  const msg = past || st === 'free' ? null : st === 'go' ? ['ok', `Platí · ${l.length} lidé`] : st === 'ok' ? ['ok', 'Schváleno trenérem – může přijít'] : mine ? ['wait', 'Jsi tu zatím sám – čeká se, až se přihlásí další. Zatím s tím nepočítej.'] : ['wait', `${(l[0] && l[0].name) || 'Někdo'} čeká na parťáka – přihlas se a hodina se otevře`];
  return html`<div class=${cls('gslot', mine && 'is-mine', full && 'is-full', past && 'is-past', 'gs-' + st)}>
    <div class="gslot-t"><b>${s}–${slotEnd(s)}</b><span class="gslot-bar">${Array.from({ length: OPEN_GYM.cap }, (_, i) => html`<i class=${i < l.length ? 'on' : ''}></i>`)}</span><span class="small muted tnum">${l.length}/${OPEN_GYM.cap}</span></div>
    ${names && l.length > 0 && html`<div class="gslot-n">${l.map((r) => html`<span class=${cls('gname', r.uid === S.me.id && 'me')}>${r.name || 'Hráč'}${coach && r.uid !== S.me.id && !past && html`<button type="button" title="Zrušit rezervaci" onClick=${() => grCancel(d, s, r.uid)}>×</button>`}</span>`)}</div>`}
    ${msg && html`<div class=${cls('gslot-st', 'gst-' + msg[0])}>${msg[0] === 'wait' && html`<span class="runbar-dot"></span>`}${msg[1]}${coach && st === 'wait' ? html` <${Btn} small kind="primary" onClick=${() => grApprove(d, s, true)}>Schválit<//>` : coach && st === 'ok' ? html` <${Btn} small onClick=${() => grApprove(d, s, false)}>Zrušit schválení<//>` : ''}</div>`}
    <div class="gslot-a">${past ? html`<span class="small muted">proběhlo</span>`
      : mine ? html`<${Btn} small onClick=${() => grCancel(d, s)}>Zrušit<//>`
      : full ? html`<span class="small tone-bad">plno</span>`
      : html`<${Btn} small kind="primary" onClick=${() => grReserve(d, s)}>Rezervovat<//>`}</div>
  </div>`;
}
function OpenGymSlots({ d, names = true }) {
  const g = useGymRes();
  if (g.err) return html`<div class="alert alert-warn"><${Icon} n="cross" /><div>${g.err}</div></div>`;
  return html`<div class="gslots">${ogDay(d).slots.map((s) => html`<${SlotRow} d=${d} s=${s} names=${names} />`)}</div>`;
}
function OpenGymModal({ d, onClose }) {
  const [day, setDay] = useState(d);
  const days = []; for (let x = today(); x <= addDays(today(), OPEN_GYM.ahead); x = addDays(x, 1)) if (isOpenGymDay(x)) days.push(x);
  return html`<${Modal} title="Dobrovolný gym" onClose=${onClose}>
    <p class="muted small">${OG_TXT} · ${OPEN_GYM.min}–${OPEN_GYM.cap} lidí na hodinu. Hodina platí, až jsou přihlášení aspoň ${OPEN_GYM.min} (nebo ji schválí trenér). Rezervuj si hodinu, ať se v gymu nepotkáte všichni naráz.</p>
    <div class="chips" style="margin:10px 0">${days.map((x) => html`<button type="button" class=${cls('chip', x === day && 'on')} onClick=${() => setDay(x)}>${DAYS[(fromISO(x).getDay() + 6) % 7]} ${fmtShort(x)}</button>`)}</div>
    <${OpenGymSlots} d=${day} />
  <//>`;
}
/* okno se vykresluje nahoře v aplikaci (OpenGymHost), ne uvnitř dne — jinak by ho ořízl rodič s animací */
function openGym(d) { S.ui.ogym = d; notify(); }
function OpenGymHost() { return S.ui.ogym ? html`<${OpenGymModal} d=${S.ui.ogym} onClose=${() => { S.ui.ogym = null; notify(); }} />` : null; }
/* blok v týdnu kalendáře (Po, Pá) */
function OpenGymDay({ d }) {
  const g = useGymRes();
  if (!isOpenGymDay(d) || d < addDays(today(), -1) || d > addDays(today(), OPEN_GYM.ahead)) return null;
  const mine = ogDay(d).slots.filter((s) => grMine(d, s));
  return html`<button type="button" class=${cls('ogym', mine.length && 'is-mine')} style=${`--tc:${SESSION_TYPES.gym.color}`} onClick=${() => openGym(d)}>
      <span class="schip-top"><span class="schip-type">GYM</span><span class="schip-time">${ogDay(d).from}–${ogDay(d).to}</span></span>
      <span class="schip-t">Dobrovolný gym${mine.length ? ' · máš ' + mine.join(', ') : ''}</span>
      ${S.mode !== 'portal' ? html`<span class="ogym-l">${ogDay(d).slots.map((s) => { const l = grList(d, s); return html`<span class="ogym-r"><span class=${cls('ogym-c', l.length >= OPEN_GYM.cap && 'full')}>${s} · ${l.length}/${OPEN_GYM.cap}</span><span class="ogym-n">${l.length ? l.map((r) => r.name || 'Hráč').join(', ') : html`<span class="muted">volno</span>`}</span></span>`; })}</span>`
        : html`<span class="ogym-s">${ogDay(d).slots.map((s) => { const n = grList(d, s).length; return html`<span class=${cls('ogym-c', n >= OPEN_GYM.cap && 'full')} title=${s}>${s.slice(0, 2)}h ${n}/${OPEN_GYM.cap}</span>`; })}</span>`}
    </button>`;
}
/* karta v hráčské aplikaci (záložka Dnes) */
function OpenGymCard() {
  useGymRes();
  let d = today(); while (!isOpenGymDay(d) || (d === today() && grPast(d, ogDay(d).slots[ogDay(d).slots.length - 1]))) d = addDays(d, 1);
  const mine = []; for (let x = today(); x <= addDays(today(), OPEN_GYM.ahead); x = addDays(x, 1)) if (isOpenGymDay(x)) ogDay(x).slots.forEach((s) => { if (grMine(x, s) && !grPast(x, s)) mine.push([x, s]); });
  return html`<button type="button" class="pa-tile" onClick=${() => openGym(d)}><${Icon} n="dumbbell" />
      <div class="grow"><b>Dobrovolný gym</b><span class="muted small">${mine.length ? 'Máš: ' + mine.slice(0, 3).map(([x, s]) => `${relDay(x)} ${s}`).join(', ') : `${OG_TXT} · nejbližší ${relDay(d)}`}</span></div>
      <span class="btn btn-primary btn-sm">Rezervovat</span></button>`;
}

/* ---------- zápasy z automatizace (český florbal) ----------
   Automatizace zapíše dokument cfg/zapasy = { updated, rows: [{ id, date:'YYYY-MM-DD', start:'HH:MM', home, away, venue, score?, cat?, url? }] }.
   Trenérská aplikace z něj založí / aktualizuje zápasy v kalendáři (sessions/m-<id>), ručně přidané zápasy nechá být. */
function syncMatchFeed() {
  if (S.mode !== 'cloud' || !canManage() || !S.loaded.sessions || !S.loaded.cfg) return;
  const f = S.d.cfg && S.d.cfg.zapasy; if (!f || !Array.isArray(f.rows)) return;
  for (const m of f.rows) {
    if (!m || !m.id || !m.date) continue;
    const id = 'm-' + String(m.id).replace(/[^\w-]/g, '');
    const want = { date: m.date, start: m.start || '', title: [m.home, m.away].filter(Boolean).join(' – ') || 'Zápas', location: m.venue || '', score: m.score || '' };
    const cur = S.d.sessions[id];
    if (!cur) put('sessions', id, { ...want, type: 'zapas', cat: m.cat || defaultCat(), duration: 90, focus: '', status: m.score ? 'done' : 'planned', published: true, playerIds: [], items: [], ext: 'ceskyflorbal', extId: String(m.id), url: m.url || '', createdBy: 'auto', createdAt: Date.now() });
    else { const ch = {}; for (const k of Object.keys(want)) if ((cur[k] || '') !== want[k]) ch[k] = want[k]; if (want.score && cur.status !== 'done') ch.status = 'done'; if (Object.keys(ch).length) patch('sessions', id, ch); }
  }
}

if (typeof notify === 'function') notify();
