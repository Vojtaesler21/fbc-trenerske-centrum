// Vygeneruje MAPA.md — rejstřík projektu: soubor → název modulu → globální funkce/konstanty/komponenty (s číslem řádku).
// Spuštění: node tools/mapa.mjs   (po větších změnách; MAPA.md se commituje)
// Smysl: místo čtení celých souborů stačí `grep -n "název" MAPA.md` a pak číst jen konkrétní řádky.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const out = ['# MAPA projektu (generováno: node tools/mapa.mjs — needitovat ručně)', '',
  'Formát: `soubor` — popis z hlavičky; pod tím `název:řádek` globálních funkcí, komponent a konstant.', ''];

function scan(rel) {
  const src = readFileSync(join(root, rel), 'utf8');
  const lines = src.split(/\r?\n/);
  const head = (src.match(/\/\*\s*=+\s*\n\s*([^\n]+)/) || src.match(/^\/\/\s*(.+)$/m) || [, ''])[1].trim().replace(/\s+/g, ' ');
  const names = [];
  lines.forEach((l, i) => {
    let m = l.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/) || l.match(/^(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/) || l.match(/^([A-Z][\w$]*)\s*=\s*function/);
    if (m) names.push(`${m[1]}:${i + 1}`);
  });
  out.push(`## \`${rel}\` (${lines.length} ř.)`, head ? `${head}` : '', names.length ? names.join(' ') : '_(bez globálních jmen)_', '');
}

for (const f of ['index.html', 'js/backend.js', 'js/mobile.js', 'js/animace.js', 'sw.js']) { try { scan(f); } catch {} }
for (const f of readdirSync(join(root, 'js/app')).filter((f) => f.endsWith('.js')).sort()) scan('js/app/' + f);
try { scan('supabase/functions/push/index.ts'); } catch {}

// SQL: tabulky a funkce
for (const f of readdirSync(join(root, 'supabase')).filter((f) => f.endsWith('.sql')).sort()) {
  const src = readFileSync(join(root, 'supabase', f), 'utf8'); const lines = src.split(/\r?\n/); const names = [];
  lines.forEach((l, i) => { const m = l.match(/create (?:or replace )?(?:function|table(?: if not exists)?|trigger|policy)\s+(?:"([^"]+)"|([\w.]+))/i); if (m) names.push(`${(m[1] || m[2]).replace('public.', '')}:${i + 1}`); });
  out.push(`## \`supabase/${f}\``, [...new Set(names)].join(' '), '');
}
// CSS: jen velikost a hlavní sekce
for (const f of readdirSync(join(root, 'css')).filter((f) => f.endsWith('.css')).sort()) {
  const lines = readFileSync(join(root, 'css', f), 'utf8').split(/\r?\n/);
  const secs = lines.map((l, i) => { const m = l.match(/^\/\*\s*-{3,}\s*(.+?)\s*-{3,}/) || l.match(/^\s*(?:\/\*)?\s*=+\s*$/) && null; return m ? `${m[1]}:${i + 1}` : null; }).filter(Boolean);
  out.push(`## \`css/${f}\` (${lines.length} ř.)`, secs.join(' · ') || '', '');
}
writeFileSync(join(root, 'MAPA.md'), out.join('\n'));
console.log('MAPA.md', out.length, 'řádků');
