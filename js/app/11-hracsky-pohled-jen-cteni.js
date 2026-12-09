"use strict";
/* ============================================================
   11 · HRÁČSKÝ POHLED (jen čtení přes odkaz) — kalendář a plány
   ============================================================ */
function PortalApp({ fixedMe }) {
  const roster = (S.d.pub._roster && S.d.pub._roster.players) || [];
  const info = S.d.pub._info || {};
  const me = fixedMe || '';
  const [open, setOpen] = useState(null);
  const [week, setWeek] = useState(weekStart(today()));
  const [openT, setOpenT] = useState(null);
  const meP = roster.find((p) => p.id === me);
  const tacs = Object.entries(S.d.pub).filter(([id]) => id.startsWith('tac_')).map(([id, t]) => ({ ...t, id })).filter((t) => !t.cat || !meP || t.cat === meP.cat);
  const ot = openT && S.d.pub[openT];
  const lines = (txt) => (txt || '').split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  const sess = Object.entries(S.d.pub).filter(([id]) => !id.startsWith('_') && !id.startsWith('tac_') && !id.startsWith('tpl_')).map(([id, s]) => ({ ...s, id }))
    .filter((s) => !meP || (s.playerIds || []).includes(me) || (!(s.playerIds || []).length && s.cat === meP.cat))
    .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const wk = sess.filter((s) => s.date >= week && s.date <= addDays(week, 6));
  const o = open && S.d.pub[open];
  if (S.phase !== 'ready' || (!S.loaded.pub && !S.stale)) return html`<div class="boot"><div><div class="boot-l"><${Logo} size=${72} /></div><p>Načítám plán…</p></div></div>`;
  return html`<div class=${fixedMe ? 'stack' : 'portal'}>
    ${!fixedMe && html`<header class="p-h"><${Logo} /><div><b>${(S.d.pub._roster && S.d.pub._roster.club) || 'FBC Strakonice'}</b><span>Hráčský plán</span></div>
    </header>`}
    <main class=${fixedMe ? 'stack' : 'p-main'}>
      ${!fixedMe && html`<${PxLink} />`}
      ${S.stale && html`<div class="alert alert-warn">Plán se zatím nepodařilo načíst. Zkontroluj připojení.</div>`}
      ${(info.announcements || []).filter((a) => !a.cat || !meP || a.cat === meP.cat).slice(0, 3).map((a) => html`<div class="alert alert-info"><${Icon} n="flag" /><div><b>${a.title}</b>${a.text && html`<div>${a.text}</div>`}</div></div>`)}
      <div class="calbar"><div class="row gap-s"><${Btn} icon="chevL" title="Předchozí týden" onClick=${() => setWeek(addDays(week, -7))} /><h2 class="calbar-t">${fmtShort(week)} – ${fmtShort(addDays(week, 6))}</h2><${Btn} icon="chevR" title="Další týden" onClick=${() => setWeek(addDays(week, 7))} /></div><${Btn} small onClick=${() => setWeek(weekStart(today()))}>Tento týden<//><${Btn} small icon="download" title="Tréninky do kalendáře v telefonu" onClick=${() => icsDownload(sess, 'FBC tréninky')}>Do kalendáře<//><${LiveCalBtn} /></div>
      <div class="pdays">${Array.from({ length: 7 }, (_, k) => addDays(week, k)).map((d) => { const ds = wk.filter((s) => s.date === d); const og = typeof OpenGymDay === 'function' && isOpenGymDay(d) && d >= today(); if (!ds.length && !og) return null; return html`<section class=${cls('pday', d === today() && 'is-today')}><h3 class="pday-h">${relDay(d)} <span class="muted">${fmtShort(d)}</span></h3><div class="slist">${ds.map((s) => html`<button type="button" class="srow" onClick=${() => setOpen(s.id)}><span class="srow-d"><b>${relDay(s.date)}</b><span>${s.start || ''}</span></span><${TypeTag} type=${s.type} small /><span class="srow-t"><b>${s.title || SESSION_TYPES[s.type].label}</b><span class="muted">${[s.location, s.duration && s.duration + ' min'].filter(Boolean).join(' · ')}</span></span><${Icon} n="chevR" /></button>`)}${og && html`<${OpenGymDay} d=${d} />`}</div></section>`; })}
        ${!wk.length && !Array.from({ length: 7 }, (_, k) => addDays(week, k)).some((d) => isOpenGymDay(d) && d >= today()) && html`<${Empty} icon="cal" title="Tento týden nic zveřejněného">Trenéři zveřejní tréninky, jakmile budou připravené.<//>`}</div>
      ${me && typeof BulgWeek === 'function' && html`<${BulgWeek} pid=${me} week=${week} />`}
      ${tacs.length > 0 && html`<h2 class="calbar-t">Taktika týmu</h2><div class="tgrid">${tacs.map((t) => { const c = TACTIC_CATS[t.category] || TACTIC_CATS.principy; return html`<button type="button" class="tcard" style=${`--tc:${c.color}`} onClick=${() => setOpenT(t.id)}>${t.board ? html`<${BoardView} board=${t.board} compact />` : html`<div class="board-empty">Bez diagramu</div>`}<div class="tcard-b"><span class="ttag ttag-sm">${c.label}</span><b>${t.title}</b></div></button>`; })}</div>`}
    </main>
    ${ot && html`<${Modal} full title=${ot.title} onClose=${() => setOpenT(null)}><div class="tview">
      <div class="tview-board">${ot.board ? html`<${BoardView} board=${ot.board} />` : null}</div>
      <aside class="tview-side"><span class="ttag">${(TACTIC_CATS[ot.category] || TACTIC_CATS.principy).label}</span>
        ${ot.description && html`<p class="lead">${ot.description}</p>`}
        ${lines(ot.principles).length > 0 && html`<div><div class="field-l">Principy</div><ul class="bul">${lines(ot.principles).map((l) => html`<li>${l}</li>`)}</ul></div>`}
        ${lines(ot.roles).length > 0 && html`<div><div class="field-l">Úkoly hráčů</div><ul class="bul">${lines(ot.roles).map((l) => html`<li>${l}</li>`)}</ul></div>`}
        ${safeUrl(ot.videoUrl) && html`<a class="btn btn-ghost" href=${safeUrl(ot.videoUrl)} target="_blank" rel="noopener"><${Icon} n="play" size=${15} /><span>Video ukázka</span></a>`}
      </aside></div><//>`}
    ${o && html`<${Modal} wide title=${o.title || SESSION_TYPES[o.type].label} onClose=${() => setOpen(null)}>
      <div class="row gap-s wrap"><${TypeTag} type=${o.type} /><b>${fmtDate(o.date, { weekday: true })}${o.start ? ' · ' + o.start : ''}</b>${o.location && html`<span class="muted">· ${o.location}</span>`}</div>
      ${o.focus && html`<p class="lead">${o.focus}</p>`}
      ${o.notesForPlayers && html`<div class="alert alert-info">${o.notesForPlayers}</div>`}
      ${(o.blocks || []).map((b, bi) => html`<section class="gblock"><header class="gblock-h"><span class="gblock-l">${'ABCDEFGHIJ'[bi]}</span><b>${b.title}</b></header>${b.notes && html`<p class="muted small">${b.notes}</p>`}
        ${(b.exercises || []).map((e0, ei) => { const md = o.mods && o.mods[me] && o.mods[me][e0.id]; if (md && md.skip) return html`<div class="p-ex"><span class="gex-code">${'ABCDEFGHIJ'[bi]}${ei + 1}</span><div class="grow"><b class="strike">${e0.name}</b><div class="muted small">Tento cvik vynecháváš${md.note ? ' — ' + md.note : ''}.</div></div></div>`; const e = md ? { ...e0, name: md.name || e0.name, sets: md.sets || e0.sets, notes: [md.note, e0.notes].filter(Boolean).join(' · ') } : e0; const my = (o.loads && o.loads[me] && o.loads[me][e0.id]) || []; return html`<div class="p-ex"><span class="gex-code">${'ABCDEFGHIJ'[bi]}${ei + 1}</span><div class="grow"><b>${e.name}</b>${md ? html` <span class="pill pill-info">upraveno pro tebe</span>` : ''}
          <div class="p-sets">${(e.sets || []).map((x, k) => html`<span class="p-set">${x.label ? x.label + ' ' : ''}${x.reps ? x.reps + '×' : x.seconds ? x.seconds + ' s' : ''}${my[k] ? html` <b>${fmtNum(my[k], 1)} kg</b>` : x.weightKg ? ' ' + x.weightKg + (/^\d/.test(x.weightKg) ? ' kg' : '') : x.pct ? ' @' + x.pct + ' %' : ''}</span>`)}</div>
          ${e.notes && html`<div class="muted small">${e.notes}</div>`}</div><${VideoBtn} e=${e} /></div>`; })}</section>`)}
      ${(o.items || []).map((it, k) => html`<section class="p-item"><div class="eyebrow">${k + 1} · ${ITEM_MODES[it.mode] || 'Blok'}${it.minutes ? ' · ' + it.minutes + ' min' : ''}</div><b>${it.title}</b>${it.focus && html`<p class="muted">${it.focus}</p>`}${it.board && html`<${BoardView} board=${it.board} />`}</section>`)}
    <//>`}
  </div>`;
}
