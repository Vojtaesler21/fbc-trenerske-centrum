"use strict";
/* ============================================================
   19 · ZÁSOBNÍK CVIČENÍ PO KARTÁCH
   Florbal: Dovednosti (podle zaměření) · Technika · Herní modelové a startovní situace
            · Průpravné hry · Průpravná cvičení
   Pohybovka (ME–MŽ): Pohybové hry · Rychlostní hry · Silové hry
   ============================================================ */
const DRILL_SECTIONS = {
  dovednosti: { label: 'Dovednosti', desc: 'Herní dovednosti podle konkrétního zaměření', color: 'var(--t-flo)', icon: 'target',
    topics: ['Práce s hloubkou hřiště', 'Pohyb bez míčku', 'Uvolnění a nabídka', 'Přihrávka do pohybu', 'Vedení míčku pod tlakem', 'Zakončení', 'Napadání a presink', 'Bránění 1 na 1', 'Krytí prostoru', 'Zisk míčku', 'Přechod do útoku', 'Spolupráce ve dvojici a trojici'] },
  technika: { label: 'Technika', desc: 'Herní činnosti jednotlivce s míčkem', color: 'var(--t-gym)', icon: 'pulse',
    topics: ['Vedení míčku', 'Přihrávka', 'Zpracování míčku', 'Střelba', 'Klička a obcházení', 'Práce s hokejkou'] },
  herni: { label: 'Herní modelové a startovní situace', desc: 'Rozehrávky, útok v postavení, přesilovky, oslabení, vhazování', color: 'var(--t-poh)', icon: 'board',
    topics: ['Rozehrávka', 'Útok v postavení', 'Přechod', 'Přesilovka', 'Oslabení', 'Vhazování', 'Standardní situace'] },
  pruhry: { label: 'Průpravné hry', desc: 'Upravené hry s herním cílem a pravidly', color: 'var(--t-kon)', icon: 'users',
    topics: ['Koncové zóny', 'Držení míčku', 'Převaha a oslabení', 'Malé hry', 'Hry na branky'] },
  prucv: { label: 'Průpravná cvičení', desc: 'Nácvik bez soupeře nebo s pasivním soupeřem', color: 'var(--t-reg)', icon: 'layers',
    topics: ['Rozcvičení s míčkem', 'Přihrávkové kombinace', 'Střelecká cvičení', 'Herní kombinace'] },
};
const POHYB_SECTIONS = {
  pohybove: { label: 'Pohybové hry', desc: 'Obratnost, koordinace, orientace v prostoru', color: 'var(--t-poh)', icon: 'pulse', topics: ['Honičky', 'Koordinace', 'Orientace a rovnováha', 'S míčkem a hokejkou'] },
  rychlostni: { label: 'Rychlostní hry', desc: 'Reakce, start, akcelerace, změna směru', color: 'var(--t-flo)', icon: 'flag', topics: ['Reakce', 'Start a akcelerace', 'Změna směru', 'Štafety'] },
  silove: { label: 'Silové hry', desc: 'Přetahy, přetlaky, lezení, nošení — vlastní váha', color: 'var(--t-gym)', icon: 'dumbbell', topics: ['Přetahy a přetlaky', 'Lezení a plazení', 'Štafety se silovým úkolem', 'Stabilita trupu'] },
};
const sectionsFor = (domain) => (domain === 'pohyb' ? POHYB_SECTIONS : DRILL_SECTIONS);
const drillDomain = (d) => d.domain || 'florbal';
function drillSection(d) {
  if (d.section) return d.section;
  if (drillDomain(d) === 'pohyb') return 'pohybove';
  const f = (d.folder || '').toLowerCase();
  if (/rozehr|přesilov|oslab|vhazov|standard/.test(f)) return 'herni';
  if (/zón|zon|hra|hry/.test(f) || d.mode === 'game') return 'pruhry';
  if (d.mode === 'skill') return 'dovednosti';
  if (d.mode === 'warmup') return 'prucv';
  return 'nezarazene';
}
const drillTopic = (d) => (d.topic || '').trim();

