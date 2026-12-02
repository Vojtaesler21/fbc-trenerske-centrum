"use strict";
/* ============================================================
   20 · RŮST A BIOLOGICKÉ DOSPÍVÁNÍ (PHV)
   Mirwald 2002 (s výškou vsedě) · Moore 2015 (jen výška a věk)
   ============================================================ */
const sexOf = (p) => (p && p.sex) || (p && (p.cat === 'mzky' || /žákyn|žen|junior(k|ky)|dívk/i.test(catById(p.cat).name)) ? 'F' : 'M');
const ageAt = (birth, date) => { if (!birth || !date) return null; return (fromISO(date) - fromISO(birth)) / (365.25 * 864e5); };
function growthEntries(pid) { return ((S.d.tests[pid] && S.d.tests[pid].entries) || []).filter((e) => e.mode === 'growth' && num(e.heightCm)).sort(byKey('date')); }
function maturityOffset({ sex, age, h, sh, w }) {
  if (age == null || !h) return null;
  if (sh && w && sh < h) {
    const ll = h - sh;
    if (sex === 'F') return { mo: -9.376 + 0.0001882 * ll * sh + 0.0022 * age * ll + 0.005841 * age * sh - 0.002658 * age * w + 0.07693 * (w / h) * 100, method: 'Mirwald 2002' };
    return { mo: -9.236 + 0.0002708 * ll * sh - 0.001663 * age * ll + 0.007216 * age * sh + 0.02292 * (w / h) * 100, method: 'Mirwald 2002' };
  }
  if (sex === 'F') return { mo: -7.709133 + 0.0042232 * age * h, method: 'Moore 2015' };
  return { mo: -7.999994 + 0.0036124 * age * h, method: 'Moore 2015' };
}
function growthVelocity(pid) {
  const es = growthEntries(pid); if (es.length < 2) return null;
  const last = es[es.length - 1];
  const cands = es.filter((e) => diffDays(last.date, e.date) >= 90);
  if (!cands.length) return null;
  const ref = cands.reduce((best, e) => (Math.abs(diffDays(last.date, e.date) - 365) < Math.abs(diffDays(last.date, best.date) - 365) ? e : best), cands[0]);
  const yrs = diffDays(last.date, ref.date) / 365.25;
  return { cmYr: (num(last.heightCm) - num(ref.heightCm)) / yrs, from: ref.date, to: last.date };
}
const MAT_STATUS = { pre: ['info', 'Před PHV'], circa: ['warn', 'Kolem PHV'], post: ['ok', 'Po PHV'] };
function maturity(pid) {
  const p = S.d.players[pid]; if (!p) return null;
  const es = growthEntries(pid); const last = es[es.length - 1];
  const h = last ? num(last.heightCm) : num(p.height);
  const date = last ? last.date : today();
  const age = ageAt(p.birth, date);
  const gv = growthVelocity(pid);
  const r = maturityOffset({ sex: sexOf(p), age, h, sh: last ? num(last.sitCm) : null, w: (last && num(last.weightKg)) || playerBW(pid) });
  const status = r ? (r.mo < -1 ? 'pre' : r.mo <= 1 ? 'circa' : 'post') : null;
  const fast = gv && gv.cmYr >= 7;
  return { age, ageNow: ageAt(p.birth, today()), h, date, gv, mo: r && r.mo, method: r && r.method, aphv: r && age != null ? age - r.mo : null, status, fast, outOfRange: age != null && (age < 8 || age > 18), risk: status === 'circa' || fast };
}
const PHV_ADVICE = [
  'Snížit objem a hustotu doskoků, depth jumpů a maximálních sprintů; kvalita před kvantitou.',
  'Silový trénink s vlastní vahou a lehkou zátěží, důraz na techniku a kontrolu pohybu, bez maximálních testů 1RM.',
  'Pravidelně koordinace a rovnováha — v období rychlého růstu se dočasně zhoršují.',
  'Mobilita zadního stehna, kyčlí a lýtek (kosti rostou rychleji než svaly a šlachy).',
  'Sledovat bolesti pod čéškou a na patě (Osgood-Schlatter, Sever) a hlásit je fyziu.',
  'Hlídat celkovou zátěž (víc týmů, škola) a dostatek spánku.',
];

