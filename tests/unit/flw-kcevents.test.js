// D-04 (app part): leaving or being removed from a community left that person's community events live, still pointing at
// the community. Now Leave is blocked while you host a live event there ("Cancel your event first"), and the owner's Remove
// cancels the removed person's live events in that community (status off, cause other, the fields the new rule allows).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as KC from '../../src/ui4/kclub.js';

const now = Date.parse('2026-12-25T10:00:00Z'), H = 3600e3;
const ev = (id, o) => Object.assign({ id, kc: 'c1', by: 'rohit', status: 'on', v: 2, when: now + 2 * H }, o);
test('liveHosted: only on, this community, this host, not long past', () => {
  const l = [ev('a'), ev('b', { status: 'off' }), ev('c', { kc: 'c2' }), ev('d', { by: 'x' }), ev('e', { when: now - 12 * H }), ev('f', { when: now - 1 * H })];
  assert.deepEqual(KC.liveHosted(l, 'c1', 'rohit', now).map(h => h.id), ['a', 'f'], 'an event that started an hour ago still counts');
});
test('hostOffOps: the owner cancel writes only status, cx, cxat', () => {
  const f = { now: () => 'NOW' };
  assert.deepEqual(KC.hostOffOps([ev('a')], f), [{ op: 'update', path: 'huddles/a', data: { status: 'off', cx: 'other', cxm: 'The host left the community.', cxat: 'NOW' } }]);
});
test('Leave checks hosted events first; Remove cancels them (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p8.js', import.meta.url), 'utf8');
  const leave = s.slice(s.indexOf('REG.clicks.kcleave'), s.indexOf('async function deleteMyStuff'));
  assert.ok(leave.indexOf('KC.liveHosted(') > 0 && leave.indexOf('KC.liveHosted(') < leave.indexOf('confirmDialog'), 'checked before asking');
  assert.ok(leave.includes('Cancel your event first'));
  const rm = s.slice(s.indexOf('REG.clicks.kcremove'), s.indexOf('\n};', s.indexOf('REG.clicks.kcremove')));
  assert.ok(rm.includes('KC.hostOffOps('));
});
test('review: a failed events check never blocks Leave for good, and Remove says when it could not check (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p8.js', import.meta.url), 'utf8');
  const leave = s.slice(s.indexOf('REG.clicks.kcleave'), s.indexOf('async function deleteMyStuff'));
  assert.ok(!/if \(!mine\) \{[^}]*return;/.test(leave), 'Leave does not stop when the check fails');
  assert.ok(leave.includes('unchecked = true'), 'the failed check is remembered');
  assert.ok(leave.includes('We couldn’t check your events here'), 'and the person is told in the Leave question');
  const rm = s.slice(s.indexOf('REG.clicks.kcremove'), s.indexOf('\n};', s.indexOf('REG.clicks.kcremove')));
  assert.ok(!rm.includes(".catch(() => [])"), 'the events read error is not swallowed as "no events"');
  assert.ok(rm.includes('We couldn’t check their events here'), 'the owner is told');
  assert.ok(rm.includes("toast(n + ' was removed.' + evNote)"), 'one toast carries the note (not overwritten)');
});
