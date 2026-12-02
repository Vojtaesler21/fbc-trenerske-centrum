"use strict";
/* ============================================================
   08 · KNIHOVNA — zásobník cvičení, gym cviky, materiály
   ============================================================ */
function LibraryView({ sub }) {
  const tab = sub || 'cviceni';
  return html`<div class="page">
    <${PageHead} eyebrow="Společné know-how klubu" title="Knihovna" sub="Florbalová cvičení s diagramy a klubové materiály (metodika, videa, dokumenty)." />
    <${Tabs} value=${tab} onChange=${(t) => go('knihovna-' + t)} tabs=${[['cviceni', 'Florbalová cvičení', Object.values(S.d.drills).filter((d) => drillDomain(d) === 'florbal').length], ['materialy', 'Materiály', Object.keys(S.d.materials).length]]} />
    ${tab === 'cviceni' && html`<${DrillLibrary} />`}
    ${tab === 'gym' && html`<${GymLibrary} />`}
    ${tab === 'materialy' && html`<${Materials} />`}
  </div>`;
}

function GymLibrary() {
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('');
  const [open, setOpen] = useState(null);
  const [bodyF, setBodyF] = useState(pref.get('lib-body', ''));
  const groups = [...new Set(Object.values(S.d.gymex).map((g) => (g.category || 'Ostatní').split(' · ')[0]))].sort(czSort);
  const list = Object.entries(S.d.gymex).map(([id, g]) => ({ ...g, id })).filter((g) => !grp || (g.category || 'Ostatní').startsWith(grp)).filter((g) => !bodyF || exBody(g) === bodyF).filter((g) => !q || `${g.name} ${g.category} ${g.notes}`.toLowerCase().includes(q.toLowerCase()));
  const sorted = libSorted(list);
  const [more, setMore] = useState(80);
  useEffect(() => setMore(80), [q, grp, bodyF]);
  const create = () => { const id = uid(); put('gymex', id, { name: '', category: '', notes: '', videoUrl: '', defaultSets: [{ reps: '8' }, { reps: '8' }, { reps: '8' }], createdBy: S.me.id }); setOpen(id); };
  const [vp, setVp] = useState(false);
  const g = open && S.d.gymex[open];
  const kids = g ? Object.entries(S.d.gymex).filter(([, x]) => x && x.parent === open).map(([id, x]) => ({ ...x, id })).sort((a, b) => czSort(a.name, b.name)) : [];
  return html`<div class="stack">
    <${SeedLibraryBtn} />
    ${groups.length > 1 && html`<div class="chips"><button type="button" class=${cls('chip', !grp && 'on')} onClick=${() => setGrp('')}>Vše</button>${groups.map((g) => html`<button type="button" class=${cls('chip', grp === g && 'on')} onClick=${() => setGrp(grp === g ? '' : g)}>${g}</button>`)}</div>`}
    <${BodyChips} value=${bodyF} onChange=${(v) => { setBodyF(v); pref.set('lib-body', v); }} counts=${Object.values(S.d.gymex).reduce((a, g) => { const b = exBody(g); a[b] = (a[b] || 0) + 1; return a; }, {})} />
    <div class="row gap-s wrap"><input class="inp grow" placeholder="Hledat cvik…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat cvik" /><${Btn} kind="primary" icon="plus" onClick=${create}>Nový cvik<//></div>
    <div class="list">${sorted.slice(0, more).map((x) => html`<button type="button" class=${cls('list-i list-row', x.parent && 'lib-var')} onClick=${() => setOpen(x.id)}>
      <${Icon} n=${x.parent ? 'layers' : 'dumbbell'} /><span class="grow"><b>${x.name || 'Bez názvu'}</b><span class="muted small"> ${x.category ? '· ' + x.category : ''} · ${(x.defaultSets || []).length} × ${(x.defaultSets || [])[0] ? x.defaultSets[0].reps || '—' : '—'}</span></span>${safeUrl(x.videoUrl) && html`<${Pill} tone="info">video<//>`}${html`<${Pill}>${BODY_LBL[exBody(x)]}<//>`}${methodOf(x) && html`<${Pill} tone="accent">${METHODS[methodOf(x)].label}<//>`}
    </button>`)}</div>
    ${sorted.length > more && html`<${Btn} full onClick=${() => setMore(more + 120)}>Zobrazit další (${sorted.length - more})<//>`}
    ${!list.length && html`<${Empty} icon="dumbbell" title="Vlastní cviky na jednom místě">Uložte cvik, jeho obvyklé dávkování a video. V tréninku ho pak najdete podle názvu.<//>`}
    ${g && html`<${Modal} title=${g.name || 'Nový cvik'} onClose=${() => setOpen(null)} footer=${html`<${ConfirmBtn} onConfirm=${() => { del('gymex', open); setOpen(null); }}>Smazat<//><span class="grow"></span><${Btn} kind="primary" onClick=${() => setOpen(null)}>Hotovo<//>`}>
      <div class="form-grid">
        <${Field} label="Název"><${TF} value=${g.name} onCommit=${(v) => patch('gymex', open, { name: v })} /><//>
        <${Field} label="Skupina"><${TF} value=${g.category} list="gym-cats" placeholder="Tah, tlak, dřep, CARs…" onCommit=${(v) => patch('gymex', open, { category: v })} /><datalist id="gym-cats">${['Kyčelní dominance', 'Kolenní dominance', 'Tlak', 'Tah', 'Trup', 'Mobilita / CARs', 'Plyometrie', 'Sprint'].map((x) => html`<option value=${x} />`)}</datalist><//>
        <${Field} label="Část těla"><${Sel} value=${exBody(g)} onChange=${(v) => patch('gymex', open, { body: v })} options=${Object.entries(BODY_LBL)} /><//>
        <${Field} label="Metoda"><${Sel} value=${methodOf(g)} onChange=${(v) => patch('gymex', open, METHODS[v] ? { method: v, defaultSets: METHODS[v].make({}).map(({ id, ...x }) => x) } : { method: '' })} placeholder="Vlastní" options=${Object.entries(METHODS).map(([k, x]) => [k, x.label])} /><//>
        <${Field} label="Obvyklé série"><${TF} value=${(g.defaultSets || []).length} inputMode="numeric" onCommit=${(v) => { const n = clamp(num(v) || 1, 1, 12); const base = (g.defaultSets || [])[0] || { reps: '8' }; patch('gymex', open, { defaultSets: Array.from({ length: n }, () => ({ ...base })) }); }} /><//>
        <${Field} label="Opakování"><${TF} value=${(g.defaultSets || [])[0] ? g.defaultSets[0].reps : ''} onCommit=${(v) => patch('gymex', open, { defaultSets: (g.defaultSets || [{}]).map((s) => ({ ...s, reps: v })) })} /><//>
        <${Field} label="% 1RM"><${TF} value=${(g.defaultSets || [])[0] ? g.defaultSets[0].pct : ''} inputMode="decimal" onCommit=${(v) => patch('gymex', open, { defaultSets: (g.defaultSets || [{}]).map((s) => ({ ...s, pct: v })) })} /><//>
        <${Field} label="Tempo"><${TF} value=${g.tempo} onCommit=${(v) => patch('gymex', open, { tempo: v })} /><//>
      </div>
      <${Field} label="Video (YouTube / https://)" wide hint="Hráči ho uvidí u tohoto cviku v plánu, v gymu i ve vlastním tréninku"><${TF} value=${g.videoUrl} placeholder="https://youtu.be/…" onCommit=${(v) => patch('gymex', open, { videoUrl: v.trim() })} /><//>
      <${VideoBtn} e=${{ name: g.name, videoUrl: g.videoUrl }} small=${false} />
      <div class="gex-opt"><span class="field-l">Hráč zapisuje <${Info} k="track" /></span><${TrackChips} small value=${trackOf(g)} onChange=${(v) => patch('gymex', open, { track: v })} /></div>
      <div class="gex-opt"><span class="field-l">Vybavení <${Info} k="equip" /></span><${EquipChips} value=${Array.isArray(g.equip) ? g.equip : guessEquip(g.name)} auto=${!Array.isArray(g.equip)} onChange=${(v) => patch('gymex', open, { equip: v })} /></div>
      <div class="stack-s"><div class="row between"><span class="field-l">Varianty <${Info} k="variant" /></span><${Btn} small icon="plus" onClick=${() => setVp(true)}>Nová varianta<//></div>
        ${g.parent && S.d.gymex[g.parent] && html`<p class="muted small">Varianta cviku <button type="button" class="link" onClick=${() => setOpen(g.parent)}>${S.d.gymex[g.parent].name}</button> — eviduje se samostatně.</p>`}
        ${kids.length ? html`<div class="chips">${kids.map((k) => html`<button type="button" class="chip chip-s" onClick=${() => setOpen(k.id)}>${k.name.replace((g.name || '') + ' · ', '')}</button>`)}</div>` : !g.parent && html`<p class="muted small">Např. s gumami, s řetězy, úzký úchop, box 40 cm, deficit 5 cm, dotahy…</p>`}</div>
      ${vp && html`<${VariantPicker} name=${g.name} onClose=${() => setVp(false)} onPick=${(nm, v) => { setVp(false); if (v && v.id) setOpen(v.id); }} />`}
      <${Field} label="Technika a koučovací body" wide><${TF} multiline rows=${4} value=${g.notes} onCommit=${(v) => patch('gymex', open, { notes: v })} /><//>
    <//>`}
  </div>`;
}

const MAT_FOLDERS = ['Herní principy', 'Metodika', 'Pohybovky', 'Kondice', 'Video rozbory', 'Fyzio', 'Ostatní'];
function Materials() {
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = Object.entries(S.d.materials).map(([id, m]) => ({ ...m, id })).filter((m) => (!folder || m.folder === folder) && (!m.cat || inScope(m.cat)) && (!q || `${m.title} ${m.notes} ${m.folder}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const upload = async (file) => {
    if (!ASSETS) { toast('Nahrávání souborů tu není dostupné. Vložte odkaz.', 'warn'); return; }
    setBusy(true);
    try { const r = await ASSETS.upload(file); setForm((f) => ({ ...f, assetId: r.id, url: '', fileName: file.name, title: f.title || file.name.replace(/\.[^.]+$/, '') })); toast('Soubor nahrán'); }
    catch (e) { toast('Soubor se nepodařilo nahrát (max. 20 MB, PDF/obrázek/video).', 'bad'); }
    setBusy(false);
  };
  return html`<div class="stack">
    <div class="row gap-s wrap"><input class="inp grow" placeholder="Hledat v materiálech…" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Hledat" /><${Btn} kind="primary" icon="plus" onClick=${() => setForm({ title: '', folder: folder || MAT_FOLDERS[0], url: '', notes: '', cat: '' })}>Přidat materiál<//></div>
    <div class="chips"><button type="button" class=${cls('chip', !folder && 'on')} onClick=${() => setFolder('')}>Vše</button>${MAT_FOLDERS.map((f) => html`<button type="button" class=${cls('chip', folder === f && 'on')} onClick=${() => setFolder(f)}>${f}</button>`)}</div>
    <div class="mats">${list.map((m) => { const href = m.assetId ? '/_blob/' + m.assetId : safeUrl(m.url); return html`<article class="mat">
      <div class="eyebrow">${m.folder}${m.cat ? ' · ' + catById(m.cat).short : ''}</div>
      <h3>${m.title || 'Bez názvu'}</h3>
      ${m.notes && html`<p class="muted small">${m.notes}</p>`}
      <div class="row gap-s wrap">${href && html`<a class="btn btn-ghost btn-sm" href=${href} target="_blank" rel="noopener"><${Icon} n=${m.assetId ? 'download' : 'link'} size=${14} /><span>${m.assetId ? 'Otevřít soubor' : 'Otevřít odkaz'}</span></a>`}<${Btn} small icon="edit" onClick=${() => setForm(clone(m))}>Upravit<//></div>
    </article>`; })}</div>
    ${!list.length && html`<${Empty} icon="folder" title="Klubová knihovna je prázdná">Přidejte metodiku, manuály, odkazy na videa a rozbory.<//>`}
    ${form && html`<${Modal} title=${form.id ? 'Upravit materiál' : 'Nový materiál'} onClose=${() => setForm(null)} footer=${html`
      ${form.id && html`<${ConfirmBtn} onConfirm=${() => { del('materials', form.id); setForm(null); }}>Smazat<//>`}<span class="grow"></span>
      <${Btn} onClick=${() => setForm(null)}>Zrušit<//><${Btn} kind="primary" disabled=${!form.title || busy} onClick=${() => { const { id, ...data } = form; put('materials', id || uid(), { ...data, createdAt: data.createdAt || Date.now(), createdBy: data.createdBy || S.me.id }); setForm(null); toast('Uloženo'); }}>Uložit<//>`}>
      <div class="form-grid">
        <${Field} label="Název"><input class="inp" value=${form.title} onInput=${(e) => setForm({ ...form, title: e.target.value })} /><//>
        <${Field} label="Složka"><${Sel} value=${form.folder} onChange=${(v) => setForm({ ...form, folder: v })} options=${MAT_FOLDERS} /><//>
        <${Field} label="Kategorie"><${CatSelect} allowClub value=${form.cat} onChange=${(v) => setForm({ ...form, cat: v })} /><//>
      </div>
      <${Field} label="Odkaz (https://)" wide><input class="inp" value=${form.url || ''} placeholder="YouTube, Google Drive, web…" onInput=${(e) => setForm({ ...form, url: e.target.value })} /><//>
      ${ASSETS && html`<${Field} label="Nebo nahrát soubor" wide hint=${form.fileName ? 'Nahráno: ' + form.fileName : 'PDF, obrázek nebo video do 20 MB'}><input type="file" class="inp" accept=".pdf,image/*,video/*" disabled=${busy} onChange=${(e) => e.target.files[0] && upload(e.target.files[0])} /><//>`}
      <${Field} label="Poznámky" wide><textarea class="inp" rows="3" value=${form.notes || ''} onInput=${(e) => setForm({ ...form, notes: e.target.value })}></textarea><//>
    <//>`}
  </div>`;
}
