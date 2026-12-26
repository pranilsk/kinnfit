// D-50 (data GAP-2): deleting a community deleted its name index last with errors ignored, so a weak connection left the
// name taken for ever while the delete said done. Now the name and the community document go in one batch (the rule lets the
// name go once the community is gone after the write), and a failure returns false so a retry finishes it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../../src/ui4/p8.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const fn = s.slice(s.indexOf('async function deleteClub('), s.indexOf('\n}', s.indexOf('async function deleteClub(')));
test('the name goes with the community document, in one batch, not caught', () => {
  assert.ok(fn.includes("await fb().batch([{ op: 'delete', path: KC.NAMES + '/' + KC.nameKey(name) }, { op: 'delete', path: P(id) }]);"));
  assert.ok(fn.includes('if (held && held.cid === id) await fb().batch('), 'only when the name is still ours (a missing doc would refuse the batch)');
  assert.ok(!fn.includes("nameKey(c.name)).catch(() => {})"), 'no swallowed name delete');
  assert.ok(fn.includes("const name = (c && c.name) || ((await fb().get(P(id)).catch(() => null)) || {}).name || '';"), 'name read when not cached');
});
