"use strict";
/* ============================================================
   03 · UI — sdílené komponenty
   ============================================================ */
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z',
  cal: 'M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  pulse: 'M22 12h-4l-3 9L9 3l-3 9H2',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  board: 'M3 4h18v16H3zM12 4v16M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  bar: 'M6 4h3v16H6zM15 4h3v16h-3zM2 9h4M18 9h4M2 15h4M18 15h4M9 12h6',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  folder: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  tablet: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  chevL: 'M15 18l-6-6 6-6',
  chevR: 'M9 18l6-6-6-6',
  chevD: 'M6 9l6 6 6-6',
  up: 'M18 15l-6-6-6 6',
  down: 'M6 9l6 6 6-6',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  play: 'M6 4l14 8-14 8z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  menu: 'M3 6h18M3 12h18M3 18h18',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11',
  flag: 'M4 22V4M4 4h13l-2 4 2 4H4',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  upload: 'M12 21V9M7 14l5-5 5 5M5 3h14',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  pin: 'M12 22s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  layers: 'M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  cloud: 'M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
};
function Icon({ n, size = 18, stroke = 1.9, cls: c }) {
  return html`<svg class=${cls('ic', c)} width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${stroke} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${ICONS[n] || ''} /></svg>`;
}

function Btn({ kind = 'ghost', icon, children, onClick, disabled, title, small, type = 'button', full, ...rest }) {
  return html`<button type=${type} class=${cls('btn', 'btn-' + kind, small && 'btn-sm', full && 'btn-full', !children && 'btn-icon')} onClick=${onClick} disabled=${disabled} title=${title} aria-label=${!children ? title : undefined} ...${rest}>
    ${icon && html`<${Icon} n=${icon} size=${small ? 15 : 17} />`}${children && html`<span>${children}</span>`}
  </button>`;
}

