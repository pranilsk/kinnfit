// Speed programme 1.6: when the app saves a day or the profile, Firestore sends the same data straight back (first the local copy,
// then the server's confirmation). That echo used to cost a full redraw each time. Now the listener compares what the app holds before
// and after applying the snapshot, and redraws only when something changed. The helpers are read from src/app.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const one = (name) => { const a = SRC.indexOf('function ' + name + '('); assert.ok(a >= 0, name + ' is in app.js'); return SRC.slice(a, SRC.indexOf('\n', a)); };
const constLine = (name) => { const a = SRC.indexOf('const ' + name + '='); assert.ok(a >= 0, name + ' is in app.js'); return SRC.slice(a, SRC.indexOf('\n', a)); };
const block = (name) => { const a = SRC.indexOf('function ' + name + '('); const b = SRC.indexOf('\n}', a); return SRC.slice(a, b + 2); };

function setup() {
  const ctx = { S: { food: {}, weights: {}, water: {}, sleep: {}, sleepd: {}, wnote: {}, wmeta: {}, sessions: [], acts: [] } };
  vm.runInNewContext([one('clearDay'), block('addDayRow'), one('daySig'), one('daysChanged')].join('\n'), ctx);
  return ctx;
}
const row = (o) => Object.assign({ id: '2026-12-09', food: [{ id: 'f1', qty: 1, kcal: 200 }], water: 3, acts: [{ id: 'a1', kind: 'walk', min: 20 }] }, o);

test('1.6: the same day arriving twice changes nothing the second time, so it is not redrawn', () => {
  const c = setup();
  assert.equal(c.daysChanged([row()]), true, 'first time: new data');
  assert.equal(c.daysChanged([row()]), false, 'echo of the same row');
  assert.equal(c.daysChanged([row({ water: 4 })]), true, 'a real change');
  assert.equal(c.daysChanged([row({ water: 4, food: [{ id: 'f1', qty: 2, kcal: 200 }] })]), true, 'a quantity change');
  assert.equal(c.S.water['2026-12-09'], 4); assert.equal(c.S.food['2026-12-09'][0].qty, 2, 'data is still applied');
  assert.equal(c.daysChanged([]), false);
});
test('1.6: every field the profile listener writes is in the comparison list', () => {
  const body = block('applyUserDoc');
  const written = [...new Set([...body.matchAll(/\bS\.([A-Za-z]+)=(?!=)/g)].map((m) => m[1]))];
  const keys = vm.runInNewContext(constLine('USER_KEYS') + '; USER_KEYS');
  const missing = written.filter((k) => !keys.includes(k));
  assert.deepEqual(missing, [], 'add these to USER_KEYS in app.js');
});
test('1.6: the listeners redraw only on a change (and always on their first snapshot)', () => {
  assert.match(SRC, /const ch=daysChanged\(rows\); if\(dayFirst\|\|ch\)\{dayFirst=false;renderSoon\(\);\}/);   // 1.4: one redraw in the next frame. Apply first, then decide (no short-circuit)
  assert.match(SRC, /if\(!view\.sheet&&\(userFirst\|\|userSig\(\)!==was\)\)/);
});
