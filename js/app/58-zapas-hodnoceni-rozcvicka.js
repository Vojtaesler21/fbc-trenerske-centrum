/* 58 · Zápas: výsledek, hodnocení hráčů štítky + poznámkou (jen trenéři), pocit hráče, rozcvička s upozorněním na bolesti */
const MATCH_TAGS = [['Silný v souboji', 1], ['Slabý v souboji', 0], ['Rychlý', 1], ['Pomalý', 0], ['Dobrá střela', 1], ['Ztráty míčku', 0], ['Dobrá obrana', 1], ['Chyby v rozehrávce', 0], ['Pracovitý', 1], ['Pasivní', 0], ['Lídr', 1], ['Nesoustředěný', 0]];
const FEEL = ['', 'Špatně', 'Slabší', 'Průměr', 'Dobře', 'Výborně'];
const sendPx = (pid, t) => { const px = pxOf(pid); if (!px) return false; patch('px', px, { cm: { [uid()]: { t, at: Date.now(), by: S.me.id, name: staffName(S.me.id) } } }); return true; };

function MatchPanel({ s, id }) {
  const sc = s.score || {}, ev = s.mev || {}, rp = s.rpe || {};
  const setEv = (pid, x) => patch('sessions', id, { mev: { [pid]: { ...(ev[pid] || {}), ...x } } });
  const feels = sessionPlayers(s).filter((p) => rp[p.id] && (rp[p.id].feel || rp[p.id].good || rp[p.id].better));
  return html`<${Card} title="Výsledek">
      <div class="row gap-s mt-score"><input class="inp tnum" inputMode="numeric" aria-label="Naše góly" value=${sc.us ?? ''} onChange=${(e) => patch('sessions', id, { score: { us: num(e.target.value) } })} /><b>:</b><input class="inp tnum" inputMode="numeric" aria-label="Góly soupeře" value=${sc.them ?? ''} onChange=${(e) => patch('sessions', id, { score: { them: num(e.target.value) } })} /></div>
      <${TF} multiline value=${s.mnote} placeholder="Poznámky k zápasu…" onCommit=${(v) => patch('sessions', id, { mnote: v })} />
    <//>
    <${MatchRozbory} s=${s} id=${id} />
    <${Card} title="Hodnocení hráčů" eyebrow="Vidí jen trenéři · ukládá se do karty hráče">
      ${sessionPlayers(s).map((p) => { const e = ev[p.id] || {}, tags = e.tags || []; return html`<div class="mt-p"><b>${p.name}</b>
        <div class="chips">${MATCH_TAGS.map(([t, good]) => html`<button type="button" aria-pressed=${tags.includes(t)} class=${cls('chip', tags.includes(t) && 'on', tags.includes(t) && (good ? 'mt-g' : 'mt-b'))} onClick=${() => setEv(p.id, { tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })}>${t}</button>`)}</div>
        <${TF} value=${e.note} placeholder="Poznámka…" onCommit=${(v) => setEv(p.id, { note: v })} /></div>`; })}
    <//>
    <${Card} title="Jak to viděli hráči" eyebrow=${feels.length + ' odpovědí'}>
      ${feels.length ? feels.map((p) => { const r = rp[p.id]; return html`<div class="cn-i"><b>${p.name}</b> ${r.feel ? html`<${Pill} tone=${r.feel >= 4 ? 'ok' : r.feel <= 2 ? 'bad' : 'mute'}>${FEEL[r.feel]}<//>` : ''}
        ${r.good && html`<div class="small">✓ ${r.good}</div>`}${r.better && html`<div class="small muted">↗ ${r.better}</div>`}</div>`; }) : html`<div class="muted small">Hráči vyplní po zápase v aplikaci spolu s RPE.</div>`}
    <//>`;
}

/* rozcvička: kdo hlásí bolest/zranění → trenér napíše specifické cviky a pošle je jen jemu (soukromě, zprávou) */
function WarmupPanel({ s, id }) {
  const wu = s.wu || {};
  const rows = sessionPlayers(s).map((p) => {
    const w = latestWellness(p.id, 3), pain = (w && w.pain && w.pain.areas) || [];
    const inj = canMed() ? activeInjuries(p.id).map((m) => m.diagnosis || m.area || 'zranění') : [];
    return { p, why: [...pain.map((a) => 'bolest: ' + a), ...inj] };
  }).filter((r) => r.why.length);
  return html`<${Card} title="Rozcvička před zápasem">
      <${TF} multiline rows=${5} value=${wu._all} placeholder="Společná rozcvička…" onCommit=${(v) => patch('sessions', id, { wu: { _all: v } })} />
    <//>
    <${Card} title="Upozornění" eyebrow=${rows.length ? rows.length + ' hráčů hlásí problém' : 'Nikdo nehlásí bolest ani zranění'}>
      ${rows.map(({ p, why }) => html`<div class="mt-p"><div class="row between"><b>${p.name}</b><span class="tone-bad small">${why.join(' · ')}</span></div>
        <${TF} value=${wu[p.id]} placeholder="Specifické cviky pro hráče…" onCommit=${(v) => patch('sessions', id, { wu: { [p.id]: v } })} />
        ${wu[p.id] && pxOf(p.id) && html`<${Btn} small onClick=${() => { sendPx(p.id, 'Rozcvička před zápasem – navíc pro tebe: ' + wu[p.id]); toast('Posláno ' + p.name); }}>Poslat hráči<//>`}</div>`)}
    <//>`;
}

/* karta hráče: štítky ze zápasů za sezónu + poslední hodnocení */
function MatchEvalCard({ pid }) {
  const ms = sessionsList().filter((s) => s.type === 'zapas' && s.mev && s.mev[pid]).sort((a, b) => b.date.localeCompare(a.date));
  if (!ms.length) return null;
  const cnt = {}; ms.forEach((s) => (s.mev[pid].tags || []).forEach((t) => (cnt[t] = (cnt[t] || 0) + 1)));
  const good = Object.fromEntries(MATCH_TAGS);
  return html`<${Card} title="Hodnocení ze zápasů" eyebrow=${ms.length + ' zápasů'}>
    <div class="chips">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([t, n]) => html`<span class=${cls('chip on', good[t] ? 'mt-g' : 'mt-b')}>${t} ×${n}</span>`)}</div>
    ${ms.slice(0, 6).map((s) => html`<div class="cn-i"><span class="muted small">${fmtShort(s.date)} · ${sessionTitle(s)}${s.score && s.score.us != null ? ` · ${s.score.us}:${s.score.them ?? '?'}` : ''}</span>
      <div class="small">${(s.mev[pid].tags || []).join(', ')}${s.mev[pid].note ? ' — ' + s.mev[pid].note : ''}</div></div>`)}
  <//>`;
}
