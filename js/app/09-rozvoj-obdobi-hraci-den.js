"use strict";
/* ============================================================
   09 · ROZVOJ (období), HRACÍ DEN (sestavy), ŠATNA, KARTY TRENÉRŮ
   ============================================================ */
const EVAL_SCALE = [
  [1, 'Zatím se neobjevuje'], [2, 'Objevuje se s připomenutím'], [3, 'Objevuje se samostatně'], [4, 'Opakuje se i pod tlakem'], [5, 'Stabilně přeneseno do hry'],
];
function PeriodsView({ embedded }) {
  const [sel, setSel] = useState(null);
  const list = Object.entries(S.d.periods).map(([id, p]) => ({ ...p, id })).filter((p) => inScope(p.cat)).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const cur = sel && S.d.periods[sel] ? sel : list[0] && list[0].id;
  const create = () => { const id = uid(); put('periods', id, { cat: defaultCat(), title: '', start: today(), end: addDays(today(), 42), principles: '', successCriteria: '', evaluations: [], createdBy: S.me.id }); setSel(id); };
  return html`<div class=${embedded ? 'stack' : 'page'}>
    ${embedded ? html`<div class="row between wrap gap-s"><p class="muted">Zaměření období pro kategorii: jasný princip, čas na učení, důkazy ze hry.</p><${Btn} kind="primary" icon="plus" onClick=${create}>Nové období<//></div>` : html`<${PageHead} eyebrow="Směr a návaznost" title="Období a rozvoj" sub="Jasný princip. Čas na učení. Důkazy ze hry." actions=${html`<${Btn} kind="primary" icon="plus" onClick=${create}>Nové období<//>`} />`}
    <div class="split">
      <div class="split-l">${list.map((p) => { const active = p.start <= today() && p.end >= today(); return html`<button type="button" class=${cls('per', cur === p.id && 'on')} onClick=${() => setSel(p.id)}>
        <span class="eyebrow">${fmtShort(p.start)} — ${fmtShort(p.end)}${active ? ' · běží' : ''}</span><b>${p.title || 'Bez názvu'}</b><span class="muted small">${catById(p.cat).name}</span>
        ${active && html`<span class="per-prog"><i style=${`width:${clamp(diffDays(today(), p.start) / Math.max(1, diffDays(p.end, p.start)), 0, 1) * 100}%`}></i></span>`}
      </button>`; })}${!list.length && html`<${Empty} icon="target" title="Žádné období">Nastav zaměření období pro kategorii.<//>`}</div>
      <div class="split-r">${cur && html`<${PeriodEditor} id=${cur} key=${cur} />`}</div>
    </div>
  </div>`;
}
function PeriodEditor({ id }) {
  const p = S.d.periods[id];
  const [score, setScore] = useState(null);
  const [note, setNote] = useState('');
  if (!p) return null;
  const P = (k) => (v) => patch('periods', id, { [k]: v });
  const evals = (p.evaluations || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const sess = sessionsList().filter((s) => s.cat === p.cat && s.date >= p.start && s.date <= p.end);
  return html`<div class="stack">
    <${Card}>
      <${TF} cls="sess-title" value=${p.title} placeholder="Název období (např. Chytrý presink)" onCommit=${P('title')} />
      <div class="form-grid">
        <${Field} label="Kategorie"><${CatSelect} value=${p.cat} onChange=${P('cat')} /><//>
        <${Field} label="Začátek"><input type="date" class="inp" value=${p.start} onChange=${(e) => P('start')(e.target.value)} /><//>
        <${Field} label="Konec"><input type="date" class="inp" value=${p.end} onChange=${(e) => P('end')(e.target.value)} /><//>
      </div>
      <${Field} label="Principy a dovednosti, na které se soustředíme" wide><${TF} multiline rows=${7} value=${p.principles} placeholder="Co chceme, aby hráči rozpoznali a dokázali použít ve hře" onCommit=${P('principles')} /><//>
      <${Field} label="Jak poznáme pokrok" wide><${TF} multiline rows=${3} value=${p.successCriteria} placeholder="Konkrétní situace a pozorovatelné chování hráčů…" onCommit=${P('successCriteria')} /><//>
      <div class="muted small">${sess.length} tréninků v období · ${sess.filter((s) => s.status === 'done').length} odtrénováno</div>
    <//>
    <${Card} title="Přenos do hry" eyebrow="Průběžné vyhodnocení">
      ${evals.length > 1 && html`<${Spark} values=${evals.map((e) => e.score)} max=${5} w=${300} hgt=${50} dots />`}
      <div class="evals">${evals.map((e) => html`<div class="eval"><span class=${'eval-s eval-' + e.score}>${e.score}</span><div><b>${fmtShort(e.date)}</b> · ${EVAL_SCALE[e.score - 1][1]}${e.note && html`<div class="muted small">${e.note}</div>`}</div>
        <${Btn} small icon="x" title="Smazat hodnocení" onClick=${() => P('evaluations')((p.evaluations || []).filter((x) => x.id !== e.id))} /></div>`)}</div>
      <div class="escale">${EVAL_SCALE.map(([v, l]) => html`<button type="button" class=${cls('eopt', score === v && 'on', 'eval-' + v)} onClick=${() => setScore(v)}><b>${v}</b><span>${l}</span></button>`)}</div>
      <div class="compose"><input class="inp" value=${note} placeholder="Konkrétní pozorování z tréninku nebo zápasu" onInput=${(e) => setNote(e.target.value)} aria-label="Pozorování" /><${Btn} kind="primary" disabled=${!score} onClick=${() => { P('evaluations')([...(p.evaluations || []), { id: uid(), date: today(), score, note, uid: S.me.id }]); setScore(null); setNote(''); }}>Zapsat hodnocení<//></div>
    <//>
    <div class="row end"><${ConfirmBtn} confirm="Smazat období?" onConfirm=${() => del('periods', id)}>Smazat období<//></div>
  </div>`;
}

/* ---------- hrací den / sestavy ---------- */
const LINE_SLOTS = [['lw', 'LK'], ['c', 'C'], ['rw', 'PK'], ['ld', 'LO'], ['rd', 'PO']];
function LineupsView() {
  const [sel, setSel] = useState(null);
  const list = Object.entries(S.d.lineups).map(([id, l]) => ({ ...l, id })).filter((l) => inScope(l.cat)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const cur = sel && S.d.lineups[sel] ? sel : list[0] && list[0].id;
  const create = () => { const id = uid(); put('lineups', id, { cat: defaultCat(), date: today(), opponent: '', title: 'Hrací den', lines: newLineNos(defaultCat()).map((n) => ({ id: uid(), name: n + '. lajna', slots: {} })), goalie: '', reserveGoalie: '', pp: [], pk: [], notes: '', attackPrinciple: '', defensePrinciple: '' }); setSel(id); };
  return html`<div class="page">
    <${PageHead} eyebrow="Lidé a hrací den" title="Sestavy" sub="Každý hráč má své místo. Každá lajna jasný úkol." actions=${html`<${Btn} kind="primary" icon="plus" onClick=${create}>Nový hrací den<//>`} />
    <div class="chips">${list.map((l) => html`<button type="button" class=${cls('chip', cur === l.id && 'on')} onClick=${() => setSel(l.id)}>${fmtShort(l.date)} · ${catById(l.cat).short}${l.opponent ? ' · ' + l.opponent : ''}</button>`)}</div>
    ${cur ? html`<${LineupEditor} id=${cur} key=${cur} />` : html`<${Empty} icon="users" title="Zatím žádná sestava">Vytvoř hrací den a rozestav lajny.<//>`}
  </div>`;
}
function LineupEditor({ id }) {
  const l = S.d.lineups[id];
  const [pick, setPick] = useState(null); // {line, slot} | 'goalie' ...
  if (!l) return null;
  const P = (k) => (v) => patch('lineups', id, { [k]: v });
  const ps = playersList(l.cat);
  const lines = linesOf(l); // dorost: prázdná 3. lajna se neukazuje (75)
  const used = new Set([l.goalie, l.reserveGoalie, ...subsOf(l), ...lines.flatMap((x) => Object.values(x.slots || {}))].filter(Boolean));
  const setSlot = (pid) => {
    if (pick === 'goalie' || pick === 'reserveGoalie') P(pick)(pid);
    else if (pick.sub !== undefined) { const a = subsOf(l).filter((x) => x === pick.sub || x !== pid); P('subs')(pick.sub ? a.map((x) => (x === pick.sub ? pid : x)).filter(Boolean) : pid ? [...a, pid] : a); }
    else patch('lineups', id, { ...subsSwap(l, pid, ((lines.find((x) => x.id === pick.line) || {}).slots || {})[pick.slot]), lines: lines.map((x) => (x.id === pick.line ? { ...x, slots: { ...(x.slots || {}), [pick.slot]: pid } } : x)), ...(hasFormations(l.cat) ? { forms: { [pick.line]: { u: null, o: null } } } : {}) }); // rozestavení (75) jde podle lajny
    setPick(null);
  };
  const slotBtn = (pid, onClick, label) => html`<button type="button" class=${cls('slot', pid && 'filled')} onClick=${onClick}><span class="slot-l">${label}</span><span class="slot-n">${pid ? playerName(pid) : '+'}</span>${pid && html`<${AvailDot} pid=${pid} />`}</button>`;
  return html`<div class="stack">
    <${Card}>
      <div class="form-grid">
        <${Field} label="Datum"><input type="date" class="inp" value=${l.date} onChange=${(e) => P('date')(e.target.value)} /><//>
        <${Field} label="Soupeř"><${TF} value=${l.opponent} onCommit=${P('opponent')} /><//>
        <${Field} label="Kategorie"><${CatSelect} value=${l.cat} onChange=${P('cat')} /><//>
      </div>
    <//>
    <div class="lines">
      <div class="line line-g"><div class="line-h">Brankáři</div><div class="line-s">${slotBtn(l.goalie, () => setPick('goalie'), 'B1')}${slotBtn(l.reserveGoalie, () => setPick('reserveGoalie'), 'B2')}</div></div>
      ${lines.map((ln) => html`<div class="line"><div class="line-h"><input class="inp inp-plain" value=${ln.name} aria-label="Název lajny" onChange=${(e) => P('lines')(lines.map((x) => (x.id === ln.id ? { ...x, name: e.target.value } : x)))} /><${Btn} small icon="x" title="Odebrat lajnu" onClick=${() => P('lines')(lines.filter((x) => x.id !== ln.id))} /></div>
        <div class="line-s">${LINE_SLOTS.map(([k, lab]) => slotBtn((ln.slots || {})[k], () => setPick({ line: ln.id, slot: k }), lab))}</div></div>`)}
      <div class="line"><div class="line-h">Náhradníci</div><div class="line-s">${subsOf(l).map((pid, n) => slotBtn(pid, () => setPick({ sub: pid }), 'N' + (n + 1)))}${slotBtn('', () => setPick({ sub: '' }), 'Přidat')}</div></div>
      <${Btn} icon="plus" onClick=${() => P('lines')([...lines, { id: uid(), name: lines.length + 1 + '. lajna', slots: {}, add: 1 }])}>${hasFormations(l.cat) ? `Přidat ${lines.length + 1}. lajnu` : 'Lajna'}<//>
    </div>
    ${hasFormations(l.cat) && html`<${LineFormations} l=${l} id=${id} /><${LineupTasks} l=${l} id=${id} /><${LineupShare} l=${l} id=${id} />`}
    <div class="grid2">
      <${Card} title="Útočný princip"><${TF} multiline value=${l.attackPrinciple} onCommit=${P('attackPrinciple')} /><//>
      <${Card} title="Obranný princip"><${TF} multiline value=${l.defensePrinciple} onCommit=${P('defensePrinciple')} /><//>
    </div>
    <${Card} title="Poznámky k zápasu"><${TF} multiline rows=${4} value=${l.notes} placeholder="Přesilovky, oslabení, standardky…" onCommit=${P('notes')} /><//>
    <div class="row end"><${ConfirmBtn} confirm="Smazat sestavu?" onConfirm=${() => del('lineups', id)}>Smazat<//></div>
    ${pick && html`<${Modal} title="Vybrat hráče" onClose=${() => setPick(null)}>
      <div class="list">
        <button type="button" class="list-i" onClick=${() => setSlot('')}><span class="muted">Uvolnit místo</span></button>
        ${ps.map((p) => html`<button type="button" class=${cls('list-i list-row', used.has(p.id) && 'is-used')} onClick=${() => setSlot(p.id)}><b class="grow">${p.name}</b><span class="muted small">${p.position || ''}</span><${AvailDot} pid=${p.id} />${used.has(p.id) && html`<${Pill}>v sestavě<//>`}</button>`)}
      </div>
    <//>`}
  </div>`;
}

/* ---------- trenérská šatna ---------- */

/* ---------- karty trenérů (soukromé, data/users/<id>) ---------- */
/* ---------- KARTA TRENÉRA — údaje, které si každý trenér vyplní sám (staff/<uid>.card); vidí je všichni trenéři ---------- */
const COACH_SPEC = ['Florbal', 'Brankáři', 'Kondice', 'Fyzio', 'Taktika', 'Mládež', 'Video'];
const COACH_FIELDS = [
  ['phone', 'Telefon'], ['licence', 'Trenérská licence'], ['licenceTo', 'Licence platí do'], ['since', 'Trénuje od'],
  ['spec', 'Zaměření'], ['education', 'Kurzy a vzdělání'], ['about', 'O mně'], ['goals', 'Cíle na sezonu'],
];
const coachCard = (id) => ((S.d.staff[id] || {}).card) || {};
const filledVal = (v) => (Array.isArray(v) ? v.length > 0 : !!String(v || '').trim());
function coachCardFill(id) { const c = coachCard(id); return Math.round((COACH_FIELDS.filter(([k]) => filledVal(c[k])).length / COACH_FIELDS.length) * 100); }
function saveMyCard(f) {
  if (!S.me.id) return;
  const st = myStaff();
  const card = { ...((st && st.card) || {}), ...f, updatedAt: Date.now() };
  if (st && st.role) patch('staff', S.me.id, { card });
  else put('staff', S.me.id, { role: S.me.isOwner ? 'head' : 'pending', displayName: S.me.name || '', joinedAt: Date.now(), card });
}
/* formulář: vyplňuje trenér sám za sebe (Moje karta → Údaje) */
function CoachInfoForm() {
  const st = myStaff() || {}; const c = st.card || {}; const fill = coachCardFill(S.me.id);
  const spec = c.spec || [];
  const setName = (v) => { if (st.role) patch('staff', S.me.id, { displayName: v }); else put('staff', S.me.id, { role: S.me.isOwner ? 'head' : 'pending', displayName: v, joinedAt: Date.now() }); };
  return html`<${Card} title="Moje údaje" eyebrow=${`Uvidí je ostatní trenéři v Tým → Trenéři · vyplněno ${fill} %`}>
    <${Meter} value=${fill} max=${100} tone=${fill >= 75 ? 'ok' : fill >= 40 ? 'warn' : 'bad'} />
    <div class="form-grid">
      <${Field} label="Jméno v klubu"><${TF} value=${st.displayName || S.me.name} onCommit=${setName} /><//>
      <${Field} label="Telefon"><${TF} type="tel" inputMode="tel" value=${c.phone || ''} placeholder="777 123 456" onCommit=${(v) => saveMyCard({ phone: v.trim() })} /><//>
      <${Field} label="Trenérská licence" hint="Např. C licence ČFbU"><${TF} value=${c.licence || ''} onCommit=${(v) => saveMyCard({ licence: v.trim() })} /><//>
      <${Field} label="Licence platí do"><input type="date" class="inp" value=${c.licenceTo || ''} onChange=${(e) => saveMyCard({ licenceTo: e.target.value })} /><//>
      <${Field} label="Trénuje od (rok)"><${TF} inputMode="numeric" value=${c.since || ''} placeholder="2018" onCommit=${(v) => saveMyCard({ since: v.trim() })} /><//>
      <${Field} label="Kategorie" hint="Přiděluje správce v Tým a nastavení"><span class="inp inp-ro">${myCats().map((k) => catById(k).short).join(', ') || '—'}</span><//>
      <${Field} label="Zaměření" wide><div class="chips">${COACH_SPEC.map((k) => html`<button type="button" class=${cls('chip', spec.includes(k) && 'on')} onClick=${() => saveMyCard({ spec: spec.includes(k) ? spec.filter((x) => x !== k) : [...spec, k] })}>${k}</button>`)}</div><//>
      <${Field} label="Kurzy a vzdělání" wide><${TF} multiline value=${c.education || ''} placeholder="Školení, semináře, škola…" onCommit=${(v) => saveMyCard({ education: v })} /><//>
      <${Field} label="O mně" wide><${TF} multiline value=${c.about || ''} placeholder="Pár vět pro ostatní trenéry" onCommit=${(v) => saveMyCard({ about: v })} /><//>
      <${Field} label="Cíle na sezonu" wide><${TF} multiline value=${c.goals || ''} placeholder="Co chci se svým týmem a sám za sebe zlepšit" onCommit=${(v) => saveMyCard({ goals: v })} /><//>
    </div>
    <p class="muted small">Ukládá se samo.${c.updatedAt ? ' Naposledy upraveno ' + fmtTs(c.updatedAt) + '.' : ''}</p>
  <//>`;
}
/* náhled karty trenéra (jen čtení) */
function CoachCardView({ id }) {
  const st = S.d.staff[id] || {}; const c = coachCard(id);
  const row = (label, v) => (filledVal(v) ? html`<div class="cc-row"><span class="muted small">${label}</span><div>${Array.isArray(v) ? v.join(', ') : v}</div></div>` : null);
  return html`<div class="stack">
    <div class="row gap-s"><${Avatar} name=${staffName(id)} size=${48} /><div><b>${staffName(id)}</b><div class="muted small">${staffRoles(st).map((k) => roleDef(k).label).join(' · ')}${(st.categories || []).length ? ' · ' + st.categories.map((k) => catById(k).short).join(', ') : ''}</div></div></div>
    ${c.phone && html`<a class="btn btn-ghost" href=${'tel:' + c.phone.replace(/\s/g, '')}>Zavolat ${c.phone}</a>`}
    ${row('Trenérská licence', c.licence ? c.licence + (c.licenceTo ? ' · platí do ' + fmtShort(c.licenceTo) : '') : '')}
    ${row('Trénuje od', c.since)}${row('Zaměření', c.spec)}${row('Kurzy a vzdělání', c.education)}${row('O mně', c.about)}${row('Cíle na sezonu', c.goals)}
    ${!COACH_FIELDS.some(([k]) => filledVal(c[k])) && html`<p class="muted">Trenér kartu zatím nevyplnil.</p>`}
  </div>`;
}
/* Přehled: připomínka, dokud trenér nemá kartu vyplněnou aspoň napůl */
function CoachCardNudge() {
  const [off, setOff] = useState(pref.get('cc-nudge-off', false));
  if (off || !S.me.id || myRole() === 'pending') return null;
  const f = coachCardFill(S.me.id); if (f >= 50) return null;
  return html`<div class="alert alert-info cc-nudge"><${Icon} n="tablet" /><div class="grow"><b>Vyplň si kartu trenéra</b><div class="small">Licence, telefon, zaměření a cíle — uvidí je ostatní trenéři. Hotovo ${f} %.</div></div>
    <${Btn} small kind="primary" onClick=${() => go('moje-karta')}>Vyplnit<//><button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Skrýt" onClick=${() => { pref.set('cc-nudge-off', true); setOff(true); }}><${Icon} n="x" /></button></div>`;
}
/* Tým → Trenéři: karty všech trenérů klubu + soukromé poznámky */
function CoachCardsView() {
  const [open, setOpen] = useState(null);
  const list = Object.entries(S.d.staff).map(([id, s]) => ({ ...s, id })).filter((s) => s.role && s.role !== 'pending').sort((a, b) => czSort(staffName(a.id), staffName(b.id)));
  const mine = S.me.id ? coachCardFill(S.me.id) : 0;
  return html`<div class="page">
    <${PageHead} eyebrow="Lidé, kteří rozvíjejí klub" title="Trenéři" sub="Karty trenérů klubu. Svou si každý vyplní sám v Moje karta."
      actions=${html`<${Btn} kind="primary" icon="edit" onClick=${() => go('moje-karta')}>Moje karta${mine < 100 ? ` · ${mine} %` : ''}<//>`} />
    ${isHead() && html`<${Meetings} />`}
    <div class="ccards">${list.map((x) => { const c = x.card || {}; const f = coachCardFill(x.id); return html`<button type="button" class="ccard" onClick=${() => setOpen(x.id)}><${Avatar} name=${staffName(x.id)} size=${40} /><div class="grow"><b>${staffName(x.id)}${x.id === S.me.id ? ' (ty)' : ''}</b>
      <div class="muted small">${[c.licence, (x.categories || []).map((k) => catById(k).short).join(', ')].filter(Boolean).join(' · ') || staffRoles(x).map((k) => roleDef(k).label).join(' · ')}</div>
      <div class="small">${f ? `Karta vyplněná z ${f} %` : 'Karta zatím nevyplněná'}</div></div></button>`; })}</div>
    ${!list.length && html`<${Empty} icon="users" title="Zatím žádní trenéři" />`}
    ${open && html`<${Modal} title="Karta trenéra" onClose=${() => setOpen(null)} footer=${open === S.me.id ? html`<${Btn} kind="primary" icon="edit" onClick=${() => { setOpen(null); go('moje-karta'); }}>Upravit moji kartu<//>` : null}><${CoachCardView} id=${open} />${isHead() && html`<${Meetings} coach=${open} />`}<//>`}
    <${PrivateCoachNotes} />
  </div>`;
}
function PrivateCoachNotes() {
  const [open, setOpen] = useState(null);
  const [name, setName] = useState('');
  const cards = Object.entries(S.mine).filter(([k]) => k.startsWith('cc_')).map(([id, c]) => ({ ...c, id })).sort((a, b) => czSort(a.name || '', b.name || ''));
  const add = () => { if (!name.trim()) return; const id = 'cc_' + uid(); putMine(id, { name: name.trim(), license: '', categoryIds: [], notes: '', goals: [], feedback: [], meetings: [] }); setName(''); setOpen(id); };
  const c = open && S.mine[open];
  const upd = (f) => putMine(open, { ...S.mine[open], ...f });
  return html`<details class="card cc-priv"><summary class="cc-priv-s"><div class="eyebrow">Vidíš jen ty</div><b>Moje soukromé poznámky o trenérech</b></summary><div class="stack cc-priv-b">
    <p class="muted small">Zpětná vazba, společné cíle a schůzky. Uložené jen ve <b>vašem soukromém prostoru</b> — nevidí je ostatní trenéři ani vlastník aplikace.</p>
    <div class="row gap-s"><input class="inp grow" placeholder="Jméno trenéra" value=${name} onInput=${(e) => setName(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} aria-label="Jméno trenéra" /><${Btn} kind="primary" icon="plus" onClick=${add} disabled=${!name.trim()}>Přidat trenéra<//></div>
    <div class="ccards">${cards.map((x) => html`<button type="button" class="ccard" onClick=${() => setOpen(x.id)}><${Avatar} name=${x.name} size=${40} /><div><b>${x.name}</b><div class="muted small">${(x.categoryIds || []).map((k) => catById(k).short).join(', ') || 'bez kategorie'}${x.license ? ' · licence ' + x.license : ''}</div>
      <div class="small">${(x.goals || []).filter((g) => !g.done).length} otevřených cílů · ${(x.feedback || []).length} záznamů</div></div></button>`)}</div>
    ${!cards.length && html`<p class="muted small">Zatím bez poznámek.</p>`}
    ${c && html`<${Modal} wide title=${c.name} onClose=${() => setOpen(null)} footer=${html`<${ConfirmBtn} onConfirm=${() => { delMine(open); setOpen(null); }}>Smazat kartu<//>`}>
      <div class="form-grid"><${Field} label="Licence"><${TF} value=${c.license} onCommit=${(v) => upd({ license: v })} /><//>
        <${Field} label="Kategorie"><div class="chips">${categories().map((k) => html`<button type="button" class=${cls('chip', (c.categoryIds || []).includes(k.id) && 'on')} onClick=${() => upd({ categoryIds: (c.categoryIds || []).includes(k.id) ? c.categoryIds.filter((x) => x !== k.id) : [...(c.categoryIds || []), k.id] })}>${k.short}</button>`)}</div><//></div>
      <${CoachList} title="Společné cíle" items=${c.goals || []} onChange=${(g) => upd({ goals: g })} checkable placeholder="Cíl, na kterém se domlouváme" />
      <${CoachList} title="Zpětná vazba z tréninků" items=${c.feedback || []} onChange=${(g) => upd({ feedback: g })} placeholder="Co fungovalo, co zlepšit" />
      ${(!isHead() || (c.meetings || []).length > 0) && html`<${CoachList} title="Schůzky" items=${c.meetings || []} onChange=${(g) => upd({ meetings: g })} placeholder="Datum a závěry schůzky" />`}
      ${isHead() && html`<${Meetings} coach=${open} />`}
      <${Field} label="Poznámky" wide><${TF} multiline value=${c.notes} onCommit=${(v) => upd({ notes: v })} /><//>
    <//>`}
  </div></details>`;
}
function CoachList({ title, items, onChange, checkable, placeholder }) {
  const [t, setT] = useState('');
  return html`<div class="stack-s"><div class="field-l">${title}</div>
    ${items.map((g) => html`<div class="list-row">${checkable && html`<button type="button" class=${cls('chk', g.done && 'on')} aria-label="Splněno" onClick=${() => onChange(items.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)))}><${Icon} n="check" size=${14} /></button>`}<span class=${cls('grow', g.done && 'strike')}>${g.text}<span class="muted small"> · ${fmtShort(g.date)}</span></span><${Btn} small icon="x" title="Smazat" onClick=${() => onChange(items.filter((x) => x.id !== g.id))} /></div>`)}
    <div class="compose"><input class="inp" value=${t} placeholder=${placeholder} onInput=${(e) => setT(e.target.value)} aria-label=${title} /><${Btn} disabled=${!t.trim()} onClick=${() => { onChange([...items, { id: uid(), text: t.trim(), date: today() }]); setT(''); }}>Přidat<//></div>
  </div>`;
}
