// =============================================================
// Edge Function „liga“ — každé pondělí projde tabulku soutěže na ceskyflorbal.cz
// (Dorost, Starší žáci) + statistiky hráčů Strakonic a zapíše je do docs cfg/ligy a pub/_ligy
// (Přehled → Tabulka ligy / Statistiky; pub/_ligy pro hráčskou aplikaci). cfg/liga = dorost pro starší klienty.
// Spouští ji pg_cron (supabase/10-liga-tabulka.sql). Nic nepřijímá, jen obnoví tabulku.
// Nasazení: npx supabase functions deploy liga --project-ref ownxkvdctaqnmmygwrko --no-verify-jwt
// =============================================================
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const BASE = 'https://www.ceskyflorbal.cz';
// kategorie aplikace → soutěž (tabulka) a tým Strakonic (statistiky hráčů). Mladší kategorie hrají turnajové přebory bez tabulky.
const SOURCES: Record<string, { comp: string; team: number }> = {
  dor: { comp: `${BASE}/competition/detail/overview/8XK1?divisionId=5796&competitionFisId=4824`, team: 46098 },
  sz: { comp: `${BASE}/competition/detail/overview/5JS1?divisionId=5686&competitionFisId=4729`, team: 46095 },
};
const SRC = SOURCES.dor.comp;
const US = /strakonic/i;

const txt = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

function parse(h: string, src = SRC) {
  const table = (h.match(/<table>([\s\S]*?)<\/table>/) || [])[1];
  if (!table) throw new Error('tabulka nenalezena');
  // sloupce podle záhlaví (dorost: Z V VP PP P B BV BO BR, žáci: … BV BO BR B); žákovská liga má víc „košů“ za sebou
  const head = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => txt(m[1]));
  const cols = head.slice(head.indexOf('Z')); const cut = cols.indexOf('#'); if (cut > 0) cols.length = cut;
  const rows = []; let pot = 0;
  for (const tr of table.match(/<tr[\s\S]*?<\/tr>/g) || []) {
    const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (td.length < 3 + 9) continue;
    if (parseInt(txt(td[0]), 10) === 1) pot++;
    const team = txt((td[2].match(/<span>([\s\S]*?)<\/span>/) || [])[1] || td[2]);
    const v: Record<string, number> = {}; cols.forEach((c, i) => { if (c !== 'Aktuální forma') v[c] = parseInt(txt(td[3 + i] || ''), 10) || 0; });
    const fi = cols.indexOf('Aktuální forma');
    const form = fi >= 0 ? [...(td[3 + fi] || '').matchAll(/>\s*([VP])\s*</g)].map((m) => m[1]).join('') : '';
    rows.push({ team, z: v.Z, v: v.V, vp: v.VP, pp: v.PP, p: v.P, b: v.B, gf: v.BV, ga: v.BO, form, pot, ...(US.test(team) ? { us: true } : {}) });
  }
  if (rows.length < 4) throw new Error('málo řádků: ' + rows.length);
  const h1 = txt((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '');
  const season = (h.match(/<option[^>]*selected[^>]*>\s*(\d{4}\/\d{4})/) || [])[1] || '';
  const name = `${h1.replace(/\s*\d{4}\/\d{4}.*$/, '')} ${season}`.trim() || 'Liga'; // „1. liga dorostenců - skupina A 2026/2027“
  return { name, src, updated: new Date().toISOString(), rows };
}

/* statistiky hráčů týmu: tabulka se sloupci # | Jméno | Tým | Post | Z | B | … | A | KB | … | TM | + | - | +/- */
function parseStats(h: string) {
  for (const t of h.match(/<table[\s\S]*?<\/table>/g) || []) {
    const head = [...t.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => txt(m[1]));
    if (!head.includes('Post') || !head.includes('KB')) continue;
    const ix = (k: string) => head.indexOf(k);
    const rows = [];
    for (const tr of (t.match(/<tbody[\s\S]*?<\/tbody>/) || [''])[0].match(/<tr[\s\S]*?<\/tr>/g) || []) {
      const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => txt(m[1].replace(/<br\s*\/?>/g, ' ')));
      if (td.length < head.length - 2) continue;
      const n = (k: string) => parseInt(td[ix(k)], 10) || 0;
      rows.push({ name: td[ix('Jméno')], post: td[ix('Post')], z: n('Z'), g: n('B'), a: n('A'), b: n('KB'), tm: n('TM'), pm: n('+/-') });
    }
    return rows;
  }
  return [];
}
const get = async (u: string) => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (fbc-trenerske-centrum)' } }); if (!r.ok) throw new Error(`zdroj ${r.status} ${u}`); return r.text(); };

Deno.serve(async () => {
  const h: Record<string, string> = { apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' };
  if (!SB_KEY.startsWith('sb_')) h.Authorization = `Bearer ${SB_KEY}`;
  const save = async (id: string, data: unknown, parent = 'cfg') => {
    const w = await fetch(`${SB_URL}/rest/v1/docs?on_conflict=path`, { method: 'POST', headers: h, body: JSON.stringify({ path: `${parent}/${id}`, parent, id, data, updated_at: new Date().toISOString() }) });
    if (!w.ok) throw new Error('zápis ' + w.status + ' ' + (await w.text()));
  };
  const out: Record<string, unknown> = {}, errors: string[] = [];
  for (const [cat, s] of Object.entries(SOURCES)) {
    try {
      const d = parse(await get(s.comp), s.comp);
      let stats: unknown[] = [];
      try { stats = parseStats(await get(`${BASE}/team/detail/statistics/${s.team}`)); } catch (e) { errors.push(`${cat} statistiky: ${e}`); }
      out[cat] = { ...d, team: s.team, stats };
    } catch (e) { errors.push(`${cat}: ${e}`); }
  }
  try {
    if (!Object.keys(out).length) throw new Error(errors.join('; '));
    const ligy = { updated: new Date().toISOString(), byCat: out };
    await save('ligy', ligy);
    await save('_ligy', ligy, 'pub'); // hráči čtou jen pub/*
    if (out.dor) await save('liga', out.dor); // starší klienti čtou cfg/liga
    return new Response(JSON.stringify({ ok: true, cats: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { rows: (v as any).rows.length, stats: (v as any).stats.length }])), errors }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e), errors }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
