"use strict";
/* ============================================================
   06 · HRÁČI — soupiska, profil, kondiční karta, testy
   ============================================================ */
function addPlayer(cat, name) {
  const id = uid();
  put('players', id, { name: name.trim(), cat, number: '', position: '', year: '', active: true, avail: { status: 'ok' }, createdAt: Date.now() });
  return id;
}

function pxStatus(pid) { for (const x of Object.values(S.d.px)) if (x && x.pid === pid) return x.ok ? 'ok' : 'wait'; return ''; }
function RosterView() {
  const [cat, setCat] = useState(defaultCat());
  const [newName, setNewName] = useState('');
  const [bulk, setBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  useEffect(() => { if (S.ui.cat !== 'all') setCat(S.ui.cat); }, [S.ui.cat]);
  const ps = playersList(cat, showInactive);
  const add = () => { if (!newName.trim()) return; addPlayer(cat, newName); setNewName(''); toast('Hráč přidán'); };
  const addBulk = () => { const names = bulkText.split('\n').map((x) => x.trim()).filter(Boolean); names.forEach((n) => addPlayer(cat, n)); setBulkText(''); setBulk(false); toast(`Přidáno ${names.length} hráčů`); };
  const gk = ps.filter((p) => p.position === 'Brankář').length;
  return html`<div class="page">
    <${PageHead} eyebrow="Lidé" title="Soupiska" sub="Jedna soupiska pro tréninky, docházku, gym, monitoring i fyzio." />
    <div class="row between wrap gap-s">
      <div class="chips">${categories().filter((c) => myCats().includes(c.id)).map((c) => html`<button type="button" class=${cls('chip', cat === c.id && 'on')} onClick=${() => setCat(c.id)}>${c.name}<span class="chip-n">${playersList(c.id).length}</span></button>`)}</div>
      <label class="switch"><input type="checkbox" checked=${showInactive} onChange=${(e) => setShowInactive(e.target.checked)} /><span class="switch-t"></span><span>Zobrazit neaktivní</span></label>
    </div>
    <${Card} title=${catById(cat).name} eyebrow=${`${ps.filter((p) => p.active !== false).length} aktivních hráčů · ${gk} brankářů · ${ps.filter((p) => pxStatus(p.id) === 'ok').length} s vlastním účtem`} actions=${html`${canManage() && html`<${Btn} small icon="tablet" onClick=${() => { pref.set('settab', 'lide'); go('nastaveni'); }}>Pozvat do aplikace<//>`}<${Btn} small icon="users" onClick=${() => setBulk(!bulk)}>Vložit seznam<//>`}>
      <div class="row gap-s"><input class="inp grow" placeholder="Jméno a příjmení nového hráče" value=${newName} onInput=${(e) => setNewName(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} aria-label="Jméno nového hráče" /><${Btn} kind="primary" icon="plus" onClick=${add} disabled=${!newName.trim()}>Přidat<//></div>
      ${bulk && html`<div class="stack-s"><textarea class="inp" rows="6" placeholder="Jeden hráč na řádek" value=${bulkText} onInput=${(e) => setBulkText(e.target.value)} aria-label="Seznam hráčů"></textarea><${Btn} kind="primary" onClick=${addBulk} disabled=${!bulkText.trim()}>Přidat všechny<//></div>`}
      <div class="roster">${ps.map((p) => {
        const w = latestWellness(p.id, 2); const ws = wellScore(w); const ls = loadSummary(p.id); const at = attendanceStats(p.id); const inj = activeInjuries(p.id).length;
        return html`<button type="button" class=${cls('prow', p.active === false && 'is-off')} onClick=${() => go('h-' + p.id)}>
          <${Avatar} name=${p.name} tone=${AVAIL[availability(p.id)].tone} />
          <span class="prow-n"><b>${p.name}${(() => { const a = pxStatus(p.id); return a === 'ok' ? html` <span class="pill pill-ok acct-pill" title="Hráč používá vlastní aplikaci"><${Icon} n="tablet" size=${11} /> účet</span>` : a === 'wait' ? html` <span class="pill pill-warn acct-pill" title="Čeká na schválení v Tým a nastavení">čeká</span>` : ''; })()}</b><span class="muted small">${[p.number && '#' + p.number, p.position, p.year].filter(Boolean).join(' · ') || 'Doplňte údaje'}</span></span>
          <span class="prow-k"><span class="kl">Stav</span><${Pill} tone=${AVAIL[availability(p.id)].tone} dot>${AVAIL[availability(p.id)].short}<//></span>
          <span class="prow-k"><span class="kl">Připravenost</span><span class=${'tnum tone-' + (w && w.date ? readinessFlag(p.id, w.date).tone : 'mute')}>${ws ? fmtNum(ws, 1) : '—'}</span></span>
          <span class="prow-k"><span class="kl">ACWR</span><span class=${'tnum tone-' + acwrTone(ls.acwr)}>${ls.acwr ? fmtNum(ls.acwr, 2) : '—'}</span></span>
          <span class="prow-k"><span class="kl">Docházka</span><span class="tnum">${at.pct != null ? Math.round(at.pct * 100) + ' %' : '—'}</span></span>
          ${inj > 0 && canMed() ? html`<${Icon} n="cross" size=${15} cls="tone-bad" />` : html`<span></span>`}
        </button>`;
      })}</div>
      ${!ps.length && html`<${Empty} icon="users" title="Soupiska čeká na první jméno">Přidejte hráče. Stejnou soupisku pak použijete v trénincích, gymu i monitoringu.<//>`}
    <//>
  </div>`;
}

function PlayerView({ id }) {
  const p = S.d.players[id];
  const [tab, setTab] = useState(pref.get('ptab', 'overview'));
  const setT = (t) => { setTab(t); pref.set('ptab', t); };
  if (!p) return html`<div class="page"><${Empty} icon="users" title="Hráč nenalezen" action=${html`<${Btn} onClick=${() => go('soupiska')}>Na soupisku<//>`} /></div>`;
  const P = (k) => (v) => patch('players', id, { [k]: v });
  const av = availability(id);
  return html`<div class="page">
    <div class="crumbs"><button type="button" class="link" onClick=${() => go('soupiska')}><${Icon} n="chevL" size=${14} /> Soupiska</button><span>${catById(p.cat).name}</span></div>
    <header class="phead">
      <${Avatar} name=${p.name} size=${64} tone=${AVAIL[av].tone} />
      <div class="phead-t">
        <${TF} cls="phead-name" value=${p.name} onCommit=${P('name')} ariaLabel="Jméno hráče" />
        <div class="row gap-s wrap"><${Pill} tone=${AVAIL[av].tone} dot>${AVAIL[av].label}<//>${p.avail && p.avail.note && html`<span class="muted small">${p.avail.note}</span>`}${p.active === false && html`<${Pill}>Neaktivní<//>`}</div>
      </div>
      <${Btn} icon="download" onClick=${() => exportPlayerPdf(id, 'parents')}>PDF zpráva<//>
    </header>
    <${Tabs} value=${tab} onChange=${setT} tabs=${[['overview', 'Přehled'], !isYoung(p.cat) && ['card', 'Kondiční karta'], ['tests', isYoung(p.cat) ? 'Pohybové testy' : 'Testy a maxima'], !isYoung(p.cat) && ['hist', 'Historie cviků'], canMed() && !isYoung(p.cat) && ['physio', 'Fyzio', activeInjuries(id).length || null], ['growth', 'Růst'], ['dev', 'Rozvoj'], pxOf(id) && ['msg', 'Zprávy', coachPlayerUnread(pxOf(id)) || null], ['info', 'Údaje']]} />
    ${tab === 'overview' && html`<${StrengthsCard} pid=${id} /><${PlayerOverview} id=${id} p=${p} />`}
    ${tab === 'card' && html`<${StrengthsCard} pid=${id} compact /><${ConditionCard} id=${id} p=${p} />`}
    ${tab === 'tests' && html`<${PlayerTests} id=${id} p=${p} />`}
    ${tab === 'hist' && html`<${ExerciseHistory} pid=${id} key=${id} />`}
    ${tab === 'physio' && canMed() && html`<${PlayerPhysio} id=${id} p=${p} />`}
    ${tab === 'dev' && html`<${PlayerDev} id=${id} p=${p} />`}
    ${tab === 'growth' && html`<${PlayerGrowth} id=${id} p=${p} />`}
    ${tab === 'msg' && pxOf(id) && html`<${Card} title="Zprávy s hráčem" eyebrow="Hráč je vidí ve své aplikaci · vidí je všichni trenéři"><${CoachPlayerChat} uidv=${pxOf(id)} /><//>`}
    ${tab === 'info' && html`<${Card} title="Základní údaje">
      <div class="form-grid">
        <${Field} label="Kategorie"><${CatSelect} value=${p.cat} onChange=${P('cat')} /><//>
        <${Field} label="Trenéři hráče" wide><${CoachPicker} id=${id} p=${p} /><//>
        <${Field} label="Číslo dresu"><${TF} value=${p.number} onCommit=${P('number')} /><//>
        <${Field} label="Pozice"><${Sel} value=${p.position} onChange=${P('position')} placeholder="Nezaznamenáno" options=${POSITIONS} /><//>
        <${Field} label="Ročník"><${TF} value=${p.year} inputMode="numeric" onCommit=${P('year')} /><//>
        <${Field} label="Hokejka"><${Sel} value=${p.hand} onChange=${P('hand')} placeholder="Nezaznamenáno" options=${[['L', 'Levá'], ['P', 'Pravá']]} /><//>
        <${Field} label="Výška · cm"><${TF} value=${p.height} inputMode="numeric" onCommit=${(v) => P('height')(num(v))} /><//>
        <${Field} label="Hmotnost · kg" hint="Pro přepočet relativní síly"><${TF} value=${p.weight} inputMode="decimal" onCommit=${(v) => P('weight')(num(v))} /><//>
      </div>
      <${Field} label="Další informace o hráči" wide><${TF} multiline value=${p.info} placeholder="Škola, kontakty na rodiče, alergie, cokoli důležitého…" onCommit=${P('info')} /><//>
      <div class="row gap-s wrap">
        <${Btn} onClick=${() => P('active')(p.active === false)}>${p.active === false ? 'Znovu aktivovat' : 'Označit jako neaktivního'}<//>
        <${ConfirmBtn} confirm="Smazat hráče natrvalo?" onConfirm=${() => { del('players', id); go('soupiska'); toast('Hráč smazán'); }}>Smazat hráče<//>
      </div>
    <//><${AccountLinkCard} pid=${id} />`}
  </div>`;
}

function PlayerOverview({ id, p }) {
  const ls = loadSummary(id);
  const hist = wellnessHistory(id, 28);
  const lw = latestWellness(id, 3);
  const ws = wellScore(lw);
  const at = attendanceStats(id);
  const days = dailyLoads(id, addDays(today(), -27), today());
  const weeks = [3, 2, 1, 0].map((w) => { const end = addDays(today(), -7 * w); const start = addDays(end, -6); const v = days.filter((d) => d.date >= start && d.date <= end).reduce((a, d) => a + d.load, 0); return { label: w === 0 ? 'Tento' : `−${w} t.`, v, title: `${fmtShort(start)}–${fmtShort(end)}` }; });
  const next = sessionsList().filter((s) => s.date >= today() && sessionPlayers(s).some((x) => x.id === id)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4);
  const inj = activeInjuries(id);
  return html`<div class="stack">
    <div class="stats">
      ${(() => { const rf = lw ? readinessFlag(id, lw.date) : null; return html`<${Stat} label="Připravenost" value=${ws ? fmtNum(ws, 1) + ' / 5' : '—'} tone=${rf ? rf.tone : null} sub=${lw ? `${lw.date === today() ? 'dnes' : fmtShort(lw.date)}${rf && rf.z != null ? ` · normál ${fmtNum(rf.mean, 1)} · z ${zTxt(rf.z)}` : ' · normál zatím nejde spočítat'}` : 'bez hlášení'} />`; })()}
      <${Stat} label="Akutní zátěž · 7 dní" value=${fmtNum(ls.acute, 0)} sub="AU (minuty × RPE)" />
      <${Stat} label="ACWR" info="acwr" value=${ls.acwr ? fmtNum(ls.acwr, 2) : '—'} tone=${acwrTone(ls.acwr)} sub="optimum 0,8–1,3" />
      <${Stat} label="Docházka · 60 dní" value=${at.pct != null ? Math.round(at.pct * 100) + ' %' : '—'} sub=${`${at.present} z ${at.total}`} />
    </div>
    ${(() => { const c = deloadCheck(id); return c ? html`<${DeloadRow} p=${p} c=${c} />` : p.deloadUntil && p.deloadUntil >= today() ? html`<div class="alert alert-info"><${Icon} n="pulse" /><div><b>Lehčí týden do ${fmtShort(p.deloadUntil)}</b> — gym tréninky hráče jsou o 15 % lehčí. <button type="button" class="link" onClick=${() => patch('players', id, { deloadUntil: null })}>Zrušit</button></div></div>` : null; })()}
    ${canMed() && inj.length > 0 && html`<div class="alert alert-bad"><${Icon} n="cross" /><div>${inj.map((m) => html`<div><b>${m.area}${m.side ? ' · ' + m.side : ''}</b> — ${m.diagnosis || m.type} · fáze ${m.stage}/6 ${m.expectedReturn ? '· návrat ~' + fmtShort(m.expectedReturn) : ''}</div>`)}</div></div>`}
    <div class="grid2">
      <${Card} title="Připravenost · 28 dní" eyebrow="Wellness 1–5">
        <${Spark} values=${hist.map((h) => h.score)} w=${320} hgt=${70} max=${5} dots />
        ${lw && html`<div class="wl">${WELLNESS_Q.map((q) => html`<div class="wl-r"><span>${q.label}</span><${Meter} value=${num(lw[q.id])} tone=${readinessTone(num(lw[q.id]))} /><b class="tnum">${lw[q.id] ?? '—'}</b></div>`)}
          ${lw.pain && lw.pain.areas && lw.pain.areas.length > 0 && html`<div class="alert alert-warn small"><${Icon} n="alert" size=${15} />Bolest: ${lw.pain.areas.join(', ')}${lw.pain.note ? ' — ' + lw.pain.note : ''}</div>`}
        </div>`}
      <//>
      <${Card} title="Týdenní zátěž" eyebrow="sRPE · AU"><${Bars} data=${weeks} hgt=${110} /><//>
    </div>
    <${Card} title="Nejbližší program">
      ${next.length ? html`<div class="slist">${next.map((s) => html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}><span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start}</span></span><${TypeTag} type=${s.type} small /><span class="srow-t"><b>${sessionTitle(s)}</b></span></button>`)}</div>` : html`<p class="muted">Nic naplánovaného.</p>`}
    <//>
    <${PlayerChatMentions} pid=${id} />
  </div>`;
}

/* ---------- Kondiční karta ---------- */
function useCard(id) {
  const c = S.d.cards[id] || {};
  const save = (fields) => (S.d.cards[id] ? patch('cards', id, fields) : put('cards', id, { pid: id, ...fields }));
  return [c, save];
}
function ConditionCard({ id, p }) {
  const [c, save] = useCard(id);
  const [sub, setSub] = useState('base');
  const filled = Object.keys(c.movement || {}).filter((k) => c.movement[k] && (c.movement[k].range || (c.movement[k].sensations || []).length)).length;
  return html`<div class="stack">
    <p class="muted small"><${Icon} n="lock" size=${13} /> Interní karta pro trenéry. Hráči ji nevidí.</p>
    <${Seg} value=${sub} onChange=${setSub} options=${[['base', 'Základ a cíle'], ['move', `Pohybové vyšetření · ${filled}/${ALL_MOVE_KEYS.length}`], ['pointb', 'Point B']]} />
    ${sub === 'base' && html`
      <${Card} title="Stav vůči cíli" eyebrow="Hodnocení trenéra">
        <div class="gs">${GOAL_STATUS_FIELDS.map((f) => html`<div class="gs-r"><div><b>${f.label}</b><span class="muted small"> · ${f.en}</span></div>
          <div class="seg seg-sm">${GOAL_STATUS_VALUES.map((v, i) => html`<button type="button" class=${cls('seg-b', (c.goalStatus || {})[f.id] === v && 'on', 'gs-' + i)} onClick=${() => save({ goalStatus: { [f.id]: (c.goalStatus || {})[f.id] === v ? '' : v } })}>${v}</button>`)}</div></div>`)}</div>
      <//>
      <${Card} title="Souhrnná poznámka kondičního trenéra"><${TF} multiline rows=${5} value=${c.note} placeholder="Silné stránky, limity, priority na období…" onCommit=${(v) => save({ note: v })} /><//>
      ${c.legacyCells && Object.keys(c.legacyCells).length > 0 && html`<details class="card"><summary class="card-t">Původní údaje z Excelu (${Object.keys(c.legacyCells).length})</summary><div class="tbl-w"><table class="tbl tbl-s"><tbody>${Object.entries(c.legacyCells).map(([k, v]) => html`<tr><td class="muted tnum">${k}</td><td>${String(v)}</td></tr>`)}</tbody></table></div></details>`}
    `}
    ${sub === 'move' && html`<${Reassessment} pid=${id} /><${MovementScreen} c=${c} save=${save} />`}
    ${sub === 'pointb' && html`<${Card} title="Point B" eyebrow="Kam hráče chceme dostat">
      ${POINT_B.map((g) => html`<div class="pb-g"><h3 class="pb-h">${g.group}</h3>${g.qs.map(([ref, q]) => html`<${Field} label=${q} wide><${TF} multiline rows=${2} value=${(c.pointB || {})[ref]} onCommit=${(v) => save({ pointB: { [ref]: v } })} /><//>`)}</div>`)}
    <//>`}
  </div>`;
}
function MovementScreen({ c, save }) {
  const [joint, setJoint] = useState('hip');
  const j = JOINTS.find((x) => x.id === joint);
  const mv = c.movement || {};
  const count = (jj) => moveKeys(jj).filter((k) => mv[k] && mv[k].range).length;
  const setM = (key, f) => save({ movement: { [key]: { ...(mv[key] || {}), ...f } } });
  const regions = [...new Set(JOINTS.map((x) => x.region))];
  const Cell = ({ k }) => html`<${MoveCell} key=${k} k=${k} m=${mv[k] || {}} setM=${setM} j=${j} />`;
  return html`<div class="mscreen">
    <div class="mjoints">${regions.map((r) => html`<div><div class="eyebrow">${r}</div>${JOINTS.filter((x) => x.region === r).map((x) => html`<button type="button" class=${cls('mj', joint === x.id && 'on')} onClick=${() => setJoint(x.id)}>${x.label}<span class="muted small tnum">${count(x)}/${moveKeys(x).length}</span></button>`)}</div>`)}</div>
    <${Card} title=${j.label} eyebrow=${j.sided ? 'Levá a pravá strana' : 'Páteř'}>
      <datalist id=${'loc-' + j.id}>${j.loc.map((l) => html`<option value=${l} />`)}</datalist>
      <div class=${cls('mtable', j.sided && 'mtable-2')}>
        <div class="mt-h"><span>Pohyb</span>${j.sided ? html`<span>Levá</span><span>Pravá</span>` : html`<span>Hodnocení</span>`}</div>
        ${j.moves.map((m) => html`<div class="mt-r"><span class="mt-l">${MOVE_LABEL[m] || m}</span>
          ${j.sided ? [Cell({ k: `${j.id}_left_${m}` }), Cell({ k: `${j.id}_right_${m}` })] : Cell({ k: `${j.id}_${m}` })}</div>`)}
      </div>
      <p class="muted small">Prázdné pole znamená nezaznamenaný údaj. Levá a pravá označují vyšetřovanou končetinu.</p>
      ${c.pid && (() => { const cs = casesForJoint(c.pid, j.id); const st = jointStatus(mv, j); return cs.length ? html`<div class="alert alert-bad small"><${Icon} n="cross" size=${15} /><div>Aktivní zranění: ${cs.map((m) => `${m.area} — ${m.diagnosis || m.type}, fáze ${m.stage || 1}/6`).join(' · ')}${canMed() ? html` <button type="button" class="link" onClick=${() => { pref.set('ptab', 'physio'); go('h-' + c.pid); }}>otevřít fyzio</button>` : ''}</div></div>` : st.status === 'pain' && canMed() ? html`<div class="alert alert-warn small"><${Icon} n="alert" size=${15} /><div>Ve vyšetření je bolest. <button type="button" class="link" onClick=${() => { newCaseFrom(c.pid, JOINT_AREA[j.id], { diagnosis: 'Bolest ve vyšetření · ' + j.label }); toast('Fyzio případ založen'); pref.set('ptab', 'physio'); go('h-' + c.pid); }}>Založit fyzio případ</button></div></div>` : null; })()}
    <//>
  </div>`;
}
function MoveCell({ k, m, setM, j }) {
    const [open, setOpen] = useState(false);
    const toneOf = (r) => (r === 'Super' || r === 'Dobrý' ? 'ok' : r === 'Ok' ? 'mute' : r === 'Horší' ? 'warn' : r === 'Špatná' ? 'bad' : '');
    return html`<div class=${cls('mv', open && 'open')}>
      <button type="button" class="mv-h" onClick=${() => setOpen(!open)} aria-expanded=${open}>
        <span class=${'mv-r tone-' + toneOf(m.range)}>${m.range || '—'}</span>
        ${(m.sensations || []).filter((s) => s !== 'Bez projevů').map((s) => html`<span class=${cls('mv-s', s === 'Bolest' && 'mv-pain')}>${s}</span>`)}
        ${m.note && html`<${Icon} n="edit" size=${12} />`}
      </button>
      ${open && html`<div class="mv-b">
        <div class="seg seg-sm">${MOVE_RANGE.map((r) => html`<button type="button" class=${cls('seg-b', m.range === r && 'on')} onClick=${() => setM(k, { range: m.range === r ? '' : r })}>${r}</button>`)}</div>
        <div class="row gap-xs wrap">${MOVE_SENS.map((s) => { const on = (m.sensations || []).includes(s); return html`<button type="button" class=${cls('chip', 'chip-s', on && 'on')} onClick=${() => setM(k, { sensations: on ? (m.sensations || []).filter((x) => x !== s) : [...(m.sensations || []).filter((x) => s === 'Bez projevů' ? false : x !== 'Bez projevů'), s] })}>${s}</button>`; })}</div>
        <div class="row gap-s wrap">
          <${Sel} value=${m.activePassive} onChange=${(v) => setM(k, { activePassive: v })} placeholder="Aktivní : pasivní —" options=${[['Ano', 'Odpovídá 1 : 1'], ['Ne', 'Neodpovídá 1 : 1']]} ariaLabel="Aktivní pasivní poměr" />
          <input class="inp" list=${'loc-' + j.id} value=${m.location || ''} placeholder="Lokace" aria-label="Lokace" onChange=${(e) => setM(k, { location: e.target.value })} />
        </div>
        <${TF} multiline rows=${2} value=${m.note} placeholder="Poznámka" onCommit=${(v) => setM(k, { note: v })} />
      </div>`}
    </div>`;
}

/* ---------- testy a maxima ---------- */
function testEntries(pid) { return ((S.d.tests[pid] && S.d.tests[pid].entries) || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')); }
function saveTestEntry(pid, entry) {
  const cur = S.d.tests[pid];
  const entries = cur ? [...(cur.entries || []).filter((e) => e.id !== entry.id), entry] : [entry];
  cur ? patch('tests', pid, { entries }) : put('tests', pid, { pid, entries });
}
function removeTestEntry(pid, eid) { const cur = S.d.tests[pid]; if (!cur) return; patch('tests', pid, { entries: (cur.entries || []).filter((e) => e.id !== eid) }); }
function latestTest(pid, testId) { return testEntries(pid).find((e) => e.testId === testId && num(e.value) != null); }
function bestTest(pid, def) {
  const vs = testEntries(pid).filter((e) => e.testId === def.id && num(e.value) != null).map((e) => num(e.value));
  if (!vs.length) return null;
  return def.better === 'lower' ? Math.min(...vs) : Math.max(...vs);
}
function relStrength(pid, body) {
  const p = S.d.players[pid] || {};
  const es = testEntries(pid).filter((e) => e.mode === 'strength' && e.body === body);
  if (!es.length) return { entry: null, rel: null };
  const best = es.map((e) => ({ e, rm: num(e.oneRmKg) || e1rm(e.loadKg, e.reps || 1) })).filter((x) => x.rm).sort((a, b) => b.rm - a.rm)[0];
  if (!best) return { entry: es[0], rel: null };
  const bw = playerBW(pid) || num(best.e.bodyWeightKg);
  return { entry: best.e, rm: best.rm, bw, rel: bw ? best.rm / bw : null };
}
function PlayerTests({ id, p }) {
  const [form, setForm] = useState(null);
  const es = testEntries(id);
  const defs = testDefs();
  const lower = relStrength(id, 'lower'), upper = relStrength(id, 'upper');
  const de = (body) => es.find((e) => e.mode === 'de' && e.body === body);
  return html`<div class="stack">
    <div class="row between wrap"><span class="muted small">Aktuální tělesná hmotnost (BW): <b>${playerBW(id) ? fmtNum(playerBW(id), 1) + ' kg' : 'nevyplněno'}</b> · všechny poměry a zátěže „× BW“ se počítají z ní</span>
      <div class="row gap-s wrap"><${Btn} kind="primary" icon="plus" onClick=${() => setForm({ id: uid(), date: today(), mode: 'strength', body: 'lower', exercise: STRENGTH_LIFTS.lower[0], loadKg: '', reps: 1, bodyWeightKg: playerBW(id) || '' })}>Silový test<//><${Btn} icon="plus" onClick=${() => setForm({ id: uid(), date: today(), mode: 'field', testId: defs[0].id, value: '' })}>Terénní test<//></div></div>
    <${ProgressCharts} pid=${id} />
    ${!isYoung(p.cat) && html`<${VbtCard} pid=${id} />`}
    <div class="grid2">
      ${[['Spodní polovina těla', lower, 'lower'], ['Horní polovina těla', upper, 'upper']].map(([l, r, body]) => { const band = relBand(r.rel); const d = de(body); return html`<${Card} eyebrow="Relativní síla" title=${l}>
        <div class="big tnum">${r.rel ? fmtNum(r.rel, 2) : '—'}<span class="big-u">× vlastní váha</span></div>
        ${band && html`<${Pill} tone=${band.tone}>${band.label}<//>`}
        <p class="muted small">${r.entry ? `${r.entry.exercise} · ${fmtShort(r.entry.date)} · 1RM ${fmtNum(r.rm, 1)} kg${r.bw ? ' / ' + fmtNum(r.bw, 1) + ' kg' : ' · chybí hmotnost'}` : 'Zatím bez testu'}</p>
        <div class="kv"><span>Dynamic Effort (50 % 1RM)</span><b class=${'tnum tone-' + (d ? (num(d.speedMps) >= 1 ? 'ok' : 'warn') : 'mute')}>${d ? fmtNum(num(d.speedMps), 2) + ' m/s' : '—'}</b></div>
      <//>`; })}
    </div>
    <${Card} title="Terénní testy" eyebrow="Poslední · nejlepší">
      <div class="tbl-w"><table class="tbl"><thead><tr><th>Test</th><th>Poslední</th><th>Nejlepší</th><th>Vývoj</th></tr></thead><tbody>
        ${defs.map((d) => { const hist = es.filter((e) => e.testId === d.id && num(e.value) != null).reverse(); const l = hist[hist.length - 1]; return html`<tr><td>${d.name}<span class="muted small"> · ${d.unit}</span></td><td class="tnum">${l ? fmtNum(num(l.value), 2) : '—'}${l && html`<span class="muted small"> ${fmtShort(l.date)}</span>`}</td><td class="tnum">${fmtNum(bestTest(id, d), 2)}</td><td>${hist.length > 1 ? html`<${Spark} values=${hist.map((e) => num(e.value))} w=${90} hgt=${22} area=${false} />` : ''}</td></tr>`; })}
      </tbody></table></div>
    <//>
    <${Card} title="Záznamy testů" eyebrow=${es.length + ' záznamů'}>
      <div class="list">${es.filter((e) => e.mode !== 'growth').map((e) => html`<div class="list-i list-row">
        <span class="tnum muted">${fmtShort(e.date)}</span>
        <span class="grow">${e.mode === 'strength' ? html`<b>${e.exercise}</b> · ${e.loadKg} kg × ${e.reps || 1}${e1rm(e.loadKg, e.reps || 1) && (e.reps || 1) > 1 ? html`<span class="muted"> (≈1RM ${fmtNum(e1rm(e.loadKg, e.reps), 1)})</span>` : ''}` : e.mode === 'de' ? html`<b>Dynamic Effort · ${e.exercise || (e.body === 'upper' ? 'horní' : 'spodní')}</b> · ${e.loadKg ? e.loadKg + ' kg · ' : ''}${e.speedMps} m/s` : html`<b>${(defs.find((d) => d.id === e.testId) || { name: e.testId }).name}</b> · ${e.value} ${(defs.find((d) => d.id === e.testId) || {}).unit || ''}`}${e.note && html`<span class="muted small"> — ${e.note}</span>`}</span>
        <${Btn} small icon="edit" title="Upravit" onClick=${() => setForm(clone(e))} />
      </div>`)}${!es.length && html`<p class="muted">Zatím bez testů.</p>`}</div>
    <//>
    ${form && html`<${TestForm} pid=${id} form=${form} onClose=${() => setForm(null)} />`}
  </div>`;
}
function TestForm({ pid, form: init, onClose }) {
  const [f, setF] = useState(init);
  const u = (k) => (e) => setF({ ...f, [k]: e && e.target ? e.target.value : e });
  const defs = testDefs();
  const save = () => {
    const e = { ...f, loadKg: num(f.loadKg), reps: num(f.reps), bodyWeightKg: num(f.bodyWeightKg), speedMps: num(f.speedMps), value: num(f.value), uid: S.me.id };
    if (e.mode === 'strength' && !e.loadKg) { toast('Doplňte zvednutou váhu.', 'warn'); return; }
    if (e.mode === 'field' && e.value == null) { toast('Doplňte naměřenou hodnotu.', 'warn'); return; }
    saveTestEntry(pid, e); if (e.mode === 'field' && e.testId === 'bw' && e.value) patch('players', pid, { weight: e.value }); if (e.mode === 'strength' && e.bodyWeightKg && e.bodyWeightKg !== num((S.d.players[pid] || {}).weight) && (e.date || '') >= today().slice(0, 7)) patch('players', pid, { weight: e.bodyWeightKg });
    toast('Test uložen'); onClose();
  };
  return html`<${Modal} title="Záznam testu" onClose=${onClose} footer=${html`${(testEntries(pid).some((x) => x.id === f.id)) && html`<${ConfirmBtn} onConfirm=${() => { removeTestEntry(pid, f.id); onClose(); }}>Smazat<//>`}<span class="grow"></span><${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" onClick=${save}>Uložit<//>`}>
    <div class="form-grid">
      <${Field} label="Datum"><input type="date" class="inp" value=${f.date} onChange=${u('date')} /><//>
      <${Field} label="Druh"><${Sel} value=${f.mode} onChange=${u('mode')} options=${[['strength', 'Síla (1RM / opakování)'], ['de', 'Dynamic Effort (m/s)'], ['field', 'Terénní test']]} /><//>
      ${f.mode !== 'field' && html`<${Field} label="Část těla"><${Sel} value=${f.body} onChange=${u('body')} options=${[['lower', 'Spodní'], ['upper', 'Horní']]} /><//>
        <${Field} label="Cvik"><input class="inp" list="lifts" value=${f.exercise} onChange=${u('exercise')} /><datalist id="lifts">${[...STRENGTH_LIFTS.lower, ...STRENGTH_LIFTS.upper].map((x) => html`<option value=${x} />`)}</datalist><//>`}
      ${f.mode === 'strength' && html`<${Field} label="Zátěž · kg"><input class="inp" inputMode="decimal" value=${f.loadKg} onInput=${u('loadKg')} /><//><${Field} label="Opakování"><input class="inp" inputMode="numeric" value=${f.reps} onInput=${u('reps')} /><//><${Field} label="Hmotnost hráče · kg"><input class="inp" inputMode="decimal" value=${f.bodyWeightKg} onInput=${u('bodyWeightKg')} /><//>`}
      ${f.mode === 'de' && html`<${Field} label="Zátěž · kg" hint="Pro profil zátěž–rychlost"><input class="inp" inputMode="decimal" value=${f.loadKg || ''} onInput=${u('loadKg')} /><//><${Field} label="Rychlost · m/s"><input class="inp" inputMode="decimal" value=${f.speedMps} onInput=${u('speedMps')} /><//>`}
      ${f.mode === 'field' && html`<${Field} label="Test"><${Sel} value=${f.testId} onChange=${u('testId')} options=${defs.map((d) => [d.id, `${d.name} (${d.unit})`])} /><//><${Field} label="Hodnota"><input class="inp" inputMode="decimal" value=${f.value} onInput=${u('value')} /><//>`}
    </div>
    ${f.mode === 'strength' && num(f.loadKg) && (() => { const rm = e1rm(f.loadKg, f.reps || 1); const bw = num(f.bodyWeightKg) || playerBW(pid); const rel = rm && bw ? rm / bw : null; const band = relBand(rel); return html`<div class="relbox"><span>1RM ${num(f.reps) > 1 ? '(odhad)' : ''} <b>${fmtNum(rm, 1)} kg</b></span><span>BW <b>${bw ? fmtNum(bw, 1) + ' kg' : 'chybí'}</b></span><span>Relativní síla ${rel ? html`<b class=${'pill pill-' + band.tone}>${fmtNum(rel, 2)}× BW</b>` : '—'}</span></div>`; })()}
    <${Field} label="Poznámka" wide><input class="inp" value=${f.note || ''} onInput=${u('note')} /><//>
  <//>`;
}

/* ---------- rozvoj hráče (IDP) ---------- */
function PlayerDev({ id, p }) {
  const goals = p.goals || [];
  const [t, setT] = useState('');
  const setGoals = (g) => patch('players', id, { goals: g });
  return html`<div class="stack">
    <${Card} title="Individuální cíle" eyebrow="Rozvojový plán hráče">
      <div class="list">${goals.map((g) => html`<div class="list-i list-row">
        <button type="button" class=${cls('chk', g.done && 'on')} aria-label="Splněno" aria-pressed=${!!g.done} onClick=${() => setGoals(goals.map((x) => (x.id === g.id ? { ...x, done: !x.done, doneAt: !x.done ? today() : null } : x)))}><${Icon} n="check" size=${14} /></button>
        <span class=${cls('grow', g.done && 'strike')}><b>${g.text}</b><span class="muted small"> · ${g.area || 'Obecné'} · od ${fmtShort(g.date)}${g.doneAt ? ' · splněno ' + fmtShort(g.doneAt) : ''}</span></span>
        <${Btn} small icon="x" title="Smazat cíl" onClick=${() => setGoals(goals.filter((x) => x.id !== g.id))} />
      </div>`)}${!goals.length && html`<p class="muted">Zatím bez cílů. Formulujte je konkrétně a pozorovatelně.</p>`}</div>
      <div class="row gap-s wrap"><input class="inp grow" placeholder="Např. Přihrávka do běhu na první dotek pod tlakem" value=${t} onInput=${(e) => setT(e.target.value)} aria-label="Nový cíl" />
        <${Btn} kind="primary" onClick=${() => { if (!t.trim()) return; setGoals([...goals, { id: uid(), text: t.trim(), area: 'Florbal', date: today() }]); setT(''); }} disabled=${!t.trim()}>Přidat cíl<//></div>
    <//>
    <${Card} title="Poznámky trenérů"><${TF} multiline rows=${5} value=${p.coachNotes} placeholder="Herní projev, charakter, co funguje v komunikaci…" onCommit=${(v) => patch('players', id, { coachNotes: v })} /><//>
  </div>`;
}
