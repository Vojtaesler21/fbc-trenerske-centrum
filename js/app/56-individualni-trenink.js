"use strict";
/* ============================================================
   56 · INDIVIDUÁLNÍ TRÉNINKY V KALENDÁŘI
   Vlastní tréninky hráčů (a trenérů) se v kalendáři a na Přehledu nezobrazují každý zvlášť,
   ale jako jeden řádek „Individuální trénink · N“ za den. Klik → kdo ho měl, a odtud na trénink.
   Jednotlivě je každý vidět v kartě hráče.
   ============================================================ */
const isIndiv = (s) => !!s && !s.team && (s.self || s.own || ['self', 'pself', 'client'].includes(s.src));

/* seznam tréninků jednoho dne → individuály sloučené do jedné položky */
function indivGroup(items) {
  const ind = (items || []).filter(isIndiv);
  if (!ind.length) return items || [];
  const rest = items.filter((s) => !isIndiv(s));
  const g = { id: 'indiv-' + ind[0].date, indiv: true, type: 'gym', date: ind[0].date, start: ind.map((s) => s.start).filter(Boolean).sort()[0] || '', list: ind };
  return [...rest, g].sort(byKey('start'));
}
const indivWho = (s) => (s.playerIds || []).map((id) => S.d.players[id] && S.d.players[id].name).filter(Boolean).join(', ') || 'Bez hráče';

function openIndiv(g) { S.ui.indiv = g; notify(); }
function IndivHost() {
  const g = S.ui.indiv; if (!g) return null;
  const close = () => { S.ui.indiv = null; notify(); };
  const list = g.list.slice().sort((a, b) => czSort(indivWho(a), indivWho(b)));
  return html`<${Modal} title=${`Individuální trénink · ${fmtDate(g.date)}`} onClose=${close}>
    <div class="slist">${list.map((s) => html`<button type="button" class="srow" onClick=${() => { close(); go('t-' + s.id); }}>
      <span class="srow-d"><b>${s.start || '—'}</b></span><${TypeTag} type=${s.type} small />
      <span class="srow-t"><b>${indivWho(s)}</b><span class="muted">${sessionTitle(s)}</span></span>
      ${s.status === 'done' && html`<${Pill} tone="ok">Hotovo<//>`}
    </button>`)}</div>
  <//>`;
}

/* čip v týdnu / na Přehledu: obyčejný trénink nebo sloučené individuály */
function CalChip({ s, showCat }) {
  if (!s.indiv) return html`<${SessionChip} s=${s} showCat=${showCat} />`;
  const t = SESSION_TYPES.gym || SESSION_TYPES.jine;
  return html`<button type="button" class="schip schip-indiv" style=${`--tc:${t.color}`} onClick=${() => openIndiv(s)}>
    <span class="schip-top"><span class="schip-type">Indiv</span>${s.start && html`<span class="schip-time">${s.start}</span>`}<span class="schip-cat">${s.list.length}×</span></span>
    <span class="schip-t">Individuální trénink</span>
  </button>`;
}

/* okno se seznamem se vykreslí v rámu aplikace */
{
  const _OGH = typeof OpenGymHost === 'function' ? OpenGymHost : null;
  OpenGymHost = function () { return html`${_OGH ? html`<${_OGH} />` : null}<${IndivHost} />`; };
}

if (typeof notify === 'function') notify();