function PlayerGrowth({ id, p }) {
  const [f, setF] = useState({ date: today(), heightCm: '', sitCm: '', weightKg: '' });
  const es = growthEntries(id);
  const m = maturity(id);
  const add = () => {
    const h = num(f.heightCm); if (!h) { toast('Doplňte výšku.', 'warn'); return; }
    saveTestEntry(id, { id: uid(), date: f.date, mode: 'growth', heightCm: h, sitCm: num(f.sitCm), weightKg: num(f.weightKg), bodyWeightKg: num(f.weightKg), uid: S.me.id });
    const up = { height: h }; if (num(f.weightKg)) up.weight = num(f.weightKg);
    patch('players', id, up);
    setF({ date: today(), heightCm: '', sitCm: '', weightKg: '' }); toast('Měření uloženo');
  };
  return html`<div class="stack">
    <div class="form-grid">
      <${Field} label="Datum narození" hint="Nutné pro výpočet věku a PHV"><input type="date" class="inp" value=${p.birth || ''} onChange=${(e) => patch('players', id, { birth: e.target.value, year: e.target.value ? e.target.value.slice(0, 4) : p.year })} /><//>
      <${Field} label="Pohlaví" hint="Rovnice se liší"><${Sel} value=${sexOf(p)} onChange=${(v) => patch('players', id, { sex: v })} options=${[['M', 'Chlapec'], ['F', 'Dívka']]} /><//>
    </div>
    ${!p.birth && html`<div class="alert alert-warn"><${Icon} n="alert" /><div>Bez data narození nejde odhadnout biologické dospívání.</div></div>`}
    ${m && html`<div class="stats">
      <${Stat} label="Věk" value=${m.ageNow != null ? fmtNum(m.ageNow, 1) : '—'} sub="kalendářní" />
      <${Stat} label="Rychlost růstu" value=${m.gv ? fmtNum(m.gv.cmYr, 1) : '—'} sub=${m.gv ? `cm/rok · ${fmtShort(m.gv.from)}–${fmtShort(m.gv.to)}` : 'potřeba 2 měření ≥ 3 měsíce od sebe'} tone=${m.fast ? 'warn' : null} />
      <${Stat} label="Maturity offset" value=${m.mo != null ? (m.mo > 0 ? '+' : '') + fmtNum(m.mo, 1) : '—'} sub=${m.mo != null ? `let od PHV · ${m.method}` : 'chybí výška nebo věk'} tone=${m.status === 'circa' ? 'warn' : null} />
      <${Stat} label="Odhad věku PHV" value=${m.aphv ? fmtNum(m.aphv, 1) : '—'} sub=${m.status ? MAT_STATUS[m.status][1] : ''} />
    </div>`}
    ${m && m.outOfRange && m.mo != null && html`<p class="muted small">Rovnice jsou ověřené zhruba pro věk 8–17 let; mimo toto rozmezí berte výsledek orientačně.</p>`}
    ${m && m.risk && html`<div class="alert alert-warn"><${Icon} n="alert" /><div><b>${m.status === 'circa' ? 'Hráč je v období kolem PHV' : 'Hráč rychle roste'}${m.fast ? ` (${fmtNum(m.gv.cmYr, 1)} cm/rok)` : ''}.</b><ul class="bul">${PHV_ADVICE.map((a) => html`<li>${a}</li>`)}</ul></div></div>`}
    <${Card} title="Nové měření" eyebrow="Ideálně každé 3 měsíce, ráno, bez bot">
      <div class="form-grid">
        <${Field} label="Datum"><input type="date" class="inp" value=${f.date} onChange=${(e) => setF({ ...f, date: e.target.value })} /><//>
        <${Field} label="Výška · cm"><input class="inp" inputMode="decimal" value=${f.heightCm} onInput=${(e) => setF({ ...f, heightCm: e.target.value })} /><//>
        <${Field} label="Výška vsedě · cm" hint="Od podložky k temeni, volitelné (přesnější výpočet)"><input class="inp" inputMode="decimal" value=${f.sitCm} onInput=${(e) => setF({ ...f, sitCm: e.target.value })} /><//>
        <${Field} label="Hmotnost · kg"><input class="inp" inputMode="decimal" value=${f.weightKg} onInput=${(e) => setF({ ...f, weightKg: e.target.value })} /><//>
      </div>
      <${Btn} kind="primary" icon="plus" onClick=${add}>Uložit měření<//>
    <//>
    ${es.length > 0 && html`<${Card} title="Vývoj výšky"><${LineChart} series=${[{ name: 'Výška', pts: es.map((e) => ({ date: e.date, v: num(e.heightCm) })) }]} unit="cm" />
      <div class="list">${es.slice().reverse().map((e) => html`<div class="list-row"><span class="tnum muted">${fmtShort(e.date)}</span><span class="grow tnum"><b>${fmtNum(num(e.heightCm), 1)} cm</b>${e.sitCm ? ` · vsedě ${fmtNum(num(e.sitCm), 1)}` : ''}${e.weightKg ? ` · ${fmtNum(num(e.weightKg), 1)} kg` : ''}${p.birth ? html`<span class="muted small"> · věk ${fmtNum(ageAt(p.birth, e.date), 1)}</span>` : ''}</span><${Btn} small icon="x" title="Smazat měření" onClick=${() => removeTestEntry(id, e.id)} /></div>`)}</div>
    <//>`}
    <p class="muted small">Maturity offset = odhad, kolik let hráči zbývá do vrcholu růstové rychlosti (PHV), resp. kolik let od něj uplynulo. Chyba odhadu je přibližně ±1 rok, proto sledujte hlavně skutečnou rychlost růstu z opakovaných měření.</p>
  </div>`;
}

function GrowthTeam() {
  const ps = playersInScope();
  const [bulk, setBulk] = useState(false);
  const rows = ps.map((p) => ({ p, m: maturity(p.id) })).sort((a, b) => (b.m && b.m.risk ? 1 : 0) - (a.m && a.m.risk ? 1 : 0) || ((b.m && b.m.gv && b.m.gv.cmYr) || 0) - ((a.m && a.m.gv && a.m.gv.cmYr) || 0));
  const circa = rows.filter((r) => r.m && r.m.risk).length;
  const noBirth = rows.filter((r) => !r.p.birth).length;
  return html`<div class="stack">
    <div class="row between wrap gap-s"><span class="muted small">${circa} hráčů kolem PHV nebo v rychlém růstu${noBirth ? ` · ${noBirth} bez data narození` : ''}</span><${Btn} kind="primary" icon="edit" onClick=${() => setBulk(true)}>Hromadné měření<//></div>
    <div class="tbl-w"><table class="tbl"><thead><tr><th>Hráč</th><th>Věk</th><th>Výška</th><th>Růst cm/rok</th><th>Offset</th><th>Stav</th></tr></thead><tbody>
      ${rows.map(({ p, m }) => html`<tr><td><button type="button" class="link" onClick=${() => { pref.set('ptab', 'growth'); go('h-' + p.id); }}>${p.name}</button><span class="muted small"> · ${catById(p.cat).short}</span></td>
        <td class="tnum">${m && m.ageNow != null ? fmtNum(m.ageNow, 1) : html`<span class="muted">—</span>`}</td>
        <td class="tnum">${m && m.h ? fmtNum(m.h, 1) : '—'}${m && m.date && m.h ? html`<span class="muted small"> ${fmtShort(m.date)}</span>` : ''}</td>
        <td class=${'tnum ' + (m && m.fast ? 'tone-warn' : '')}>${m && m.gv ? fmtNum(m.gv.cmYr, 1) : '—'}</td>
        <td class="tnum">${m && m.mo != null ? (m.mo > 0 ? '+' : '') + fmtNum(m.mo, 1) : '—'}</td>
        <td>${m && m.status ? html`<${Pill} tone=${MAT_STATUS[m.status][0]}>${MAT_STATUS[m.status][1]}<//>` : html`<span class="muted small">${!p.birth ? 'chybí narození' : 'chybí výška'}</span>`}${m && m.fast ? html` <${Pill} tone="warn">rychlý růst<//>` : ''}</td></tr>`)}
    </tbody></table></div>
    <${Card} title="Co dělat u hráčů kolem PHV"><ul class="bul">${PHV_ADVICE.map((a) => html`<li>${a}</li>`)}</ul><//>
    ${bulk && html`<${BulkGrowthForm} ps=${ps} onClose=${() => setBulk(false)} />`}
  </div>`;
}
function BulkGrowthForm({ ps, onClose }) {
  const [date, setDate] = useState(today());
  const [rows, setRows] = useState(() => Object.fromEntries(ps.map((p) => [p.id, { h: '', sh: '', w: '', birth: p.birth || '' }])));
  const upd = (pid, f) => setRows({ ...rows, [pid]: { ...rows[pid], ...f } });
  const save = () => {
    let n = 0;
    muteDepth++; try {
    for (const p of ps) {
      const r = rows[p.id];
      if (r.birth && r.birth !== p.birth) patch('players', p.id, { birth: r.birth });
      const h = num(r.h); if (!h) continue;
      saveTestEntry(p.id, { id: uid(), date, mode: 'growth', heightCm: h, sitCm: num(r.sh), weightKg: num(r.w), bodyWeightKg: num(r.w), uid: S.me.id });
      patch('players', p.id, num(r.w) ? { height: h, weight: num(r.w) } : { height: h }); n++;
    }
    } finally { muteDepth--; }
    logEvent({ topic: 'tests', cat: (ps[0] || {}).cat, title: `Hromadné měření růstu`, text: `${n} hráčů`, link: 'kondice-maxima' });
    toast(`Uloženo ${n} měření`); onClose();
  };
  return html`<${Modal} wide title="Hromadné měření růstu" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Zrušit<//><${Btn} kind="primary" onClick=${save}>Uložit<//>`}>
    <${Field} label="Datum měření"><input type="date" class="inp" value=${date} onChange=${(e) => setDate(e.target.value)} /><//>
    <div class="tbl-w"><table class="tbl tbl-s"><thead><tr><th>Hráč</th><th>Narozen</th><th>Výška</th><th>Vsedě</th><th>kg</th></tr></thead><tbody>
      ${ps.map((p) => { const r = rows[p.id]; return html`<tr><td>${p.name}</td>
        <td><input type="date" class="inp" value=${r.birth} aria-label=${p.name + ' datum narození'} onChange=${(e) => upd(p.id, { birth: e.target.value })} /></td>
        <td><input class="inp inp-xs" inputMode="decimal" value=${r.h} aria-label=${p.name + ' výška'} onInput=${(e) => upd(p.id, { h: e.target.value })} /></td>
        <td><input class="inp inp-xs" inputMode="decimal" value=${r.sh} aria-label=${p.name + ' výška vsedě'} onInput=${(e) => upd(p.id, { sh: e.target.value })} /></td>
        <td><input class="inp inp-xs" inputMode="decimal" value=${r.w} aria-label=${p.name + ' hmotnost'} onInput=${(e) => upd(p.id, { w: e.target.value })} /></td></tr>`; })}
    </tbody></table></div>
  <//>`;
}
