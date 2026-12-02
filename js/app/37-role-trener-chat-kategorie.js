"use strict";
/* ============================================================
   37 · ROLE, PŘIŘAZENÍ TRENÉRA HRÁČI, TÝMOVÝ CHAT KATEGORIE (trenéři + hráči)
   Týmový chat: docs  cc_<kategorie>/<uid>_<id>  (čtou a píšou schválení členové
   dané kategorie a všichni trenéři; každý maže jen svoje zprávy).
   ============================================================ */

/* ---------- zaškrtávání rolí (více rolí najednou) ---------- */
function RoleChecks({ value, onChange }) {
  const cur = value || [];
  const tog = (k) => { const n = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]; if (!n.length) return toast('Nech zaškrtnutou aspoň jednu roli', 'warn'); onChange(n); };
  return html`<div class="chips role-checks" role="group" aria-label="Role">${Object.entries(roles()).filter(([k]) => k !== 'pending').map(([k, r]) => html`<button type="button" class=${cls('chip chip-s', cur.includes(k) && 'on')} aria-pressed=${cur.includes(k)} onClick=${() => tog(k)}>${cur.includes(k) ? html`<${Icon} n="check" size=${13} />` : html`<${Icon} n="plus" size=${13} />`}${r.label}</button>`)}</div>`;
}

/* ---------- přiřazení trenérů k hráči (karta hráče → Základní údaje) ---------- */
function coachOptions() {
  return Object.entries(S.d.staff).filter(([, s]) => s && s.role && s.role !== 'pending').map(([id, s]) => ({ id, name: s.displayName || staffName(id), role: rolesLabel(s) })).sort((a, b) => czSort(a.name, b.name));
}
function CoachPicker({ id, p }) {
  const list = coachOptions(); const cur = p.coachIds || [];
  if (!list.length) return html`<p class="muted small">Zatím nejsou schválení žádní trenéři.</p>`;
  const tog = (cid) => patch('players', id, { coachIds: cur.includes(cid) ? cur.filter((x) => x !== cid) : [...cur, cid] });
  return html`<div class="chips">${list.map((c) => html`<button type="button" class=${cls('chip', cur.includes(c.id) && 'on')} onClick=${() => tog(c.id)} title=${c.role}>${cur.includes(c.id) && html`<${Icon} n="check" size=${14} />`}${c.name}<span class="chip-n">${c.role}</span></button>`)}</div>`;
}
const playerCoachNames = (p) => (p && p.coachIds || []).map((c) => staffName(c)).filter(Boolean);

/* ---------- týmový chat kategorie ---------- */
function CatChat({ cat, compact }) {
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const endRef = useRef(null);
  useEffect(() => {
    if (!DB || !cat) { setMsgs([]); return; }
    const un = DB.collection(`cc_${cat}`).onSnapshot((snap) => setMsgs(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-200)), () => setMsgs([]));
    return () => { try { un && un(); } catch {} };
  }, [cat]);
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ block: 'end', behavior: 'smooth' }); pref.set('cc-seen-' + cat, Date.now()); }, [msgs && msgs.length]);
  if (!DB) return html`<${Empty} icon="chat" title="Týmový chat">Funguje po přihlášení v online verzi.<//>`;
  const send = async () => {
    const t = text.trim(); if (!t) return;
    const coach = S.mode !== 'portal';
    const m = { uid: S.me.id, name: coach ? staffName(S.me.id) : (myPx() && myPx().name) || S.me.name || 'Hráč', coach, text: t.slice(0, 2000), at: Date.now() };
    setText('');
    try { await DB.doc(`cc_${cat}/${S.me.id}_${uid().replace(/-/g, '').slice(0, 12)}`).set(m); } catch { toast('Zprávu se nepodařilo odeslat', 'bad'); setText(t); }
  };
  const remove = async (id) => { try { await DB.doc(`cc_${cat}/${id}`).delete(); } catch { toast('Smazat nejde', 'bad'); } };
  const list = msgs || [];
  return html`<div class=${cls('cc', compact && 'cc-compact')}>
    <div class="chat-list">${msgs == null ? html`<p class="muted small">Načítám…</p>` : list.map((m, i) => { const mine = m.uid === S.me.id; const first = i === 0 || list[i - 1].uid !== m.uid || (m.at - list[i - 1].at) > 600000;
      return html`<div class=${cls('cmsg', mine && 'mine')}>${first && html`<div class="cmsg-h">${!mine && html`<b>${m.name}${m.coach ? html` <span class="pill pill-accent">trenér</span>` : ''}</b>`}<span class="muted small">${fmtTs(m.at)}</span></div>`}
        <div class="cmsg-b">${m.text}</div>${mine && html`<button type="button" class="link small muted" onClick=${() => remove(m.id)}>smazat</button>`}</div>`; })}
      ${msgs && !list.length && html`<${Empty} icon="chat" title="Zatím ticho">Napiš první zprávu celému týmu.<//>`}<div ref=${endRef}></div></div>
    <div class="compose"><textarea class="inp" rows="1" value=${text} placeholder="Zpráva pro celý tým…" aria-label="Zpráva pro tým" onInput=${(e) => setText(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}></textarea><${Btn} kind="primary" icon="chat" title="Odeslat" onClick=${send} /></div>
  </div>`;
}

/* ---------- hráčská aplikace: chat s trenérem / týmový chat ---------- */
function myPlayerCat() {
  const px = myPx(); const pid = px && px.pid;
  const p = pid && ((S.d.players[pid]) || ((S.d.pub._roster && S.d.pub._roster.players) || []).find((x) => x.id === pid));
  return (p && p.cat) || (px && px.cat) || '';
}
function PlayerChatTabs() {
  const cat = myPlayerCat();
  const [t, setT] = useState(() => pref.get('pchat-tab', 'trener'));
  const set = (v) => { setT(v); pref.set('pchat-tab', v); };
  return html`<div class="stack-s">
    <${Seg} value=${t} onChange=${set} options=${[['trener', 'Trenér'], ...(cat ? [['tym', 'Tým']] : []), ['napady', '💡 Nápady']]} />
    ${t === 'napady' ? html`<${FeedbackBoard} embedded />` : t === 'tym' && cat ? html`<${CatChat} cat=${cat} />` : html`<${PlayerChat} />`}
  </div>`;
}
