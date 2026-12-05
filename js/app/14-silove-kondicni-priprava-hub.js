"use strict";
/* ============================================================
   14 · SILOVĚ-KONDIČNÍ PŘÍPRAVA — hub, programy, tréninky, maxima, karty
   ============================================================ */
const SC_TYPES = ['gym', 'pohyb', 'kondice', 'fyzio', 'regen'];
const KEY_LIFTS = ['Trap Bar Deadlift', 'Deadlift', 'Back Squat', 'Front Squat', 'Bench Press', 'Rack Pull', 'Deficit Deadlift', 'Box Squat'];

/* pořadí podle důležitosti: denně → týdně → dlouhodobě → knihovny */
const KONDICE_GROUPS = { prehled: ['prehled'], pripravenost: ['dnes', 'zatez', 'dochazka'], zdravi: ['zraneni', 'nemoc', 'diagnostika'], treninky: ['treninky', 'programy', 'sablony', 'obsah'], vykon: ['bodb', 'rekordy', 'maxima'], hraci: ['karty'], cviky: ['cviky', 'gymy'], pohybovka: ['pohybovka'] };
const KONDICE_SUB = { dnes: 'Dnes', zatez: 'Zátěž', dochazka: 'Odevzdávání', zraneni: 'Zranění', nemoc: 'Nemoc', diagnostika: 'Diagnostika', treninky: 'Tréninky', programy: 'Programy', sablony: 'Šablony', obsah: 'Co trénujeme', bodb: 'Bod B', rekordy: 'Rekordy', maxima: 'Maximálky a váha', tym: 'Nástěnka', karty: 'Kondiční karty', rust: 'Růst a PHV', cviky: 'Cviky', gymy: 'Gymy' };
function KondiceView({ sub }) {
  const cur = sub || 'prehled';
  const grp = Object.keys(KONDICE_GROUPS).find((g) => KONDICE_GROUPS[g].includes(cur)) || 'prehled';
  const subs = KONDICE_GROUPS[grp];
  const young = myCats().some(isYoung) && (S.ui.cat === 'all' || isYoung(S.ui.cat));
  const flagged = playersInScope().filter((p) => { const f = readinessFlag(p.id); return f.tone === 'bad' || (f.w && f.w.pain && f.w.pain.areas && f.w.pain.areas.length); }).length;
  const tabs = [['prehled', 'Přehled'], ['pripravenost', 'Připravenost', flagged || null], ['zdravi', 'Zdraví', (canMed() && activeInjuries().filter((m) => S.d.players[m.pid] && inScope(S.d.players[m.pid].cat)).length) || null], ['treninky', 'Tréninky'], ['vykon', 'Výkon'], ['hraci', 'Hráči'], young && ['pohybovka', 'Pohybovka']];
  return html`<div class="page">
    <${PageHead} eyebrow="Silově kondiční příprava" title="Kondice a fyzio" sub="Jak na tom tým dnes je, zdraví, co trénuje a jak se zlepšuje."
      actions=${html`<${Btn} icon="edit" onClick=${() => { S.ui.quick = true; notify(); }}>Rychlý zápis<//><${Btn} kind="primary" icon="plus" onClick=${() => newSession('gym', today())}>Gym trénink<//>`} />
    <${Tabs} value=${grp} onChange=${(t) => go('kondice-' + KONDICE_GROUPS[t][0])} tabs=${tabs} />
    ${subs.length > 1 && html`<${Seg} value=${cur} onChange=${(v) => go('kondice-' + v)} options=${subs.map((k) => [k, KONDICE_SUB[k] + (k === 'cviky' && Object.keys(S.d.gymex).length ? ' · ' + Object.keys(S.d.gymex).length : k === 'gymy' && Object.keys(S.d.gyms).length ? ' · ' + Object.keys(S.d.gyms).length : '') + (k === 'programy' && Object.keys(S.d.programs).length ? ' · ' + Object.keys(S.d.programs).length : k === 'sablony' && sessionsList().filter((x) => x.tpl).length ? ' · ' + sessionsList().filter((x) => x.tpl).length : '')])} />`}
    ${cur === 'prehled' && (typeof KondiceHome === 'function' ? html`<${KondiceHome} />` : html`<${ScOverview} />`)}
    ${cur === 'dnes' && html`<div class="stack">${typeof KondiceHome === 'function' && html`<${AttentionCard} />`}<${ReadinessBoard} ps=${playersInScope()} /></div>`}
    ${cur === 'zatez' && html`<${LoadTable} ps=${playersInScope()} />`}
    ${cur === 'obsah' && typeof KondiceHome === 'function' && html`<div class="stack"><${ContentCard} /><${FocusCard} /></div>`}
    ${cur === 'zraneni' && html`<${PhysioCases} embedded />`}
    ${cur === 'diagnostika' && (canMed() ? html`<${DiagnosticsView} />` : html`<${Empty} icon="lock" title="Zdravotní záznamy vidí fyzio, šéftrenér a kondiční trenér" />`)}
    ${cur === 'nemoc' && (typeof IllnessView === 'function' ? html`<${IllnessView} />` : null)}
    ${cur === 'bodb' && (typeof BodBView === 'function' ? html`<${BodBView} />` : null)}
    ${cur === 'dochazka' && html`<div class="stack">${typeof KondiceHome === 'function' && html`<${MissingCard} />`}<${AttendanceTable} ps=${playersInScope()} /></div>`}
    ${cur === 'programy' && html`<${ProgramsView} />`}
    ${cur === 'treninky' && html`<div class="stack"><${ScSessions} />${typeof KondiceHome === 'function' && html`<${GymWeekCard} />`}</div>`}
    ${cur === 'maxima' && html`<${TeamTests} ps=${playersInScope()} />`}
    ${cur === 'karty' && html`<${CardsOverview} />`}
    ${cur === 'rust' && html`<${GrowthTeam} />`}
    ${cur === 'cviky' && html`<${GymLibrary} />`}
    ${cur === 'gymy' && html`<${GymsView} />`}
    ${cur === 'rekordy' && html`<div class="stack"><${RecordsTab} /></div>`}
    ${cur === 'sablony' && html`<${PlayerTemplates} />`}
    ${cur === 'pohybovka' && html`<${DrillLibrary} domain="pohyb" />`}
  </div>`;
}

function scSessions() { return sessionsList().filter((s) => inScope(s.cat) && (SC_TYPES.includes(s.type) || hasStrength(s))); }
function compliance(s) {
  const pl = sessionPlayers(s);
  if (!pl.length) return null;
  const done = pl.filter((p) => (hasStrength(s) && (S.d.results[`${s.id}_${p.id}`] || {}).status === 'done') || (s.rpe && s.rpe[p.id] && s.rpe[p.id].rpe != null)).length;
  return { done, total: pl.length };
}
function recentPRs(days = 21) {
  const out = [];
  const from = addDays(today(), -days);
  for (const r of Object.values(S.d.results)) {
    if (!r.log || (r.date || '') < from) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e of b.exercises || []) {
      const best = (r.log[e.id] || []).filter((x) => x.done).map((x) => e1rmLog(x)).filter(Boolean).sort((a, b2) => b2 - a)[0];
      if (!best) continue;
      const t = ((S.d.tests[r.pid] || {}).entries || []).filter((x) => (x.exercise || '').toLowerCase() === (e.name || '').toLowerCase() && (x.date || '') < r.date).map((x) => num(x.oneRmKg) || e1rm(x.loadKg, x.reps || 1)).filter(Boolean);
      const prev = t.length ? Math.max(...t) : null;
      if (prev && best > prev + 0.1) out.push({ pid: r.pid, ex: e.name, kg: best, prev, date: r.date });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
}

function ScOverview() {
  const t = today(); const ws = weekStart(t);
  const sess = scSessions();
  const week = sess.filter((s) => s.date >= ws && s.date <= addDays(ws, 6)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const past = sess.filter((s) => s.date && s.date < t && s.date >= addDays(t, -14));
  const comp = past.map(compliance).filter(Boolean);
  const compPct = comp.length ? comp.reduce((a, c) => a + c.done, 0) / Math.max(1, comp.reduce((a, c) => a + c.total, 0)) : null;
  const ps = playersInScope();
  const scores = ps.map((p) => wellScore(wellnessFor(p.id, t))).filter((x) => x != null);
  const prs = recentPRs();
  const cardsDone = ps.filter((p) => S.d.cards[p.id] && Object.keys(S.d.cards[p.id].movement || {}).length).length;
  const attention = ps.map((p) => { const w = wellnessFor(p.id, t); const ls = loadSummary(p.id); const it = [];
    if (availability(p.id) !== 'ok') it.push([AVAIL[availability(p.id)].tone, AVAIL[availability(p.id)].short + ((S.d.players[p.id].avail || {}).note ? ' · ' + S.d.players[p.id].avail.note : '')]);
    if (w && w.pain && (w.pain.areas || []).length) it.push(['warn', 'Bolest: ' + w.pain.areas.join(', ')]);
    if (acwrTone(ls.acwr) === 'bad') it.push(['bad', 'ACWR ' + fmtNum(ls.acwr, 2)]);
    return { p, it }; }).filter((x) => x.it.length);
  return html`<div class="stack">
    <${TodayTodo} />
    <${CoachChallenge} />
    <${AlertsCard} />
    <div class="stats">
      <${Stat} icon="dumbbell" label="S&C jednotek tento týden" value=${week.length} />
      <${Stat} icon="check" label="Odevzdáno · 14 dní" value=${compPct != null ? Math.round(compPct * 100) + ' %' : '—'} sub="výsledky z gymu / RPE" tone=${compPct == null ? null : compPct > 0.8 ? 'ok' : compPct > 0.5 ? 'warn' : 'bad'} />
      <${Stat} icon="pulse" label="Připravenost dnes" value=${scores.length ? fmtNum(scores.reduce((a, b) => a + b, 0) / scores.length, 1) : '—'} sub=${`${scores.length}/${ps.length} vyplnilo`} />
      <${Stat} icon="layers" label="Kondiční karty" value=${`${cardsDone}/${ps.length}`} sub="s pohybovým vyšetřením" />
    </div>
    <div class="grid2">
      <${Card} title="Tento týden" eyebrow="Gym · pohybovka · kondice" actions=${html`<${NewSessionMenu} kind="ghost" label="Naplánovat" />`}>
        ${week.length ? html`<div class="slist slist-flat">${week.map((s) => { const c = compliance(s); return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
          <span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small />
          <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).short}${s.programId && S.d.programs[s.programId] ? ' · ' + S.d.programs[s.programId].title : ''}</span></span>
          ${c && html`<${Pill} tone=${c.done === c.total ? 'ok' : c.done ? 'warn' : 'mute'}>${c.done}/${c.total}<//>`}</button>`; })}</div>`
          : html`<${Empty} icon="dumbbell" title="Tento týden žádná S&C jednotka">Naplánujte gym trénink nebo nasaďte program.<//>`}
      <//>
      <${Card} title="Pozornost" eyebrow="Před zatížením">
        <div class="attn">${attention.map(({ p, it }) => html`<button type="button" class="attn-r" onClick=${() => go('h-' + p.id)}>${it.map(([tone, txt]) => html`<${Pill} tone=${tone}>${txt}<//>`)}<b>${p.name}</b></button>`)}
          ${!attention.length && html`<p class="muted">Nikdo nehlásí omezení, bolest ani přetížení.</p>`}</div>
      <//>
    </div>
    <div class="grid2">
      <${Card} title="Nové osobní rekordy" eyebrow="Posledních 21 dní">
        ${prs.length ? html`<div class="list">${prs.map((r) => html`<div class="list-row"><${Icon} n="trophy" cls="tone-ok" /><span class="grow"><b>${playerName(r.pid)}</b> · ${r.ex}</span><span class="tnum"><b>${fmtNum(r.kg, 1)}</b> kg <span class="muted small">(z ${fmtNum(r.prev, 1)})</span></span></div>`)}</div>`
          : html`<p class="muted">Osobáky se objeví, jakmile hráči zapíšou váhy ve své aplikaci a překonají svůj test.</p>`}
      <//>
      <${Card} title="Rychlé akce">
        <div class="qa">
          <button type="button" class="qa-i" onClick=${() => newSession('gym', today())}><${Icon} n="dumbbell" /><b>Gym trénink</b><span>Bloky, série, % 1RM</span></button>
          <button type="button" class="qa-i" onClick=${() => go('kondice-programy')}><${Icon} n="layers" /><b>Vícetýdenní program</b><span>Nasadit do kalendáře</span></button>
          <button type="button" class="qa-i" onClick=${() => go('kondice-maxima')}><${Icon} n="bar" /><b>Zapsat testy</b><span>Hromadně pro tým</span></button>
          <button type="button" class="qa-i" onClick=${() => go('kondice-sablony')}><${Icon} n="users" /><b>Šablona pro hráče</b><span>Trénink k samostatnému cvičení</span></button>
        </div>
      <//>
    </div>
  </div>`;
}

function ScSessions() {
  const [when, setWhen] = useState('up');
  const list = scSessions().filter((s) => (when === 'up' ? !s.date || s.date >= today() : s.date && s.date < today()))
    .sort((a, b) => (when === 'up' ? 1 : -1) * ((a.date || '9') + (a.start || '')).localeCompare((b.date || '9') + (b.start || '')));
  return html`<div class="stack">
    <div class="row between wrap gap-s"><${Seg} value=${when} onChange=${setWhen} options=${[['up', 'Nadcházející'], ['past', 'Proběhlé']]} /><${NewSessionMenu} /></div>
    <div class="slist">${list.map((s) => { const c = compliance(s); const ex = (s.blocks || []).reduce((a, b) => a + (b.exercises || []).length, 0); return html`<button type="button" class="srow" onClick=${() => go('t-' + s.id)}>
      <span class="srow-d"><b>${s.date ? relDay(s.date) : 'Bez data'}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small />
      <span class="srow-t"><b>${sessionTitle(s)}</b><span class="muted">${catById(s.cat).short} · ${(s.playerIds || []).length ? (s.playerIds.length === 1 ? 'individuál · ' + playerName(s.playerIds[0]) : s.playerIds.length + ' hráčů') : 'celá kategorie'}${ex ? ' · ' + ex + ' cviků' : ''}</span></span>
      ${s.published && html`<${Icon} n="eye" size=${15} cls="muted" />`}${c && html`<${Pill} tone=${c.done === c.total ? 'ok' : c.done ? 'warn' : 'mute'}>${c.done}/${c.total}<//>`}</button>`; })}
      ${!list.length && html`<${Empty} icon="dumbbell" title=${when === 'up' ? 'Nic naplánovaného' : 'Zatím žádné proběhlé jednotky'} />`}</div>
  </div>`;
}

/* ---------- maxima ---------- */
function MaxBoard() {
  const ps = playersInScope();
  const lifts = [...new Set([...KEY_LIFTS, ...ps.flatMap((p) => ((S.d.tests[p.id] || {}).entries || []).filter((e) => e.mode === 'strength').map((e) => e.exercise))].filter(Boolean))]
    .filter((l) => ps.some((p) => best1RM(p.id, l)));
  if (!lifts.length) return html`<${Card} title="Silová maxima"><p class="muted">Zatím žádné silové testy. Zapište je v kartě hráče (Testy a maxima) nebo nechte hráče zapisovat váhy ve své aplikaci.</p><//>`;
  return html`<${Card} title="Silová maxima" eyebrow="Nejlepší 1RM (test nebo odhad z gymu) · × vlastní váha" pad=${false}>
    <div class="tbl-w tbl-w-flat"><table class="tbl"><thead><tr><th>Hráč</th><th>Váha</th>${lifts.map((l) => html`<th>${l}</th>`)}</tr></thead><tbody>
      ${ps.map((p) => { const bw = num(p.weight); return html`<tr><td><button type="button" class="link" onClick=${() => go('h-' + p.id)}>${p.name}</button></td><td class="tnum muted">${bw ? fmtNum(bw, 1) : '—'}</td>
        ${lifts.map((l) => { const rm = best1RM(p.id, l); const rel = rm && bw ? rm / bw : null; const band = relBand(rel); return html`<td class="tnum">${rm ? html`<b>${fmtNum(rm, 1)}</b>${rel ? html` <span class=${'pill pill-' + band.tone}>${fmtNum(rel, 2)}×</span>` : ''}` : html`<span class="muted">—</span>`}</td>`; })}</tr>`; })}
    </tbody></table></div>
  <//>`;
}

/* ---------- přehled kondičních karet ---------- */
function CardsOverview() {
  const ps = playersInScope();
  return html`<div class="stack">
    <p class="muted small"><${Icon} n="lock" size=${13} /> Interní karty pro trenéry. Kliknutím otevřete kartu hráče.</p>
    <div class="ccgrid">${ps.map((p) => {
      const c = S.d.cards[p.id] || {};
      const mv = c.movement || {};
      const filled = Object.values(mv).filter((m) => m && m.range).length;
      const bad = Object.entries(mv).filter(([, m]) => m && (m.range === 'Horší' || m.range === 'Špatná' || (m.sensations || []).includes('Bolest')));
      const lower = relStrength(p.id, 'lower'); const band = relBand(lower.rel);
      const gs = c.goalStatus || {};
      return html`<button type="button" class="ccx" onClick=${() => { pref.set('ptab', 'card'); go('h-' + p.id); }}>
        <div class="ccx-h"><${Avatar} name=${p.name} size=${34} tone=${AVAIL[availability(p.id)].tone} /><div class="grow"><b>${p.name}</b><span class="muted small">${p.position || ''}${p.weight ? ' · ' + fmtNum(p.weight, 1) + ' kg' : ''}</span></div></div>
        <div class="ccx-m"><span class="kl">Pohybové vyšetření</span><span class="meter meter-accent"><i style=${`width:${(filled / ALL_MOVE_KEYS.length) * 100}%`}></i></span><span class="tnum small">${filled}/${ALL_MOVE_KEYS.length}</span></div>
        ${bad.length > 0 && html`<div class="ccx-flags">${bad.slice(0, 4).map(([k, m]) => html`<span class=${cls('mv-s', (m.sensations || []).includes('Bolest') && 'mv-pain')}>${moveLabel(k)} · ${m.range || 'bolest'}</span>`)}${bad.length > 4 && html`<span class="muted small">+${bad.length - 4}</span>`}</div>`}
        <div class="ccx-g">${GOAL_STATUS_FIELDS.map((f) => html`<span class=${'gsd gsd-' + (GOAL_STATUS_VALUES.indexOf(gs[f.id]) + 1)} title=${`${f.label}: ${gs[f.id] || 'nezaznamenáno'}`}>${({ abs: 'Abs. síla', speed: 'Rychl. síla', reactive: 'Reakt.', joint: 'Klouby' })[f.id]}</span>`)}</div>
        <div class="ccx-f"><span>Rel. síla dolní</span><b class=${'tone-' + (band ? band.tone : 'mute')}>${lower.rel ? fmtNum(lower.rel, 2) + '×' : '—'}</b></div>
        ${c.note && html`<p class="ccx-n">${c.note.slice(0, 120)}${c.note.length > 120 ? '…' : ''}</p>`}
      </button>`;
    })}</div>
    ${!ps.length && html`<${Empty} icon="users" title="Žádní hráči v rozsahu" />`}
  </div>`;
}
function moveLabel(key) {
  const parts = key.split('_');
  const j = JOINTS.find((x) => x.id === parts[0]);
  const side = parts[1] === 'left' ? ' L' : parts[1] === 'right' ? ' P' : '';
  const mv = j && j.sided ? parts.slice(2).join('_') : parts.slice(1).join('_');
  return `${j ? j.label : parts[0]} ${(MOVE_LABEL[mv] || mv).toLowerCase()}${side}`;
}

/* ---------- vícetýdenní programy ---------- */
function ProgramsView() {
  const [open, setOpen] = useState(null);
  const list = Object.entries(S.d.programs).map(([id, p]) => ({ ...p, id })).filter((p) => inScope(p.cat)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const create = () => {
    const id = uid();
    put('programs', id, { title: '', cat: S.ui.cat !== 'all' ? S.ui.cat : (categories().find((c) => playersList(c.id).length) || categories()[0]).id, weeks: 4, start: weekStart(addDays(today(), 7)), goal: '', playerIds: [],
      days: [{ id: uid(), name: 'Den A · spodní polovina', weekday: 1, start: '16:00', blocks: GYM_TEMPLATE() }, { id: uid(), name: 'Den B · horní polovina', weekday: 3, start: '16:00', blocks: GYM_TEMPLATE() }],
      progression: [0, 2.5, 5, -10].map((d, i) => ({ week: i + 1, pct: d, note: i === 3 ? 'Odlehčení' : '' })), createdBy: S.me.id, createdAt: Date.now() });
    setOpen(id);
  };
  if (open && S.d.programs[open]) return html`<${ProgramEditor} id=${open} onBack=${() => setOpen(null)} />`;
  return html`<div class="stack">
    <div class="alert alert-info"><${Icon} n="layers" /><div>Program = šablona na několik týdnů (např. 4 týdny × 2 gymy). Nastavíte dny, cviky a týdenní progresi % 1RM a jedním klikem ho nasadíte do kalendáře. Každý hráč pak ve své aplikaci vidí svou vypočtenou váhu.</div></div>
    <div class="row end gap-s"><${PresetBtn} onCreated=${setOpen} /><${Btn} kind="primary" icon="plus" onClick=${create}>Nový program<//></div>
    <div class="progs">${list.map((p) => { const deployed = sessionsList().filter((s) => s.programId === p.id); return html`<button type="button" class="prog" onClick=${() => setOpen(p.id)}>
      <span class="eyebrow">${catById(p.cat).name} · ${p.weeks} týdnů × ${(p.days || []).length} dny</span><b>${p.title || 'Nový program'}</b>
      <span class="muted small">${p.goal || 'Doplňte cíl programu'}</span>
      <span class="prog-w">${Array.from({ length: p.weeks || 0 }, (_, i) => { const pr = (p.progression || [])[i] || {}; return html`<i class=${cls(num(pr.pct) < 0 && 'deload')} title=${`Týden ${i + 1}: ${num(pr.pct) > 0 ? '+' : ''}${pr.pct || 0} %`} style=${`height:${clamp(50 + (num(pr.pct) || 0) * 4, 15, 100)}%`}></i>`; })}</span>
      <span class="small">${deployed.length ? html`<${Pill} tone="ok">V kalendáři · ${deployed.length} jednotek<//>` : html`<${Pill}>Zatím nenasazeno<//>`}</span>
    </button>`; })}</div>
    ${!list.length && html`<${Empty} icon="layers" title="Zatím žádný program">Vytvořte první mezocyklus pro dorost.<//>`}
  </div>`;
}
function ProgramEditor({ id, onBack }) {
  const p = S.d.programs[id];
  const [day, setDay] = useState(p.days && p.days[0] ? p.days[0].id : null);
  const [confirm, setConfirm] = useState(false);
  const P = (k) => (v) => patch('programs', id, { [k]: v });
  const days = p.days || [];
  const d = days.find((x) => x.id === day) || days[0];
  const setDays = (n) => P('days')(n);
  const updDay = (did, f) => setDays(days.map((x) => (x.id === did ? { ...x, ...f } : x)));
  const prog = Array.from({ length: p.weeks || 1 }, (_, i) => (p.progression || [])[i] || { week: i + 1, pct: 0, note: '' });
  const players = (p.playerIds || []).length ? p.playerIds.map((pid) => ({ ...(S.d.players[pid] || {}), id: pid })) : playersList(p.cat);
  const deployed = sessionsList().filter((s) => s.programId === id);
  const plan = () => {
    const out = [];
    for (let w = 0; w < (p.weeks || 1); w++) for (const dd of days) {
      const date = addDays(p.start || weekStart(today()), w * 7 + ((num(dd.weekday) ?? 1) - 1 + 7) % 7);
      out.push({ w, dd, date });
    }
    return out;
  };
  const deploy = () => {
    let n = 0;
    for (const { w, dd, date } of plan()) {
      const delta = num(prog[w] && prog[w].pct) || 0;
      const blocks = clone(dd.blocks || []).map((b) => ({ ...b, id: uid(), exercises: (b.exercises || []).map((e) => ({ ...e, id: uid(), sets: (e.sets || []).map((x) => ({ ...x, id: uid(), pct: num(x.pct) ? String(round(num(x.pct) + delta, 1)) : x.pct })) })) }));
      quiet(() => put('sessions', uid(), { type: 'gym', cat: p.cat, date, start: dd.start || '', duration: 60, title: `${p.title || 'Program'} · T${w + 1} · ${dd.name}`, focus: [p.goal, prog[w] && prog[w].note].filter(Boolean).join(' · '), status: 'planned', published: true, playerIds: p.playerIds || [], blocks, gymId: p.gymId || null, location: p.gymId && S.d.gyms[p.gymId] ? S.d.gyms[p.gymId].name : '', programId: id, programWeek: w + 1, createdBy: S.me.id, createdAt: Date.now() }));
      n++;
    }
    setConfirm(false);
    logEvent({ topic: 'sc', cat: p.cat, title: `Program nasazen do kalendáře · ${p.title || 'Program'}`, text: `${n} jednotek od ${fmtShort(p.start)}`, link: 'kondice-programy' });
    toast(`Nasazeno ${n} jednotek do kalendáře a zveřejněno hráčům`);
  };
  const undeploy = () => { const fut = deployed.filter((s) => s.status !== 'done' && (!s.date || s.date >= today())); quiet(() => fut.forEach((s) => del('sessions', s.id))); logEvent({ topic: 'sc', cat: p.cat, title: `Program odebrán z kalendáře · ${p.title || 'Program'}`, text: `${fut.length} budoucích jednotek` }); toast(`Odebráno ${fut.length} budoucích jednotek`); };
  const preview = players.slice(0, 12);
  return html`<div class="stack">
    <div class="crumbs"><button type="button" class="link" onClick=${onBack}><${Icon} n="chevL" size=${14} /> Programy</button></div>
    <${Card}>
      <${TF} cls="sess-title" value=${p.title} placeholder="Název programu (např. Síla · prosinec)" onCommit=${P('title')} />
      <div class="form-grid">
        <${Field} label="Kategorie"><${CatSelect} value=${p.cat} onChange=${P('cat')} /><//>
        <${Field} label="Počet týdnů"><${TF} value=${p.weeks} inputMode="numeric" onCommit=${(v) => P('weeks')(clamp(num(v) || 1, 1, 16))} /><//>
        <${Field} label="Začátek (pondělí)"><input type="date" class="inp" value=${p.start} onChange=${(e) => P('start')(weekStart(e.target.value))} /><//>
        <${Field} label="Gym"><${GymSelect} value=${p.gymId} onChange=${(v) => P('gymId')(v || null)} /><//>
      </div>
      <${Field} label="Cíl programu" wide><${TF} value=${p.goal} placeholder="Např. Rozvoj absolutní síly spodní poloviny, technika kyčelního vzoru" onCommit=${P('goal')} /><//>
      <${Field} label="Pro koho" wide><${PlayerPicker} cat=${p.cat} value=${p.playerIds || []} onChange=${P('playerIds')} /><//>
    <//>
    <${Card} title="Týdenní progrese" eyebrow="Změna % 1RM oproti šabloně">
      <div class="progrow">${prog.map((x, i) => html`<div class="progcell"><span class="kl">Týden ${i + 1}</span>
        <input class="inp" inputMode="decimal" value=${x.pct} aria-label=${`Týden ${i + 1} změna %`} onChange=${(e) => { const n = clone(prog); n[i] = { ...n[i], pct: num(e.target.value) || 0 }; P('progression')(n); }} />
        <input class="inp" value=${x.note || ''} placeholder="Poznámka" aria-label=${`Týden ${i + 1} poznámka`} onChange=${(e) => { const n = clone(prog); n[i] = { ...n[i], note: e.target.value }; P('progression')(n); }} /></div>`)}</div>
      <p class="muted small">Např. 0 / +2,5 / +5 / −10 (odlehčení). U sérií s % 1RM se hodnota přičte; série s pevnými kg zůstávají.</p>
    <//>
    <div class="chips">${days.map((x) => html`<button type="button" class=${cls('chip chip-lg', d && d.id === x.id && 'on')} onClick=${() => setDay(x.id)}>${DAYS[((num(x.weekday) ?? 1) + 6) % 7]} · ${x.name || 'Den'}</button>`)}
      <button type="button" class="chip chip-lg" onClick=${() => { const nd = { id: uid(), name: 'Nový den', weekday: 5, start: '16:00', blocks: GYM_TEMPLATE() }; setDays([...days, nd]); setDay(nd.id); }}>+ Den</button></div>
    ${d && html`<${Card}>
      <div class="form-grid">
        <${Field} label="Název dne"><${TF} value=${d.name} onCommit=${(v) => updDay(d.id, { name: v })} /><//>
        <${Field} label="Den v týdnu"><${Sel} value=${String(num(d.weekday) ?? 1)} onChange=${(v) => updDay(d.id, { weekday: Number(v) })} options=${[1, 2, 3, 4, 5, 6, 0].map((n) => [String(n), DAYS_LONG[(n + 6) % 7]])} /><//>
        <${Field} label="Začátek"><input type="time" class="inp" value=${d.start || ''} onChange=${(e) => updDay(d.id, { start: e.target.value })} /><//>
      </div>
      <${BlocksEditor} blocks=${d.blocks || []} gym=${p.gymId && S.d.gyms[p.gymId]} players=${preview} onChange=${(b) => updDay(d.id, { blocks: b })} />
      <div class="row end"><${ConfirmBtn} small confirm="Smazat den?" onConfirm=${() => { setDays(days.filter((x) => x.id !== d.id)); setDay(null); }}>Smazat den<//></div>
    <//>`}
    <div class="deploy">
      <div><b>Nasazení do kalendáře</b><div class="muted small">${plan().length} jednotek · ${fmtDate(p.start)} – ${fmtDate(addDays(p.start, (p.weeks || 1) * 7 - 1))} · zveřejní se hráčům</div>
        ${deployed.length > 0 && html`<div class="small">Už nasazeno: ${deployed.length} jednotek</div>`}</div>
      <div class="row gap-s wrap">
        ${deployed.length > 0 && html`<${ConfirmBtn} confirm="Odebrat budoucí jednotky?" icon="x" onConfirm=${undeploy}>Odebrat z kalendáře<//>`}
        ${confirm ? html`<${Btn} kind="primary" icon="check" onClick=${deploy}>Potvrdit nasazení ${plan().length} jednotek<//>` : html`<${Btn} kind="primary" icon="cal" disabled=${!days.length} onClick=${() => setConfirm(true)}>Nasadit do kalendáře<//>`}
      </div>
    </div>
    <${DeployedList} id=${id} />
    <div class="row end"><${ConfirmBtn} confirm="Smazat program?" onConfirm=${() => { del('programs', id); onBack(); }}>Smazat program<//></div>
  </div>`;
}
