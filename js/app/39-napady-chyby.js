"use strict";
/* ============================================================
   39 · NÁPADY A CHYBY — vlákna jako na Discordu
   fb/<uid>_<id>   vlákno {type, title, text, uid, name, coach, at}
   fbm/<uid>_<id>  odpověď {thread, text, uid, name, coach, at}
   fbs/<vlákno>    stav {status, by, at} – mění jen trenéři
   ============================================================ */
const FB_TYPES = { navrh: ['Návrh', '💡'], chyba: ['Chyba', '🐞'], zmena: ['Změna', '🔧'] };
const FB_STATUS = { nove: ['Nové', 'info'], prace: ['Pracuje se', 'warn'], hotovo: ['Hotovo', 'ok'], nebude: ['Nebude se dělat', 'mute'] };
const fbIsCoach = () => S.mode !== 'portal';
const fbMyName = () => (fbIsCoach() ? staffName(S.me.id) : (myPx() && myPx().name) || S.me.name) || 'Uživatel';
const fbId = () => `${S.me.id}_${uid().replace(/-/g, '').slice(0, 12)}`;

function useFbData() {
  const [d, setD] = useState({ t: null, m: [], s: {} });
  useEffect(() => {
    if (!DB) return;
    const sub = (col, fn) => DB.collection(col).onSnapshot((snap) => fn(snap.docs.map((x) => ({ id: x.id, ...x.data() }))), () => fn([]));
    const u1 = sub('fb', (t) => setD((p) => ({ ...p, t })));
    const u2 = sub('fbm', (m) => setD((p) => ({ ...p, m })));
    const u3 = sub('fbs', (s) => setD((p) => ({ ...p, s: Object.fromEntries(s.map((x) => [x.id, x])) })));
    return () => [u1, u2, u3].forEach((u) => { try { u && u(); } catch {} });
  }, []);
  return d;
}
const fbSeenKey = (id) => 'fb-seen-' + id;

