// Rychlá kontrola před commitem: node tools/kontrola.mjs
// 1) každý skript v index.html existuje a je syntakticky v pořádku, 2) žádné top-level jméno není deklarované ve dvou souborech.
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('index.html', 'utf8');
const files = [...html.matchAll(/<script src="\/(js\/[^"]+)"/g)].map((m) => m[1]);
let bad = 0; const seen = new Map();
for (const f of files) {
  if (!fs.existsSync(f)) { console.log('CHYBÍ soubor', f); bad++; continue; }
  const src = fs.readFileSync(f, 'utf8');
  try { new vm.Script(src, { filename: f }); } catch (e) { console.log('SYNTAXE', f, e.message); bad++; }
  for (const m of src.matchAll(/^(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    const n = m[1]; if (seen.has(n) && seen.get(n) !== f) { console.log('DUPLICITA', n, seen.get(n), '↔', f); bad++; } else seen.set(n, f);
  }
}
console.log(bad ? `Nalezeno problémů: ${bad}` : `OK – ${files.length} souborů, ${seen.size} jmen`);
process.exit(bad ? 1 : 0);
