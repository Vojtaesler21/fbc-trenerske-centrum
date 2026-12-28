"use strict";
/* ============================================================
   73 · AKČNÍ PLÁN HRÁČE (Starší žáci, Dorostenci): florbalové silné a slabé stránky, 1–3 body, na kterých pracuje
   Data v players/<id>: strengths, weaknesses [{ id, text, date, by }], goals [{ id, text, how, sign, due, st, log, wid, done }],
   devShow = hráč plán vidí ve své aplikaci (bez záznamů trenérů). Mladší kategorie se nehodnotí.
   ============================================================ */
const DEV_SKILLS = [
  ['S míčkem', ['Vedení míčku', 'Krytí míčku', 'Uvolnění 1 na 1', 'Přihrávka', 'Přihrávka v pohybu', 'Zpracování míčku', 'Střela z první', 'Střela po vedení']],
  ['Bez míčku', ['Nabídka a pohyb bez míčku', 'Hra před brankou', 'Přechod do útoku', 'Postavení v obraně', 'Osobní souboj', 'Presink', 'Přechod do obrany', 'Blokování střel']],
  ['Hlava a hra', ['Čtení hry', 'Rozhodování pod tlakem', 'Komunikace', 'Práce po chybě', 'Bojovnost', 'Koncentrace']],
];
const DEV_GK = [['V brance', ['Postavení a úhly', 'Pohyb v brankovišti', 'Reakce zblízka', 'Střely ze střední vzdálenosti', 'Práce s odrazem', 'Výhoz a rozehrávka']], ['Hlava a hra', ['Čtení hry', 'Komunikace s obranou', 'Práce po chybě', 'Koncentrace']]];
const DEV_ST = [['0', 'Začínáme'], ['1', 'Zlepšuje se'], ['2', 'Umí v zápase']];
const devSt = (g) => (g.done ? 2 : g.st || 0);
const devLast = (g) => [g.date, ...(g.log || []).map((l) => l.d)].filter(Boolean).sort().pop() || '';
const devOpen = (p) => (p.goals || []).filter((g) => !g.done);
/* co z plánu smí do hráčovy karty: jen když to trenér zapnul, bez trenérských záznamů */
function devPublic(p) {
  if (!p || !p.devShow || !isReportCat(p.cat)) return null;
  return { s: (p.strengths || []).map((x) => x.text), w: (p.weaknesses || []).map((x) => x.text), g: (p.goals || []).map((g) => ({ t: g.text, how: g.how || '', sign: g.sign || '', due: g.due || '', st: devSt(g) })) };
}

