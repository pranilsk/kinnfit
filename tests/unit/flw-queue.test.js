// D-06: the report queue read only the newest 100 reports with no status filter, so an open report behind 100 closed ones never
// showed, and the dashboard counted from its own 30 rows. Now open/reviewing reports are read by status (all of them, up to 300)
// plus the newest reports by time (Show older adds 100), merged; the dashboard counts from the same read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const P4 = await import('../../src/ui4/p4x.js');
const X = await import('../../src/ui4/p7x.js');
const rows = [];
for (let i = 0; i < 149; i++) rows.push({ id: 'r' + i, at: 10_000 - i, status: 'actioned', reason: 'Spam' });
rows.push({ id: 'old-open', at: 1, status: 'open', reason: 'Harassment' });
rows.push({ id: 'no-at', status: 'open', reason: 'Spam' }); // an old app sent no time
const calls = [];
function list(path, o) {
  calls.push(o); let l = rows.slice();
  for (const [f, op, v] of o.where || []) l = l.filter(r => (op === 'in' ? v.includes(r[f]) : r[f] === v));
  if (o.orderBy) l = l.filter(r => o.orderBy[0] in r).sort((a, b) => b.at - a.at);
  return Promise.resolve(l.slice(0, o.limit));
}
const api = { getU: () => ({ uid: 'owner' }), getS: () => ({}), getSocial: () => ({}), online: () => true, render() {}, toast() {}, fb: { list } };
P4.X.A = api; X.X7.A = api;

test('an open report behind 149 newer closed ones is in the queue, and one with no time too', async () => {
  await X.loadQueue(true);
  const ids = X.rs.q.rows.map(r => r.id);
  assert.ok(ids.includes('old-open'), 'open #150 listed'); assert.ok(ids.includes('no-at'), 'no "at" still listed');
  assert.equal(new Set(ids).size, ids.length, 'no duplicates');
  assert.ok(calls.some(o => (o.where || []).some(w => w[0] === 'status' && w[1] === 'in')), 'read by status');
  assert.ok(calls.every(o => o.limit), 'every read has a limit');
});
test('Show older reads 100 more by time', async () => {
  const before = X.rs.q.more; await X.queueOlder();
  assert.equal(X.rs.q.more, before + 100);
  assert.equal(calls[calls.length - 1].limit === X.rs.q.more || calls[calls.length - 2].limit === X.rs.q.more, true);
});
test('dashboard counts come from the same read; reporter text labelled unchecked (source)', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  const la = app.slice(app.indexOf('async function loadAdmin('), app.indexOf('function vAdmin('));
  assert.ok(la.includes('P7.readQueue()'), 'reports read with the queue read');
  const o = readFileSync(new URL('../../src/ui4/p7o.js', import.meta.url), 'utf8');
  assert.ok(o.includes('What the reporter sent (their copy, unchecked)'));
  assert.ok(o.includes("small('Show older', 'oqolder')"));
});
