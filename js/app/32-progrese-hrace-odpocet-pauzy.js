"use strict";
/* ============================================================
   32 · PROGRESE HRÁČE, ODPOČET PAUZY, UPOZORNĚNÍ NA PŘETÍŽENÍ, VIDEO
   ============================================================ */

/* ---------- historie výkonu u cviku ---------- */
const compactSet = (x) => Object.fromEntries(['kg', 'reps', 'rir', 'rpe', 'sec', 'ms'].filter((k) => num(x[k]) != null).map((k) => [k, num(x[k])]));
const isDoneSet = (x) => x && x.done !== false && (num(x.reps) != null || num(x.kg) != null || num(x.sec) != null);
function perfHistory(pid, name, excludeSid) {
  const n = normName(name); if (!n) return [];
  const out = []; const seen = new Set();
  for (const r of resultsOf(pid)) {
    if (!r || r.pid !== pid || !r.log || r.sessionId === excludeSid) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = effectiveEx(e0, pid) || e0; if (normName(e.name) !== n) continue;
      const sets = (r.log[e0.id] || []).filter(isDoneSet).map(compactSet);
      if (sets.length && !seen.has(r.sessionId)) { seen.add(r.sessionId); out.push({ date: r.date || s.date || '', sid: r.sessionId, sets }); }
    }
  }
  const c = S.mode === 'portal' && myPx() && myPx().card;
  for (const h of (c && c.perf && c.perf[n]) || []) if (h && h.sid !== excludeSid && !seen.has(h.sid)) { seen.add(h.sid); out.push(h); }
  return out.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
/* pro hráčskou kartu: poslední 4 tréninky u 30 naposledy cvičených cviků */
function perfCard(pid) {
  const by = {}; const from = addDays(today(), -180);
  for (const r of resultsOf(pid)) {
    if (!r || r.pid !== pid || !r.log) continue;
    const s = S.d.sessions[r.sessionId]; if (!s) continue;
    const date = r.date || s.date || ''; if (date < from) continue;
    for (const b of s.blocks || []) for (const e0 of b.exercises || []) {
      const e = effectiveEx(e0, pid) || e0; const sets = (r.log[e0.id] || []).filter(isDoneSet).slice(0, 8).map(compactSet);
      if (!sets.length) continue; const n = normName(e.name);
      (by[n] = by[n] || []).push({ date, sid: r.sessionId, name: e.name, sets });
    }
  }
  return Object.fromEntries(Object.entries(by).map(([n, l]) => [n, l.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)]).sort((a, b) => b[1][0].date.localeCompare(a[1][0].date)).slice(0, 30));
}
function sessBest(sets) {
  const d = (sets || []).filter(isDoneSet);
  const e = Math.max(0, ...d.map((x) => e1rmLog(x) || 0)); if (e) return { v: e, kind: 'e1rm' };
  const kg = Math.max(0, ...d.map((x) => num(x.kg) || 0)); if (kg) return { v: kg, kind: 'kg' };
  const r = Math.max(0, ...d.map((x) => num(x.reps) || 0)); if (r) return { v: r, kind: 'reps' };
  const sc = Math.max(0, ...d.map((x) => num(x.sec) || 0)); if (sc) return { v: sc, kind: 'sec' };
  return null;
}
const bestTxt = (b) => (!b ? '—' : b.kind === 'e1rm' ? '≈1RM ' + fmtNum(b.v, 1) + ' kg' : b.kind === 'kg' ? fmtNum(b.v, 1) + ' kg' : b.kind === 'reps' ? b.v + ' op.' : b.v + ' s');
function improveStreak(hist) {
  let n = 0;
  for (let i = 0; i < hist.length - 1; i++) { const a = sessBest(hist[i].sets), b = sessBest(hist[i + 1].sets); if (a && b && a.kind === b.kind && a.v > b.v + 0.2) n++; else break; }
  return n;
}
function setsTxt(sets) {
  const d = (sets || []).filter(isDoneSet); if (!d.length) return '';
  const kgs = [...new Set(d.map((x) => num(x.kg)).filter((v) => v != null))];
  let t;
  if (kgs.length === 1 && d.every((x) => num(x.reps) != null)) t = `${fmtNum(kgs[0], 1)} kg × ${d.map((x) => x.reps).join(', ')}`;
  else if (kgs.length) t = d.map((x) => `${num(x.kg) != null ? fmtNum(num(x.kg), 1) : '–'}×${num(x.reps) ?? '–'}`).join(', ');
  else if (d.some((x) => num(x.sec) != null)) t = d.map((x) => (num(x.sec) != null ? x.sec + ' s' : '')).filter(Boolean).join(', ');
  else t = d.map((x) => x.reps).join(', ') + ' op.';
  const rirs = d.map((x) => num(x.rir)).filter((v) => v != null); const rpes = d.map((x) => num(x.rpe)).filter((v) => v != null);
  return t + (rirs.length ? ' · RIR ' + Math.min(...rirs) : rpes.length ? ' · RPE ' + Math.max(...rpes) : '');
}

