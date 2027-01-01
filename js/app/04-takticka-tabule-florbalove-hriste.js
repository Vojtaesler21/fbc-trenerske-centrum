"use strict";
/* ============================================================
   04 · TAKTICKÁ TABULE — florbalové hřiště 40 × 20 m (1000 × 500)
   ============================================================ */
const M = 25; // px na metr
const emptyBoard = () => ({ version: 1, goalsInEquipment: true, steps: [{ id: uid(), name: 'Výchozí situace', players: [], drawings: [], equipment: [
  { id: uid(), type: 'standardGoal', x: 3.5 * M, y: 250, rotation: 0, scale: 1 },
  { id: uid(), type: 'standardGoal', x: 1000 - 3.5 * M, y: 250, rotation: 180, scale: 1 },
] }] });

function smoothPath(pts) {
  if (!pts || !pts.length) return '';
  if (pts.length === 1) return `M${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M${pts[0].x} ${pts[0].y}L${pts[1].x} ${pts[1].y}`;
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}
function simplify(pts, minDist = 22) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const l = out[out.length - 1]; if (Math.hypot(pts[i].x - l.x, pts[i].y - l.y) >= minDist) out.push(pts[i]); }
  out.push(pts[pts.length - 1]);
  return out;
}
const r1 = (v) => Math.round(v * 10) / 10;

/* Telefon na výšku: hřiště se otočí podélně (svisle), aby bylo velké a dalo se s ním pohodlně pracovat prstem.
   Data zůstávají ve stejných souřadnicích 1000 × 500 — otáčí se jen zobrazení. */
const VERT_MQ = '(max-width: 600px) and (orientation: portrait)';
function useVertBoard(q = VERT_MQ) {
  const mq = useMemo(() => window.matchMedia ? matchMedia(q) : null, []);
  const [v, setV] = useState(() => !!(mq && mq.matches));
  useEffect(() => { if (!mq) return; const f = () => setV(mq.matches); mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f); return () => { mq.removeEventListener ? mq.removeEventListener('change', f) : mq.removeListener(f); }; }, [mq]);
  return v;
}
/* celá obrazovka: telefon a tablet s dotykem; na výšku se hřiště otočí */
const TOUCH_MQ = '(pointer: coarse), (max-width: 760px)';
const isTouchBoard = () => !!(window.matchMedia && matchMedia(TOUCH_MQ).matches);
function useBoardFs(init) {
  const [fs, setFs] = useState(init);
  useEffect(() => { if (!fs) return; const c = document.body.classList; c.add('bfs-on'); return () => c.remove('bfs-on'); }, [fs]);
  return [fs, setFs];
}
/* text v otočeném hřišti vrátit zpět, aby se dal číst */
/* vert: true = na výšku, útok dolů; 'up' = na výšku, naše brána dole (board.up) */
const upright = (vert, x = 0, y = 0) => (vert ? `rotate(${vert === 'up' ? 90 : -90} ${x} ${y})` : null);

