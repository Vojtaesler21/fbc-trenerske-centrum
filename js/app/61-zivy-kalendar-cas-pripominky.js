/* 61 · Živý kalendář (odběr .ics odkazu s tokenem, supabase/12) + čas ranní připomínky wellness */
async function liveCalUrl(renew) {
  const sb = window.fbcSupabase, cfg = window.FBC_CONFIG || {};
  if (!sb || !cfg.supabaseUrl) throw new Error('offline');
  const { data, error } = await sb.rpc('ical_token', { p_new: !!renew });
  if (error) throw error;
  return `${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/ical?t=${data}&apikey=${cfg.supabaseAnonKey}`;
}
function LiveCalBtn() {
  const [url, setUrl] = useState(null), [busy, setBusy] = useState(false);
  const load = async (renew) => { setBusy(true); try { setUrl(await liveCalUrl(renew)); } catch { toast('Živý kalendář funguje jen v online verzi.', 'warn'); } setBusy(false); };
  if (S.mode === 'local') return null;
  return html`<${Btn} small icon="cal" disabled=${busy} onClick=${() => load(false)}>Živý kalendář<//>
    ${url && html`<${Modal} title="Živý kalendář v telefonu" onClose=${() => setUrl(null)}>
      <p class="small">Kalendář v telefonu se bude sám aktualizovat (Google cca po hodinách, iPhone dle nastavení).</p>
      <div class="row gap-s wrap"><a class="btn btn-primary" href=${url.replace(/^https:/, 'webcal:')}>Přidat do telefonu</a>
        <${Btn} onClick=${() => { navigator.clipboard && navigator.clipboard.writeText(url); toast('Odkaz zkopírován'); }}>Kopírovat odkaz<//></div>
      <p class="muted small">Google Kalendář: Další kalendáře → Z adresy URL → vlož odkaz. Odkaz je tajný – nesdílej ho. <button type="button" class="link" onClick=${() => load(true)}>Vytvořit nový (starý přestane fungovat)</button></p>
    <//>`}`;
}
/* hráč: px.wtime · trenér: data/users/<uid>/wellcfg.time · výchozí 08:00 */
function WellTime() {
  const portal = S.mode === 'portal';
  const v = portal ? (S.d.px[S.me.id] || {}).wtime : (S.mine.wellcfg || {}).time;
  const set = (t) => (portal ? patch('px', S.me.id, { wtime: t }) : putMine('wellcfg', { ...(S.mine.wellcfg || {}), time: t }));
  return html`<label class="row gap-s small"><span>Připomínka wellness v</span><input class="inp" type="time" step="900" value=${v || '08:00'} aria-label="Čas připomínky wellness" onChange=${(e) => set(e.target.value || '08:00')} style="max-width:120px" /></label>`;
}