function DevRate({ id, p, onClose }) {
  const [own, setOwn] = useState('');
  const has = (key, t) => (p[key] || []).find((x) => normTxt(x.text) === normTxt(t));
  const set = (t, key) => {
    const other = key === 'strengths' ? 'weaknesses' : 'strengths'; const on = has(key, t);
    patch('players', id, { [key]: on ? p[key].filter((x) => x.id !== on.id) : [...(p[key] || []), { id: uid(), text: t, date: today(), by: S.me.id || '' }], [other]: (p[other] || []).filter((x) => normTxt(x.text) !== normTxt(t)) });
  };
  const base = p.position === 'Brankář' ? DEV_GK : DEV_SKILLS; const known = new Set(base.flatMap(([, l]) => l.map(normTxt)));
  const [rest] = useState(() => [...(p.strengths || []), ...(p.weaknesses || [])].map((x) => x.text).filter((t) => !known.has(normTxt(t)))); // vlastní postřehy zůstanou v seznamu i po odznačení
  const extra = [...new Set([...rest, ...[...(p.strengths || []), ...(p.weaknesses || [])].map((x) => x.text).filter((t) => !known.has(normTxt(t)))])];
  const add = (key) => { const t = own.trim(); if (!t) return; if (!has(key, t)) set(t, key); setOwn(''); };
  return html`<${Modal} wide title=${'Silné a slabé stránky · ' + p.name} onClose=${onClose} footer=${html`<span class="grow muted small">Ukládá se průběžně.</span><${Btn} kind="primary" onClick=${onClose}>Hotovo<//>`}>
    <div class="stack">
      <p class="muted small">Označ jen to, co je na hráči opravdu vidět. Zbytek nech prázdný.</p>
      ${[...base, ...(extra.length ? [['Vlastní postřehy', extra]] : [])].map(([grp, list]) => html`<div key=${grp}><h3 class="dm-h">${grp}</h3>${list.map((t) => html`<div class="dv-r" key=${t}><span class="grow">${t}</span>
        <button type="button" class=${cls('dv-b', has('strengths', t) && 'dv-ok')} aria-pressed=${!!has('strengths', t)} aria-label=${t + ': silná'} onClick=${() => set(t, 'strengths')}>Silná</button>
        <button type="button" class=${cls('dv-b', has('weaknesses', t) && 'dv-bad')} aria-pressed=${!!has('weaknesses', t)} aria-label=${t + ': slabá'} onClick=${() => set(t, 'weaknesses')}>Slabá</button></div>`)}</div>`)}
      <${Field} label="Vlastní postřeh" wide><input class="inp" value=${own} placeholder="Např. střela z backhandu" onInput=${(e) => setOwn(e.target.value)} /><//>
      <div class="row gap-s wrap"><${Btn} disabled=${!own.trim()} onClick=${() => add('strengths')}>Přidat jako silnou<//><${Btn} disabled=${!own.trim()} onClick=${() => add('weaknesses')}>Přidat jako slabou<//></div>
    </div>
  <//>`;
}
function DevGoal({ g, p, id, save }) {
  const [t, setT] = useState(''); const up = (f) => save((p.goals || []).map((x) => (x.id === g.id ? { ...x, ...f } : x)));
  const add = () => { if (!t.trim()) return; up({ log: [{ id: uid(), d: today(), t: t.trim(), by: S.me.id || '' }, ...(g.log || [])] }); setT(''); };
  const wk = (p.weaknesses || []).find((x) => x.id === g.wid);
  const strong = () => { patch('players', id, { weaknesses: p.weaknesses.filter((x) => x.id !== wk.id), strengths: [...(p.strengths || []), { ...wk, date: today() }] }); toast('Přesunuto mezi silné stránky'); };
  const late = !g.done && g.due && g.due < today();
  return html`<article class="dv-g">
    <div class="row between gap-s"><b class="dv-t">${g.text}</b><${ConfirmBtn} small onConfirm=${() => save(p.goals.filter((x) => x.id !== g.id))}>Smazat<//></div>
    <${Seg} value=${String(devSt(g))} options=${DEV_ST} onChange=${(v) => up({ st: +v, done: v === '2', doneAt: v === '2' ? today() : null })} />
    ${g.done && wk && html`<div class="alert alert-info"><div class="grow small">Hráč to umí v zápase. Už to není slabá stránka.</div><${Btn} small onClick=${strong}>Mezi silné<//></div>`}
    <${Field} label="Co pro to dělá" wide><${TF} multiline rows=${2} value=${g.how} placeholder="Konkrétní cvičení nebo úkol v tréninku i doma" onCommit=${(v) => up({ how: v })} /><//>
    <${Field} label="Podle čeho to poznáme v zápase" wide><${TF} multiline rows=${2} value=${g.sign} placeholder="Např. dvakrát za zápas přihraje v pohybu na první dotek" onCommit=${(v) => up({ sign: v })} /><//>
    <div class="form-grid"><${Field} label="Zkontrolovat do" hint=${late ? 'Termín už uplynul' : null}><input type="date" class="inp" value=${g.due || ''} onChange=${(e) => up({ due: e.target.value })} /><//></div>
    <div class="stack-s"><div class="field-l">Průběžné záznamy</div>
      <div class="compose"><input class="inp" value=${t} placeholder="Co jsi viděl v tréninku nebo zápase" aria-label=${'Záznam: ' + g.text} onInput=${(e) => setT(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && add()} /><${Btn} disabled=${!t.trim()} onClick=${add}>Přidat<//></div>
      ${(g.log || []).map((l) => html`<div class="cn-i" key=${l.id}><div class="row between"><span class="muted small">${fmtShort(l.d)}${l.by ? ' · ' + staffName(l.by) : ''}</span><button type="button" class="sw-x" aria-label="Smazat záznam" onClick=${() => up({ log: g.log.filter((x) => x.id !== l.id) })}>×</button></div><div>${l.t}</div></div>`)}</div>
  </article>`;
}
const DevCols = ({ s, w, act, wl = 'Slabé stránky' }) => html`<div class="swg">${[['Silné stránky', s, 'ok', '+'], [wl, w, 'bad', '−']].map(([l, list, tone, ic]) => html`<div class=${'sw sw-' + tone} key=${tone}><div class="sw-h"><span class="sw-ic">${ic}</span><b>${l}</b></div>
  <ul class="sw-l">${list.map((x) => html`<li key=${x.id || x}><span class="grow">${x.text || x}</span>${act && tone === 'bad' ? act(x) : ''}</li>`)}${!list.length && html`<li class="muted">Zatím nevyplněno</li>`}</ul></div>`)}</div>`;

/* záložka Akční plán v kartě hráče */
function ActionPlan({ id, p }) {
  const [rate, setRate] = useState(false); const [t, setT] = useState('');
  const goals = p.goals || []; const open = devOpen(p), done = goals.filter((g) => g.done);
  const save = (g) => patch('players', id, { goals: g });
  const add = (text, wid) => { save([...goals, { id: uid(), text, area: 'Florbal', date: today(), st: 0, due: addDays(today(), 56), ...(wid ? { wid } : {}) }]); toast('Přidáno do plánu'); };
  const inPlan = (x) => goals.some((g) => g.wid === x.id || normTxt(g.text) === normTxt(x.text));
  return html`<div class="stack">
    <${Card} title="Florbal: silné a slabé stránky" actions=${html`<${Btn} small kind="primary" icon="edit" onClick=${() => setRate(true)}>Upravit<//>`}>
      <${DevCols} s=${p.strengths || []} w=${p.weaknesses || []} act=${(x) => (inPlan(x) ? html`<span class="sw-tag">v plánu</span>` : html`<button type="button" class="link small dv-add" onClick=${() => add(x.text, x.id)}>Do plánu</button>`)} />
    <//>
    <${Card} title="Akční plán" eyebrow="Na čem teď pracuje">
      <div class="stack">${open.map((g) => html`<${DevGoal} key=${g.id} g=${g} p=${p} id=${id} save=${save} />`)}
        ${!open.length && html`<p class="muted small">Plán je prázdný. U slabé stránky klepni na „Do plánu“, nebo napiš vlastní bod.</p>`}
        ${open.length > 3 && html`<p class="alert alert-warn small">V plánu je ${open.length} bodů. Hráč zvládne nejlíp jeden až tři najednou.</p>`}
        <div class="compose"><input class="inp" value=${t} placeholder="Vlastní bod plánu" aria-label="Vlastní bod plánu" onInput=${(e) => setT(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && t.trim()) { add(t.trim()); setT(''); } }} /><${Btn} disabled=${!t.trim()} onClick=${() => { add(t.trim()); setT(''); }}>Přidat<//></div>
        <label class="switch"><input type="checkbox" checked=${!!p.devShow} onChange=${(e) => patch('players', id, { devShow: e.target.checked })} /><span class="switch-t"></span><span>Ukázat plán hráči v jeho aplikaci</span></label>
        <p class="muted small">Hráč uvidí silné a slabé stránky a body plánu. Průběžné záznamy a poznámky trenérů neuvidí.</p></div>
    <//>
    ${done.length > 0 && html`<${Card} title="Už umí v zápase"><div class="stack">${done.map((g) => html`<details class="dv-done" key=${g.id}><summary>${g.text}${g.doneAt ? html`<span class="muted small"> · ${fmtShort(g.doneAt)}</span>` : ''}</summary><${DevGoal} g=${g} p=${p} id=${id} save=${save} /></details>`)}</div><//>`}
    <${MatchEvalCard} pid=${id} />
    <${Card} title="Herní projev" eyebrow="Vidí jen trenéři"><${TF} multiline rows=${4} value=${p.coachNotes} placeholder="Role v týmu, charakter, co funguje v komunikaci…" onCommit=${(v) => patch('players', id, { coachNotes: v })} /><//>
    ${rate && html`<${DevRate} id=${id} p=${p} onClose=${() => setRate(false)} />`}
  </div>`;
}
/* Přehled hráče: krátce */
function DevSummary({ p, onOpen }) {
  const open = devOpen(p);
  return html`<${Card} title="Florbal: silné a slabé stránky" actions=${html`<${Btn} small onClick=${onOpen}>Akční plán<//>`}>
    <${DevCols} s=${p.strengths || []} w=${p.weaknesses || []} />
    ${open.length > 0 && html`<p class="small dv-now"><b>Teď pracuje na:</b> ${open.map((g) => g.text).join(' · ')}</p>`}<//>`;
}
/* Hráči → Akční plány: celý tým, nahoře ti, kdo plán nemají nebo nejdéle bez záznamu */
function DevTeam({ cat }) {
  const rows = playersList(cat).map((p) => { const o = devOpen(p); return { p, o, last: o.map(devLast).sort().pop() || '' }; }).sort((a, b) => a.last.localeCompare(b.last) || czSort(a.p.name, b.p.name));
  const n = rows.filter((r) => r.o.length).length;
  const cnt = {}; rows.forEach(({ p }) => (p.weaknesses || []).forEach((w) => (cnt[w.text] = (cnt[w.text] || 0) + 1)));
  const top = Object.entries(cnt).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return html`<${Card} title=${'Akční plány · ' + catById(cat).name} eyebrow=${`${n} z ${rows.length} hráčů má plán`}>
    ${top.length > 0 && html`<p class="small dv-now"><b>Nejčastější slabé stránky týmu:</b> ${top.map(([t, c]) => `${t} (${c})`).join(' · ')}</p>`}
    <div class="slist">${rows.map(({ p, o, last }) => html`<button type="button" class="srow" key=${p.id} onClick=${() => { pref.set('ptab', 'dev'); go('h-' + p.id); }}>
      <${Avatar} name=${p.name} /><span class="srow-t"><b>${p.name}</b><span class="muted">${o.length ? o.map((g) => g.text).join(' · ') : (p.weaknesses || []).length ? 'Slabé stránky má, plán ještě ne' : 'Zatím bez plánu'}</span></span>
      ${o.length ? html`<span class="muted small">${o.some((g) => g.due && g.due < today()) ? html`<${Pill} tone="warn">zkontrolovat<//>` : fmtShort(last)}</span>` : ''}<${Icon} n="chevR" size=${16} /></button>`)}</div>
    ${!rows.length && html`<p class="muted small">V kategorii zatím nejsou hráči.</p>`}
  <//>`;
}
/* hráčova aplikace: Profil → Karta */
function PlayerDevView({ plan }) {
  if (!plan || !((plan.s || []).length || (plan.w || []).length || (plan.g || []).length)) return null;
  return html`<${Card} title="Můj akční plán" eyebrow="Florbal · od trenéra">
    <div class="stack">${(plan.g || []).map((g) => html`<div class="dv-g"><div class="row between gap-s wrap"><b class="dv-t">${g.t}</b><${Pill} tone=${g.st === 2 ? 'ok' : g.st ? 'warn' : 'mute'}>${DEV_ST[g.st || 0][1]}<//></div>
      ${g.how && html`<div><div class="field-l">Co pro to dělám</div><div class="pre-l">${g.how}</div></div>`}${g.sign && html`<div><div class="field-l">Jak to poznám v zápase</div><div class="pre-l">${g.sign}</div></div>`}${g.due && g.st !== 2 && html`<p class="muted small">Zkontrolujeme do ${fmtDate(g.due)}</p>`}</div>`)}
      <${DevCols} s=${plan.s || []} w=${plan.w || []} wl="Na čem pracuji" /></div>
  <//>`;
}