function Rink({ idp }) {
  const gl = 3.5 * M; // brankové čáry
  const paW = 4 * M, paH = 5 * M, paX = 2.85 * M; // brankoviště (velké)
  const gkW = 1 * M, gkH = 2.5 * M; // brankářské území
  return html`<g class="rink">
    <defs>
      <linearGradient id=${idp + 'floor'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rink-f1" /><stop offset="1" class="rink-f2" /></linearGradient>
    </defs>
    <rect x="2" y="2" width="996" height="496" rx="75" class="rink-floor" fill=${`url(#${idp}floor)`} />
    <rect x="2" y="2" width="996" height="496" rx="75" class="rink-board" />
    <line x1="500" y1="2" x2="500" y2="498" class="rink-l" />
    <circle cx="500" cy="250" r="4" class="rink-dot" />
    ${[[paX, 250 - paH / 2], [1000 - paX - paW, 250 - paH / 2]].map(([x, y]) => html`<rect x=${x} y=${y} width=${paW} height=${paH} class="rink-l" fill="none" />`)}
    ${[[gl - gkW / 2 + 0, 250 - gkH / 2], [1000 - gl - gkW / 2, 250 - gkH / 2]].map(([x, y]) => html`<rect x=${x} y=${y} width=${gkW} height=${gkH} class="rink-l" fill="none" />`)}
    ${[[gl, 1], [1000 - gl, -1]].map(([x]) => html`<line x1=${x} y1=${250 - 4} x2=${x} y2=${250 + 4} class="rink-l" />`)}
    ${[[3.5 * M + 3.5 * M, 1.5 * M], [3.5 * M + 3.5 * M, 500 - 1.5 * M], [1000 - 7 * M, 1.5 * M], [1000 - 7 * M, 500 - 1.5 * M], [500, 1.5 * M], [500, 500 - 1.5 * M], [7 * M, 250], [1000 - 7 * M, 250]].map(([x, y]) => html`<g class="rink-x"><line x1=${x - 6} y1=${y} x2=${x + 6} y2=${y} /><line x1=${x} y1=${y - 6} x2=${x} y2=${y + 6} /></g>`)}
  </g>`;
}

function Equip({ e, sel }) {
  const c = e.color || (EQUIPMENT[e.type] || {}).color || '#ffd15c';
  const s = e.scale || 1;
  const t = `translate(${e.x} ${e.y}) rotate(${e.rotation || 0}) scale(${s})`;
  let shape;
  switch (e.type) {
    case 'standardGoal': shape = html`<path d="M0 -22 L-16 -22 L-16 22 L0 22" class="eq-goal" stroke=${c} /><line x1="0" y1="-22" x2="0" y2="22" class="eq-net" />`; break;
    case 'miniGoal': shape = html`<path d="M-3 -16 L-3 16 M-3 -16 L-12 -16 L-12 16 L-3 16" class="eq-goal" stroke=${c} />`; break;
    case 'coneTall': shape = html`<path d="M0 -13 L9 9 L-9 9 Z" fill=${c} class="eq-o" />`; break;
    case 'coneSmall': shape = html`<path d="M0 -8 L7 6 L-7 6 Z" fill=${c} class="eq-o" />`; break;
    case 'marker': shape = html`<ellipse rx="9" ry="5" fill=${c} class="eq-o" />`; break;
    case 'foamBox': shape = html`<rect x="-10" y="-10" width="20" height="20" rx="3" fill=${c} class="eq-o" />`; break;
    case 'hurdle': shape = html`<path d="M-14 0 H14 M-14 -5 V5 M14 -5 V5" stroke=${c} stroke-width="4" stroke-linecap="round" />`; break;
    case 'hoop': shape = html`<circle r="12" fill="none" stroke=${c} stroke-width="4" />`; break;
    case 'pole': shape = html`<line x1="0" y1="-18" x2="0" y2="18" stroke=${c} stroke-width="5" stroke-linecap="round" />`; break;
    default: shape = html`<circle r="7" fill=${c} />`;
  }
  return html`<g transform=${t} class=${cls('eq', sel && 'is-sel')} data-kind="equipment" data-id=${e.id}>${sel && html`<circle r="24" class="sel-ring" />`}${shape}</g>`;
}

function Token({ p, sel, dim, vert }) {
  if (p.team === 'ball') return html`<g transform=${`translate(${p.x} ${p.y})`} class=${cls('tok', 'tok-ball', sel && 'is-sel')} data-kind="player" data-id=${p.id}>${sel && html`<circle r="16" class="sel-ring" />`}<circle r="7" class="ball" /><circle r="7" class="ball-holes" /></g>`;
  const team = { B: 'b', C: 'c', D: 'd', E: 'e' }[p.team] || 'a';
  return html`<g transform=${`translate(${p.x} ${p.y})`} class=${cls('tok', 'tt-' + team, p.goalkeeper && 'tok-gk', sel && 'is-sel', dim && 'tok-dim')} data-kind="player" data-id=${p.id}>
    ${sel && html`<circle r="28" class="sel-ring" />`}
    <circle r="20" class="tok-c" />
    <g transform=${upright(vert)}>
      <text y="7" class="tok-n">${p.number || (p.goalkeeper ? 'G' : '')}</text>
      ${p.name && html`<text y="34" class="tok-name">${p.name}</text>`}
    </g>
  </g>`;
}

function Drawing({ d, idp, sel, faded, vert }) {
  const tool = DRAW_TOOLS[d.type] || DRAW_TOOLS.line;
  if (d.type === 'text') {
    const p = d.points[0] || { x: 0, y: 0 };
    return html`<g data-kind="drawing" data-id=${d.id} class=${cls('drw', sel && 'is-sel', faded && 'drw-fade')}><text x=${p.x} y=${p.y} transform=${upright(vert, p.x, p.y)} class="drw-text" fill=${d.color || null}>${d.text || 'Text'}</text></g>`;
  }
  if (d.type === 'area') {
    const pts = d.points.length > 2 ? d.points : d.points.length === 2 ? [d.points[0], { x: d.points[1].x, y: d.points[0].y }, d.points[1], { x: d.points[0].x, y: d.points[1].y }] : d.points;
    return html`<g data-kind="drawing" data-id=${d.id} class=${cls('drw', sel && 'is-sel', faded && 'drw-fade')}><path d=${'M' + pts.map((p) => `${p.x} ${p.y}`).join('L') + 'Z'} class="drw-area" style=${d.color ? `--dc:${d.color}` : ''} /></g>`;
  }
  const path = smoothPath(d.points);
  const mk = tool.head ? `url(#${idp}${tool.double ? 'ah2' : 'ah'})` : null;
  return html`<g data-kind="drawing" data-id=${d.id} class=${cls('drw', 'drw-' + d.type, sel && 'is-sel', faded && 'drw-fade')} style=${d.color ? `--dc:${d.color}` : ''}>
    <path d=${path} class="drw-hit" />
    <path d=${path} class="drw-l" stroke-dasharray=${d.type === 'arrow' ? '2 9' : tool.dash || null} marker-end=${mk} />
    ${tool.double && html`<path d=${path} class="drw-l drw-l2" />`}
  </g>`;
}

/* Stopy pohybu: odkud hráč přišel z předchozího kroku */
function Trails({ from, to, idp }) {
  if (!from || !to) return null;
  return html`<g class="trails" aria-hidden="true">${(to.players || []).map((p) => {
    const q = (from.players || []).find((x) => x.id === p.id);
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) < 10) return null;
    const ball = p.team === 'ball';
    const ang = Math.atan2(p.y - q.y, p.x - q.x); const r = ball ? 9 : 21;
    return html`<g class=${cls('trail-g', ball && 'trail-ball', 'tt-' + ({ B: 'b', C: 'c', D: 'd', E: 'e' }[p.team] || 'a'))}>
      <circle cx=${q.x} cy=${q.y} r=${ball ? 7 : 17} class="ghost" />
      <line x1=${q.x} y1=${q.y} x2=${p.x - Math.cos(ang) * r} y2=${p.y - Math.sin(ang) * r} class="trail" marker-end=${`url(#${idp}tr)`} />
    </g>`;
  })}</g>`;
}
function BoardSVG({ step, prev, idp, sel, faded, children, svgRef, onPointerDown, onPointerMove, onPointerUp, interactive, half, vert }) {
  const own = half === 'def'; // vlastní polovina, jinak útočná
  const vb = vert ? (half ? ((vert === 'up') === own ? '0 500 500 500' : '0 0 500 500') : '0 0 500 1000') : (half ? (own ? '0 0 500 500' : '500 0 500 500') : '0 0 1000 500');
  return html`<svg ref=${svgRef} viewBox=${vb} class=${cls('board-svg', interactive && 'is-edit', half && 'board-half', vert && 'board-vert')} onPointerDown=${onPointerDown} onPointerMove=${onPointerMove} onPointerUp=${onPointerUp} onPointerCancel=${onPointerUp} role="img" aria-label=${'Taktická tabule' + (step && step.name ? ': ' + step.name : '')}>
    <defs>
      <marker id=${idp + 'ah'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ah" /></marker>
      <marker id=${idp + 'ah2'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ah" /></marker>
      <marker id=${idp + 'tr'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="tr-ah" /></marker>
    </defs>
    <g transform=${vert === 'up' ? 'matrix(0 -1 1 0 0 1000)' : vert ? 'matrix(0 1 -1 0 500 0)' : null}>
    <${Rink} idp=${idp} />
    ${step && (step.equipment || []).map((e) => html`<${Equip} key=${e.id} e=${e} sel=${sel === e.id} />`)}
    ${step && (step.drawings || []).map((d) => html`<${Drawing} key=${d.id} d=${d} idp=${idp} sel=${sel === d.id} faded=${faded} vert=${vert} />`)}
    ${prev && !faded && html`<${Trails} from=${prev} to=${step} idp=${idp} />`}
    ${step && (step.players || []).map((p) => html`<${Token} key=${p.id} p=${p} sel=${sel === p.id} vert=${vert} />`)}
    ${children}
    </g>
  </svg>`;
}

/* Náhled se přehráváním kroků */
function BoardView({ board, compact, startStep = 0, autoplay, noVert, inFs, onStep }) {
  const steps = (board && board.steps) || [];
  const [i, setI] = useState(Math.min(startStep, Math.max(0, steps.length - 1)));
  const [anim, setAnim] = useState(null); // interpolovaný krok
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(pref.get('board-speed', 1));
  const [loop, setLoop] = useState(false);
  const loopRef = useRef(false); loopRef.current = loop;
  const speedRef = useRef(1); speedRef.current = speed;
  const iRef = useRef(i); iRef.current = i;
  const idp = useMemo(() => 'b' + uid().slice(0, 6), []);
  const [fs, setFs] = useBoardFs(false);
  const vertMq = useVertBoard(), portrait = useVertBoard('(orientation: portrait)');
  const vert = board && board.up ? (fs || inFs ? portrait : true) && 'up' : fs || inFs ? portrait : vertMq && !compact && !noVert;
  useEffect(() => { if (onStep) onStep(i); }, [i]);
  const raf = useRef(null);
  const tmo = useRef(null);
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(tmo.current); }, []);
  useEffect(() => { if (autoplay && steps.length > 1) { setI(0); iRef.current = 0; setPlaying(true); tmo.current = setTimeout(() => goTo(1, true, 0), 500); } }, []);
  if (!steps.length) return html`<div class="board-empty">Bez diagramu</div>`;
  const goTo = (to, chain, fromIdx) => {
    cancelAnimationFrame(raf.current); clearTimeout(tmo.current);
    const fi = fromIdx ?? iRef.current;
    const from = steps[fi], target = steps[to];
    if (!from || !target || to === fi) { setI(to); setAnim(null); return; }
    const t0 = performance.now(), dur = 1200 / (speedRef.current || 1);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (now) => {
      const k = reduce ? 1 : clamp((now - t0) / dur, 0, 1);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const players = target.players.map((p) => { const q = from.players.find((x) => x.id === p.id); return q ? { ...p, x: q.x + (p.x - q.x) * e, y: q.y + (p.y - q.y) * e } : p; });
      setAnim({ ...target, players, drawings: k < 1 ? target.drawings : target.drawings });
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else {
        setI(to); iRef.current = to; setAnim(null);
        const pause = 650 / (speedRef.current || 1);
        if (chain && to < steps.length - 1) tmo.current = setTimeout(() => goTo(to + 1, true, to), pause);
        else if (chain && loopRef.current) tmo.current = setTimeout(() => { setI(0); iRef.current = 0; tmo.current = setTimeout(() => goTo(1, true, 0), pause); }, pause * 2);
        else setPlaying(false);
      }
    };
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => { cancelAnimationFrame(raf.current); clearTimeout(tmo.current); setPlaying(false); setAnim(null); };
  const play = () => {
    if (playing) { stop(); return; }
    setPlaying(true);
    if (iRef.current >= steps.length - 1) { setI(0); iRef.current = 0; setAnim(null); tmo.current = setTimeout(() => goTo(1, true, 0), 350); } else goTo(iRef.current + 1, true);
  };
  const step = anim || steps[i];
  return html`<div class=${cls('board', compact && 'board-compact', fs && 'bfs bfs-view')}>
    ${!compact && !inFs && html`<button type="button" class=${cls('btn btn-ghost btn-sm bfs-open', fs && 'on')} onClick=${() => setFs(!fs)}><${Icon} n=${fs ? 'x' : 'expand'} size=${16} /><span>${fs ? 'Zavřít' : 'Celá obrazovka'}</span></button>`}
    <${BoardSVG} step=${step} prev=${!compact && !anim && i > 0 ? steps[i - 1] : null} idp=${idp} faded=${!!anim} half=${board.half} vert=${vert} />
    ${steps.length > 1 && !compact && html`<div class="board-play">
      <${Btn} small kind=${playing ? 'ghost' : 'primary'} icon=${playing ? 'pause' : 'play'} onClick=${play}>${playing ? 'Pauza' : 'Přehrát'}<//>
      <div class="board-steps">${steps.map((s, k) => html`<button type="button" class=${cls('stepdot', k === i && 'on')} title=${s.name} onClick=${() => { stop(); goTo(k, false); }}>${k + 1}</button>`)}</div>
      <span class="board-sn">${steps[i].name}</span>
      <span class="grow"></span>
      <div class="seg seg-sm" role="group" aria-label="Rychlost">${[[0.5, '0,5×'], [1, '1×'], [2, '2×']].map(([v, l]) => html`<button type="button" class=${cls('seg-b', speed === v && 'on')} onClick=${() => { setSpeed(v); pref.set('board-speed', v); }}>${l}</button>`)}</div>
      <button type="button" class=${cls('chip chip-s', loop && 'on')} aria-pressed=${loop} onClick=${() => setLoop(!loop)}>Ve smyčce</button>
    </div>`}
  </div>`;
}

/* Editor */
/* onDone: tabule se na dotykovém zařízení otevře rovnou přes celou obrazovku a „Hotovo“ ji zavře i s oknem */
function BoardEditor({ board: initial, onChange, onDone }) {
  const [board, setBoard] = useState(() => (initial && initial.steps && initial.steps.length ? clone(initial) : emptyBoard()));
  const [si, setSi] = useState(0);
  const [tool, setTool] = useState('select');
  const [sel, setSel] = useState(null);
  const [eqType, setEqType] = useState('coneSmall');
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(false);
  const svgRef = useRef(null);
  const drag = useRef(null);
  const idp = useMemo(() => 'e' + uid().slice(0, 6), []);
  const [fs, setFs] = useBoardFs(() => !!onDone && isTouchBoard());
  const [tray, setTray] = useState(null);
  const vertMq = useVertBoard(), portrait = useVertBoard('(orientation: portrait)');
  const vert = fs ? portrait : vertMq;
  const step = board.steps[si] || board.steps[0];

  const hist = useRef([]);
  const pushHist = () => { hist.current.push(clone(board)); if (hist.current.length > 60) hist.current.shift(); };
  const commit = (nb) => { pushHist(); setBoard(nb); onChange && onChange(nb); };
  const undo = () => { const prevB = hist.current.pop(); if (!prevB) { toast('Není co vrátit', 'warn'); return; } setBoard(prevB); onChange && onChange(prevB); setSi((x) => Math.min(x, prevB.steps.length - 1)); setSel(null); };
  const mirror = () => { const nb = clone(board); nb.steps.forEach((s) => { s.players.forEach((p) => (p.x = r1(1000 - p.x))); s.equipment.forEach((e) => { e.x = r1(1000 - e.x); e.rotation = ((e.rotation || 0) + 180) % 360; }); s.drawings.forEach((d) => d.points.forEach((p) => (p.x = r1(1000 - p.x)))); }); commit(nb); toast('Zrcadleno'); };
  const toggleHalf = () => { const nb = clone(board); nb.half = !nb.half; commit(nb); };
  const updAll = (id, fn) => { const nb = clone(board); nb.steps.forEach((s) => { const o = s.players.find((x) => x.id === id); if (o) fn(o); }); commit(nb); };
  const mutStep = (fn, doCommit = true) => {
    const nb = clone(board); fn(nb.steps[si]); doCommit ? commit(nb) : setBoard(nb); return nb;
  };
  const pt = (ev) => {
    const svg = svgRef.current; const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    let r = p.matrixTransform(svg.getScreenCTM().inverse());
    if (vert) r = { x: r.y, y: 500 - r.x }; // svislé hřiště → zpět do souřadnic 1000 × 500
    return { x: r1(clamp(r.x, 0, 1000)), y: r1(clamp(r.y, 0, 500)) };
  };
  /* prst je větší než hráč: vezmi nejbližší prvek v okolí dotyku (cca 26 px na displeji) */
  const near = (p, touch) => {
    const m = svgRef.current.getScreenCTM(); const lim = Math.min(60, Math.max(20, (touch ? 26 : 12) / (Math.hypot(m.a, m.b) || 1)));
    return [...step.players.map((o) => ['player', o]), ...step.equipment.map((o) => ['equipment', o])]
      .map(([kind, o]) => ({ kind, id: o.id, d: Math.hypot(o.x - p.x, o.y - p.y) })).filter((o) => o.d <= lim).sort((a, b) => a.d - b.d)[0] || null;
  };
  const nextNumber = (team) => {
    const used = step.players.filter((p) => p.team === team && !p.goalkeeper).map((p) => Number(p.number) || 0);
    let n = 1; while (used.includes(n)) n++; return String(n);
  };
  const onDown = (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (ev.isPrimary === false) return; // druhý prst nesmí přerušit tažení
    const p = pt(ev);
    if (tool === 'select') {
      const el = ev.target.closest('[data-kind]');
      const target = near(p, ev.pointerType === 'touch') || (el && { kind: el.dataset.kind, id: el.dataset.id });
      if (target) {
        const { kind, id } = target;
        setSel(id);
        const list = kind === 'player' ? step.players : kind === 'equipment' ? step.equipment : step.drawings;
        const obj = list.find((o) => o.id === id);
        if (!obj) return;
        drag.current = { kind, id, start: p, orig: clone(obj), moved: false, before: clone(board) };
        svgRef.current.setPointerCapture(ev.pointerId);
      } else setSel(null);
      return;
    }
    if (tool.startsWith('add-')) {
      const what = tool.slice(4);
      mutStep((s) => {
        if (what === 'equipment') s.equipment.push({ id: uid(), type: eqType, x: p.x, y: p.y, rotation: 0, scale: 1, color: EQUIPMENT[eqType].color });
        else if (what === 'ball') s.players.push({ id: uid(), team: 'ball', number: '', name: '', goalkeeper: false, x: p.x, y: p.y });
        else if (what === 'coach') s.players.push({ id: uid(), team: 'C', number: 'T', name: '', goalkeeper: false, x: p.x, y: p.y });
        else { const gk = what.endsWith('gk'); const team = what[0].toUpperCase(); s.players.push({ id: uid(), team, number: gk ? 'G' : nextNumber(team), name: '', goalkeeper: gk, x: p.x, y: p.y }); }
      });
      return;
    }
    if (tool === 'text') {
      const id = uid();
      mutStep((s) => s.drawings.push({ id, type: 'text', points: [p], text: 'Text', color: null }));
      setSel(id); setTool('select');
      return;
    }
    if (DRAW_TOOLS[tool]) {
      setDraft({ id: uid(), type: tool, points: [p] });
      svgRef.current.setPointerCapture(ev.pointerId);
    }
  };
  const onMove = (ev) => {
    if (drag.current) {
      const p = pt(ev); const d = drag.current;
      const dx = p.x - d.start.x, dy = p.y - d.start.y;
      if (!d.moved && Math.hypot(dx, dy) < 3) return;
      d.moved = true;
      const nb = clone(board); const s = nb.steps[si];
      if (d.kind === 'drawing') { const o = s.drawings.find((x) => x.id === d.id); if (o) o.points = d.orig.points.map((q) => ({ x: r1(q.x + dx), y: r1(q.y + dy) })); }
      else { const list = d.kind === 'player' ? s.players : s.equipment; const o = list.find((x) => x.id === d.id); if (o) { o.x = r1(clamp(d.orig.x + dx, 0, 1000)); o.y = r1(clamp(d.orig.y + dy, 0, 500)); } }
      setBoard(nb);
      return;
    }
    if (draft) { const p = pt(ev); setDraft({ ...draft, points: [...draft.points, p] }); }
  };
  const onUp = () => {
    if (drag.current) { const { moved, before } = drag.current; drag.current = null; if (moved) { hist.current.push(before); if (hist.current.length > 60) hist.current.shift(); onChange && onChange(board); } return; }
    if (draft) {
      let pts = draft.points;
      const len = pts.length > 1 ? Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) : 0;
      if (len < 12 && pts.length < 4) { setDraft(null); return; }
      pts = draft.type === 'line' || draft.type === 'shot' ? [pts[0], pts[pts.length - 1]] : draft.type === 'area' ? simplify(pts, 30) : simplify(pts);
      const d = { ...draft, points: pts, color: null };
      setDraft(null);
      mutStep((s) => s.drawings.push(d));
    }
  };
  const removeSel = () => {
    if (!sel) return;
    mutStep((s) => { s.players = s.players.filter((x) => x.id !== sel); s.equipment = s.equipment.filter((x) => x.id !== sel); s.drawings = s.drawings.filter((x) => x.id !== sel); });
    setSel(null);
  };
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || preview) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); removeSel(); }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); addStep(); setTool('select'); }
      else if (e.key === ' ' && board.steps.length > 1) { e.preventDefault(); setPreview(true); }
    };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  });
  const selObj = sel && (step.players.find((x) => x.id === sel) || step.equipment.find((x) => x.id === sel) || step.drawings.find((x) => x.id === sel));
  const selKind = selObj ? (step.players.includes(selObj) ? 'player' : step.equipment.includes(selObj) ? 'equipment' : 'drawing') : null;
  const updSel = (fn) => mutStep((s) => { const o = s.players.find((x) => x.id === sel) || s.equipment.find((x) => x.id === sel) || s.drawings.find((x) => x.id === sel); if (o) fn(o); });

  /* výchozí názvy „Krok N“ drží pořadí i po vložení, smazání nebo přesunu */
  const renum = (nb) => nb.steps.forEach((x, k) => { if (/^Krok \d+$/.test(x.name || '')) x.name = `Krok ${k + 1}`; });
  const addStep = () => {
    const nb = clone(board); const cur = nb.steps[si];
    const ns = { id: uid(), name: `Krok ${nb.steps.length + 1}`, players: clone(cur.players), equipment: clone(cur.equipment), drawings: [] };
    nb.steps.splice(si + 1, 0, ns); renum(nb); commit(nb); setSi(si + 1); setSel(null);
  };
  const delStep = () => { if (board.steps.length < 2) return; const nb = clone(board); nb.steps.splice(si, 1); renum(nb); commit(nb); setSi(Math.max(0, si - 1)); setSel(null); };
  const moveStep = (dir) => { const j = si + dir; if (j < 0 || j >= board.steps.length) return; const nb = clone(board); [nb.steps[si], nb.steps[j]] = [nb.steps[j], nb.steps[si]]; renum(nb); commit(nb); setSi(j); };

  const TOOLS = [
    ['select', 'Vybrat a posunout', 'M4 4l7 17 2.5-7.5L21 11z'],
    ['add-a', 'Hráč A', null, 'A'], ['add-b', 'Hráč B', null, 'B'], ['add-d', 'Hráč modrý', null, 'M'], ['add-e', 'Hráč zelený', null, 'Z'], ['add-agk', 'Brankář A', null, 'GA'], ['add-bgk', 'Brankář B', null, 'GB'],
    ['add-ball', 'Míček', null, '●'], ['add-coach', 'Trenér', null, 'T'], ['add-equipment', 'Pomůcka', null, '▲'],
    ['pass', 'Přihrávka', 'M3 12h4M10 12h4M17 12h2M17 8l4 4-4 4'], ['movement', 'Pohyb hráče', 'M3 18c4-10 10-10 16-6M19 12l2-3M19 12l-3-1'],
    ['arrow', 'Vedení míčku', 'M3 12h.01M7 12h.01M11 12h.01M15 12h.01M17 8l4 4-4 4'], ['shot', 'Střela', 'M3 10h14M3 14h14M15 6l6 6-6 6'],
    ['line', 'Čára', 'M4 20L20 4'], ['area', 'Zóna', 'M4 6h16v12H4z'], ['text', 'Text', 'M5 6h14M12 6v13'],
  ];
  useEffect(() => { const el = fs && document.querySelector('.bfs-sl .on'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [si, fs, board.steps.length]);
  if (fs) {
    const pick = (id) => { setTool(id); setSel(null); };
    const close = () => { setFs(false); setPreview(false); setTray(null); if (onDone) onDone(); };
    const grp = { add: ['a', 'b', 'd', 'e', 'agk', 'bgk', 'coach'].map((x) => 'add-' + x), draw: ['pass', 'movement', 'arrow', 'shot', 'line', 'area', 'text'] };
    const inGrp = (g) => (g === 'equip' ? tool === 'add-equipment' : (grp[g] || []).includes(tool));
    const open = (g) => { setSel(null); if (tray === g) { setTray(null); return; } setTray(g); if (g === 'add' && !inGrp(g)) pick('add-a'); if (g === 'draw' && !inGrp(g)) pick('pass'); if (g === 'equip') pick('add-equipment'); };
    const main = [['select', 'Posunout', 'M4 4l7 17 2.5-7.5L21 11z'], ['add', 'Hráči', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6'], ['add-ball', 'Míček', 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z'], ['draw', 'Šipky', 'M4 19 19 5M10 5h9v9'], ['equip', 'Pomůcky', 'M12 4l6 14H6zM4 21h16'], ['more', 'Více', 'M5 12h.01M12 12h.01M19 12h.01']];
    const ic = (d) => html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d=${d} /></svg>`;
    const opt = (on, label, click, mark) => html`<button type="button" class=${cls('bfs-o', on && 'on')} aria-pressed=${!!on} onClick=${click}>${mark}<span>${label}</span></button>`;
    const act = (label, click, dis) => html`<button type="button" class="bfs-o" disabled=${dis} onClick=${click}><span>${label}</span></button>`;
    const TEAMS = [['A', 'a', 'Červení'], ['B', 'b', 'Bílí'], ['D', 'd', 'Modří'], ['E', 'e', 'Zelení'], ['C', 'c', 'Trenér']];
    const dot = (t) => html`<svg width="22" height="22" viewBox="-24 -24 48 48" class=${'tt-' + t}><circle r="20" class="tok-c" /></svg>`;
    const row = selObj ? html`
      ${selKind === 'player' && selObj.team !== 'ball' && html`
        <input class="inp bfs-num" aria-label="Číslo" inputMode="numeric" placeholder="Č." value=${selObj.number} onChange=${(e) => updAll(sel, (o) => (o.number = e.target.value.slice(0, 3)))} />
        <input class="inp bfs-name" aria-label="Popisek" placeholder="Jméno" value=${selObj.name} onChange=${(e) => updAll(sel, (o) => (o.name = e.target.value.slice(0, 24)))} />
        ${TEAMS.map(([k, t, l]) => html`<button type="button" class=${cls('bfs-team', selObj.team === k && 'on')} aria-label=${l} aria-pressed=${selObj.team === k} onClick=${() => updAll(sel, (o) => (o.team = k))}>${dot(t)}</button>`)}`}
      ${selKind === 'equipment' && html`${act('Otočit', () => updSel((o) => (o.rotation = ((o.rotation || 0) + 45) % 360)))}${act('Větší', () => updSel((o) => (o.scale = Math.min(2, r1((o.scale || 1) + 0.2)))))}${act('Menší', () => updSel((o) => (o.scale = Math.max(0.5, r1((o.scale || 1) - 0.2)))))}`}
      ${selKind === 'drawing' && selObj.type === 'text' && html`<input class="inp bfs-name" aria-label="Text" value=${selObj.text} onChange=${(e) => updSel((o) => (o.text = e.target.value.slice(0, 60)))} />`}
      <button type="button" class="bfs-o bfs-del" onClick=${removeSel}><${Icon} n="trash" size=${18} /><span>Smazat</span></button>`
      : tray === 'add' ? [['add-a', 'a', 'Červený'], ['add-b', 'b', 'Bílý'], ['add-d', 'd', 'Modrý'], ['add-e', 'e', 'Zelený'], ['add-agk', 'a', 'Brankář Č'], ['add-bgk', 'b', 'Brankář B'], ['add-coach', 'c', 'Trenér']].map(([id, t, l]) => opt(tool === id, l, () => pick(id), dot(t)))
      : tray === 'draw' ? grp.draw.map((id) => { const t = TOOLS.find((x) => x[0] === id); return opt(tool === id, t[1], () => pick(id), ic(t[2])); })
      : tray === 'equip' ? Object.entries(EQUIPMENT).map(([k, v]) => opt(tool === 'add-equipment' && eqType === k, v.label, () => { setEqType(k); pick('add-equipment'); }, html`<i class="bfs-sw" style=${'background:' + v.color}></i>`))
      : tray === 'more' ? html`${act(board.half ? 'Celé hřiště' : 'Půlka hřiště', toggleHalf)}${act('Zrcadlit strany', mirror)}${act('Krok dříve', () => moveStep(-1), si === 0)}${act('Krok později', () => moveStep(1), si === board.steps.length - 1)}${act('Smazat krok', delStep, board.steps.length < 2)}
        <input class="inp bfs-name" aria-label="Název kroku" value=${step.name} onChange=${(e) => { const nb = clone(board); nb.steps[si].name = e.target.value; commit(nb); }} />`
      : null;
    const hint = selObj ? null : tool === 'select' ? (si > 0 ? `Krok ${si + 1}: přetáhni hráče a míček tam, kam mají jít.` : board.steps.length < 2 && step.players.length ? 'Rozestaveno? Klepni na „+ Krok“ a posuň hráče.' : !step.players.length ? 'Vyber Hráči a klepni na hřiště.' : 'Prvek přetáhni prstem, klepnutím ho upravíš.')
      : DRAW_TOOLS[tool] && tool !== 'text' ? 'Táhni prstem po hřišti.' : 'Klepni na hřiště, kam to patří.';
    return html`<div class="bfs bfs-edit">
      <div class="bfs-top">
        <button type="button" class="bfs-i" aria-label="Zpět o krok" disabled=${!hist.current.length || preview} onClick=${undo}>${ic('M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3')}</button>
        <span class="bfs-t">${preview ? 'Přehrávání' : board.steps.length > 1 ? html`<b>${si + 1}/${board.steps.length}</b> ${step.name}` : 'Diagram'}</span>
        <button type="button" class="btn btn-primary bfs-done" onClick=${close}>Hotovo</button>
      </div>
      ${preview ? html`<${BoardView} board=${board} autoplay inFs />` : html`<div class="bfs-c"><${BoardSVG} svgRef=${svgRef} half=${board.half} vert=${vert} step=${step} prev=${si > 0 ? board.steps[si - 1] : null} idp=${idp} sel=${sel} interactive onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp}>${draft && html`<${Drawing} d=${draft} idp=${idp} />`}<//></div>`}
      <div class="bfs-b">
        <div class="bfs-steps">
          ${!preview && html`<div class="bfs-sl">${board.steps.map((s, k) => html`<button type="button" class=${cls('bfs-s', k === si && !preview && 'on')} aria-label=${'Krok ' + (k + 1)} onClick=${() => { setPreview(false); setSi(k); setSel(null); }}>${k + 1}</button>`)}</div>
          <button type="button" class="bfs-s bfs-add" onClick=${() => { setPreview(false); addStep(); pick('select'); setTray(null); }}>+ Krok</button>`}
          <button type="button" class=${cls('bfs-s bfs-play', preview && 'on')} disabled=${board.steps.length < 2} onClick=${() => { setSel(null); setPreview(!preview); }}><${Icon} n=${preview ? 'edit' : 'play'} size=${18} />${preview ? 'Zpět k úpravám' : 'Přehrát'}</button>
        </div>
        ${!preview && html`<div class="bfs-tray">${row || html`<span class="bfs-hint">${hint}</span>`}</div>`}
        ${!preview && html`<div class="bfs-main" role="toolbar" aria-label="Nástroje tabule">${main.map(([id, l, d]) => { const g = ['add', 'draw', 'equip', 'more'].includes(id); const on = !selObj && (g ? (id === 'more' ? tray === 'more' : inGrp(id)) : tool === id && tray !== 'more'); return html`<button type="button" class=${cls('bfs-m', on && 'on')} aria-pressed=${on} onClick=${() => { if (g) open(id); else { pick(id); setTray(null); } }}>${ic(d)}<span>${l}</span></button>`; })}</div>`}
      </div>
    </div>`;
  }
  return html`<div class="beditor">
    <button type="button" class="btn btn-ghost bfs-open2" onClick=${() => { setPreview(false); setTool('select'); setFs(true); }}><${Icon} n="expand" size=${18} /><span>Kreslit přes celou obrazovku</span></button>
    <div class="btool" role="toolbar" aria-label="Nástroje tabule">
      ${TOOLS.map(([id, label, path, txt]) => html`<button type="button" class=${cls('btool-b', tool === id && 'on', txt && 'btool-txt', id === 'add-a' && 'tb-a', id === 'add-b' && 'tb-b')} title=${label} aria-label=${label} aria-pressed=${tool === id} onClick=${() => { setTool(id); if (id !== 'select') setSel(null); }}>
        ${path ? html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d=${path} /></svg>` : html`<b>${txt}</b>`}
      </button>`)}
      <span class="btool-sp"></span>
      <button type="button" class="btool-b" title="Zpět (Ctrl+Z)" aria-label="Zpět" onClick=${undo}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" /></svg></button>
      <button type="button" class="btool-b" title="Zrcadlit stranu hřiště" aria-label="Zrcadlit" onClick=${mirror}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M8 7 3 12l5 5M16 7l5 5-5 5" /></svg></button>
      <button type="button" class=${cls('btool-b', board.half && 'on')} title="Polovina hřiště (útočná třetina, přesilovky)" aria-label="Polovina hřiště" aria-pressed=${!!board.half} onClick=${toggleHalf}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M12 5v14" /><rect x="12" y="5" width="9" height="14" fill="currentColor" opacity=".35" /></svg></button>
      ${tool === 'add-equipment' && html`<select class="inp sel btool-sel" value=${eqType} aria-label="Typ pomůcky" onChange=${(e) => setEqType(e.target.value)}>${Object.entries(EQUIPMENT).map(([k, v]) => html`<option value=${k}>${v.label}</option>`)}</select>`}
    </div>
    <div class="animbar">
      <div class="animbar-steps">
        ${board.steps.map((s, k) => html`<button type="button" class=${cls('bstep', k === si && !preview && 'on')} onClick=${() => { setPreview(false); setSi(k); setSel(null); }} title=${s.name}><span class="bstep-n">${k + 1}</span><span class="bstep-t">${s.name}</span></button>`)}
        <button type="button" class="bstep bstep-add" onClick=${() => { setPreview(false); addStep(); setTool('select'); }} title="Zkopíruje postavení — pak jen přetáhni hráče a míček, kam mají jít (klávesa N)"><span class="bstep-n">+</span><span class="bstep-t">Další krok</span></button>
      </div>
      ${preview ? html`<${Btn} small icon="edit" onClick=${() => setPreview(false)}>Zpět k úpravám<//>` : html`<${Btn} small kind="primary" icon="play" disabled=${board.steps.length < 2} onClick=${() => setPreview(true)}>Přehrát animaci<//>`}
    </div>
    ${!preview && si > 0 && html`<p class="animhint">Krok ${si + 1}: přetáhni hráče a míček na nové místo. Šedé kruhy ukazují postavení z kroku ${si}, čárkovaná čára je pohyb, který se přehraje.</p>`}
    ${!preview && si === 0 && board.steps.length === 1 && html`<p class="animhint">1) Rozestav hráče a míček  2) klikni na <b>+ Další krok</b>  3) přetáhni hráče, kam mají běžet  4) <b>Přehrát animaci</b>.</p>`}
    ${preview ? html`<${BoardView} board=${board} autoplay />` : html`<div class="board">
      <${BoardSVG} svgRef=${svgRef} half=${board.half} vert=${vert} step=${step} prev=${si > 0 ? board.steps[si - 1] : null} idp=${idp} sel=${sel} interactive onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp}>
        ${draft && html`<${Drawing} d=${draft} idp=${idp} />`}
      <//>
    </div>`}
    ${!preview && html`<div class="bprops">
      ${selObj ? html`
        ${selKind === 'player' && selObj.team !== 'ball' && html`
          <${Field} label="Hráč ze soupisky"><${Sel} value=${selObj.pid || ''} placeholder="—" onChange=${(v) => { const pl = S.d.players[v]; updAll(sel, (o) => { o.pid = v || null; if (pl) { o.name = (pl.name || '').trim().split(/\s+/).slice(-1)[0]; if (pl.number) o.number = String(pl.number); } }); }} options=${playersInScope().map((pl) => [pl.id, pl.name])} ariaLabel="Hráč ze soupisky" /><//>
          <${Field} label="Číslo"><input class="inp inp-xs" value=${selObj.number} onChange=${(e) => updAll(sel, (o) => (o.number = e.target.value.slice(0, 3)))} /><//>
          <${Field} label="Popisek"><input class="inp" value=${selObj.name} placeholder="např. Obránce" onChange=${(e) => updAll(sel, (o) => (o.name = e.target.value.slice(0, 24)))} /><//>
          <${Field} label="Tým"><${Sel} value=${selObj.team} onChange=${(v) => updAll(sel, (o) => (o.team = v))} options=${[['A', 'Červení'], ['B', 'Bílí'], ['D', 'Modří'], ['E', 'Zelení'], ['C', 'Trenér / neutrální']]} /><//>`}
        ${selKind === 'equipment' && html`
          <${Field} label="Natočení"><input type="range" min="0" max="345" step="15" value=${selObj.rotation || 0} onInput=${(e) => updSel((o) => (o.rotation = Number(e.target.value)))} /><//>
          <${Field} label="Velikost"><input type="range" min="0.5" max="2" step="0.1" value=${selObj.scale || 1} onInput=${(e) => updSel((o) => (o.scale = Number(e.target.value)))} /><//>`}
        ${selKind === 'drawing' && selObj.type === 'text' && html`<${Field} label="Text"><input class="inp" value=${selObj.text} onChange=${(e) => updSel((o) => (o.text = e.target.value.slice(0, 60)))} /><//>`}
        <${Btn} small kind="danger" icon="trash" onClick=${removeSel}>Odebrat<//>
      ` : html`<span class="muted small">${tool === 'select' ? 'Klepni na prvek a posuň ho. Šipky kresli tahem prstem nebo myší.' : DRAW_TOOLS[tool] ? 'Táhni po hřišti.' : 'Klepni na hřiště pro vložení.'}</span>`}
    </div>`}
    ${!preview && html`<div class="bstep-edit">
      <${Field} label="Název kroku"><input class="inp" value=${step.name} onChange=${(e) => { const nb = clone(board); nb.steps[si].name = e.target.value; commit(nb); }} /><//>
      <div class="row gap-s">
        <${Btn} small icon="up" title="Krok dříve" onClick=${() => moveStep(-1)} disabled=${si === 0} />
        <${Btn} small icon="down" title="Krok později" onClick=${() => moveStep(1)} disabled=${si === board.steps.length - 1} />
        <${Btn} small kind="danger" icon="trash" onClick=${delStep} disabled=${board.steps.length < 2}>Smazat krok<//>
      </div>
    </div>`}
  </div>`;
}