/* Textové pole s lokálním stavem: ukládá po pauze a při opuštění */
function TF({ value, onCommit, placeholder, multiline, rows = 3, type = 'text', id, delay = 700, cls: c, autoFocus, inputMode, step, min, max, list, ariaLabel }) {
  const [v, setV] = useState(value ?? '');
  const focused = useRef(false);
  const timer = useRef(null);
  const last = useRef(value ?? ''), wait = useRef(null);
  useEffect(() => { if (!focused.current && (value ?? '') !== last.current) { setV(value ?? ''); last.current = value ?? ''; } }, [value]);
  const commit = (nv) => { clearTimeout(timer.current); wait.current = null; if (nv !== last.current) { last.current = nv; onCommit && onCommit(nv); } };
  const onInput = (e) => { const nv = e.target.value; setV(nv); clearTimeout(timer.current); wait.current = () => commit(nv); timer.current = setTimeout(() => commit(nv), delay); };
  const props = { id, value: v, placeholder, onInput, class: cls('inp', c), autoFocus, inputMode, step, min, max, list, 'aria-label': ariaLabel || placeholder,
    onFocus: () => (focused.current = true), onBlur: (e) => { focused.current = false; commit(e.target.value); } };
  useEffect(() => () => { clearTimeout(timer.current); if (wait.current) wait.current(); }, []); // zavření okna hned po psaní: text se nesmí ztratit
  return multiline ? html`<textarea rows=${rows} ...${props}></textarea>` : html`<input type=${type} ...${props} />`;
}
function Field({ label, hint, children, wide, cls: c, info }) {
  return html`<label class=${cls('field', wide && 'field-wide', c)}><span class="field-l">${label}${info && html` <${Info} k=${info} />`}</span>${children}${hint && html`<span class="field-h">${hint}</span>`}</label>`;
}
function Sel({ value, onChange, options, id, ariaLabel, cls: c, placeholder }) {
  return html`<select id=${id} class=${cls('inp', 'sel', c)} value=${value ?? ''} aria-label=${ariaLabel} onChange=${(e) => onChange(e.target.value)}>
    ${placeholder != null && html`<option value="">${placeholder}</option>`}
    ${options.map((o) => (Array.isArray(o) ? html`<option value=${o[0]}>${o[1]}</option>` : html`<option value=${o}>${o}</option>`))}
  </select>`;
}
/* 24h výběr času (nativní type="time" ukazuje AM/PM podle jazyka zařízení); onChange dostane { target: { value: 'HH:MM' } } jako u <input> */
function TimeSel({ value, onChange }) {
  const [h, m] = String(value || '').split(':');
  const set = (hh, mm) => onChange({ target: { value: hh === '' ? '' : `${hh}:${mm || '00'}` } });
  const mins = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  if (m && !mins.includes(m)) mins.push(m);
  return html`<div class="timesel"><select class="inp sel" aria-label="Hodina" value=${h || ''} onChange=${(e) => set(e.target.value, m)}><option value="">--</option>${Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map((x) => html`<option value=${x}>${x}</option>`)}</select><b>:</b><select class="inp sel" aria-label="Minuty" value=${m || '00'} disabled=${!h} onChange=${(e) => set(h, e.target.value)}>${mins.sort().map((x) => html`<option value=${x}>${x}</option>`)}</select></div>`;
}
function Seg({ value, onChange, options, small }) {
  return html`<div class=${cls('seg', small && 'seg-sm')} role="tablist">${options.map(([v, l]) => html`<button type="button" role="tab" aria-selected=${value === v} class=${cls('seg-b', value === v && 'on')} onClick=${() => onChange(v)}>${l}</button>`)}</div>`;
}
function Pill({ tone = 'mute', children, title, dot }) {
  return html`<span class=${cls('pill', 'pill-' + tone)} title=${title}>${dot && html`<i class="dot"></i>`}${children}</span>`;
}
function TypeTag({ type, small }) {
  const t = SESSION_TYPES[type] || SESSION_TYPES.jine;
  return html`<span class=${cls('ttag', small && 'ttag-sm')} style=${`--tc:${t.color}`}>${small ? t.short : t.label}</span>`;
}
function Avatar({ name, size = 34, tone }) {
  return html`<span class=${cls('av', tone && 'av-' + tone)} style=${`--s:${size}px`} aria-hidden="true">${initials(name)}</span>`;
}
function Empty({ icon = 'layers', title, children, action }) {
  return html`<div class="empty"><div class="empty-ic"><${Icon} n=${icon} size=${26} /></div><h3>${title}</h3>${children && html`<p>${children}</p>`}${action}</div>`;
}
function Card({ title, eyebrow, actions, children, cls: c, pad = true, fold }) {
  if (fold) return html`<details class=${cls('card', 'card-fold', c)}><summary class="card-h"><div>${eyebrow && html`<div class="eyebrow">${eyebrow}</div>`}<h2 class="card-t">${title}</h2></div></summary>${actions && html`<div class="card-a">${actions}</div>`}${children}</details>`;
  return html`<section class=${cls('card', !pad && 'card-flush', c)}>
    ${(title || actions) && html`<header class="card-h"><div>${eyebrow && html`<div class="eyebrow">${eyebrow}</div>`}${title && html`<h2 class="card-t">${title}</h2>`}</div>${actions && html`<div class="card-a">${actions}</div>`}</header>`}
    ${children}
  </section>`;
}
function PageHead({ eyebrow, title, sub, actions }) {
  return html`<header class="ph"><div class="ph-t">${eyebrow && html`<div class="eyebrow">${eyebrow}</div>`}<h1>${title}</h1>${sub && html`<p class="ph-sub">${sub}</p>`}</div>${actions && html`<div class="ph-a">${actions}</div>`}</header>`;
}
function Tabs({ value, onChange, tabs }) {
  const ref = useRef(null);
  /* na telefonu se lišta posouvá — aktivní záložku vždy ukaž */
  useEffect(() => { const el = ref.current && ref.current.querySelector('.tab.on'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [value]);
  return html`<nav class="tabs" role="tablist" ref=${ref}>${tabs.filter(Boolean).map(([v, l, badge]) => html`<button type="button" role="tab" aria-selected=${value === v} class=${cls('tab', value === v && 'on')} onClick=${() => onChange(v)}>${l}${badge != null && badge !== 0 && html`<span class="tab-b">${badge}</span>`}</button>`)}</nav>`;
}

/* Modal / panel */
function Modal({ title, onClose, children, wide, footer, full }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k); document.body.classList.add('noscroll');
    return () => { document.removeEventListener('keydown', k); document.body.classList.remove('noscroll'); };
  }, []);
  const downOnBg = useRef(false);
  return html`<div class="modal-bg" onPointerDown=${(e) => { downOnBg.current = e.target === e.currentTarget && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)); }} onClick=${(e) => { if (e.target === e.currentTarget && downOnBg.current) onClose(); downOnBg.current = false; }}>
    <div class=${cls('modal', wide && 'modal-wide', full && 'modal-full')} role="dialog" aria-modal="true" aria-label=${title}>
      <header class="modal-h"><h2>${title}</h2><${Btn} icon="x" title="Zavřít" onClick=${onClose} /></header>
      <div class="modal-b">${children}</div>
      ${footer && html`<footer class="modal-f">${footer}</footer>`}
    </div>
  </div>`;
}
/* Pojistka: chyba v jedné obrazovce neshodí celou aplikaci – ukáže hlášku a dá se pokračovat */
function ErrorGuard({ children }) {
  const [err, reset] = window.htmPreact.useErrorBoundary((e) => {
    console.error('[ErrorGuard]', e);
    try { localStorage.setItem('fbc-last-err', JSON.stringify({ at: new Date().toISOString(), hash: location.hash, msg: String((e && e.message) || e), stack: String((e && e.stack) || '').slice(0, 1500) })); } catch {}
  });
  if (err) return html`<div class="card stack-s" style="margin:12px 0">
    <b>Tahle obrazovka narazila na chybu</b>
    <p class="muted small">Data jsou uložená. Zkus to znovu nebo se vrať na přehled.</p>
    <code class="small" style="white-space:pre-wrap;word-break:break-word;opacity:.7">${String((err && err.message) || err).slice(0, 300)}</code>
    <div class="row gap-s wrap"><${Btn} kind="primary" icon="check" onClick=${reset}>Zkusit znovu<//><${Btn} onClick=${() => { reset(); if (S.mode !== 'portal') go('prehled'); }}>Na přehled<//></div>
  </div>`;
  return children;
}
/* Dvoukrokové potvrzení (confirm() v artefaktu nefunguje) */
function ConfirmBtn({ children = 'Smazat', confirm = 'Opravdu smazat?', onConfirm, icon = 'trash', small, kind = 'danger' }) {
  const [arm, setArm] = useState(false);
  useEffect(() => { if (arm) { const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); } }, [arm]);
  return arm
    ? html`<${Btn} kind="danger-solid" small=${small} icon="alert" onClick=${() => { setArm(false); onConfirm(); }}>${confirm}<//>`
    : html`<${Btn} kind=${kind} small=${small} icon=${icon} title=${children ? undefined : String(confirm).replace(/\?$/, '')} onClick=${() => setArm(true)}>${children}<//>`;
}