function DrillCard({ d, onOpen, fv }) {
  const sec = sectionsFor(drillDomain(d))[drillSection(d)];
  return html`<div class="dcard" key=${d.id}>
    <button type="button" class="dcard-open" onClick=${onOpen} aria-label=${'Otevřít ' + (d.title || 'cvičení')}>
      <${DrillThumb} d=${d} />
      <div class="dcard-b"><span class="eyebrow" style=${sec ? `color:${sec.color}` : ''}>${drillTopic(d) || (sec ? sec.label : 'Nezařazené')}${d.duration ? ' · ' + d.duration + ' min' : ''}${d.board && d.board.steps && d.board.steps.length > 1 ? ' · ▶ ' + d.board.steps.length + ' kroků' : ''}</span><b>${d.title || 'Bez názvu'}</b><span class="muted small">${d.focus || (d.description || '').slice(0, 90) || 'Zaměření zatím není vyplněné.'}</span>
        <span class="dtags">${d.team && html`<span class="dtag dtag-team">${d.team}</span>`}${d.players && html`<span class="dtag">${d.players}</span>`}${d.intensity && html`<span class=${'dtag int-' + d.intensity}>${(INTENSITY.find((x) => x[0] === d.intensity) || [])[1]}</span>`}${d.scope && d.scope !== 'club' && html`<span class="dtag dtag-muted">${catById(d.scope).short}</span>`}</span></div>
    </button>
    <button type="button" class=${cls('fav', fv.includes(d.id) && 'on')} aria-label="Oblíbené" aria-pressed=${fv.includes(d.id)} onClick=${() => toggleFav(d.id)}>★</button>
  </div>`;
}

