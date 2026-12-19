// v5.6.2 (owner, 19 Dec 2026): the KinnFit owner account may seed a city: up to 30 communities and events without the
// 3-upcoming cap. Everyone else keeps 3 and 3. Rules: tests/rules/core.test.js (v5.6.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
test('owner account: 30 community slots, no host-slot cap; others unchanged', () => {
  const p8 = read('ui4/p8.js'), p5x = read('ui4/p5x.js'), app = read('app.js'), rules = read('firestore.rules');
  assert.ok(p8.includes('const ownMax = () => (A().isAdminUser && A().isAdminUser() ? 30 : 3);'));
  assert.ok(p5x.includes('export const isOwnerAcct = () => !!(A().isAdminUser && A().isAdminUser());'));
  assert.ok(p5x.includes("if (isOwnerAcct()) return { key: 'owner', live: 0 };"));
  assert.ok(app.includes('P5.init({isAdminUser,'));
  assert.ok(rules.includes("(isAdmin() && cid.matches('^' + me() + '_([4-9]|[12][0-9]|30)$'))") && rules.includes('(slotHeld(hid) || isAdmin())'));
});
