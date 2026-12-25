// D-15: {ok, rows} read results. A throwing read is ok:false, never an empty "none".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRows, readDoc } from '../../src/ui4/core/format.js';
import { X5, cs, getDet, loadAsks } from '../../src/ui4/p5x.js';

test('readRows: ok with rows, ok:false when the read throws or rejects', async () => {
  assert.deepEqual(await readRows(Promise.resolve([{ id: 'a' }])), { ok: true, rows: [{ id: 'a' }] });
  assert.deepEqual(await readRows(() => Promise.resolve([])), { ok: true, rows: [] });
  const bad = await readRows(Promise.reject(new Error('permission-denied')));
  assert.equal(bad.ok, false); assert.deepEqual(bad.rows, []);
  const thrown = await readRows(() => { throw new Error('sync'); });
  assert.equal(thrown.ok, false);
  assert.deepEqual(await readRows(Promise.resolve(null)), { ok: true, rows: [] });
});
test('readDoc: missing doc is ok with null; failure is ok:false', async () => {
  assert.deepEqual(await readDoc(Promise.resolve(null)), { ok: true, doc: null });
  assert.deepEqual(await readDoc(Promise.resolve({ a: 1 })), { ok: true, doc: { a: 1 } });
  assert.equal((await readDoc(Promise.reject(new Error('x')))).ok, false);
});
test('getDet and loadAsks record whether the read worked', async () => {
  X5.A = { fb: { get: async () => { throw new Error('offline'); }, list: async () => { throw new Error('offline'); } } };
  assert.equal(await getDet('c1'), null);
  assert.equal(cs.detOk.c1, false);
  const rows = await loadAsks({ id: 'c1' });
  assert.deepEqual(rows, []);
  assert.equal(cs.asksOk.c1, false);
  X5.A = { fb: { get: async () => ({ going: ['u1'] }), list: async () => [{ id: 'u2' }] } };
  assert.deepEqual(await getDet('c1'), { going: ['u1'] });
  assert.equal(cs.detOk.c1, true);
  assert.deepEqual(await loadAsks({ id: 'c1' }), [{ id: 'u2' }]);
  assert.equal(cs.asksOk.c1, true);
});
test('watchNotifs flags a failed listener; cancel screen checks the read flags (source)', async () => {
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.match(app.slice(app.indexOf('function watchNotifs')).slice(0, 700), /notifsErr=true/);
  const p5h = readFileSync(new URL('../../src/ui4/p5h.js', import.meta.url), 'utf8');
  assert.match(p5h, /detOk\[h\.id\] === false \|\| cs\.asksOk\[h\.id\] === false/);
});
