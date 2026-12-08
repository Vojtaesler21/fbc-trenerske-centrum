/* 64 · Úspěšnost trenérů (vidí jen vedení) + průvodce aplikací pro nového hráče */
function coachPlayers(sid, st) {
  const ps = playersList().filter((p) => p.active !== false);
  const own = ps.filter((p) => (p.coachIds || []).includes(sid));
  return own.length ? own : ps.filter((p) => (st.categories || []).includes(p.cat));
}
function CoachSuccess() {
  const rows = Object.entries(S.d.staff).filter(([, s]) => s.role && s.role !== 'pending').map(([id, s]) => {
    const ps = coachPlayers(id, s); if (!ps.length) return null;
    const at = avgOf(ps.map((p) => attendanceStats(p.id).pct)), gain = avgOf(ps.map((p) => rmGain(p.id, addDays(today(), -60), today())));
    const fill = avgOf(ps.map((p) => [...Array(14)].filter((_, i) => wellnessFor(p.id, addDays(today(), -i))).length / 14));
    return { id, n: ps.length, at, gain, fill, st: ps.filter((p) => stagnation(p.id).length).length };
  }).filter(Boolean).sort((a, b) => (b.gain ?? -99) - (a.gain ?? -99));
  if (!rows.length) return null;
  const pc = (v) => (v == null ? '—' : Math.round(v * 100) + ' %');
  return html`<${Card} title="Úspěšnost trenérů" eyebrow="Vidí jen vedení · hráči trenéra (přiřazení, jinak jeho kategorie)">
    <div class="liga-wrap"><table class="liga"><thead><tr><th class="liga-t">Trenér</th><th>Hráčů</th><th>Docházka</th><th>Wellness 14 d</th><th>Zlepšení síly 60 d</th><th>Stagnuje</th></tr></thead>
      <tbody>${rows.map((r) => html`<tr><td class="liga-t">${staffName(r.id)}</td><td class="tnum">${r.n}</td><td class="tnum">${pc(r.at)}</td><td class="tnum">${pc(r.fill)}</td><td class="tnum">${r.gain == null ? '—' : (r.gain > 0 ? '+' : '') + fmtNum(r.gain, 1) + ' %'}</td><td class="tnum">${r.st}</td></tr>`)}</tbody></table></div>
  <//>`;
}
const _CoachCardsView = CoachCardsView;
CoachCardsView = function () { return html`<${_CoachCardsView} />${canManage() && html`<div class="page"><${CoachSuccess} /></div>`}`; };

/* průvodce: ukáže se hráči jednou po registraci */
const ONB = [
  ['👋', 'Vítej ve FBC', 'Tady máš tréninky od trenérů, zapisuješ si výkony a vidíš svůj vývoj.'],
  ['💚', 'Každé ráno wellness', 'Dokud ho nevyplníš, aplikace je zamčená. Zabere 20 sekund – čas připomínky si nastavíš v Profilu.'],
  ['🏋️', 'Trénink', 'Otevři trénink, odškrtávej série a zapiš váhu. U cviku je video a tlačítko „Bolí mě to".'],
  ['📈', 'Profil', 'Tvoje maxima, připravenost, cíle (schvaluje trenér) a žebříčky. V žebříčcích se můžeš skrýt.'],
  ['🔔', 'Oznámení', 'Zapni si oznámení do telefonu, ať ti neuteče trénink ani zpráva od trenéra.'],
];
function Onboarding() {
  const [i, setI] = useState(0), [, re] = useState(0);
  if (S.mode !== 'portal' || pref.get('onb-v1')) return null;
  const done = () => { pref.set('onb-v1', 1); re((x) => x + 1); };
  const [ic, t, x] = ONB[i];
  return html`<${Modal} title=${t} onClose=${done} footer=${html`<span class="muted small">${i + 1}/${ONB.length}</span><span class="grow"></span><${Btn} onClick=${done}>Přeskočit<//><${Btn} kind="primary" onClick=${() => (i + 1 < ONB.length ? setI(i + 1) : done())}>${i + 1 < ONB.length ? 'Další' : 'Začít'}<//>`}>
    <div class="onb" key=${i}><div class="onb-i" aria-hidden="true">${ic}</div><p>${x}</p></div>
  <//>`;
}
const _PlayerApp = PlayerApp;
PlayerApp = function () { return html`<${_PlayerApp} /><${Onboarding} />`; };

/* anonymní zpětná vazba hráčů (supabase/13): trenér vidí průměr a texty až od 2 odpovědí */
function AnonFeedback() {
  const [l, setL] = useState(null);
  useEffect(() => { if (S.mode === 'cloud' && window.fbcSupabase) window.fbcSupabase.rpc('fb_anon_list', { p_days: 21 }).then(({ data }) => setL(data || [])); }, []);
  const rows = (l || []).map((x) => ({ ...x, s: S.d.sessions[x.sid] })).filter((x) => x.s && inScope(x.s.cat)).sort((a, b) => b.s.date.localeCompare(a.s.date));
  if (!rows.length) return null;
  return html`<${Card} title="Anonymní zpětná vazba" eyebrow="Hráči · posledních 21 dní">
    ${rows.slice(0, 8).map((x) => html`<div class="cn-i"><div class="row between"><b>${fmtShort(x.s.date)} · ${sessionTitle(x.s)}</b><span class="small">${'★'.repeat(Math.round(x.avg))} ${fmtNum(x.avg, 1)} · ${x.n}×</span></div>
      ${(x.txt || []).map((t) => html`<div class="small muted">„${t}"</div>`)}</div>`)}
  <//>`;
}
