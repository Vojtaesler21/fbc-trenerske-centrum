"use strict";
/* ============================================================
   41 · HRÁČ: VLASTNÍ TRÉNINK STEJNĚ JAKO TRENÉR
   Skládání A/B/C/D + výběr cviků + zápis sérií (KioskGym) jako „Můj trénink".
   Po dokončení se uloží do px.in.f (Moje odcvičené) → trenér ho vidí v kartě hráče.
   ============================================================ */
function pselfCreate(pid, id, ev) {
  const sess = { type: 'gym', date: ev.date, start: ev.start, title: ev.title, playerIds: [pid], src: 'pself', status: 'planned', blocks: cleanOwnBlocks(ev.blocks), ...(ev.grp ? { grp: ev.grp } : {}), createdAt: Date.now() };
  S.d.sessions = { ...S.d.sessions, [id]: sess }; notify();
  pref.set('pself-sid', id); pref.set('pself-s', { id, s: sess });
}
/* zapsané série → px.in.f (historie hráče + karta u trenéra); false = nic zapsaného */
function pselfExport(pid, sid, s, at) {
  const r = S.d.results[`${sid}_${pid}`] || {}; const log = r.log || {};
  const exsAll = [...((s && s.blocks) || []).flatMap((b) => b.exercises || []).filter((e) => !(r.hid || []).includes(e.id)), ...(r.extra || [])];
  const exs = exsAll.map((e) => ({
    name: e.name, track: trackForFbc(fieldsOf(e), e.effort), plan: '',
    sets: (log[e.id] || []).filter((x) => x && (x.done || num(x.kg) != null)).map((x) => ({ kg: x.kg ?? '', reps: x.reps ?? '', rpe: x.eff ?? x.rpe ?? '', sec: x.sec ?? '', done: !!x.done })),
  })).filter((e) => e.sets.length);
  if (!exs.length) return false;
  const min = r.startedAt ? Math.max(1, Math.round((at - r.startedAt) / 60000)) : null;
  pxInWrite({ f: { [uid().replace(/-/g, '').slice(0, 16)]: { date: s.date || today(), title: (s.title || 'Vlastní trénink').slice(0, 80), exs, rpe: null, min: min || 45, note: '', done: true, at, _t: Date.now() } } });
  return true;
}
function PlayerOwnFlow({ pid, onClose }) {
  const [sid, setSid] = useState(() => pref.get('pself-sid', null));
  const saved = sid ? pref.get('pself-s', null) : null;
  const s = sid && (S.d.sessions[sid] || (saved && saved.id === sid ? saved.s : null));
  // rozpracovaný trénink přežije obnovení stránky
  useEffect(() => { if (sid && !S.d.sessions[sid]) { const saved = pref.get('pself-s', null); if (saved && saved.id === sid) { S.d.sessions = { ...S.d.sessions, [sid]: saved.s }; notify(); } else { setSid(null); pref.set('pself-sid', null); } } }, []);
  const create = (id, ev) => pselfCreate(pid, id, ev);
  const finish = () => {
    if (KG_FLUSH) KG_FLUSH();
    if (pselfExport(pid, sid, s, Date.now())) toast('Trénink uložen · trenér ho uvidí ve tvé kartě', 'ok');
    else toast('Trénink ukončen bez zapsaných sérií');
    const n = { ...S.d.sessions }; delete n[sid]; S.d.sessions = n; notify();
    pref.set('pself-sid', null); pref.set('pself-s', null); setSid(null); onClose();
  };
  if (s) return html`<div class="stack"><button type="button" class="link" onClick=${() => { if (confirm('Ukončit trénink? Zapsané série se uloží.')) finish(); }}><${Icon} n="chevL" /> Ukončit</button>
    <button type="button" class="link" onClick=${onClose}>Odejít — trénink poběží dál</button>
    <h2 class="pa-h">${s.title || 'Vlastní trénink'}</h2>
    <${KioskGym} pid=${pid} s=${s} sid=${sid} onFinish=${finish} /></div>`;
  return html`<div class="stack">
    <button type="button" class="link" onClick=${onClose}><${Icon} n="chevL" /> Zpět</button>
    <h2 class="pa-h">Vlastní trénink</h2>
    <${PairInvites} onJoin=${(ev) => { const id = 'own' + uid(); create(id, ev); setSid(id); }} />
    <${OwnWorkout} open startFlow=${(x) => setSid(x.id)} onCreate=${create} />
    <${ProgressPanel} pid=${pid} title="Moje zlepšení" />
  </div>`;
}

/* lišta dole: rozběhnutý vlastní trénink nezmizí, klepnutím se vrátíš */
function RunBar({ title, onOpen }) {
  return html`<button type="button" class="runbar" onClick=${onOpen}><span class="runbar-dot"></span><b>Trénink běží</b><span class="grow runbar-t">${title || 'Vlastní trénink'}</span><span>Pokračovat ›</span></button>`;
}