/* Toasty */
const toasts = { list: [], l: null };
function toast(text, tone = 'ok') {
  const id = uid();
  toasts.list = [...toasts.list, { id, text, tone }].slice(-3);
  toasts.l && toasts.l();
  setTimeout(() => { toasts.list = toasts.list.filter((t) => t.id !== id); toasts.l && toasts.l(); }, 3800);
}
function Toasts() {
  const [, f] = useState(0);
  useEffect(() => { toasts.l = () => f((x) => x + 1); }, []);
  return html`<div class="toasts" role="status" aria-live="polite">${toasts.list.map((t) => html`<div class=${cls('toast', 'toast-' + t.tone)} key=${t.id}>${t.text}</div>`)}</div><${InfoHost} />`;
}

/* Mini grafy */
function Spark({ values, w = 120, hgt = 32, max, tone = 'accent', area = true, dots }) {
  const vs = values.map((v) => (v == null ? null : v));
  const real = vs.filter((v) => v != null);
  if (!real.length) return html`<svg width=${w} height=${hgt} class="spark"><line x1="0" x2=${w} y1=${hgt - 2} y2=${hgt - 2} class="spark-base" /></svg>`;
  const mx = max ?? Math.max(...real, 1);
  const step = vs.length > 1 ? w / (vs.length - 1) : w;
  const pts = vs.map((v, i) => (v == null ? null : [i * step, hgt - 3 - (v / mx) * (hgt - 6)]));
  let d = '', started = false;
  pts.forEach((p) => { if (!p) { started = false; return; } d += (started ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); started = true; });
  const lastI = pts.map((p, i) => (p ? i : -1)).filter((i) => i >= 0).pop();
  const fp = pts.find(Boolean), lp = pts[lastI];
  return html`<svg width=${w} height=${hgt} viewBox=${`0 0 ${w} ${hgt}`} class=${cls('spark', 'spark-' + tone)} aria-hidden="true">
    ${area && fp && html`<path d=${`${d}L${lp[0]} ${hgt}L${fp[0]} ${hgt}Z`} class="spark-a" />`}
    <path d=${d} class="spark-l" />
    ${dots && pts.map((p) => p && html`<circle cx=${p[0]} cy=${p[1]} r="2" class="spark-d" />`)}
    ${lp && html`<circle cx=${lp[0]} cy=${lp[1]} r="3" class="spark-e" />`}
  </svg>`;
}
function Bars({ data, hgt = 120, labelEvery = 1, max, fmt = (v) => fmtNum(v, 0), tone }) {
  const mx = max ?? Math.max(...data.map((d) => d.v || 0), 1);
  return html`<div class="bars" style=${`--h:${hgt}px`} role="img" aria-label="Sloupcový graf">
    ${data.map((d, i) => html`<div class="bar-c" title=${`${d.title || d.label}: ${fmt(d.v || 0)}`}>
      <div class="bar-track"><div class=${cls('bar', d.tone && 'bar-' + d.tone, tone && 'bar-' + tone)} style=${`height:${((d.v || 0) / mx) * 100}%`}></div></div>
      <div class="bar-l">${i % labelEvery === 0 ? d.label : ''}</div>
    </div>`)}
  </div>`;
}
function Meter({ value, max = 5, tone }) {
  const pct = value == null ? 0 : clamp(value / max, 0, 1) * 100;
  return html`<span class=${cls('meter', 'meter-' + (tone || 'accent'))}><i style=${`width:${pct}%`}></i></span>`;
}
function Stat({ label, value, sub, tone, icon, info }) {
  return html`<div class=${cls('stat', tone && 'stat-' + tone)}>${icon && html`<${Icon} n=${icon} size=${16} />`}<div class="stat-v">${value}</div><div class="stat-l">${label}${info && html` <${Info} k=${info} />`}</div>${sub && html`<div class="stat-s">${sub}</div>`}</div>`;
}

