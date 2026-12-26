/* 68 · Přepínač Florbal / Silovka v menu trenéra a na hráčské obrazovce Dnes.
   Sám ukáže silovku: ve středu 15–20 h, od 2 h před týmovým gymem do jeho konce a v čase vlastní rezervace gymu (od 30 min předem). Jinak florbal. */
const SPORT_GYM = ['gym', 'kondice', 'pohyb'];
const sportMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
function sportAt(weekday, min, windows) {
  if (weekday === 3 && min >= 15 * 60 && min < 20 * 60) return 'silovka';
  return windows.some(([a, b]) => min >= a && min < b) ? 'silovka' : 'florbal';
}
/* pid = hráčská aplikace; bez pid = trenér (individuály hráčů mu menu nepřepínají) */
function useSport(pid) {
  useGymRes();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 60000); return () => clearInterval(i); }, []);
  const pick = pref.get('sport-pick', null);
  const d = today(), now = new Date();
  const team = sessionsList().filter((s) => s.date === d && s.start && SPORT_GYM.includes(s.type) && !isYoung(s.cat) && (pid ? s.ind !== 1 || (s.playerIds || []).includes(pid) : s.ind !== 1 && inScope(s.cat)))
    .map((s) => [sportMin(s.start) - 120, sportMin(s.start) + (num(s.duration) || 90)]);
  const mine = ogDay(d).slots.filter((x) => grList(d, x).some((r) => r.uid === S.me.id)).map((x) => [sportMin(x) - 30, sportMin(slotEnd(x))]);
  const auto = sportAt(now.getDay(), now.getHours() * 60 + now.getMinutes(), [...team, ...mine]);
  // ruční volba platí, dokud se automatika nezmění (a jen dnes)
  const sport = pick && pick.d === d && pick.auto === auto ? pick.sport : auto;
  return [sport, (v) => { pref.set('sport-pick', { sport: v, auto, d }); notify(); }];
}
const SportSwitch = ({ value, onChange }) => html`<${Seg} value=${value} onChange=${onChange} options=${[['florbal', 'Florbal'], ['silovka', 'Silová příprava']]} />`;
/* karty o posilování na Přehledu jen v silovce, sbalené na jeden řádek */
function GymAlerts() {
  const [sport] = useSport();
  return sport === 'silovka' ? html`<${AdjustSuggest} /><${MissedToday} /><${StagnationCard} />` : null;
}
function SportNav({ mq, render }) {
  const [sport, setSport] = useSport();
  if (youngCat()) return render(mq ? [...YOUNG_NAV] : YOUNG_NAV);
  const own = sport === 'florbal' ? 'Florbal' : 'Silově kondiční příprava';
  const groups = mq ? NAV_GROUPS : NAV_GROUPS.filter(([g]) => !g || g === 'Tým' || g === own);
  return html`${!mq && html`<${SportSwitch} value=${sport} onChange=${setSport} />`}${render(groups)}`;
}
