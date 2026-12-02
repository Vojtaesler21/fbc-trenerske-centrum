"use strict";
/* ============================================================
   42 · OBSAH TRÉNINKŮ — co se trénuje (v % času) za trénink / týden / měsíc / sezonu
   Počítá se z minut: bloky florbalových tréninků podle typu bloku,
   gym podle kvalit cviků (síla, rychlost, reaktivní síla, joint function),
   ostatní jednotky (zápas, regenerace…) celou délkou podle typu.
   ============================================================ */
const CONTENT_BUCKETS = [
  ['hra', 'Hra a herní situace', '#c8102e'],
  ['dovednosti', 'Dovednosti a technika', '#e0567a'],
  ['taktika', 'Taktika', '#8e44ad'],
  ['sila', 'Síla', '#7a1f1f'],
  ['rychlost', 'Rychlost a explozivita', '#2b59c3'],
  ['reakt', 'Reaktivní síla', '#d07a1f'],
  ['joint', 'Klouby a mobilita', '#0d8587'],
  ['kondice', 'Kondice', '#3f9d4a'],
  ['rozcvicka', 'Rozcvičení', '#c9a227'],
  ['zapas', 'Zápas', '#5d6d7e'],
  ['regen', 'Regenerace a fyzio', '#5fa8d3'],
  ['ostatni', 'Ostatní', '#8a8f98'],
];
const ITEM_TO_BUCKET = { game: 'hra', skill: 'dovednosti', pohyb: 'rychlost', kondice: 'kondice', warmup: 'rozcvicka', other: 'ostatni' };
const GYM_TO_BUCKET = { sila: 'sila', rychlost: 'rychlost', reakt: 'reakt', joint: 'joint', ostatni: 'kondice' };
const TYPE_TO_BUCKET = { zapas: 'zapas', regen: 'regen', fyzio: 'regen', kondice: 'kondice', pohyb: 'rychlost', florbal: 'hra', jine: 'ostatni' };

/* minuty jedné jednotky rozdělené do kategorií */
function sessionContent(s) {
  const out = Object.fromEntries(CONTENT_BUCKETS.map(([k]) => [k, 0]));
  const items = (s.items || []).filter((i) => num(i.minutes) > 0);
  if (items.length) {
    for (const i of items) {
      /* blok s taktickým diagramem nebo z taktiky = taktika */
      const tactical = i.mode === 'game' && (itemBoardSafe(i) || /taktik|přesilov|oslaben|rozehráv|presink|obrana|útok v/i.test(`${i.title || ''} ${i.focus || ''}`));
      out[tactical ? 'taktika' : ITEM_TO_BUCKET[i.mode] || 'ostatni'] += num(i.minutes);
    }
    return out;
  }
  const dur = num(s.duration) || 60;
  const hasEx = (s.blocks || []).some((b) => (b.exercises || []).length);
  if (hasEx && typeof sessionFocus === 'function') {
    const f = sessionFocus(s); const sum = Object.values(f).reduce((a, b) => a + b, 0);
    if (sum) { for (const k in f) out[GYM_TO_BUCKET[k] || 'ostatni'] += (f[k] / sum) * dur; return out; }
  }
  if (s.type === 'gym') { out.sila += dur; return out; }
  out[TYPE_TO_BUCKET[s.type] || 'ostatni'] += dur;
  return out;
}
function itemBoardSafe(i) { try { return typeof itemBoard === 'function' ? itemBoard(i) : i.board; } catch { return null; } }

function contentRange(range) {
  const t = today();
  const from = range === 'week' ? weekStart(t) : range === 'month' ? t.slice(0, 8) + '01' : SEASON_START(t);
  const list = sessionsList().filter((s) => s.date && s.date >= from && s.date <= t && !s.tpl && s.status !== 'draft' && inScope(s.cat));
  const tot = Object.fromEntries(CONTENT_BUCKETS.map(([k]) => [k, 0]));
  for (const s of list) { const f = sessionContent(s); for (const k in f) tot[k] += f[k]; }
  return { list: list.sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))), tot, from };
}