/* Výběr hráčů (multi) */
function PlayerPicker({ cat, value = [], onChange, allLabel = 'Celá kategorie' }) {
  const ps = playersList(cat);
  const all = !value.length;
  const toggle = (id) => {
    const base = all ? [] : value;
    const nv = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    onChange(nv);
  };
  return html`<div class="ppick">
    <button type="button" class=${cls('chip', all && 'on')} aria-pressed=${all} onClick=${() => onChange([])}>${allLabel}${all ? ` · ${ps.length}` : ''}</button>
    ${ps.map((p) => html`<button type="button" aria-pressed=${!all && value.includes(p.id)} class=${cls('chip', !all && value.includes(p.id) && 'on', availability(p.id) !== 'ok' && 'chip-' + AVAIL[availability(p.id)].tone)} onClick=${() => toggle(p.id)}>${p.name}</button>`)}
    ${!ps.length && html`<span class="muted">V kategorii zatím nejsou hráči.</span>`}
    ${ps.length > 0 && html`<span class="muted small ppick-n">${all ? `Vybraná celá kategorie · ${ps.length} hráčů` : `Vybráno ${ps.filter((p) => value.includes(p.id)).length} z ${ps.length} hráčů`}</span>`}
    ${value.filter((id) => !ps.some((p) => p.id === id)).map((id) => html`<button type="button" class="chip on" aria-pressed=${true} title="Odebrat" onClick=${() => toggle(id)}>${playerName(id)}${S.d.players[id] ? ' · ' + catById(S.d.players[id].cat).short : ''} ×</button>`)}
    ${cat && html`<select class="inp" style="width:auto" value="" onChange=${(e) => { const id = e.target.value; e.target.value = ''; if (id) onChange([...(all ? ps.map((p) => p.id) : value), id]); }}>
      <option value="">+ hráč z jiné kategorie</option>
      ${playersList().filter((p) => p.cat !== cat && !value.includes(p.id)).map((p) => html`<option value=${p.id}>${p.name} · ${catById(p.cat).short}</option>`)}
    </select>`}
  </div>`;
}
function AvailDot({ pid }) {
  const a = availability(pid);
  if (a === 'ok') return null;
  return html`<span class=${cls('adot', 'adot-' + AVAIL[a].tone)} title=${AVAIL[a].label}></span>`;
}

