// Offline unit tests for the Worker's alert filter. Run: node --test worker/kinnfit-push/filter.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldPush, sanitizeAlerts, alertsTooBig, groupOfKind, inQuietMin, localMinute, clampTz, MAX_MUTES } from './filter.mjs';
import * as APP from '../../src/ui4/alerts.js';

const NOW = Date.UTC(2026, 11, 3, 12, 0, 0);               // 3 Dec 2026, 12:00 UTC
const base = { off: [], mute: {}, quiet: null, pause: 0 };
const ok = (o) => shouldPush(Object.assign({ nowMs: NOW, from: 'sender1' }, o));

test('no alerts record and no legacy list: send (cached 3.x apps)', () => {
  assert.equal(ok({ alerts: null, legacyOff: [], kind: 'msg' }).push, true);
  assert.equal(ok({ alerts: undefined, kind: 'hud' }).push, true);
});
test('a kind switched off in alerts.off (group ids)', () => {
  const a = Object.assign({}, base, { off: ['chats', 'plans'] });
  assert.deepEqual(ok({ alerts: a, kind: 'msg' }), { push: false, why: 'group' });
  assert.equal(ok({ alerts: a, kind: 'hjoin' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'hok' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'hask' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'hud' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'club_time' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'cmt' }).push, true);       // crew is still on
  assert.equal(ok({ alerts: Object.assign({}, base, { off: ['chal'] }), kind: 'chal_invite' }).push, false);
  assert.equal(ok({ alerts: Object.assign({}, base, { off: ['rem'] }), kind: 'rem' }).push, false);
});
test('legacy pushOff list still works, with or without an alerts record', () => {
  assert.deepEqual(ok({ alerts: null, legacyOff: ['msg'], kind: 'msg' }), { push: false, why: 'legacy' });
  assert.equal(ok({ alerts: base, legacyOff: ['hud'], kind: 'hud' }).push, false);
  assert.equal(ok({ alerts: null, legacyOff: ['msg'], kind: 'cmt' }).push, true);
  assert.equal(ok({ alerts: null, legacyOff: ['req'], kind: 'req' }).push, false);
});
test('a mute: always (0) and until a time; an expired mute lets the push through', () => {
  const a = Object.assign({}, base, { mute: { sender1: 0, sender2: NOW + 3600e3, sender3: NOW - 1 } });
  assert.deepEqual(ok({ alerts: a, kind: 'msg', from: 'sender1' }), { push: false, why: 'person' });
  assert.equal(ok({ alerts: a, kind: 'msg', from: 'sender2' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'msg', from: 'sender3' }).push, true);      // expired
  assert.equal(ok({ alerts: a, kind: 'msg', from: 'someoneElse' }).push, true);
  assert.equal(ok({ alerts: a, kind: 'rem', from: '' }).push, true);             // reminders have no sender
  assert.equal(ok({ alerts: a, kind: 'msg', from: 'sender2', nowMs: NOW + 3600e3 }).push, true);   // the mute ends exactly at its time
});
test('pause: blocks until its time, then lets through', () => {
  const a = Object.assign({}, base, { pause: NOW + 60000 });
  assert.deepEqual(ok({ alerts: a, kind: 'msg' }), { push: false, why: 'paused' });
  assert.equal(ok({ alerts: a, kind: 'rem', from: '' }).push, false);
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: NOW + 60000 }).push, true);
});
test('quiet hours across midnight, in the recipient time zone (22:00 to 07:00)', () => {
  const a = Object.assign({}, base, { quiet: { from: '22:00', to: '07:00' }, tz: 330 });   // India
  const utc = (h, m) => Date.UTC(2026, 11, 3, h, m);
  // 22:30 IST = 17:00 UTC: quiet. 06:59 IST = 01:29 UTC: quiet. 07:00 IST = 01:30 UTC: not. 21:59 IST = 16:29 UTC: not. 12:00 IST = 06:30 UTC: not.
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(17, 0) }).why, 'quiet');
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(1, 29) }).why, 'quiet');
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(1, 30) }).push, true);
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(16, 29) }).push, true);
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(6, 30) }).push, true);
  assert.equal(ok({ alerts: a, kind: 'msg', nowMs: utc(16, 30) }).why, 'quiet');      // 22:00 IST exactly
  // The same UTC instant is not quiet for someone in New York (UTC-5 = -300): 17:00 UTC is 12:00 there; 03:00 UTC is 22:00 there.
  const ny = Object.assign({}, a, { tz: -300 });
  assert.equal(ok({ alerts: ny, kind: 'msg', nowMs: utc(17, 0) }).push, true);
  assert.equal(ok({ alerts: ny, kind: 'msg', nowMs: utc(3, 0) }).why, 'quiet');
  // tzMin passed in beats the stored one (the reminder cron uses the D1 row's zone).
  assert.equal(ok({ alerts: a, kind: 'rem', from: '', nowMs: utc(17, 0), tzMin: -300 }).push, true);
  // A daytime window does not wrap; equal times mean off; no zone known falls back to India (330).
  assert.equal(ok({ alerts: { quiet: { from: '13:00', to: '15:00' }, tz: 0 }, kind: 'msg', nowMs: utc(14, 0) }).why, 'quiet');
  assert.equal(inQuietMin({ from: '08:00', to: '08:00' }, 480), false);
  assert.equal(ok({ alerts: { quiet: { from: '22:00', to: '07:00' } }, kind: 'msg', nowMs: utc(17, 0) }).why, 'quiet');
  assert.equal(localMinute(Date.UTC(2026, 11, 3, 0, 10), -60), 23 * 60 + 10);          // wraps backwards over midnight
});
test('a push that is broken in several ways reports the first rule: pause, group, person, quiet', () => {
  const a = { off: ['chats'], mute: { sender1: 0 }, quiet: { from: '00:00', to: '23:59' }, pause: NOW + 1, tz: 0 };
  assert.equal(ok({ alerts: a, kind: 'msg' }).why, 'paused');
  a.pause = 0; assert.equal(ok({ alerts: a, kind: 'msg' }).why, 'group');
  a.off = []; assert.equal(ok({ alerts: a, kind: 'msg' }).why, 'person');
  a.mute = {}; assert.equal(ok({ alerts: a, kind: 'msg' }).why, 'quiet');
});
test('group mapping covers the Worker push kinds and the new club_*, chal_* kinds', () => {
  const m = { msg: 'chats', cmt: 'crew', req: 'crew', acc: 'crew', hud: 'plans', hjoin: 'plans', hok: 'plans', hask: 'plans', hmsg: 'plans', rem: 'rem', club_cancel: 'plans', club_in: 'plans', chal_invite: 'chal', chal_end: 'chal', report_update: 'safety', partner: 'partner', somethingNew: 'crew' };
  for (const k of Object.keys(m)) assert.equal(groupOfKind(k), m[k], k);
});
test('same answer as the app reference implementation (src/ui4/alerts.js shouldPush)', () => {
  const kinds = ['msg', 'comment', 'plan', 'hudinvite', 'club_time', 'chal_end', 'partner', 'report', 'rem'];
  const quiets = [null, { from: '22:00', to: '07:00' }, { from: '09:30', to: '17:45' }];
  const tzs = [330, 0, -300, 840, -720];
  const times = [0, 1, 7 * 60, 12 * 60, 22 * 60, 23 * 60 + 59].map((m) => Date.UTC(2026, 11, 3, 0, 0) + m * 60000);
  let n = 0;
  for (const kind of kinds) for (const q of quiets) for (const tz of tzs) for (const nowMs of times) for (const off of [[], ['plans', 'chal', 'crew', 'chats', 'partner', 'safety', 'rem']]) for (const mute of [{}, { s: 0 }, { s: nowMs + 5 }, { s: nowMs - 5 }]) for (const pause of [0, nowMs + 9, nowMs - 9]) {
    const mine = shouldPush({ alerts: { off, mute, quiet: q, pause, tz }, kind, from: 's', nowMs }).push;
    const theirs = APP.shouldPush({ prefs: { off, mutedP: mute, quiet: q ? { on: true, from: q.from, to: q.to } : { on: false, from: '22:00', to: '07:00' }, pause }, kind, from: 's', nowMs, tzMin: tz }).push;
    assert.equal(mine, theirs, JSON.stringify({ kind, q, tz, nowMs, off, mute, pause })); n++;
  }
  assert.ok(n > 5000);
});
test('the app payload round-trips through sanitizeAlerts', () => {
  const prefs = APP.normPrefs({ off: ['chal', 'rem'], mutedP: { u1: 0, u2: NOW + 1000 }, quiet: { on: true, from: '22:00', to: '07:00' }, pause: NOW + 5000 });
  const sent = JSON.parse(JSON.stringify(APP.pushPayload(prefs, NOW)));
  assert.deepEqual(sanitizeAlerts(sent, NOW), { off: ['chal', 'rem'], mute: { u1: 0, u2: NOW + 1000 }, quiet: { from: '22:00', to: '07:00' }, pause: NOW + 5000 });
  assert.equal(sanitizeAlerts(JSON.parse(JSON.stringify(APP.pushPayload(APP.normPrefs({ quiet: { on: false } }), NOW))), NOW).quiet, null);
});
test('sanitizeAlerts: shape and size are enforced', () => {
  assert.equal(sanitizeAlerts(null, NOW), null);
  assert.equal(sanitizeAlerts('x', NOW), null);
  assert.equal(sanitizeAlerts([], NOW), null);
  const dirty = sanitizeAlerts({ off: ['chal', 'bogus', 7, 'chal'], mute: { 'a b': 0, ok1: 0, past: NOW - 1, neg: -5, str: '9', huge: 1e300, nan: NaN }, quiet: { from: '25:00', to: '07:00' }, pause: 'soon', extra: { evil: 1 } }, NOW);
  assert.deepEqual(dirty, { off: ['chal'], mute: { ok1: 0 }, quiet: null, pause: 0 });
  const many = {}; for (let i = 0; i < 500; i++) many['u' + i] = 0;
  assert.equal(Object.keys(sanitizeAlerts({ mute: many }, NOW).mute).length, MAX_MUTES);
  assert.equal(sanitizeAlerts({ pause: NOW + 1000 * 86400e3 }, NOW).pause, 0);   // absurd pause is dropped
  assert.equal(alertsTooBig({ mute: many }), false);                              // 500 short ids still fit; capped when stored
  const huge = {}; for (let i = 0; i < 400; i++) huge['x'.repeat(80) + i] = 0;
  assert.equal(alertsTooBig({ mute: huge }), true);
  assert.equal(clampTz(99999), 840); assert.equal(clampTz('abc'), null); assert.equal(clampTz(-330.4), -330);
});
test('v4.2.10: people you blocked travel as permanent mutes, ahead of ordinary mutes, and the Worker keeps them', () => {
  const prefs = APP.normPrefs({ mutedP: { m1: NOW + 1000 } });
  const sent = JSON.parse(JSON.stringify(APP.pushPayload(prefs, NOW, ['b1', 'b2'])));
  const kept = sanitizeAlerts(sent, NOW);
  assert.deepEqual(kept.mute, { b1: 0, b2: 0, m1: NOW + 1000 });
  assert.equal(shouldPush({ alerts: kept, kind: 'msg', from: 'b1', nowMs: NOW }).push, false);
  // a long block list still fits: every blocked person is kept, and the payload stays under the size limit
  const many = Array.from({ length: MAX_MUTES }, (_, i) => 'blocked_user_id_' + String(i).padStart(12, '0'));
  const big = JSON.parse(JSON.stringify(APP.pushPayload(APP.normPrefs({ mutedP: { late: 0 } }), NOW, many)));
  assert.equal(alertsTooBig(big), false);
  assert.equal(Object.keys(sanitizeAlerts(big, NOW).mute).filter((u) => u.startsWith('blocked_')).length, MAX_MUTES);
});
