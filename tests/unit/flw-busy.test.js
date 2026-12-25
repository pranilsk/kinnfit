// D-29: "Let in", Join and Cancel event had no in-flight guard. Two quick Let-in taps (even for two people) both rewrote the
// event's going list from the same old copy, so one person could be dropped; a double Join counted twice. once(key) runs one
// at a time per event and ignores the extra taps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const X = await import('../../src/ui4/p5x.js');

test('once: a second tap while the first runs is ignored; after it ends a new tap runs', async () => {
  let n = 0, open;
  const slow = () => new Promise(r => { n++; open = r; });
  const a = X.once('letin:e1', slow), b = X.once('letin:e1', slow);
  assert.equal(n, 1); assert.equal(await b, undefined);
  open('ok'); assert.equal(await a, 'ok');
  const c = X.once('letin:e1', async () => 'again'); assert.equal(await c, 'again');
});
test('once: a throw still frees the key', async () => {
  await assert.rejects(X.once('k', async () => { throw new Error('x'); }));
  assert.equal(await X.once('k', async () => 1), 1);
});
test('Let in, Join and Cancel use once per event (source)', () => {
  const h = readFileSync(new URL('../../src/ui4/p5h.js', import.meta.url), 'utf8'), p = readFileSync(new URL('../../src/ui4/p5.js', import.meta.url), 'utf8');
  assert.ok(h.includes("X.once('letin:' + h.id, () => X.letIn(h, a))"));
  assert.ok(h.includes("X.once('cancel:' + h.id, () => X.cancelClub(h, t.cause, t.msg.trim()))"));
  assert.ok(p.includes("return X.once('join:' + h.id, async () => {"));
});
