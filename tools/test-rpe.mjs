// node tools/test-rpe.mjs — kdy aplikace hráče nepustí dál, dokud nevyplní RPE
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const c = vm.createContext({ fromISO: (i) => new Date(i + 'T00:00:00'), num: (x) => (x === '' || x == null ? null : Number(x)), sportMin: (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; } });
vm.runInContext(fs.readFileSync('js/app/69-povinne-rpe.js', 'utf8') + ';globalThis.owed = rpeOwed;', c);
const s = { date: '2026-12-28', start: '18:30', duration: 90, type: 'florbal' };
const at = (t, o = {}, r) => c.owed({ ...s, ...o }, 'p', r, new Date(t).getTime());
assert.equal(at('2026-12-28T20:04:00'), false); // trénink končí 20:00, ještě neuplynulo 5 min
assert.equal(at('2026-12-28T20:05:00'), true);
assert.equal(at('2026-12-30T20:01:00'), false); // po 48 h už nezamyká
assert.equal(at('2026-12-28T21:00:00', { rpe: { p: { rpe: 6 } } }), false);
assert.equal(at('2026-12-28T21:00:00', { attendance: { p: 'absent' } }), false);
assert.equal(at('2026-12-28T21:00:00', { status: 'cancelled' }), false);
assert.equal(at('2026-12-28T21:00:00', { start: '' }), false); // bez času: až po odcvičení
assert.equal(at('2026-12-28T21:00:00', { start: '' }, { status: 'done' }), true);
assert.equal(at('2026-12-23T21:00:00', { date: '2026-12-23' }), false); // před spuštěním
console.log('OK');
