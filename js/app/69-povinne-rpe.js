/* 69 · Povinné RPE a známka trenérovi po tréninku + kdo právě trénuje (řazení soupisky).
   Vše se řídí kalendářem (přesuny a zrušení se počítají samy). Upozornění posílá databáze: supabase/22. */
const RPE_FROM = '2026-12-24'; // starší tréninky nikoho nezamknou
const RPE_TYPES = ['florbal', 'gym', 'kondice', 'pohyb', 'zapas'];
const GRADES = [[1, 'Výborně', 'bavilo mě to a posunulo'], [2, 'Chvalitebně', 'dobrý, jen drobnosti'], [3, 'Dobře', 'průměr'], [4, 'Dostatečně', 'zmatek nebo málo vysvětlené'], [5, 'Nedostatečně', 'nic mi nedal']];
const sessionSpan = (s) => { const a = fromISO(s.date).getTime() + sportMin(s.start) * 60000; return [a, a + (num(s.duration) || 60) * 60000]; };
const wasAbsent = (s, pid) => ['absent', 'excused'].includes((s.attendance || {})[pid]);
/* dluží hráč vyplnění? od 5 min po konci, nejdéle 48 h; trénink bez času až po odcvičení */
function rpeOwed(s, pid, result, now) {
  if (s.self || s.src === 'self' || s.src === 'pself' || s.local || !s.date || s.date < RPE_FROM || s.status === 'cancelled' || !RPE_TYPES.includes(s.type)) return false;
  if ((s.rpe && s.rpe[pid] && s.rpe[pid].rpe != null) || wasAbsent(s, pid)) return false;
  if (!s.start) return (result || {}).status === 'done' && now < fromISO(s.date).getTime() + 3 * 86400000;
  const end = sessionSpan(s)[1];
  return now >= end + 5 * 60000 && now < end + 48 * 3600000;
}
const rpeDue = (pid) => sessionsList().filter((s) => rpeOwed(s, pid, S.d.results[`${s.id}_${pid}`], Date.now())).sort((a, b) => a.date.localeCompare(b.date))[0];
/* známka: odeslání se opakuje, dokud neprojde (bez signálu nesmí hráče zdržet). V databázi je 5 = nejlepší, proto 6 − známka. */
async function fbFlush() {
  if (!window.fbcSupabase) return;
  for (const x of pref.get('fb-q', [])) {
    const { error } = await window.fbcSupabase.rpc('fb_anon_send', { p_sid: x.sid, p_rating: x.r, p_txt: x.t });
    if (error && /fetch|network|load failed/i.test(error.message)) return;
    pref.set('fb-q', pref.get('fb-q', []).filter((y) => y.sid !== x.sid));
  }
}
const fbSend = (sid, grade, t) => { pref.set('fb-q', [...pref.get('fb-q', []).filter((y) => y.sid !== sid), { sid, r: 6 - grade, t }]); fbFlush(); };
function RpeGate({ pid, s }) {
  useEffect(() => { fbFlush(); }, []);
  return html`<div class="stack">
    <h2 class="pa-h">${sessionTitle(s)} · ${relDay(s.date)}</h2>
    <p class="alert alert-info">${s.type === 'zapas' ? 'Než budeš pokračovat, vyplň, jak náročný zápas byl a jak se ti hrálo.' : 'Než budeš pokračovat, vyplň, jak těžký trénink byl a jakou známku dáváš trenérovi.'}</p>
    <${KioskRpe} pid=${pid} s=${s} sid=${s.id} onSaved=${() => patch('sessions', s.id, { attendance: { [pid]: 'present' } })} />
    <${Btn} full onClick=${() => { if (window.confirm(s.type === 'zapas' ? 'Opravdu jsi na tomhle zápase nebyl(a)?' : 'Opravdu jsi na tomhle tréninku nebyl(a)?')) patch('sessions', s.id, { attendance: { [pid]: 'absent' } }); }}>${s.type === 'zapas' ? 'Nebyl(a) jsem na zápase' : 'Nebyl(a) jsem na tréninku'}<//>
  </div>`;
}
/* kdo právě teď trénuje: trénink v kalendáři nebo rezervovaná hodina v gymu */
function activeNow() {
  const now = Date.now(), d = today(), set = new Set();
  for (const s of sessionsList()) {
    if (s.date !== d || !s.start || s.status === 'cancelled') continue;
    const [a, b] = sessionSpan(s);
    if (now >= a && now < b) for (const p of sessionPlayers(s)) if (!wasAbsent(s, p.id)) set.add(p.id);
  }
  const t = new Date(), min = t.getHours() * 60 + t.getMinutes();
  for (const x of ogDay(d).slots) if (min >= sportMin(x) && min < sportMin(slotEnd(x))) for (const r of grList(d, x)) if (S.d.px[r.uid]) set.add(S.d.px[r.uid].pid);
  return set;
}
function useActiveNow() {
  useGymRes();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 60000); return () => clearInterval(i); }, []);
  return activeNow();
}