const pctOf = (f) => { const sum = Object.values(f).reduce((a, b) => a + b, 0) || 1; return (k) => Math.round(((f[k] || 0) / sum) * 100); };
function ContentBar({ f, big }) {
  const sum = Object.values(f).reduce((a, b) => a + b, 0) || 1;
  return html`<div class=${cls('fbar', big && 'fbar-big')}>${CONTENT_BUCKETS.filter(([k]) => f[k]).map(([k, l, c], i) => html`<i style=${`--w:${(f[k] / sum) * 100}%;--c:${c};--i:${i}`} title=${`${l}: ${Math.round((f[k] / sum) * 100)} %`}></i>`)}</div>`;
}
function ContentDonut({ f, size = 150 }) {
  const sum = Object.values(f).reduce((a, b) => a + b, 0);
  const R = 15.915; let off = 25;
  const segs = CONTENT_BUCKETS.filter(([k]) => f[k]).map(([k, , c]) => { const p = (f[k] / sum) * 100; const seg = { k, c, p, off }; off -= p; return seg; });
  const top = CONTENT_BUCKETS.map(([k, l]) => [k, l, f[k] || 0]).sort((a, b) => b[2] - a[2])[0];
  return html`<div class="qd" style=${`--s:${size}px`}>
    <svg viewBox="0 0 42 42" class="qd-svg" role="img" aria-label="Rozložení obsahu tréninků">
      <circle cx="21" cy="21" r=${R} fill="none" stroke="var(--line2)" stroke-width="6" />
      ${segs.map((x, i) => html`<circle class="qd-seg" style=${`--i:${i}`} cx="21" cy="21" r=${R} fill="none" stroke=${x.c} stroke-width="6" stroke-dasharray=${`${Math.max(0, x.p - 0.6)} ${100 - Math.max(0, x.p - 0.6)}`} stroke-dashoffset=${x.off} />`)}
    </svg>
    <div class="qd-c">${sum && top[2] ? html`<b>${Math.round((top[2] / sum) * 100)} %</b><span>${top[1]}</span>` : html`<span>bez dat</span>`}</div>
  </div>`;
}
function ContentLegend({ f, all }) {
  const p = pctOf(f);
  const rows = CONTENT_BUCKETS.filter(([k]) => all || f[k] > 0).sort((a, b) => (f[b[0]] || 0) - (f[a[0]] || 0));
  return html`<div class="flegend">${rows.map(([k, l, c]) => html`<div class=${cls('flegend-i', !f[k] && 'zero')}><span class="flegend-c" style=${`--c:${c}`}></span><span class="grow"><b>${l}</b><span class="muted small"> · ${Math.round(f[k] || 0)} min</span></span><b class="tnum">${p(k)} %</b></div>`)}</div>`;
}

/* karta pro Přehled a Kondici: týden / měsíc / sezona + jednotlivé tréninky */
function ContentCard() {
  const [range, setRange] = useState(() => pref.get('content-range', 'week'));
  const set = (v) => { setRange(v); pref.set('content-range', v); };
  const { list, tot } = contentRange(range);
  const sum = Object.values(tot).reduce((a, b) => a + b, 0);
  const hours = sum / 60;
  return html`<${Card} title="Co trénujeme" eyebrow=${`${plural(list.length, 'jednotka', 'jednotky', 'jednotek')} · ${hours >= 1 ? fmtNum(hours, 1) + ' h' : Math.round(sum) + ' min'} · podíl času`}>
    <${Seg} value=${range} onChange=${set} options=${[['week', 'Týden'], ['month', 'Měsíc'], ['season', 'Sezona']]} />
    ${sum ? html`<div class="qp"><${ContentDonut} f=${tot} /><${ContentLegend} f=${tot} /></div>
      <div class="eyebrow">Jednotlivé tréninky</div>
      <div class="ftr">${list.slice(0, 12).map((s) => html`<button type="button" class="ftr-r" onClick=${() => go('t-' + s.id)}><span class="ftr-d"><b>${fmtShort(s.date)}</b><span class="muted small">${s.cat ? catById(s.cat).short : ''}</span></span><span class="grow"><span class="ftr-t">${s.title || sessionTitle(s)}</span><${ContentBar} f=${sessionContent(s)} /></span></button>`)}</div>
      ${list.length > 12 && html`<p class="muted small">a dalších ${list.length - 12}…</p>`}
      <p class="muted small">Počítá se z minut bloků (u gymu z délky jednotky podle zaměření cviků). Blok hry s diagramem se počítá jako taktika.</p>`
      : html`<p class="muted small">V tomto období zatím nejsou odtrénované jednotky. Doplňte u tréninku bloky s minutami.</p>`}
  <//>`;
}

/* graf v detailu jednoho tréninku */
function ContentPie({ s }) {
  const f = sessionContent(s); const sum = Object.values(f).reduce((a, b) => a + b, 0);
  if (!sum || !(s.items || []).some((i) => num(i.minutes) > 0)) return null;
  return html`<${Card} title="Co trénink rozvíjí" eyebrow=${`${Math.round(sum)} min · podíl času`}>
    <div class="qp"><${ContentDonut} f=${f} size=${120} /><${ContentLegend} f=${f} /></div>
  <//>`;
}