/* ---------- cíl na dnešek: dvojitá progrese (opakování → váha) ---------- */
function repRange(e) { const r = String((((e && e.sets) || [])[0] || {}).reps || ''); const m = r.match(/(\d+)\s*[-–]\s*(\d+)/); if (m) return [num(m[1]), num(m[2])]; const n = num(r); return n ? [n, n] : null; }
/* rozsah opakování „8–12“: stejný u všech sérií → ukáže se v poli u cviku i hráči */
const normRange = (v) => String(v || '').trim().replace(/\s*[-–]\s*/, '–');
const repRangeTxt = (sets) => { const r = (sets || []).map((x) => String((x && x.reps) || '')); return r.length && r.every((x) => x === r[0]) && /\d\s*[-–]\s*\d/.test(r[0]) ? normRange(r[0]) : ''; };
const repRangeOf = (e) => { const m = String((((e && e.sets) || [])[0] || {}).reps || '').match(/(\d+)\s*[-–]\s*(\d+)/); return m ? [num(m[1]), num(m[2])] : null; };
function rirTarget(e) { const m = String((e && e.targetRir) ?? '').match(/\d+(?:[.,]\d+)?/g); if (m) { const a = m.map((x) => num(x)); return [Math.min(...a), Math.max(...a)]; } if (e && num(e.targetRpe)) { const r = 10 - num(e.targetRpe); return [r, r]; } return null; }
const actualRir = (x) => (num(x.rir) != null ? num(x.rir) : num(x.rpe) != null ? 10 - num(x.rpe) : null);
const kgStep = (kg) => (kg >= 40 ? 2.5 : kg >= 12 ? 2 : 1);
const roundKg = (kg) => (kg >= 20 ? roundPlate(kg) : Math.round(kg));
function progressTarget(e, hist) {
  const last = hist && hist[0]; if (!last) return null;
  const tr = trackOf(e);
  const sets = last.sets.filter(isDoneSet); if (!sets.length) return null;
  const prescribed = ((e && e.sets) || []).some((x) => num(x.pct) || num(x.weightKg) || num(x.bwx));
  const range = repRange(e), rt = rirTarget(e);
  if (tr.includes('kg') && sets.some((x) => num(x.kg))) {
    const top = Math.max(...sets.map((x) => num(x.kg) || 0));
    const atTop = sets.filter((x) => num(x.kg) === top);
    const minReps = Math.min(...atTop.map((x) => num(x.reps) || 0)), bestReps = Math.max(...atTop.map((x) => num(x.reps) || 0));
    const rirs = atTop.map(actualRir).filter((v) => v != null);
    const tooHard = rt && rirs.length && Math.min(...rirs) < rt[0] - 1;
    const tooEasy = rt && rirs.length && Math.min(...rirs) > rt[1] + 1;
    if (deloadActive()) { const kg = roundKg(top * 0.85); return { kg: prescribed ? null : kg, reps: minReps || null, label: `Lehčí týden: ~${fmtNum(kg, 1)} kg, soustřeď se na techniku` }; }
    if (prescribed) return { beat: true, label: `Překonej minule: ${fmtNum(top, 1)} kg × ${bestReps}` };
    const lo = range ? range[0] : null, hi = range ? range[1] : null;
    const hitTop = hi ? minReps >= hi : lo ? minReps >= lo + 2 : minReps >= 10;
    if (!tooHard && (hitTop || tooEasy)) { const kg = roundKg(top + kgStep(top) * (tooEasy && hitTop ? 2 : 1)); const reps = lo || Math.max(1, minReps - 2); return { kg, reps, up: true, label: `Přidej váhu: ${fmtNum(kg, 1)} kg × ${reps}${hi && hi !== lo ? '–' + hi : ''}` }; }
    const reps = tooHard ? minReps : Math.min(hi || 99, minReps + 1);
    return { kg: top, reps, label: tooHard ? `Zopakuj ${fmtNum(top, 1)} kg × ${reps} — minule to bylo moc těžké` : `Stejná váha, o opakování víc: ${fmtNum(top, 1)} kg × ${reps}` };
  }
  if (tr.includes('sec') && sets.some((x) => num(x.sec))) { const b = Math.max(...sets.map((x) => num(x.sec) || 0)); return { sec: b + 5, label: `Zkus ${b + 5} s (minule ${b} s)` }; }
  if (tr.includes('reps')) { const b = Math.max(0, ...sets.map((x) => num(x.reps) || 0)); if (b) { const t = b + 1; return { reps: t, label: `Zkus ${t} opakování (minule ${b})` }; } }
  return null;
}
function cmpSet(x, prev) {
  if (!x || !prev || !isDoneSet(x)) return null;
  const a = e1rmLog(x), b = e1rmLog(prev);
  let d = null, u = '';
  if (a && b) { d = a - b; u = 'kg'; } else if (num(x.kg) && num(prev.kg) && num(x.reps) === num(prev.reps)) { d = num(x.kg) - num(prev.kg); u = 'kg'; }
  else if (num(x.reps) != null && num(prev.reps) != null && num(x.kg) === num(prev.kg)) { d = num(x.reps) - num(prev.reps); u = 'op.'; }
  else if (num(x.sec) != null && num(prev.sec) != null) { d = num(x.sec) - num(prev.sec); u = 's'; }
  if (d == null) return null;
  return { up: d > 0.2, down: d < -0.2, d, u };
}
function ProgressHint({ hist, tgt }) {
  const last = hist && hist[0]; const streak = improveStreak(hist || []);
  if (!last && !tgt) return html`<div class="prog-h"><span class="prog-new">Poprvé — zapiš, co dáš. Příště ti aplikace řekne, kolik přidat.</span></div>`;
  return html`<div class="prog-h">
    ${last && html`<span class="muted small">Minule ${fmtShort(last.date)}: ${setsTxt(last.sets)}</span>`}
    ${tgt && html`<span class=${cls('prog-t', tgt.up && 'prog-up')}><${Icon} n=${tgt.up ? 'up' : 'trophy'} size=${13} /> ${tgt.label}</span>`}
    ${streak >= 2 && html`<span class="prog-s">${streak}× v řadě lepší</span>`}
  </div>`;
}