function DrillLibrary({ domain = 'florbal' }) {
  const secs = sectionsFor(domain);
  const [sec, setSecS] = useState(() => pref.get('dl-sec-' + domain, null));
  const [topic, setTopicS] = useState(() => pref.get('dl-top-' + domain, null));
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [team, setTeam] = useState(() => pref.get('dl-team-' + domain, ''));
  const [open, setOpen] = useState(null);
  const setSec = (v) => { setSecS(v); pref.set('dl-sec-' + domain, v); setTopicS(null); pref.set('dl-top-' + domain, null); };
  const setTopic = (v) => { setTopicS(v); pref.set('dl-top-' + domain, v); };
  const fv = favs();
  const all0 = Object.entries(S.d.drills).map(([id, d]) => ({ ...d, id })).filter((d) => drillLive(d) && drillDomain(d) === domain && (!d.scope || d.scope === 'club' || inScope(d.scope)) && (!onlyFav || fv.includes(d.id)));
  const teams = [...new Set(all0.map((d) => d.team || (d.imported === 'xps' ? 'Knihovna XPS' : 'Klub')))].sort(czSort);
  const teamOf = (d) => d.team || (d.imported === 'xps' ? 'Knihovna XPS' : 'Klub');
  const all = all0.filter((d) => !team || teamOf(d) === team);
  const bySec = (s) => all.filter((d) => drillSection(d) === s);
  const create = (s, t) => {
    const id = uid();
    put('drills', id, { title: '', domain, section: s || (domain === 'pohyb' ? 'pohybove' : 'dovednosti'), topic: t || '', folder: '', focus: '', description: '', duration: domain === 'pohyb' ? 8 : 10, mode: domain === 'pohyb' ? 'pohyb' : s === 'pruhry' || s === 'herni' ? 'game' : 'skill', scope: 'club', board: domain === 'pohyb' ? null : emptyBoard(), createdBy: S.me.id, createdAt: Date.now() });
    setOpen(id);
  };
  const sortD = (a, b) => czSort(a.title || '', b.title || '');
  const grid = (list) => html`<div class="dgrid">${list.sort(sortD).map((d) => html`<${DrillCard} d=${d} fv=${fv} onOpen=${() => setOpen(d.id)} />`)}</div>`;
  const qn = q.trim().toLowerCase();
  const found = qn.length >= 2 ? all.filter((d) => `${d.title} ${d.focus} ${d.topic} ${d.folder} ${d.description} ${d.coachingPoints || ''}`.toLowerCase().includes(qn)) : null;
  const unsorted = bySec('nezarazene');
  const S_ = sec && (secs[sec] || (sec === 'nezarazene' ? { label: 'Nezařazené', desc: 'Cvičení bez karty — otevři a vyber kartu', color: 'var(--t-jin)', topics: [] } : null));
  const secDrills = S_ ? bySec(sec) : [];
  const topics = S_ ? [...new Set(secDrills.map(drillTopic).filter(Boolean))].sort(czSort) : [];
  const noTopic = secDrills.filter((d) => !drillTopic(d));
  const drillsShown = S_ ? (topic === '__none' ? noTopic : topic ? secDrills.filter((d) => drillTopic(d) === topic) : secDrills) : [];
  const topicCards = S_ && sec === 'dovednosti' && !topic;

  return html`<div class="stack">
    <div class="row between wrap gap-s">
      <div class="crumbs crumbs-lg">
        <button type="button" class=${cls('link', !sec && 'is-here')} onClick=${() => setSec(null)}>${domain === 'pohyb' ? 'Pohybovka' : 'Všechna cvičení'}</button>
        ${S_ && html`<span>›</span><button type="button" class=${cls('link', !topic && 'is-here')} onClick=${() => setTopic(null)}>${S_.label}</button>`}
        ${S_ && topic && html`<span>›</span><b>${topic === '__none' ? 'Bez zaměření' : topic}</b>`}
      </div>
      <div class="row gap-s wrap">
        <input class="inp" style="max-width:260px" placeholder="Hledat ve všech kartách…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat cvičení" />
        ${teams.length > 1 && html`<${Sel} value=${team} placeholder="Všechny týmy" onChange=${(v) => { setTeam(v); pref.set('dl-team-' + domain, v); }} options=${teams} ariaLabel="Tým" />`}
        <button type="button" class=${cls('chip', onlyFav && 'on')} onClick=${() => setOnlyFav(!onlyFav)}>★ Oblíbená</button>
        <${Btn} kind="primary" icon="plus" onClick=${() => create(sec && sec !== 'nezarazene' ? sec : null, topic && topic !== '__none' ? topic : '')}>Nové ${domain === 'pohyb' ? 'hra' : 'cvičení'}<//>
      </div>
    </div>

    ${found ? html`<div class="muted small">${found.length} výsledků pro „${q}“</div>${grid(found)}${!found.length && html`<${Empty} icon="search" title="Nic nenalezeno" />`}`
    : !S_ ? html`<div class="secgrid">
        ${Object.entries(secs).map(([k, s]) => { const list = bySec(k); const tps = [...new Set(list.map(drillTopic).filter(Boolean))]; return html`<button type="button" class="seccard" style=${`--sc:${s.color}`} onClick=${() => setSec(k)}>
          <span class="seccard-ic"><${Icon} n=${s.icon} size=${22} /></span>
          <span class="seccard-n tnum">${list.length}</span>
          <b>${s.label}</b><span class="muted small">${s.desc}</span>
          ${tps.length > 0 && html`<span class="seccard-t">${tps.slice(0, 4).map((t) => html`<span>${t}</span>`)}${tps.length > 4 && html`<span>+${tps.length - 4}</span>`}</span>`}
        </button>`; })}
        ${unsorted.length > 0 && html`<button type="button" class="seccard seccard-muted" style="--sc:var(--t-jin)" onClick=${() => setSec('nezarazene')}><span class="seccard-ic"><${Icon} n="folder" size=${22} /></span><span class="seccard-n tnum">${unsorted.length}</span><b>Nezařazené</b><span class="muted small">Otevři cvičení a vyber mu kartu</span></button>`}
      </div>`
    : topicCards ? html`
        <p class="muted small">${S_.desc}. Vyber konkrétní zaměření.</p>
        <div class="topgrid">
          ${topics.map((t) => { const n = secDrills.filter((d) => drillTopic(d) === t).length; return html`<button type="button" class="topcard" style=${`--sc:${S_.color}`} onClick=${() => setTopic(t)}><b>${t}</b><span class="muted small">${n} cvičení</span></button>`; })}
          ${noTopic.length > 0 && html`<button type="button" class="topcard topcard-muted" onClick=${() => setTopic('__none')}><b>Bez zaměření</b><span class="muted small">${noTopic.length} cvičení</span></button>`}
          <button type="button" class="topcard topcard-add" onClick=${() => create(sec, '')}><b>+ Nové zaměření</b><span class="muted small">Založí cvičení, zaměření doplníš v něm</span></button>
        </div>
        ${!topics.length && !noTopic.length && html`<${Empty} icon="target" title="Zatím žádné dovednosti">Založ první cvičení a vyplň zaměření.<//>`}`
    : html`
        ${S_.topics.length > 0 && sec !== 'dovednosti' && (topics.length > 0 || noTopic.length < secDrills.length) && html`<div class="chips"><button type="button" class=${cls('chip', !topic && 'on')} onClick=${() => setTopic(null)}>Vše · ${secDrills.length}</button>${topics.map((t) => html`<button type="button" class=${cls('chip', topic === t && 'on')} onClick=${() => setTopic(t)}>${t} · ${secDrills.filter((d) => drillTopic(d) === t).length}</button>`)}</div>`}
        ${grid(drillsShown)}
        ${!drillsShown.length && html`<${Empty} icon="board" title="V této kartě zatím nic není">Přidej první ${domain === 'pohyb' ? 'hru' : 'cvičení'} tlačítkem nahoře.<//>`}`}
    ${open && S.d.drills[open] && html`<${DrillEditor} id=${open} onClose=${() => setOpen(null)} onOpen=${setOpen} />`}
  </div>`;
}

