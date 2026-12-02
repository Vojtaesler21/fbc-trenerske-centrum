"use strict";
/* ============================================================
   12 · NASTAVENÍ — tým a role, klub, oznámení, import/export
   ============================================================ */
const SETTAB_ALIAS = { team: 'lide', players: 'lide', notify: 'me', karty: 'me', satna: 'me' };
function SettingsView() {
  const [tab, setTab] = useState(() => { let t = pref.get('settab', ''); pref.set('settab', ''); t = SETTAB_ALIAS[t] || t; if (!canManage() && (t === 'lide' || t === 'club')) t = ''; return t || (canManage() ? 'lide' : 'me'); });
  return html`<div class="page">
    <${PageHead} eyebrow="Klub pod kontrolou" title="Tým a nastavení" />
    <${Tabs} value=${tab} onChange=${setTab} tabs=${[canManage() && ['lide', 'Lidé a přístupy', accessPendingCount() || null], canManage() && ['club', 'Klub'], ['me', 'Můj účet'], ['data', 'Data a zálohy']]} />
    ${tab === 'lide' && canManage() && html`<${PeopleAdmin} />`}
    ${tab === 'club' && canManage() && html`<${ClubSettings} />`}
    ${tab === 'me' && html`<div class="stack"><${MyProfile} />${window.fbcSetPassword && html`<${PasswordCard} />`}<${NotifySettings} />
      <details class="card fold"><summary>Moje soukromé karty trenérů</summary><div class="embed"><${CoachCardsView} /></div></details></div>`}
    ${tab === 'data' && html`<${DataTools} />`}
  </div>`;
}
function PeopleAdmin() {
  return html`<div class="stack">
    ${window.fbcAccess && html`<${AccessRequests} />`}
    <${PlayerAccounts} />
    <${Card} title="Trenéři" eyebrow=${plural(Object.values(S.d.staff).filter((st) => st.role !== 'pending').length, 'člen', 'členové', 'členů') + ' realizačního týmu'}><${StaffAdmin} /><//>
    <${Announcements} />
    <details class="card fold"><summary>Role a oprávnění</summary><${RolesEditor} /></details>
    <details class="card fold"><summary>Jak pozvat hráče a trenéry · co hráč v aplikaci uvidí</summary><${InviteHelp} /></details>
  </div>`;
}
function InviteHelp() {
  const pubCount = Object.keys(S.d.pub).filter((k) => !k.startsWith('_') && !k.startsWith('tac_') && !k.startsWith('tpl_')).length;
  return html`<div class="stack-s">
    <ol class="steps-ol small">
      <li>Pošlete jim adresu aplikace. Přihlásí se svým e-mailem (odkaz bez hesla). Hráčům stačí přihlášení, trenérům navíc vlastník přidá e-mail mezi trenéry (Supabase → tabulka <b>app_members</b>, role <b>editor</b>).</li>
      <li>Pošlete jim odkaz. Hráč zvolí <b>Hráč</b> a vyplní svůj vlastní profil, trenér zvolí <b>Trenér</b>. Oba dostanou šestimístný kód.</li>
      <li>Kód zadáte nahoře v <b>Nové žádosti</b>: hráče zařadíte do skupiny (z profilu se založí karta), trenérovi dáte roli a kategorie.</li>
    </ol>
    <ul class="bul small">
      <li><b>Hráč vidí:</b> dnešní tréninky a wellness, týdenní plán (${pubCount} zveřejněných tréninků), tréninky k samostatnému cvičení (šablony), chat s trenéry a svůj profil s maximy a vývojem.</li>
      <li><b>Hráč nevidí:</b> ostatní hráče, monitoring týmu, fyzio, kondiční karty ani poznámky trenérů.</li>
    </ul>
  </div>`;
}
function Announcements() {
  const info = S.d.pub._info || {};
  const [t, setT] = useState({ title: '', text: '', cat: '' });
  const anns = info.announcements || [];
  const saveInfo = (f) => (S.d.pub._info ? patch('pub', '_info', f) : put('pub', '_info', { announcements: [], ...f }));
  return html`<${Card} title="Oznámení pro hráče" eyebrow="Zobrazí se hráčům nahoře v plánu">
    ${anns.length > 0 && html`<div class="list">${anns.map((a) => html`<div class="list-row"><span class="grow"><b>${a.title}</b>${a.cat ? html`<span class="muted small"> · ${catById(a.cat).short}</span>` : ''}<div class="muted small">${a.text}</div></span><${Btn} small icon="x" title="Smazat oznámení" onClick=${() => saveInfo({ announcements: anns.filter((x) => x.id !== a.id) })} /></div>`)}</div>`}
    <div class="form-grid"><${Field} label="Nadpis"><input class="inp" value=${t.title} placeholder="Např. Trénink v pátek odpadá" onInput=${(e) => setT({ ...t, title: e.target.value })} /><//><${Field} label="Pro koho"><${CatSelect} allowClub value=${t.cat} onChange=${(v) => setT({ ...t, cat: v })} /><//></div>
    <${Field} label="Text" wide><textarea class="inp" rows="2" value=${t.text} onInput=${(e) => setT({ ...t, text: e.target.value })}></textarea><//>
    <div class="row end"><${Btn} kind="primary" disabled=${!t.title.trim()} onClick=${() => { saveInfo({ announcements: [{ ...t, id: uid(), at: Date.now() }, ...anns].slice(0, 10) }); setT({ title: '', text: '', cat: '' }); toast('Oznámení zveřejněno'); }}>Zveřejnit<//></div>
  <//>`;
}
function StaffAdmin() {
  const staff = Object.entries(S.d.staff).map(([id, s]) => ({ ...s, id }));
  useEffect(() => resolveProfiles(staff.map((s) => s.id)), [staff.length]);
  return html`<div class="stack">
    <div class="staff">${staff.filter((s) => s.role !== 'pending').sort((a, b) => czSort(staffName(a.id), staffName(b.id))).map((s) => html`<div class="staff-r">
      <${Avatar} name=${staffName(s.id)} size=${40} />
      <div class="grow"><b>${staffName(s.id)}</b>${s.id === S.me.id && html`<span class="muted small"> · ty</span>`}${s.role === 'pending' && s.code && html` <span class="pill pill-warn">kód <span class="req-code">${s.code}</span></span>`}<div class="muted small">${S.profiles[s.id] && S.profiles[s.id].name && S.profiles[s.id].name !== s.displayName ? 'Účet: ' + S.profiles[s.id].name + ' · ' : ''}od ${fmtTs(s.joinedAt)}</div></div>
      <${RoleChecks} value=${staffRoles(s)} onChange=${(arr) => patch('staff', s.id, rolesPatch(arr))} />
      <div class="chips">${categories().map((c) => html`<button type="button" class=${cls('chip chip-s', (s.categories || []).includes(c.id) && 'on')} onClick=${() => patch('staff', s.id, { categories: (s.categories || []).includes(c.id) ? s.categories.filter((x) => x !== c.id) : [...(s.categories || []), c.id] })}>${c.short}</button>`)}</div>
      <label class="switch" title="Může spravovat trenéry a nastavení"><input type="checkbox" checked=${!!s.admin} onChange=${(e) => patch('staff', s.id, { admin: e.target.checked })} /><span class="switch-t"></span><span class="small">Správce</span></label>
      ${s.id !== S.me.id && html`<${ConfirmBtn} small confirm="Odebrat?" onConfirm=${() => del('staff', s.id)}>${''}<//>`}
    </div>`)}</div>
    <p class="muted small">Nový trenér se objeví nahoře v Nových žádostech s kódem. Role určuje, co vidí (zdraví, správa). Odebráním ze seznamu se nezruší přístup k datům — ten odeberete smazáním e-mailu z tabulky app_members v Supabase.</p>
  </div>`;
}
function MyProfile() {
  const st = myStaff() || {};
  return html`<${Card} title="Můj profil v klubu">
    <div class="form-grid">
      <${Field} label="Jméno v klubu" hint="Tak vás uvidí ostatní trenéři"><${TF} value=${st.displayName || S.me.name} onCommit=${(v) => (st.role ? patch('staff', S.me.id, { displayName: v }) : put('staff', S.me.id, { role: S.me.isOwner ? 'head' : 'pending', displayName: v, joinedAt: Date.now(), categories: [] }))} /><//>
      <${Field} label="Role"><span class="inp inp-ro">${myRoles().map((k) => roleDef(k).label).join(' · ')}</span><//>
      <${Field} label="Kategorie"><span class="inp inp-ro">${myCats().map((c) => catById(c).short).join(', ')}</span><//>
    </div>
    <p class="muted small">Režim: ${S.mode === 'local' ? 'ukázka v tomto prohlížeči (data se nesdílí)' : 'sdílená data klubu'}.</p>
  <//>`;
}
function ClubSettings() {
  const c = cfg();
  const save = (f) => (S.d.cfg.club ? patch('cfg', 'club', f) : put('cfg', 'club', { name: 'FBC Strakonice', categories: DEFAULT_CATEGORIES, tests: DEFAULT_TESTS, ...f }));
  const cats = categories();
  const tests = testDefs();
  return html`<div class="stack">
    <${Card} title="Klub">
      <div class="form-grid">
        <${Field} label="Název"><${TF} value=${c.name || 'FBC Strakonice'} onCommit=${(v) => save({ name: v })} /><//>
        <${Field} label="Sezóna"><${TF} value=${c.season || '2026/27'} onCommit=${(v) => save({ season: v })} /><//>
      </div>
    <//>
    <${Card} title="Kategorie">
      <div class="list">${cats.map((k, i) => html`<div class="list-row">
        <input class="inp inp-xs" value=${k.short} aria-label="Zkratka" onChange=${(e) => save({ categories: cats.map((x, j) => (j === i ? { ...x, short: e.target.value } : x)) })} />
        <input class="inp grow" value=${k.name} aria-label="Název kategorie" onChange=${(e) => save({ categories: cats.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
        <input class="inp grow" value=${k.motto || ''} placeholder="Motto" aria-label="Motto" onChange=${(e) => save({ categories: cats.map((x, j) => (j === i ? { ...x, motto: e.target.value } : x)) })} />
      </div>`)}</div>
      <${Btn} small icon="plus" onClick=${() => save({ categories: [...cats, { id: 'k' + uid().slice(0, 5), name: 'Nová kategorie', short: 'NK', motto: '' }] })}>Kategorie<//>
    <//>
    <${Card} title="Testová baterie" eyebrow="Terénní testy v kartách hráčů">
      <div class="list">${tests.map((t, i) => html`<div class="list-row">
        <input class="inp grow" value=${t.name} aria-label="Název testu" onChange=${(e) => save({ tests: tests.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
        <input class="inp inp-xs" value=${t.unit} aria-label="Jednotka" onChange=${(e) => save({ tests: tests.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)) })} />
        <${Sel} value=${t.better} onChange=${(v) => save({ tests: tests.map((x, j) => (j === i ? { ...x, better: v } : x)) })} options=${[['higher', 'Víc je lépe'], ['lower', 'Míň je lépe'], ['none', 'Bez hodnocení']]} ariaLabel="Hodnocení" />
        <${Btn} small icon="x" title="Odebrat test" onClick=${() => save({ tests: tests.filter((_, j) => j !== i) })} />
      </div>`)}</div>
      <${Btn} small icon="plus" onClick=${() => save({ tests: [...tests, { id: 't' + uid().slice(0, 6), name: 'Nový test', unit: '', better: 'higher', group: 'Vlastní' }] })}>Test<//>
    <//>
  </div>`;
}

/* ---------- import / export ---------- */
function DataTools() {
  const [text, setText] = useState('');
  const [plan, setPlan] = useState(null);
  const [prog, setProg] = useState(null);
  const analyze = (raw) => {
    try { const j = JSON.parse(raw); const p = buildImport(j); setPlan(p); if (!p.entries.length && !p.mine.length) toast('V souboru jsem nenašel žádná data k převodu.', 'warn'); }
    catch (e) { setPlan(null); toast('Text není platný JSON. Zkopírujte celý obsah.', 'bad'); }
  };
  const run = async () => {
    setProg([0, plan.entries.length]);
    plan.mine.forEach(([id, d]) => putMine(id, d));
    await bulkPut(plan.entries, (i, n) => setProg([i, n]));
    toast(`Hotovo · převedeno ${plan.entries.length} záznamů`); setPlan(null); setText(''); setProg(null);
  };
  const backup = () => offerDownload(`fbc-zaloha-${today()}.json`, JSON.stringify({ kind: 'fbc-backup', version: 1, at: new Date().toISOString(), d: Object.fromEntries(COLS.filter((c) => c !== 'pub').map((c) => [c, S.d[c]])) }));
  const readFile = (f) => { const r = new FileReader(); r.onload = () => { setText(String(r.result)); analyze(String(r.result)); }; r.readAsText(f); };
  return html`<div class="stack">
    <${StorageCard} />
    <${Card} title="Záloha" eyebrow="Celá databáze klubu do jednoho souboru">
      <p class="muted small">Stáhne tréninky, hráče, testy, karty, fyzio, cvičení i nastavení. Soukromé karty trenérů se nezálohují.</p>
      <${Btn} icon="download" onClick=${backup}>Stáhnout zálohu (JSON)<//>
    <//>
    ${canManage() && html`<${Card} title="Import" eyebrow="Ze staré aplikace, ze zálohy nebo exportovaného cvičení">
      <details class="howto"><summary>Jak přenést data ze staré aplikace (ChatGPT)</summary>
        <ol class="steps-ol small"><li>Ve staré aplikaci buďte přihlášený jako šéftrenér.</li><li>Do adresního řádku za adresu aplikace připište <code>/api/state</code> a potvrďte.</li><li>Označte celý text (Cmd+A), zkopírujte (Cmd+C) a vložte ho sem.</li></ol>
        <p class="small muted">Převedou se hráči, tréninky, cvičení s diagramy, gym plány, kondiční karty (pohybové vyšetření, testy, Point B), období, sestavy a zátěž. Trenérské účty se nepřevádí — trenéři se přihlásí e-mailem.</p></details>
      <textarea class="inp mono" rows="6" placeholder="Sem vložte JSON…" value=${text} onInput=${(e) => setText(e.target.value)} aria-label="Data k importu"></textarea>
      <div class="row gap-s wrap"><${Btn} onClick=${() => analyze(text)} disabled=${!text.trim()}>Zkontrolovat<//><label class="btn btn-ghost"><${Icon} n="upload" size=${17} /><span>Nahrát soubor</span><input type="file" accept=".json,application/json" hidden onChange=${(e) => e.target.files[0] && readFile(e.target.files[0])} /></label></div>
      ${plan && html`<div class="import-plan">
        <b>Připraveno k převodu</b>
        <div class="chips">${Object.entries(plan.counts).map(([k, v]) => html`<span class="chip on">${k}: ${v}</span>`)}</div>
        ${plan.warnings.length > 0 && html`<ul class="small muted">${plan.warnings.map((w) => html`<li>${w}</li>`)}</ul>`}
        <p class="small muted">Záznamy se stejným ID se přepíší. Ostatní data zůstanou.</p>
        ${prog ? html`<div class="k-prog"><span>${prog[0]} / ${prog[1]}</span><span class="meter meter-accent"><i style=${`width:${(prog[0] / Math.max(1, prog[1])) * 100}%`}></i></span></div>` : html`<${Btn} kind="primary" icon="upload" onClick=${run}>Importovat ${plan.entries.length} záznamů<//>`}
      </div>`}
    <//>`}
  </div>`;
}

const rb = (b) => {
  if (!b || !Array.isArray(b.steps)) return null;
  const r = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
  return { version: 1, goalsInEquipment: b.goalsInEquipment !== false, steps: b.steps.map((s) => ({ id: s.id || uid(), name: s.name || '', players: (s.players || []).map((p) => ({ id: p.id, team: p.team, number: p.number || '', name: p.name || '', goalkeeper: !!p.goalkeeper, x: r(p.x), y: r(p.y) })), equipment: (s.equipment || []).map((e) => ({ id: e.id, type: e.type, x: r(e.x), y: r(e.y), rotation: e.rotation || 0, scale: e.scale || 1, color: e.color || null })), drawings: (s.drawings || []).map((d) => ({ id: d.id, type: d.type, color: d.color || null, text: d.text || undefined, points: (d.points || []).map((p) => ({ x: r(p.x), y: r(p.y) })) })) })) };
};
function buildImport(j) {
  const entries = [], mine = [], warnings = [], counts = {};
  const cnt = (k) => (counts[k] = (counts[k] || 0) + 1);
  // vlastní záloha
  if (j && j.kind === 'fbc-backup' && j.d) {
    for (const [col, docs] of Object.entries(j.d)) { if (!COLS.includes(col)) continue; for (const [id, d] of Object.entries(docs || {})) { entries.push([col, id, d]); cnt(col); } }
    return { entries, mine, warnings, counts };
  }
  if (j && j.kind === 'fbc-drill' && j.drill) { entries.push(['drills', uid(), j.drill]); cnt('cvičení'); return { entries, mine, warnings, counts }; }
  if (j && j.kind === 'fbc-session' && j.session) { entries.push(['sessions', uid(), { ...j.session, published: false }]); cnt('tréninky'); return { entries, mine, warnings, counts }; }
  // stará aplikace: { records: [{ id, kind, categoryId, data }] }
  const recs = (j && j.records) || (Array.isArray(j) ? j : null);
  if (!recs) return { entries, mine, warnings: ['Neznámý formát souboru.'], counts };
  const players = recs.filter((r) => r.kind === 'player');
  const byName = Object.fromEntries(players.map((r) => [(r.data.name || '').trim().toLowerCase(), r.id]));
  const drillIds = new Set(recs.filter((r) => r.kind === 'exercise').map((r) => r.id));
  const typeMap = { florbal: 'florbal', pohybovka: 'pohyb', pohyb: 'pohyb', kondice: 'kondice', gym: 'gym' };
  for (const r of recs) {
    const d = r.data || {}; const cat = r.categoryId || null;
    switch (r.kind) {
      case 'player': entries.push(['players', r.id, { name: (d.name || '').trim(), cat, number: d.number || '', position: d.position || '', year: d.year || '', active: d.active !== false, avail: { status: 'ok' } }]); cnt('hráči'); break;
      case 'exercise': entries.push(['drills', r.id, { title: d.title || '', folder: d.folder || 'Vlastní cvičení', focus: d.focus || '', description: d.description || '', duration: num(d.duration), mode: d.mode || 'game', board: rb(d.board), scope: cat || 'club', sourceName: d.sourceName || '', sourceUrl: d.sourceUrl || '', level2: d.level2 || null }]); cnt('cvičení'); break;
      case 'session': {
        const items = (d.items || []).map((it) => {
          const linked = it.exerciseId && drillIds.has(it.exerciseId);
          return { id: it.id || uid(), title: it.title || '', mode: it.mode || 'game', minutes: num(it.minutes), actualMinutes: num(it.actualMinutes), focus: it.focus || '', description: it.description || '', drillId: linked ? it.exerciseId : null, board: linked ? null : rb(it.board) };
        });
        // pokud se diagram v tréninku liší od zásobníku, ponech kopii
        (d.items || []).forEach((it, k) => { if (it.exerciseId && drillIds.has(it.exerciseId) && it.board) { const src = recs.find((x) => x.id === it.exerciseId); if (src && JSON.stringify(rb(src.data.board)) !== JSON.stringify(rb(it.board))) items[k].board = rb(it.board); } });
        let s = { type: typeMap[d.type] || 'florbal', cat, date: d.date || '', start: d.start || '', duration: num(d.duration), location: (d.location || '').trim(), title: d.title || '', focus: d.focus || '', notes: d.notes || '', items, status: d.completed ? 'done' : 'planned', published: !!d.published, playerIds: [] };
        if (JSON.stringify(s).length > 230000) { s.items.forEach((i) => { if (i.drillId) i.board = null; }); warnings.push(`Trénink „${s.title}“ byl velký — diagramy převzaté ze zásobníku se načtou ze zásobníku.`); }
        entries.push(['sessions', r.id, s]); cnt('tréninky'); break;
      }
      case 'gym_session': entries.push(['sessions', r.id, { type: 'gym', cat, date: d.date || '', start: d.start || '', duration: 60, title: d.title || '', focus: d.focus || '', notes: d.coachNotes || '', status: 'planned', published: !!d.published, playerIds: d.playerIds || [], blocks: (d.blocks || []).map((b) => ({ id: b.id || uid(), title: b.title || '', notes: b.notes || '', exercises: (b.exercises || []).map((e) => ({ id: e.id || uid(), name: e.name || '', notes: e.notes || '', videoUrl: e.videoUrl || '', tempo: e.tempo || '', restSeconds: e.restSeconds ?? null, targetRpe: e.targetRpe ?? null, sets: (e.sets || []).map((x) => ({ id: x.id || uid(), reps: x.reps || '', weightKg: x.weightKg || '', pct: '', seconds: x.seconds || '', distanceM: x.distanceM || '' })) })) })) }]); cnt('gym tréninky'); break;
      case 'gym_profile': {
        const pid = d.playerId || byName[(d.athleteName || '').trim().toLowerCase()];
        if (!pid) { warnings.push(`Kondiční karta „${d.athleteName || d.title}“ nemá propojeného hráče — přeskočeno.`); break; }
        const cells = d.cells || {};
        const pointB = {}; POINT_B.forEach((g) => g.qs.forEach(([ref]) => { if (cells[ref] != null && cells[ref] !== '') pointB[ref] = String(cells[ref]); }));
        entries.push(['cards', pid, { pid, movement: d.movement || {}, note: d.note || '', pointB, goalStatus: d.goalStatus || {}, legacyCells: cells, legacyNotes: d.cellNotes || [] }]); cnt('kondiční karty');
        if ((d.tests || []).length) {
          entries.push(['tests', pid, { pid, entries: d.tests.map((t) => ({ id: t.id || uid(), date: t.date || '', mode: t.speedMps != null || t.mode === 'dynamic' || t.mode === 'de' ? 'de' : 'strength', body: t.body || 'lower', exercise: t.exercise || '', loadKg: num(t.loadKg), reps: num(t.reps) || 1, oneRmKg: num(t.oneRmKg), speedMps: num(t.speedMps), bodyWeightKg: num(t.bodyWeightKg), note: t.note || '' })) }]); cnt('testy');
        }
        break;
      }
      case 'period': entries.push(['periods', r.id, { cat, title: (d.title || '').trim(), start: d.start || '', end: d.end || '', principles: d.principles || '', successCriteria: d.successCriteria || '', evaluations: (d.evaluations || []).map((e) => ({ id: e.id || uid(), date: e.date || '', score: num(e.score || e.level) || 1, note: e.note || '' })) }]); cnt('období'); break;
      case 'lineup': entries.push(['lineups', r.id, { cat, date: d.date || '', opponent: d.opponent || '', title: d.title || 'Hrací den', lines: (d.lines || []).map((l) => ({ id: l.id || uid(), name: l.name || '', slots: l.slots || {} })), goalie: d.goalie || '', reserveGoalie: d.reserveGoalie || '', pp: d.pp || [], pk: d.pk || [], notes: d.notes || '', attackPrinciple: d.attackPrinciple || '', defensePrinciple: d.defensePrinciple || '' }]); cnt('sestavy'); break;
      case 'load': if (d.playerId) { entries.push(['loads', r.id, { pid: d.playerId, date: d.date || '', min: num(d.minutes), rpe: num(d.rpe), note: d.note || '', kind: 'jine', sessionId: d.sessionId || '' }]); cnt('zátěž'); } break;
      case 'coach': mine.push(['cc_' + r.id, { name: d.name || '', license: (d.license || '').trim(), categoryIds: d.categoryIds || [], notes: d.notes || '', goals: d.goals || [], feedback: d.feedback || [], meetings: d.meetings || [] }]); cnt('karty trenérů (soukromé)'); break;
      case 'conditioning':
        if (d.entryType === 'session') entries.push(['sessions', r.id, { type: 'gym', cat: cat || 'dor', date: d.date || '', start: '', duration: num(d.duration) || 60, title: d.title || 'Gym', focus: d.focus || '', notes: [d.description, d.notes, d.folder && 'Složka: ' + d.folder].filter(Boolean).join('\n'), status: d.completed ? 'done' : 'planned', published: false, blocks: GYM_TEMPLATE() }]);
        else entries.push(['materials', r.id, { title: d.title || 'Materiál', folder: 'Kondice', url: d.url || '', notes: [d.description, d.notes].filter(Boolean).join('\n'), cat: cat || '', createdAt: Date.now() }]);
        cnt('kondiční záznamy'); break;
      default: warnings.push(`Neznámý typ záznamu „${r.kind}“ — přeskočeno.`);
    }
  }
  if (j.members && j.members.length) warnings.push(`${j.members.length} trenérských účtů se nepřevádí. Trenéři se přihlásí e-mailem, pak jim přidělte role.`);
  return { entries, mine, warnings, counts };
}