/* ---------- upozornění na přetížení / moc lehkou sérii ---------- */
function setFeedback(e, x) {
  if (!x || !x.done) return null;
  const kg = num(x.kg); const rt = rirTarget(e); const a = actualRir(x);
  const vt = num(e.targetVel), ms = num(x.ms);
  if (vt && ms && ms < vt - 0.1 && kg) return { kind: 'hard', next: roundKg(kg * 0.95), msg: `Rychlost ${fmtNum(ms, 2)} m/s je pod cílem ${fmtNum(vt, 2)}. Další sérii uber` };
  if (a == null) return null;
  if (rt) {
    if (a < rt[0] - 1 || (a === 0 && rt[0] >= 1)) { const diff = rt[0] - a; return { kind: 'hard', next: kg ? Math.max(roundKg(kg * 0.85), roundKg(kg * (1 - 0.035 * diff))) : null, msg: `Moc těžké (RIR ${a}, plán ${rt[0] === rt[1] ? rt[0] : rt[0] + '–' + rt[1]}). Další sérii uber` }; }
    if (a > rt[1] + 1) { const diff = a - rt[1]; return { kind: 'easy', next: kg ? Math.min(roundKg(kg * 1.1), roundKg(kg * (1 + 0.025 * diff))) : null, msg: `Lehké (RIR ${a}, plán ${rt[0] === rt[1] ? rt[0] : rt[0] + '–' + rt[1]}). Další sérii můžeš přidat` }; }
    return null;
  }
  if (a === 0) return { kind: 'hard', next: kg ? roundKg(kg * 0.93) : null, msg: 'Šel jsi do selhání (RIR 0). Další sérii uber' };
  return null;
}
/* úprava další série po zápisu (KioskGym i vlastní trénink) */
function applyFeedback(e, arr, k, changed) {
  const st = arr[k]; const fb = setFeedback(e, st);
  arr[k] = { ...st, flag: fb ? fb.kind : null };
  const nx = arr[k + 1];
  if (fb && fb.next && nx && !nx.done && num(nx.kg) !== fb.next && (changed.done || 'rir' in changed || 'rpe' in changed || 'ms' in changed)) {
    const was = num(st.kg); let n = 0;
    for (let j = k + 1; j < arr.length; j++) { const y = arr[j]; if (y.done) break; if (j === k + 1 || num(y.kg) === was || y.kg === '' || y.kg == null) { arr[j] = { ...y, kg: fb.next }; n++; } }
    toast(fb.kind === 'hard' ? `${n > 1 ? 'Zbývající série upraveny' : 'Další série upravena'} na ${fmtNum(fb.next, 1)} kg` : `${n > 1 ? 'Zbývající série' : 'Další série'}: zkus ${fmtNum(fb.next, 1)} kg`, fb.kind === 'hard' ? 'warn' : 'ok');
  }
  return fb;
}

