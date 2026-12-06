"use strict";
/* ============================================================
   25 · CHAT TRENÉRŮ — kanály po kategoriích, @zmínky hráčů a trenérů
   ============================================================ */
function ChatView() {
  const cats = categories().filter((c) => myCats().includes(c.id));
  const [ch, setCh] = useState(pref.get('chat-ch', 'all') === 'satna' ? 'all' : pref.get('chat-ch', 'all'));
  const [text, setText] = useState('');
  const endRef = useRef(null);
  const msgs = Object.entries(S.d.chat).map(([id, m]) => ({ ...m, id })).filter((m) => (m.ch || 'all') === ch).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-150);
  useEffect(() => { pref.set('chat-seen', Date.now()); notify(); }, [msgs.length, ch]);
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ block: 'end' }); }, [msgs.length, ch]);
  useEffect(() => resolveProfiles([...new Set(msgs.map((m) => m.uid))]), [msgs.length]);
  const ps = playersList();
  const staff = Object.entries(S.d.staff).map(([id, s]) => ({ id, name: s.displayName || '' })).filter((s) => s.name);
  const send = () => {
    const t = text.trim(); if (!t) return;
    const at = (t.match(/@[\p{L}.]+(?:\s[\p{L}.]+)?/gu) || []).map((x) => normTxt(x.slice(1)));
    const pids = ps.filter((p) => at.some((a) => normTxt(p.name) === a || normTxt(p.name).split(' ').includes(a.split(' ')[0]) && normTxt(p.name).includes(a))).map((p) => p.id);
    const uids = staff.filter((s) => at.some((a) => normTxt(s.name).startsWith(a))).map((s) => s.id);
    put('chat', uid(), { ch, uid: S.me.id, text: t, at: Date.now(), pids, uids });
    if (uids.length) logEvent({ topic: 'team', title: `Zmínka v chatu · ${staffName(S.me.id)}`, text: t.slice(0, 140), link: 'chat' });
    setText('');
  };
  return html`<div class="page chat-page">
    <${PageHead} eyebrow="Rychlá domluva" title="Chat" sub="Zprávy s hráči a domluva trenérů po kategoriích. Napiš @Příjmení hráče a zpráva se objeví v jeho kartě." />
    <div class="chips"><button type="button" class=${cls('chip', ch === 'hraci' && 'on')} onClick=${() => { setCh('hraci'); pref.set('chat-ch', 'hraci'); }}><${Icon} n="users" size=${15} /> Hráči${allPlayerUnread() > 0 && ch !== 'hraci' ? html` <b class="nav-b">${allPlayerUnread()}</b>` : ''}</button>${[['all', 'Trenéři · všichni'], ...cats.map((c) => [c.id, c.name])].map(([id, l]) => { const n = Object.values(S.d.chat).filter((m) => (m.ch || 'all') === id && (m.at || 0) > pref.get('chat-seen-' + id, 0) && m.uid !== S.me.id).length; return html`<button type="button" class=${cls('chip', ch === id && 'on')} onClick=${() => { pref.set('chat-seen-' + ch, Date.now()); setCh(id); pref.set('chat-ch', id); pref.set('chat-seen-' + id, Date.now()); }}>${l}${n && ch !== id ? html` <b class="nav-b">${n}</b>` : ''}</button>`; })}${cats.map((c) => html`<button type="button" class=${cls('chip', ch === 'tym:' + c.id && 'on')} onClick=${() => { setCh('tym:' + c.id); pref.set('chat-ch', 'tym:' + c.id); }}><${Icon} n="users" size=${14} /> ${c.name} · tým s hráči</button>`)}</div>
    ${ch === 'hraci' ? html`<${PlayerChats} />` : String(ch).startsWith('tym:') ? html`<${CatChat} cat=${ch.slice(4)} />` : html`<div class="chat-list">${msgs.map((m, i) => { const mine = m.uid === S.me.id; const first = i === 0 || msgs[i - 1].uid !== m.uid || (m.at - msgs[i - 1].at) > 600000; return html`<div class=${cls('cmsg', mine && 'mine')}>
      ${first && html`<div class="cmsg-h">${!mine && html`<b>${staffName(m.uid)}</b>`}<span class="muted small">${fmtTs(m.at)}</span></div>`}
      <div class="cmsg-b">${m.text}${(m.pids || []).length > 0 && html`<div class="row gap-s wrap">${m.pids.map((pid) => html`<button type="button" class="chip" onClick=${() => go('h-' + pid)}>${playerName(pid)}</button>`)}</div>`}</div>
      ${mine && html`<button type="button" class="link small muted" onClick=${() => del('chat', m.id)}>smazat</button>`}</div>`; })}
      ${!msgs.length && html`<${Empty} icon="chat" title="Zatím ticho">Napište první zprávu kolegům.<//>`}<div ref=${endRef}></div></div>
    <div class="compose"><textarea class="inp" rows="2" value=${text} placeholder="Zpráva… (Enter odešle, Shift+Enter nový řádek)" aria-label="Zpráva" onInput=${(e) => setText(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}></textarea><${Btn} kind="primary" icon="up" title="Odeslat" onClick=${send} disabled=${!text.trim()}>Odeslat<//></div>`}
  </div>`;
}
const chatUnread = () => { const seen = pref.get('chat-seen', 0); return Object.values(S.d.chat).filter((m) => (m.at || 0) > seen && m.uid !== S.me.id).length; };
function PlayerChatMentions({ pid }) {
  const ms = Object.values(S.d.chat).filter((m) => (m.pids || []).includes(pid)).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 5);
  if (!ms.length) return null;
  return html`<${Card} title="Zmínky v chatu trenérů" actions=${html`<${Btn} small icon="chat" onClick=${() => go('chat')}>Chat<//>`}><div class="list">${ms.map((m) => html`<div class="list-row"><span class="grow"><b>${staffName(m.uid)}</b> <span class="muted small">${fmtTs(m.at)}</span><div>${m.text}</div></span></div>`)}</div><//>`;
}
