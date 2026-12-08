"use strict";
/* ============================================================
   22 · PDF ZPRÁVY — hráč (rodiče / lékař / trenér), případ, fyzio
   ============================================================ */
const loadedScripts = {};
function loadScript(src) {
  if (!loadedScripts[src]) loadedScripts[src] = new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => { delete loadedScripts[src]; rej(new Error('load ' + src)); }; document.head.appendChild(el); });
  return loadedScripts[src];
}
async function htmlToPdf(el, filename) {
  await Promise.all([loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'), loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
  const scale = 2;
  const canvas = await window.html2canvas(el, { scale, backgroundColor: '#ffffff', logging: false, useCORS: false });
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const PW = 595.28, PH = 841.89, M = 28;
  const pxPerPt = canvas.width / (PW - 2 * M);
  const pageH = Math.floor((PH - 2 * M) * pxPerPt);
  const top0 = el.getBoundingClientRect().top;
  const breaks = [...el.querySelectorAll('.pdf-blk')].map((b) => Math.round((b.getBoundingClientRect().top - top0) * scale)).filter((y) => y > 0).sort((a, b) => a - b);
  let y = 0, page = 0;
  while (y < canvas.height - 4) {
    let end = Math.min(y + pageH, canvas.height);
    if (end < canvas.height) { const cand = breaks.filter((b) => b > y + pageH * 0.35 && b <= end); if (cand.length) end = cand[cand.length - 1]; }
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = end - y;
    const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(canvas, 0, y, canvas.width, end - y, 0, 0, canvas.width, end - y);
    if (page) pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', M, M, PW - 2 * M, (end - y) / pxPerPt);
    pdf.setFontSize(8); pdf.setTextColor(140); pdf.text(`${page + 1}`, PW - M, PH - 12, { align: 'right' });
    y = end; page++;
  }
  const blob = pdf.output('blob');
  S.lastPdf = { filename, size: blob.size, pages: page };
  if (DOWNLOADS) {
    try { await DOWNLOADS.save({ filename, data: blob }); toast('PDF připraveno ke stažení'); return true; }
    catch (e) { if (e && e.code === 'dismissed') return false; }
  }
  toast('Stahování souborů se nepodařilo spustit.', 'warn');
  return false;
}
const PDF_STATE = { open: null, l: null };
function openPdf(kind, args) { PDF_STATE.open = { kind, args }; PDF_STATE.l && PDF_STATE.l(); }
const exportPlayerPdf = (pid, audience) => openPdf('player', { pid, audience });
const exportCasePdf = (id) => openPdf('case', { id });
const exportPhysioPdf = (from, to) => openPdf('physio', { from, to });
const exportSeasonPdf = (pid) => openPdf('season', { pid });
const exportTrainingsPdf = (pid) => openPdf('trainings', { pid });
function PdfHost() {
  const [, f] = useState(0);
  useEffect(() => { PDF_STATE.l = () => f((x) => x + 1); }, []);
  const o = PDF_STATE.open; if (!o) return null;
  return html`<${PdfPreview} o=${o} onClose=${() => { PDF_STATE.open = null; f((x) => x + 1); }} />`;
}
function PdfPreview({ o, onClose }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [aud, setAud] = useState(o.args.audience || 'coach');
  const [per, setPer] = useState('30');
  const title = o.kind === 'season' ? 'Vývoj za sezónu' : o.kind === 'trainings' ? 'Tréninky za období' : o.kind === 'player' ? `Zpráva · ${playerName(o.args.pid)}` : o.kind === 'case' ? 'Zpráva o zranění' : 'Zpráva fyzia';
  const fname = o.kind === 'season' || o.kind === 'trainings' ? `${o.kind === 'season' ? 'sezona' : 'treninky'}-${(playerName(o.args.pid) || 'hrac').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^w]+/g, '-')}-${today()}.pdf` : o.kind === 'player' ? `zprava-${(playerName(o.args.pid) || 'hrac').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-')}-${today()}.pdf` : o.kind === 'case' ? `zraneni-${today()}.pdf` : `fyzio-${o.args.from}-${o.args.to}.pdf`;
  const go2 = async () => { setBusy(true); try { await htmlToPdf(ref.current, fname); } catch (e) { console.warn(e); toast('PDF se nepodařilo vytvořit (knihovna se nenačetla).', 'bad'); } setBusy(false); };
  return html`<${Modal} full title=${title} onClose=${onClose} footer=${html`
    ${o.kind === 'player' && html`<${Seg} small value=${aud} onChange=${setAud} options=${[['parents', 'Pro rodiče'], ['coach', 'Pro trenéra'], ...(canMed() ? [['doctor', 'Pro lékaře']] : [])]} />`}
    ${o.kind === 'trainings' && html`<${Seg} small value=${per} onChange=${setPer} options=${PDF_PERIODS} />`}
    <span class="grow"></span><${Btn} onClick=${onClose}>Zavřít<//><${Btn} kind="primary" icon="download" disabled=${busy} onClick=${go2}>${busy ? 'Vytvářím PDF…' : 'Stáhnout PDF'}<//>`}>
    <div class="pdf-wrap"><div class="pdf-page" ref=${ref}>
      ${o.kind === 'player' && html`<${PlayerReport} pid=${o.args.pid} audience=${aud} />`}
      ${o.kind === 'case' && html`<${CaseReport} id=${o.args.id} />`}
      ${o.kind === 'season' && html`<${SeasonReport} pid=${o.args.pid} />`}
      ${o.kind === 'trainings' && html`<${TrainingsReport} pid=${o.args.pid} per=${per} />`}
      ${o.kind === 'physio' && html`<${PhysioReport} from=${o.args.from} to=${o.args.to} />`}
    </div></div>
  <//>`;
}
function PdfHead({ title, sub }) {
  return html`<header class="pdf-h pdf-blk"><div><div class="pdf-club">${cfg().name || 'FBC Strakonice'}</div><h1>${title}</h1>${sub && html`<div class="pdf-sub">${sub}</div>`}</div><div class="pdf-date">${fmtDate(today(), { year: true })}<br />${staffName(S.me.id)}</div></header>`;
}
const PSec = ({ title, children }) => html`<section class="pdf-sec pdf-blk"><h2>${title}</h2>${children}</section>`;
function PlayerReport({ pid, audience }) {
  const p = S.d.players[pid]; if (!p) return html`<p>Hráč nenalezen.</p>`;
  const med = canMed();
  const showLoad = audience !== 'parents';
  const m = maturity(pid);
  const defs = testDefs().filter((d) => d.better !== 'none');
  const tests = defs.map((d) => ({ d, l: latestTest(pid, d.id), b: bestTest(pid, d) })).filter((x) => x.l);
  const lower = relStrength(pid, 'lower'), upper = relStrength(pid, 'upper');
  const at = attendanceStats(pid);
  const ls = loadSummary(pid);
  const hist = wellnessHistory(pid, 28).filter((h) => h.score != null);
  const wAvg = hist.length ? hist.reduce((a, h) => a + h.score, 0) / hist.length : null;
  const cases = Object.values(S.d.med).filter((c) => c.pid === pid && c.kind !== 'nemoc').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const auto = autoProfile(pid);
  const goals = p.goals || [];
  const lim = (() => { const mv = (S.d.cards[pid] || {}).movement || {}; return JOINTS.map((j) => ({ j, ...jointStatus(mv, j) })).filter((x) => x.status === 'pain' || x.status === 'limited'); })();
  return html`<div>
    <${PdfHead} title=${p.name} sub=${[catById(p.cat).name, p.position, p.number && '#' + p.number, p.birth ? 'nar. ' + fmtDate(p.birth, { year: true }) : p.year].filter(Boolean).join(' · ')} />
    <div class="pdf-kpis pdf-blk">
      <div><b>${AVAIL[availability(pid)].label}</b><span>Dostupnost${p.avail && p.avail.note ? ' · ' + p.avail.note : ''}</span></div>
      <div><b>${at.pct != null ? Math.round(at.pct * 100) + ' %' : '—'}</b><span>Docházka 60 dní (${at.present}/${at.total})</span></div>
      <div><b>${wAvg != null ? fmtNum(wAvg, 1) + ' / 5' : '—'}</b><span>Průměrná připravenost 28 dní</span></div>
      ${showLoad && html`<div><b>${ls.acwr ? fmtNum(ls.acwr, 2) : '—'}</b><span>Poměr zátěže ACWR (0,8–1,3)</span></div>`}
    </div>
    ${typeof PdfCondition === 'function' && html`<${PdfCondition} pid=${pid} audience=${audience} />`}
    ${!!(auto.strengths.length || auto.weaknesses.length || (p.strengths || []).length || (p.weaknesses || []).length) && html`<${PSec} title="Silné stránky a na čem pracujeme"><div class="pdf-2">
      <ul>${[...(p.strengths || []).map((x) => x.text), ...auto.strengths].slice(0, 8).map((t) => html`<li>${t}</li>`)}</ul>
      <ul>${[...(p.weaknesses || []).map((x) => x.text), ...auto.weaknesses].slice(0, 8).map((t) => html`<li>${t}</li>`)}</ul></div><//>`}
    ${goals.length > 0 && html`<${PSec} title="Individuální cíle"><ul>${goals.map((g) => html`<li>${g.done ? '✓ ' : ''}${g.text}<span class="pdf-m"> · ${g.area || ''} · od ${fmtShort(g.date)}</span></li>`)}</ul><//>`}
    ${false && (tests.length > 0 || lower.rel || upper.rel) && html`<${PSec} title="Testy"><table class="pdf-t"><thead><tr><th>Test</th><th>Poslední</th><th>Nejlepší</th><th>Datum</th></tr></thead><tbody>
      ${lower.rel && html`<tr><td>Relativní síla · dolní (${lower.entry.exercise})</td><td>${fmtNum(lower.rel, 2)} × BW</td><td>${fmtNum(lower.rm, 1)} kg</td><td>${fmtShort(lower.entry.date)}</td></tr>`}
      ${upper.rel && html`<tr><td>Relativní síla · horní (${upper.entry.exercise})</td><td>${fmtNum(upper.rel, 2)} × BW</td><td>${fmtNum(upper.rm, 1)} kg</td><td>${fmtShort(upper.entry.date)}</td></tr>`}
      ${tests.map(({ d, l, b }) => html`<tr><td>${d.name}</td><td>${fmtNum(num(l.value), 2)} ${d.unit}</td><td>${fmtNum(b, 2)} ${d.unit}</td><td>${fmtShort(l.date)}</td></tr>`)}
    </tbody></table><//>`}
    ${false && m && (m.h || m.mo != null) && html`<${PSec} title="Růst a dospívání"><p>Výška ${m.h ? fmtNum(m.h, 1) + ' cm' : '—'}${m.gv ? ` · rychlost růstu ${fmtNum(m.gv.cmYr, 1)} cm/rok` : ''}${m.mo != null ? ` · ${MAT_STATUS[m.status][1]} (odhad ${m.mo > 0 ? '+' : ''}${fmtNum(m.mo, 1)} roku, ${m.method})` : ''}.</p>
      ${m.risk && html`<p><b>Doporučení pro období růstu:</b></p><ul>${PHV_ADVICE.slice(0, 4).map((a) => html`<li>${a}</li>`)}</ul>`}<//>`}
    ${med && cases.length > 0 && html`<${PSec} title="Zdravotní záznamy">${cases.slice(0, audience === 'doctor' ? 10 : 3).map((c) => html`<div class="pdf-case">
      <b>${fmtDate(c.date, { year: true })} · ${c.area}${c.side ? ' ' + c.side : ''} — ${c.diagnosis || c.type}</b>
      <div class="pdf-m">${c.status === 'closed' ? `Uzavřeno ${fmtShort(c.closedAt)} · ${caseDaysLost(c)} dní mimo` : `Aktivní · fáze ${c.stage || 1}/6 ${RTP_STAGES[(c.stage || 1) - 1].label}${c.expectedReturn ? ' · návrat ~' + fmtShort(c.expectedReturn) : ''}`}</div>
      ${audience === 'doctor' && html`<div class="pdf-m">${[(INJ_CONTEXT.find((x) => x[0] === c.context) || [])[1], (INJ_CONTACT.find((x) => x[0] === c.contact) || [])[1], (INJ_ONSET.find((x) => x[0] === c.onset) || [])[1], (INJ_REC.find((x) => x[0] === c.recurrence) || [])[1], c.mechanism, c.osiics && 'OSIICS ' + c.osiics].filter(Boolean).join(' · ')}</div>`}
      ${c.plan && audience !== 'parents' && html`<div>Plán: ${c.plan}</div>`}
      ${c.status !== 'closed' && audience === 'parents' && c.availNote && html`<div>Omezení: ${c.availNote}</div>`}
    </div>`)}<//>`}
    ${audience !== 'coach' && typeof illList === 'function' && illList(pid).length > 0 && html`<${PSec} title="Nemoci">${illList(pid).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, audience === 'doctor' ? 10 : 3).map((c) => html`<div class="pdf-case"><b>${fmtDate(c.date, { year: true })} · ${c.name}</b><div class="pdf-m">${c.status === 'closed' ? `Uzdraven ${fmtShort(c.closedAt)} · ${illDays(c)} dní mimo` : `Nemocný${c.back ? ' · předpokládaný návrat ' + fmtShort(c.back) : ''}`}</div>${audience === 'doctor' && c.note && html`<div>${c.note}</div>`}</div>`)}<//>`}
    ${false && med && audience === 'doctor' && lim.length > 0 && html`<${PSec} title="Pohybové vyšetření — omezení"><ul>${lim.map((x) => html`<li><b>${x.j.label}:</b> ${[...x.pain, ...x.limited.filter((k) => !x.pain.includes(k))].map((k) => moveLabel(k).replace(x.j.label + ' ', '') + (x.pain.includes(k) ? ' (bolest)' : '')).join(', ')}</li>`)}</ul><//>`}
    ${audience === 'parents' && html`<p class="pdf-note pdf-blk">Zprávu připravil trenérský tým ${cfg().name || 'FBC Strakonice'}. Hodnoty testů a připravenosti slouží k plánování tréninku, nejsou lékařským posudkem. S dotazy se obraťte na trenéra kategorie.</p>`}
  </div>`;
}
function CaseReport({ id }) {
  const c = S.d.med[id]; if (!c) return html`<p>Případ nenalezen.</p>`;
  const p = S.d.players[c.pid] || {};
  return html`<div>
    <${PdfHead} title=${'Zpráva o zranění · ' + playerName(c.pid)} sub=${[catById(p.cat).name, p.birth ? 'nar. ' + fmtDate(p.birth, { year: true }) : p.year, p.height && p.height + ' cm', playerBW(c.pid) && fmtNum(playerBW(c.pid), 1) + ' kg'].filter(Boolean).join(' · ')} />
    <${PSec} title="Zranění"><table class="pdf-t"><tbody>
      ${[['Datum vzniku', fmtDate(c.date, { year: true })], ['Oblast', `${c.area}${c.side ? ' · ' + ({ L: 'levá', P: 'pravá', O: 'obě' })[c.side] : ''}`], ['Diagnóza / nález', c.diagnosis || '—'], ['Typ tkáně', c.type], ['Závažnost', c.severity || '—'], ['Kde', (INJ_CONTEXT.find((x) => x[0] === c.context) || [])[1] || '—'], ['Mechanismus', [(INJ_CONTACT.find((x) => x[0] === c.contact) || [])[1], c.mechanism].filter(Boolean).join(' · ') || '—'], ['Vznik', (INJ_ONSET.find((x) => x[0] === c.onset) || [])[1] || '—'], ['Nové / recidiva', (INJ_REC.find((x) => x[0] === c.recurrence) || [])[1] || '—'], ['OSIICS', c.osiics || '—'], ['Stav', c.status === 'closed' ? `Uzavřeno ${fmtDate(c.closedAt)} · ${caseDaysLost(c)} dní mimo` : `Fáze ${c.stage || 1}/6 · ${RTP_STAGES[(c.stage || 1) - 1].label} · ${caseDaysLost(c)}. den`], ['Očekávaný návrat', c.expectedReturn ? fmtDate(c.expectedReturn) : '—']].map(([k, v]) => html`<tr><th>${k}</th><td>${v}</td></tr>`)}
    </tbody></table><//>
    ${c.status !== 'closed' && html`<${PSec} title=${`Kritéria pro postup do fáze ${(c.stage || 1) + 1}`}><ul>${stageProgress(c).list.map((cr) => { const v = ((c.criteria || {})[c.stage || 1] || {})[cr.id] || {}; return html`<li>${v.ok ? '☑' : '☐'} ${cr.label}${v.value != null ? ` — ${fmtNum(v.value, 1)}${cr.kind === 'lsi' || cr.kind === 'pct' ? ' %' : '/10'}` : ''}</li>`; })}</ul><//>`}
    ${c.plan && html`<${PSec} title="Rehabilitační plán"><p class="pdf-pre">${c.plan}</p><//>`}
    ${(c.notes || []).length > 0 && html`<${PSec} title="Průběh"><table class="pdf-t"><thead><tr><th>Datum</th><th>Bolest</th><th>Zápis</th></tr></thead><tbody>${c.notes.map((n) => html`<tr><td>${fmtShort(n.date)}</td><td>${n.pain != null ? n.pain + '/10' : ''}</td><td>${n.text}</td></tr>`)}</tbody></table><//>`}
    <p class="pdf-note pdf-blk">Vypracoval: ${staffName(S.me.id)} (${myRoles().map((k) => roleDef(k).label).join(' · ')}). Dokument obsahuje zdravotní údaje — předávejte jen zákonnému zástupci a ošetřujícímu lékaři.</p>
  </div>`;
}
function PhysioReport({ from, to }) {
  const ps = olderInScope(); const pids = ps.map((p) => p.id);
  const cases = Object.entries(S.d.med).map(([id, m]) => ({ ...m, id })).filter((m) => pids.includes(m.pid) && m.kind !== 'nemoc');
  const active = cases.filter((m) => m.status !== 'closed').sort((a, b) => (a.stage || 1) - (b.stage || 1));
  const newIn = cases.filter((m) => m.date >= from && m.date <= to);
  const closedIn = cases.filter((m) => m.status === 'closed' && m.closedAt >= from && m.closedAt <= to);
  const ex = exposureHours(pids, from, to); const hrs = ex.training + ex.match;
  const tl = newIn.filter((m) => caseDaysLost(m) >= 1);
  const flags = ps.map((p) => ({ p, f: readinessFlag(p.id), m: maturity(p.id) })).filter((x) => x.f.tone === 'bad' || (x.f.w && x.f.w.pain && (x.f.w.pain.areas || []).length) || (x.m && x.m.risk));
  return html`<div>
    <${PdfHead} title="Zpráva fyzia" sub=${`${fmtDate(from)} – ${fmtDate(to)} · ${S.ui.cat === 'all' ? 'všechny kategorie' : catById(S.ui.cat).name}`} />
    <div class="pdf-kpis pdf-blk">
      <div><b>${active.length}</b><span>Aktivní případy</span></div>
      <div><b>${newIn.length}</b><span>Nová zranění v období</span></div>
      <div><b>${closedIn.length}</b><span>Návraty do hry</span></div>
      <div><b>${hrs > 0 ? fmtNum((tl.length / hrs) * 1000, 1) : '—'}</b><span>Incidence / 1000 h (${fmtNum(hrs, 0)} h)</span></div>
    </div>
    <${PSec} title="Aktivní případy"><table class="pdf-t"><thead><tr><th>Hráč</th><th>Zranění</th><th>Fáze</th><th>Den</th><th>Návrat</th><th>Kritéria</th></tr></thead><tbody>
      ${active.map((m) => { const pg = stageProgress(m); return html`<tr><td>${playerName(m.pid)}</td><td>${m.area}${m.side ? ' ' + m.side : ''} — ${m.diagnosis || m.type}</td><td>${m.stage || 1}/6 ${RTP_STAGES[(m.stage || 1) - 1].label}</td><td>${caseDaysLost(m)}</td><td>${m.expectedReturn ? fmtShort(m.expectedReturn) : '—'}</td><td>${pg.done}/${pg.total}</td></tr>`; })}
      ${!active.length && html`<tr><td colspan="6">Žádné aktivní případy.</td></tr>`}</tbody></table><//>
    ${newIn.length > 0 && html`<${PSec} title="Nová zranění v období"><ul>${newIn.map((m) => html`<li>${fmtShort(m.date)} · <b>${playerName(m.pid)}</b> · ${m.area} — ${m.diagnosis || m.type} · ${(INJ_CONTEXT.find((x) => x[0] === m.context) || [])[1] || ''}, ${(INJ_CONTACT.find((x) => x[0] === m.contact) || [])[1] || ''}</li>`)}</ul><//>`}
    ${closedIn.length > 0 && html`<${PSec} title="Návraty do hry"><ul>${closedIn.map((m) => html`<li>${fmtShort(m.closedAt)} · <b>${playerName(m.pid)}</b> · ${m.area} · ${caseDaysLost(m)} dní mimo</li>`)}</ul><//>`}
    ${flags.length > 0 && html`<${PSec} title="Ke sledování"><ul>${flags.map(({ p, f, m }) => html`<li><b>${p.name}</b>: ${[f.tone === 'bad' && (f.z != null ? `připravenost pod normálem (z ${zTxt(f.z)})` : 'nízká připravenost'), f.w && f.w.pain && (f.w.pain.areas || []).length && 'bolest ' + f.w.pain.areas.join(', '), m && m.risk && (m.status === 'circa' ? 'kolem PHV' : 'rychlý růst')].filter(Boolean).join(' · ')}</li>`)}</ul><//>`}
    <${PSec} title="Dostupnost hráčů"><table class="pdf-t"><tbody>${ps.filter((p) => availability(p.id) !== 'ok').map((p) => html`<tr><td>${p.name}</td><td>${AVAIL[availability(p.id)].label}</td><td>${(p.avail && p.avail.note) || ''}</td></tr>`)}${!ps.some((p) => availability(p.id) !== 'ok') && html`<tr><td>Všichni hráči k dispozici.</td></tr>`}</tbody></table><//>
  </div>`;
}

/* start */
S.ui.cat = 'dor'; /* při každém otevření Dorost, přepnutí platí do zavření */
try { applyTheme(); } catch {}