function FeedbackBoard({ embedded }) {
  const { t, m, s } = useFbData();
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [type, setType] = useState('');
  const [st, setSt] = useState('aktivni');
  if (!DB) return html`<${Empty} icon="chat" title="Nápady a chyby">Funguje po přihlášení v online verzi.<//>`;
  const threads = (t || []).map((x) => {
    const rep = m.filter((r) => r.thread === x.id);
    const last = Math.max(x.at || 0, ...rep.map((r) => r.at || 0));
    return { ...x, rep, last, status: (s[x.id] && s[x.id].status) || 'nove', unread: last > pref.get(fbSeenKey(x.id), 0) && (rep.length ? rep[rep.length - 1].uid : x.uid) !== S.me.id };
  }).sort((a, b) => b.last - a.last);
  const shown = threads.filter((x) => (!type || x.type === type) && (st === 'vse' || (st === 'aktivni' ? ['nove', 'prace'].includes(x.status) : x.status === st)));
  const cur = open && threads.find((x) => x.id === open);
  const create = async () => {
    const title = (form.title || '').trim(); if (title.length < 3) return toast('Napiš krátký název', 'warn');
    const id = fbId();
    try { await DB.doc(`fb/${id}`).set({ type: form.type, title: title.slice(0, 120), text: (form.text || '').trim().slice(0, 3000), uid: S.me.id, name: fbMyName(), coach: fbIsCoach(), at: Date.now() }); setForm(null); setOpen(id); toast('Vlákno založeno'); }
    catch { toast('Nepodařilo se uložit', 'bad'); }
  };
  const counts = (k) => threads.filter((x) => x.status === k).length;
  return html`<div class=${cls('fb', embedded ? 'stack-s' : 'page')}>
    ${!embedded && html`<${PageHead} eyebrow="Pro všechny" title="Nápady a chyby" sub="Napiš návrh, nahlas chybu nebo požadovanou změnu. Ke každému vláknu se dá diskutovat, správce označí, jestli se na tom pracuje." />`}
    <button type="button" class="fb-new" onClick=${() => setForm({ type: 'navrh', title: '', text: '' })}><span class="fb-new-i"><${Icon} n="plus" size=${20} /></span><span class="grow"><b>Nové vlákno</b><span class="small">Návrh, chyba nebo změna</span></span></button>
    <div class="chips">${[['', 'Vše'], ...Object.entries(FB_TYPES).map(([k, [l, e]]) => [k, `${e} ${l}`])].map(([k, l]) => html`<button type="button" class=${cls('chip', type === k && 'on')} onClick=${() => setType(k)}>${l}</button>`)}</div>
    <${Seg} small value=${st} onChange=${setSt} options=${[['aktivni', `Otevřené · ${counts('nove') + counts('prace')}`], ['hotovo', `Hotovo · ${counts('hotovo')}`], ['nebude', 'Nebude'], ['vse', 'Vše']]} />
    ${t == null ? html`<p class="muted small">Načítám…</p>` : shown.length ? html`<div class="fb-list">${shown.map((x, i) => html`<button type="button" class=${cls('fb-t', x.unread && 'unread')} style=${`--i:${Math.min(i, 10)}`} onClick=${() => { setOpen(x.id); pref.set(fbSeenKey(x.id), Date.now()); }}>
        <span class="fb-ic">${(FB_TYPES[x.type] || FB_TYPES.navrh)[1]}</span>
        <span class="grow"><span class="fb-tt">${x.title}</span><span class="muted small">${x.name}${x.coach ? ' · trenér' : ''} · ${fmtTs(x.last)}</span></span>
        <span class="fb-r"><span class=${'pill pill-' + FB_STATUS[x.status][1]}>${FB_STATUS[x.status][0]}</span><span class="fb-n"><${Icon} n="chat" size=${13} />${x.rep.length}</span></span>
      </button>`)}</div>`
      : html`<${Empty} icon="chat" title="Tady zatím nic není">Založ první vlákno – třeba co by se v aplikaci hodilo.<//>`}
    ${form && html`<${Modal} title="Nové vlákno" onClose=${() => setForm(null)} footer=${html`<${Btn} onClick=${() => setForm(null)}>Zrušit<//><span class="grow"></span><${Btn} kind="primary" icon="check" onClick=${create}>Založit<//>`}>
      <${Seg} value=${form.type} onChange=${(v) => setForm({ ...form, type: v })} options=${Object.entries(FB_TYPES).map(([k, [l, e]]) => [k, `${e} ${l}`])} />
      <${Field} label="Název"><input class="inp" value=${form.title} maxlength="120" placeholder=${form.type === 'chyba' ? 'Např. Nejde uložit trénink na iPhonu' : 'Např. Přidat graf docházky'} onInput=${(e) => setForm({ ...form, title: e.target.value })} /><//>
      <${Field} label=${form.type === 'chyba' ? 'Co se stalo a jak to zopakovat' : 'Popis'}><textarea class="inp" rows="5" value=${form.text} onInput=${(e) => setForm({ ...form, text: e.target.value })}></textarea><//>
    <//>`}
    ${cur && html`<${FbThread} th=${cur} st=${s[cur.id]} onClose=${() => { pref.set(fbSeenKey(cur.id), Date.now()); setOpen(null); }} />`}
  </div>`;
}

function FbThread({ th, onClose }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);
  const mine = th.uid === S.me.id;
  const admin = fbIsCoach() && (canManage() || S.mode === 'cloud');
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ block: 'end', behavior: 'smooth' }); pref.set(fbSeenKey(th.id), Date.now()); }, [th.rep.length]);
  const send = async () => {
    const t = text.trim(); if (!t) return; setText('');
    try { await DB.doc(`fbm/${fbId()}`).set({ thread: th.id, text: t.slice(0, 2000), uid: S.me.id, name: fbMyName(), coach: fbIsCoach(), at: Date.now() }); }
    catch { toast('Nepodařilo se odeslat', 'bad'); setText(t); }
  };
  const setStatus = async (v) => { try { await DB.doc(`fbs/${th.id}`).set({ status: v, by: S.me.id, byName: fbMyName(), at: Date.now() }); toast('Stav: ' + FB_STATUS[v][0]); } catch { toast('Stav může měnit jen trenér', 'bad'); } };
  const removeThread = async () => { try { for (const r of th.rep) { if (r.uid === S.me.id || admin) await DB.doc(`fbm/${r.id}`).delete().catch(() => {}); } await DB.doc(`fb/${th.id}`).delete(); onClose(); toast('Vlákno smazáno'); } catch { toast('Smazat nejde', 'bad'); } };
  return html`<${Modal} full title=${th.title} onClose=${onClose}>
    <div class="fb-head"><span class="pill pill-accent">${(FB_TYPES[th.type] || FB_TYPES.navrh)[1]} ${(FB_TYPES[th.type] || FB_TYPES.navrh)[0]}</span><span class=${'pill pill-' + FB_STATUS[th.status][1]}>${FB_STATUS[th.status][0]}</span><span class="muted small">${th.name}${th.coach ? ' · trenér' : ''} · ${fmtTs(th.at)}</span></div>
    ${admin && html`<div class="fb-adm"><span class="small muted">Stav (správce):</span><div class="chips">${Object.entries(FB_STATUS).map(([k, [l]]) => html`<button type="button" class=${cls('chip chip-s', th.status === k && 'on')} onClick=${() => setStatus(k)}>${l}</button>`)}</div></div>`}
    ${th.text && html`<div class="fb-body">${th.text}</div>`}
    <div class="chat-list fb-chat">${th.rep.sort((a, b) => a.at - b.at).map((r) => { const me = r.uid === S.me.id; return html`<div class=${cls('cmsg', me && 'mine')}><div class="cmsg-h">${!me && html`<b>${r.name}${r.coach ? html` <span class="pill pill-accent">trenér</span>` : ''}</b>`}<span class="muted small">${fmtTs(r.at)}</span></div><div class="cmsg-b">${r.text}</div>${(me || admin) && html`<button type="button" class="link small muted" onClick=${() => DB.doc(`fbm/${r.id}`).delete().catch(() => toast('Smazat nejde', 'bad'))}>smazat</button>`}</div>`; })}
      ${!th.rep.length && html`<p class="muted small">Zatím bez odpovědí. Napiš první.</p>`}<div ref=${endRef}></div></div>
    <div class="compose"><textarea class="inp" rows="1" value=${text} placeholder="Odpovědět ve vlákně…" aria-label="Odpověď" onInput=${(e) => setText(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}></textarea><${Btn} kind="primary" icon="up" title="Odeslat" onClick=${send}>Odeslat<//></div>
    ${(mine || admin) && html`<div class="row end"><${ConfirmBtn} small confirm="Smazat celé vlákno?" onConfirm=${removeThread}>Smazat vlákno<//></div>`}
  <//>`;
}
