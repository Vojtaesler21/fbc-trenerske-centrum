// =============================================================
// Edge Function „liga“ — každé pondělí projde tabulku soutěže na ceskyflorbal.cz
// a zapíše ji do docs cfg/liga (Přehled → Tabulka ligy).
// Spouští ji pg_cron (supabase/10-liga-tabulka.sql). Nic nepřijímá, jen obnoví tabulku.
// Nasazení: npx supabase functions deploy liga --project-ref ownxkvdctaqnmmygwrko --no-verify-jwt
// =============================================================
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SRC = 'https://www.ceskyflorbal.cz/competition/detail/overview/8XK1?divisionId=5796&competitionFisId=4824';
const US = /strakonic/i;

const txt = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

function parse(h: string) {
  const table = (h.match(/<table>([\s\S]*?)<\/table>/) || [])[1];
  if (!table) throw new Error('tabulka nenalezena');
  const rows = [];
  for (const tr of table.match(/<tr[\s\S]*?<\/tr>/g) || []) {
    const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (td.length < 12) continue;
    const team = txt((td[2].match(/<span>([\s\S]*?)<\/span>/) || [])[1] || td[2]);
    const n = td.slice(3, 12).map((x) => parseInt(txt(x), 10) || 0); // Z V VP PP P B BV BO BR
    const form = [...(td[12] || '').matchAll(/>\s*([VP])\s*</g)].map((m) => m[1]).join('');
    rows.push({ team, z: n[0], v: n[1], vp: n[2], pp: n[3], p: n[4], b: n[5], gf: n[6], ga: n[7], form, ...(US.test(team) ? { us: true } : {}) });
  }
  if (rows.length < 4) throw new Error('málo řádků: ' + rows.length);
  const h1 = txt((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '');
  const name = (h1.match(/^.*?\d{4}\/\d{4}/) || [h1])[0] || 'Liga'; // „1. liga dorostenců - skupina A 2026/2027“
  return { name, src: SRC, updated: new Date().toISOString(), rows };
}

Deno.serve(async () => {
  try {
    const r = await fetch(SRC, { headers: { 'User-Agent': 'Mozilla/5.0 (fbc-trenerske-centrum)' } });
    if (!r.ok) throw new Error('zdroj ' + r.status);
    const data = parse(await r.text());
    const h: Record<string, string> = { apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' };
    if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`;
    const w = await fetch(`${SB_URL}/rest/v1/docs?on_conflict=path`, { method: 'POST', headers: h, body: JSON.stringify({ path: 'cfg/liga', parent: 'cfg', id: 'liga', data, updated_at: new Date().toISOString() }) });
    if (!w.ok) throw new Error('zápis ' + w.status + ' ' + (await w.text()));
    return new Response(JSON.stringify({ ok: true, rows: data.rows.length, name: data.name }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