/* ---------- odpočet pauzy ---------- */
const REST = { end: 0, total: 0, label: '', fired: false, l: new Set() };
const REST_DEF = { me: 180, he: 150, rm: 90, gpp: 45, de: 60, cars: 20, pails: 30, pimas: 45, himas: 45 };
const restFor = (e) => num(e && e.restSeconds) || REST_DEF[methodOf(e || {})] || (trackOf(e).includes('sec') && !trackOf(e).includes('kg') ? 30 : 90);
function startRest(sec, label) { if (!sec) return; REST.end = Date.now() + sec * 1000; REST.total = sec; REST.label = label || ''; REST.fired = false; REST.l.forEach((f) => f()); }
function stopRest() { REST.end = 0; REST.l.forEach((f) => f()); }
/* jeden zvukový kontext odemčený prvním ťuknutím – iPhone jinak zvuk mimo dotyk nepustí (a vibrace z webu neumí vůbec) */
let BEEP_CTX = null;
const beepCtx = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!BEEP_CTX) BEEP_CTX = new A(); if (BEEP_CTX.state === 'suspended') BEEP_CTX.resume().catch(() => {}); return BEEP_CTX; };
document.addEventListener('pointerdown', () => { if (REST.end || document.querySelector('.lf-chk, .k-done')) beepCtx(); }, { passive: true });
function restBeep() { try { const ctx = beepCtx(); if (!ctx) return; [0, 0.25].forEach((t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.22); }); } catch {} }
function RestTimer() {
  const [, f] = useState(0);
  useEffect(() => { const l = () => f((x) => x + 1); REST.l.add(l); const t = setInterval(() => { if (REST.end) f((x) => x + 1); }, 250); return () => { REST.l.delete(l); clearInterval(t); }; }, []);
  if (!REST.end) return null;
  const left = Math.max(0, Math.ceil((REST.end - Date.now()) / 1000));
  if (left === 0 && !REST.fired) { REST.fired = true; try { navigator.vibrate && navigator.vibrate([250, 120, 250]); } catch {} restBeep(); }
  if (left === 0 && Date.now() - REST.end > 8000) { REST.end = 0; return null; }
  const pct = REST.total ? (1 - left / REST.total) * 100 : 100;
  return html`<div class=${cls('rest', left === 0 && 'rest-go')} role="timer" aria-live="polite">
    <div class="rest-bar"><i style=${`width:${pct}%`}></i></div>
    <div class="rest-in"><${Icon} n="clock" size=${18} /><div class="grow"><b>${left ? `Pauza ${Math.floor(left / 60)}:${pad(left % 60)}` : 'Pauza skončila — další série!'}</b>${REST.label && html`<span class="muted small">${REST.label}</span>`}</div>
      ${left > 0 && html`<${Btn} small onClick=${() => { REST.end += 30000; REST.total += 30; f((x) => x + 1); }}>+30 s<//>`}
      <${Btn} small kind=${left ? 'ghost' : 'primary'} onClick=${stopRest}>${left ? 'Přeskočit' : 'OK'}<//></div>
  </div>`;
}

/* ---------- souhrn po tréninku ---------- */
function summaryItems(pid, exs, excludeSid) {
  return exs.filter((x) => x.name && (x.sets || []).some(isDoneSet)).map((x) => {
    const hist = perfHistory(pid, x.name, excludeSid);
    const tb = sessBest(x.sets), lb = hist[0] ? sessBest(hist[0].sets) : null;
    const allBest = Math.max(0, ...hist.map((h) => { const b = sessBest(h.sets); return b && tb && b.kind === tb.kind ? b.v : 0; }));
    const st = !lb || !tb || lb.kind !== tb.kind ? 'new' : tb.v > lb.v + 0.2 ? 'up' : tb.v < lb.v - 0.2 ? 'down' : 'same';
    return { name: x.name, tb, lb, st, pr: tb && hist.length && tb.v > allBest + 0.2, d: tb && lb && tb.kind === lb.kind ? tb.v - lb.v : null };
  });
}
function WorkoutSummary({ items }) {
  if (!items.length) return null;
  const cmp = items.filter((i) => i.st !== 'new'); const up = items.filter((i) => i.st === 'up').length; const prs = items.filter((i) => i.pr).length;
  const head = !cmp.length ? 'První zápis — příště už uvidíš, o kolik ses zlepšil.' : up === cmp.length ? (cmp.length > 1 ? `Paráda! Zlepšil ses ve všech ${cmp.length} cvicích.` : 'Paráda! Zlepšil ses.') : up ? `Zlepšil ses v ${up} z ${cmp.length} ${cmp.length >= 5 ? 'cviků' : 'cviků'}.` : 'Dnes bez zlepšení — nevadí, příště to přijde. Hlavně kvalitně a bez bolesti.';
  const unit = (i) => (i.tb.kind === 'e1rm' || i.tb.kind === 'kg' ? ' kg' : i.tb.kind === 'reps' ? ' op.' : ' s');
  return html`<div class="card wsum">
    ${(up > 0 || prs > 0) && html`<div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => html`<i style=${`--i:${i}`}></i>`)}</div>`}
    <div class="row gap-s"><${Icon} n="trophy" size=${22} cls=${up ? 'tone-ok' : 'muted'} /><b class="grow">${head}</b>${prs > 0 && html`<${Pill} tone="ok">${prs}× osobák<//>`}</div>
    <div class="list">${items.map((i) => html`<div class="list-row"><span class=${'wsum-i wsum-' + i.st}>${i.st === 'up' ? '▲' : i.st === 'down' ? '▼' : i.st === 'same' ? '=' : '•'}</span><span class="grow">${i.name}</span>
      <span class="tnum small">${bestTxt(i.tb)}${i.d != null && Math.abs(i.d) > 0.2 ? html` <b class=${i.d > 0 ? 'tone-ok' : 'tone-bad'}>${i.d > 0 ? '+' : ''}${fmtNum(i.d, 1)}${unit(i)}</b>` : ''}${i.pr ? html` <${Pill} tone="ok">PR<//>` : ''}</span></div>`)}</div>
  </div>`;
}
function SessionSummary({ pid, s, sid }) {
  const r = S.d.results[`${sid}_${pid}`]; if (!r || !r.log) return null;
  const exs = (s.blocks || []).flatMap((b) => (b.exercises || []).map((e0) => { const e = effectiveEx(e0, pid); return e ? { name: e.name, sets: r.log[e0.id] || [] } : null; }).filter(Boolean));
  return html`<${WorkoutSummary} items=${summaryItems(pid, exs, sid)} />`;
}
/* hráčský profil: jak se zlepšuju */
function ProgressList({ pid, c }) {
  const names = [...new Set([...Object.values((c && c.perf) || {}).map((l) => (l[0] || {}).name).filter(Boolean)])];
  const rows = names.map((n) => { const h = perfHistory(pid, n); const a = h[0] && sessBest(h[0].sets), b = h[h.length - 1] && sessBest(h[h.length - 1].sets); return { n, h, a, b, d: a && b && a.kind === b.kind && h.length > 1 ? a.v - b.v : null, streak: improveStreak(h) }; }).filter((r) => r.a).sort((x, y) => (y.h[0].date || '').localeCompare(x.h[0].date || '')).slice(0, 10);
  if (!rows.length) return null;
  return html`<${Card} title="Jak se zlepšuju" eyebrow="Posledních až 4 tréninky u každého cviku">
    <div class="list">${rows.map((r) => html`<div class="list-row"><span class="grow"><b>${r.n}</b><span class="muted small"> · ${fmtShort(r.h[0].date)}</span></span>
      <span class="tnum small">${bestTxt(r.a)}${r.d != null && Math.abs(r.d) > 0.2 ? html` <b class=${r.d > 0 ? 'tone-ok' : 'tone-bad'}>${r.d > 0 ? '▲ +' : '▼ '}${fmtNum(r.d, 1)}</b>` : ''}${r.streak >= 2 ? html` <span class="prog-s">${r.streak}× v řadě</span>` : ''}</span></div>`)}</div>
  <//>`;
}

/* ---------- video přímo v aplikaci ---------- */
function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,})/); return m ? m[1] : null; }
function VideoModal({ url, title, onClose }) {
  const id = ytId(url); const short = /shorts\//.test(url); const file = /\/_blob\/|\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
  return html`<${Modal} wide title=${title || 'Video'} onClose=${onClose}>
    ${id ? html`<div class=${cls('vid-w', short && 'vid-short')}><iframe src=${`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&modestbranding=1`} title=${title || 'Video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen=${true} referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      : file ? html`<video class="vid-f" src=${url} controls playsinline preload="metadata"></video>` : null}
    <div class="row gap-s wrap"><a class="btn btn-ghost" href=${url} target="_blank" rel="noopener"><${Icon} n="link" size=${15} /><span>${id ? 'Otevřít na YouTube' : 'Otevřít v novém okně'}</span></a>${id && html`<span class="muted small">Když se video tady nepřehraje, otevři ho tímto tlačítkem.</span>`}</div>
  <//>`;
}
