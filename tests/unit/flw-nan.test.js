// review-eng: num() now returns NaN for junk like "12abc". Two callers turned that NaN into 0 with "|| 0" and saved it silently:
// the custom dish macros (p3f saveCustom) and the past-set weight (p3w saveEditSet). They now say "type a number" instead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { num } from '../../src/ui4/core/format.js';
const src = f => readFileSync(new URL('../../src/ui4/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const fn = (s, head) => s.slice(s.indexOf(head), s.indexOf('\n}', s.indexOf(head)));

test('num gives NaN for junk and 1200 for "1,200" (owner decision)', () => { assert.ok(Number.isNaN(num('12abc'))); assert.equal(num('1,200'), 1200); });
test('custom dish: junk in protein/carbs/fat is an error on that box, empty is 0', () => {
  const f = fn(src('p3f.js'), 'function saveCustom(');
  assert.ok(!/num\(d\.[pcf]\) \|\| 0/.test(f), 'no silent || 0');
  assert.ok(f.includes("const mac = x => (x === '' ? 0 : num(x));"));
  assert.ok(f.includes("['p', 'c', 'f'].forEach(m => { if (Number.isNaN(nd[m])) { bad[m] = NAN_MSG; nd[m] = 0; } });"));
  assert.ok(f.includes('Object.assign(L.foodProblems(nd), bad)'));
  assert.ok(src('p3f.js').includes("const NAN_MSG = 'Type a number, like 12 or 12.5.';"));
});
test('past set edit: junk weight or reps says so instead of saving 0', () => {
  const f = fn(src('p3w.js'), 'function saveEditSet(');
  assert.ok(!f.includes('num(form.elements.w.value) || 0'));
  assert.ok(f.includes("if (Number.isNaN(wv) || Number.isNaN(rv)) { g.sheet.err = Number.isNaN(wv) ? 'Type the weight as a number, like 20 or 22.5.' : 'Type the reps as a number, like 8.'; draw(); return; }"));
});