/* lišta s dnešním datem v hlavičce */
function TodayBar() {
  const t = today();
  return html`<span class="top-date" title=${fmtDate(t, { weekday: true, year: true })}><b>${DAYS[wdIdx(t)]}</b> <span class="tnum">${fmtShort(t)}</span><span class="top-date-y tnum">${fromISO(t).getFullYear()}</span><span class="top-date-w muted">· týden ${isoWeek(t)}</span></span>`;
}
/* Kategorie: přepínač v hlavičce */
function CatSwitch() {
  const cats = categories().filter((c) => myCats().includes(c.id));
  if (S.ui.cat !== 'all' && cats.length && !cats.some((c) => c.id === S.ui.cat)) S.ui.cat = cats.length === 1 ? cats[0].id : 'all'; /* trenér bez Dorostu */
  return html`<select class="inp sel catsw" aria-label="Kategorie" value=${S.ui.cat} onChange=${(e) => { S.ui.cat = e.target.value; notify(); }}>
    <option value="all">${canManage() ? 'Celý klub' : 'Moje kategorie'}</option>
    ${cats.map((c) => html`<option value=${c.id}>${c.name}</option>`)}
  </select>`;
}
function CatSelect({ value, onChange, allowClub, id }) {
  const cats = categories().filter((c) => myCats().includes(c.id));
  return html`<${Sel} id=${id} value=${value || ''} onChange=${onChange} options=${[...(allowClub ? [['', 'Celý klub']] : []), ...cats.map((c) => [c.id, c.name])]} ariaLabel="Kategorie" />`;
}

/* Soubor ke stažení (downloads capability) */
async function offerDownload(filename, text, mime = 'application/json') {
  if (DOWNLOADS) {
    try { await DOWNLOADS.save({ filename, data: new Blob([text], { type: mime }) }); toast('Soubor připraven ke stažení.'); return; }
    catch (e) { if (e && e.code === 'dismissed') return; }
  }
  try { await navigator.clipboard.writeText(text); toast('Stahování tu není dostupné — obsah je zkopírovaný ve schránce.', 'warn'); }
  catch { toast('Stahování ani kopírování tu není dostupné.', 'bad'); }
}

/* Plánování tréninku: pole ukládají až při opuštění (onChange). Když se mezitím překreslí aplikace (změna ze serveru), rozepsaný text zmizel a psalo se znovu.
   Proto se změna odešle hned při psaní (rozepsané desetinné číslo po 0,8 s pauze). pole mimo formulář a mimo našeptávače (list). */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (!t || !t.matches || !t.matches('input.inp:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=date]):not([type=time]):not([list]), textarea.inp') || t.closest('form, .beditor')) return; // [list] = našeptávač: překreslení by zavřelo nabídku; hřiště má vlastní stav
  const fire = () => { if (t.isConnected) t.dispatchEvent(new Event('change', { bubbles: true })); };
  clearTimeout(t._autoCommit);
  if (/[.,]$/.test(t.value)) t._autoCommit = setTimeout(fire, 800); else fire(); // rozepsané „7,“ až po pauze, ať se nepřepíše na „7“
}, true);
