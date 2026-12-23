// node tools/test-sport.mjs — kdy se v menu sám ukáže Florbal a kdy Silová příprava
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const c = vm.createContext({});
vm.runInContext(fs.readFileSync('js/app/68-florbal-silovka.js', 'utf8') + ';globalThis.sportAt = sportAt;', c);
const at = (day, h, w = []) => c.sportAt(day, h * 60, w);
assert.equal(at(3, 15), 'silovka'); // středa 15:00
assert.equal(at(3, 14), 'florbal');
assert.equal(at(3, 20), 'florbal');
assert.equal(at(2, 16), 'florbal');
assert.equal(at(1, 15, [[870, 960]]), 'silovka'); // rezervace po 15:00
assert.equal(at(1, 16, [[870, 960]]), 'florbal'); // po jejím konci
console.log('OK');
