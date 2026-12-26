// D-21: a workout left open on the phone came back on any later day. Now a workout idle (no change) for more than 8 hours is
// not restored, measured from the last change, not the start (a long session that is still being logged stays).
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
const C = await import('../../src/ui4/core/ctx.js');
C.X.A = { getU: () => ({ uid: 'me' }), getS: () => ({}), ls: { get: k => store.get(k) ?? null, set: (k, v) => store.set(k, v), del: k => store.delete(k) } };
const W = await import('../../src/ui4/p3w.js');
const H = 3600e3, now = Date.now();
const put = o => store.set('kinn-wk-me', JSON.stringify(Object.assign({ rows: [], startedAt: now - 10 * H }, o)));

test('idle 9 h: not restored, and the saved copy is removed', () => {
  put({ lastAt: now - 9 * H });
  assert.equal(W.restore(), null); assert.equal(store.has('kinn-wk-me'), false);
});
test('started 10 h ago but changed 1 h ago: restored and still live', () => {
  put({ lastAt: now - 1 * H });
  assert.ok(W.restore()); assert.equal(W.isLive(), true);
});
test('an old copy with no lastAt uses its start time', () => {
  put({}); assert.equal(W.restore(), null);
  put({ startedAt: now - 2 * H }); assert.ok(W.restore());
});