/* pole Karta + Zaměření v editoru cvičení */
function DrillSectionFields({ id, d }) {
  const P = (k) => (v) => patch('drills', id, { [k]: v });
  const domain = drillDomain(d);
  const secs = sectionsFor(domain);
  const sec = drillSection(d);
  const known = [...new Set([...(secs[sec] ? secs[sec].topics : []), ...Object.values(S.d.drills).filter((x) => drillSection(x) === sec).map(drillTopic).filter(Boolean)])].sort(czSort);
  return html`
    <${Field} label="Oblast"><${Sel} value=${domain} onChange=${(v) => patch('drills', id, { domain: v, section: v === 'pohyb' ? 'pohybove' : 'dovednosti' })} options=${[['florbal', 'Florbal'], ['pohyb', 'Pohybovka (ME–MŽ)']]} /><//>
    <${Field} label="Karta"><${Sel} value=${sec === 'nezarazene' ? '' : sec} placeholder="Nezařazené" onChange=${P('section')} options=${Object.entries(secs).map(([k, s]) => [k, s.label])} /><//>
    <${Field} label=${sec === 'dovednosti' ? 'Konkrétní zaměření' : 'Zaměření / podskupina'} cls="span2"><${TF} value=${d.topic} list=${'topics-' + id} placeholder=${sec === 'dovednosti' ? 'Např. Práce s hloubkou hřiště' : 'Volitelné'} onCommit=${P('topic')} /><datalist id=${'topics-' + id}>${known.map((t) => html`<option value=${t} />`)}</datalist><//>
    ${domain === 'florbal' && html`<${Field} label="Složka dorostu" cls="span2"><${Sel} value=${fldGet(d.fid) ? d.fid : ''} placeholder="—" onChange=${(v) => P('fid')(v || null)} options=${fldOptions()} /><//>`}`;
}

/* výběr cvičení do tréninku — po kartách */
function DrillPicker({ cat, onClose, onPick, domain: dom0 = 'florbal' }) {
  const [domain, setDomain] = useState(dom0);
  const [sec, setSec] = useState('');
  const [fid, setFid] = useState('');
  const [q, setQ] = useState('');
  const under = fid && domain === 'florbal' ? fldUnder(fid) : null; // složky dorostu (74)
  const secs = sectionsFor(domain);
  const all = Object.entries(S.d.drills).map(([id, d]) => ({ ...d, id })).filter((d) => drillLive(d) && drillDomain(d) === domain && (!d.scope || d.scope === 'club' || d.scope === cat || myCats().includes(d.scope)));
  const list = all.filter((d) => (!under || under.includes(d.fid)) && (!sec || drillSection(d) === sec) && (!q || `${d.title} ${d.focus} ${d.topic} ${d.folder}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => czSort(drillTopic(a), drillTopic(b)) || czSort(a.title || '', b.title || ''));
  return html`<${Modal} wide title="Vybrat ze zásobníku" onClose=${onClose} footer=${html`<span class="muted small">Klepnutím přidáš do tréninku. Můžeš vybrat víc.</span><span class="grow"></span><${Btn} kind="primary" onClick=${onClose}>Hotovo<//>`}>
    <div class="row gap-s wrap"><${Seg} small value=${domain} onChange=${(v) => { setDomain(v); setSec(''); }} options=${[['florbal', 'Florbal'], ['pohyb', 'Pohybovka']]} />${cat === 'dor' && domain === 'florbal' && html`<${Sel} value=${fid} placeholder="Všechny složky" ariaLabel="Složka dorostu" onChange=${setFid} options=${fldOptions()} />`}<input class="inp grow" placeholder="Hledat…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat" /></div>
    <div class="chips"><button type="button" class=${cls('chip', !sec && 'on')} onClick=${() => setSec('')}>Vše</button>${Object.entries(secs).map(([k, s]) => html`<button type="button" class=${cls('chip chip-type', sec === k && 'on')} style=${`--tc:${s.color}`} onClick=${() => setSec(sec === k ? '' : k)}><span class="ttag-dot"></span>${s.label} · ${all.filter((d) => drillSection(d) === k).length}</button>`)}</div>
    <div class="dgrid">${list.map((d) => html`<button type="button" class="dcard dcard-pick" onClick=${() => onPick(d, d.id)}>
      <${DrillThumb} d=${d} />
      <div class="dcard-b"><span class="eyebrow">${drillTopic(d) || (secs[drillSection(d)] || {}).label || 'Nezařazené'}${d.duration ? ' · ' + d.duration + ' min' : ''}</span><b>${d.title || 'Bez názvu'}</b><span class="muted small">${d.focus || ''}</span></div>
    </button>`)}</div>
    ${!list.length && html`<${Empty} icon="book" title="Nic nenalezeno">Zkus jinou kartu nebo výraz.<//>`}
  <//>`;
}
