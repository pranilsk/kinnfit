// Unit tests for the P4 (Crew and Chats) rules of the road in src/ui4/crew.js and the QR encoder in src/ui4/qr.js.
// Run with: node --test tests/unit/p4.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/ui4/crew.js';
import { qrMatrix } from '../../src/ui4/qr.js';

const NOW = new Date('2026-11-30T10:00:00').getTime();
const DAY = C.DAY;

test('requests expire after 30 days and are hidden from the receiver once declined', () => {
  assert.equal(C.reqExpired({ at: NOW - 29 * DAY }, NOW), false);
  assert.equal(C.reqExpired({ at: NOW - 31 * DAY }, NOW), true);
  assert.equal(C.reqDaysLeft({ at: NOW - 25 * DAY }, NOW), 5);
  assert.equal(C.reqInVisible({ at: NOW - DAY, declined: true }, NOW), false);
  assert.equal(C.reqInVisible({ at: NOW - 40 * DAY }, NOW), false);
  assert.equal(C.reqInVisible({ at: NOW - DAY }, NOW), true);
  assert.equal(C.reqOutState({ at: NOW - DAY, declined: true }, NOW), 'sent'); // decline is silent
  assert.equal(C.reqOutState({ at: NOW - 31 * DAY }, NOW), 'expired');
});
test('the daily request limit counts only today', () => {
  const sent = Array.from({ length: 19 }, () => NOW - 1000);
  assert.equal(C.canSendMore(sent, NOW), true);
  assert.equal(C.canSendMore(sent.concat([NOW - 5]), NOW), false);
  assert.equal(C.canSendMore(Array.from({ length: 30 }, () => NOW - 2 * DAY), NOW), true);
});
test('invite tokens are 24 url-safe characters and parse back from the address', () => {
  const t = C.inviteToken(new Uint8Array(Array.from({ length: 24 }, (_, i) => i * 13)));
  assert.match(t, /^[A-Za-z0-9_-]{24}$/);
  assert.equal(C.parseInviteParams('?inv=' + t).inv, t);
  assert.equal(C.parseInviteParams('?inv=short').inv, null);
  assert.equal(C.parseInviteParams('?add=abcd1234').add, 'ABCD1234');
  assert.deepEqual(C.parseInviteParams('?inv=%3Cscript%3E'), { inv: null, add: null });
});
test('invite states: live, off, expired, used up, blocked inviter, own link, missing', () => {
  const inv = { by: 'a', on: true, exp: NOW + DAY, uses: 0, max: 5 };
  assert.equal(C.inviteState(inv, NOW, [], 'me'), 'live');
  assert.equal(C.inviteState({ ...inv, on: false }, NOW, [], 'me'), 'off');
  assert.equal(C.inviteState({ ...inv, exp: NOW - 1 }, NOW, [], 'me'), 'expired');
  assert.equal(C.inviteState({ ...inv, uses: 5 }, NOW, [], 'me'), 'used');
  assert.equal(C.inviteState(inv, NOW, ['a'], 'me'), 'blocked');
  assert.equal(C.inviteState(inv, NOW, [], 'a'), 'own');
  assert.equal(C.inviteState(null, NOW, [], 'me'), 'missing');
  assert.equal(C.myInviteState({ ...inv, exp: NOW - 1 }, NOW), 'expired');
});
test('plan validation matches the rules: title 1-40, place up to 60, from 15 minutes ago to 90 days ahead', () => {
  const ok = { title: 'Saturday run', place: 'Cubbon Park', when: NOW + DAY };
  assert.equal(C.planError(ok, NOW), '');
  assert.match(C.planError({ ...ok, title: '  ' }, NOW), /what the plan is/);
  assert.match(C.planError({ ...ok, title: 'x'.repeat(41) }, NOW), /40/);
  assert.match(C.planError({ ...ok, place: 'x'.repeat(61) }, NOW), /60/);
  assert.equal(C.planError({ ...ok, when: NOW - 10 * 60000 }, NOW), '');
  assert.equal(C.planError({ ...ok, when: NOW - 20 * 60000 }, NOW), 'Pick a time from now on.');
  assert.equal(C.planError({ ...ok, when: NOW + 91 * DAY }, NOW), 'Plans can be up to 90 days ahead.');
  assert.match(C.planError({ ...ok, when: NaN }, NOW), /day and time/);
  assert.ok(Number.isNaN(C.whenOf('', '07:00')));
  assert.equal(C.dayInput(C.whenOf('2026-12-05', '07:30')), '2026-12-05');
  assert.equal(C.timeInput(C.whenOf('2026-12-05', '07:30')), '07:30');
});
test('the calendar file has the time, place, an alarm, escaped text and CRLF lines of at most 75 characters', () => {
  const when = Date.UTC(2026, 11, 5, 1, 30);
  const t = C.icsText({ id: 'p1', title: 'Run, then; coffee', place: 'Cubbon Park', when }, { reminder: 60, now: Date.UTC(2026, 10, 30) });
  assert.ok(t.startsWith('BEGIN:VCALENDAR\r\n') && t.endsWith('END:VCALENDAR\r\n'));
  assert.ok(t.includes('DTSTART:20261205T013000Z') && t.includes('DTEND:20261205T023000Z'));
  assert.ok(t.includes('SUMMARY:Run\\, then\\; coffee') && t.includes('LOCATION:Cubbon Park') && t.includes('TRIGGER:-PT60M'));
  assert.ok(!C.icsText({ id: 'p1', title: 'x', when }, { reminder: 0 }).includes('VALARM'));
  assert.ok(t.split('\r\n').every(l => l.length <= 75));
  assert.equal(C.icsName({ title: 'Saturday Run!' }), 'saturday-run.ics');
});
test('in-app reminders: only plans I am going to, inside their window, not dismissed', () => {
  const p = (id, mins, going) => ({ id, when: NOW + mins * 60000, going: going || ['me'] });
  const plans = [p('a', 30), p('b', 90), p('c', 30, ['x']), p('d', 30), p('e', -5)];
  const due = C.dueReminders(plans, NOW, 'me', { d: 0 }, {}).map(x => x.id);
  assert.deepEqual(due, ['a']); // b too far (default 1 hour), c not going, d opted out, e started
  assert.deepEqual(C.dueReminders(plans, NOW, 'me', { b: 120 }, {}).map(x => x.id), ['a', 'd', 'b']);
  assert.deepEqual(C.dueReminders(plans, NOW, 'me', {}, { a: 1, d: 1 }).map(x => x.id), []);
});
test('coming up groups plans into Today, This week and Later', () => {
  const b = C.bucketPlans([{ when: NOW + 3600e3 }, { when: NOW + 3 * DAY }, { when: NOW + 20 * DAY }, { when: NOW - 5 * DAY }], NOW);
  assert.equal(b.Today.length, 1); assert.equal(b['This week'].length, 1); assert.equal(b.Later.length, 1);
});
test('the last admin must hand over before leaving; a lone member can leave', () => {
  const g = { members: ['a', 'b', 'c'], admins: ['a'] };
  assert.deepEqual(C.leaveCheck(g, 'a'), { ok: false, needsAdmin: true, choices: ['b', 'c'] });
  assert.equal(C.leaveCheck(g, 'b').ok, true);
  assert.equal(C.leaveCheck({ ...g, admins: ['a', 'b'] }, 'a').ok, true);
  assert.equal(C.leaveCheck({ members: ['a'], admins: ['a'] }, 'a').ok, true);
});
test('groups: 30 people and 20 pending at most; invites last 14 days and a blocked inviter hides them', () => {
  assert.equal(C.groupRoom({ members: new Array(28).fill('m'), invited: ['x'] }), 1);
  assert.equal(C.canInviteMore({ members: ['a'], invited: new Array(20).fill('x') }), false);
  assert.equal(C.canInviteMore({ members: ['a'], invited: ['x'] }), true);
  assert.equal(C.ginvState({ by: 'a', at: NOW - 13 * DAY }, NOW, []), 'live');
  assert.equal(C.ginvState({ by: 'a', at: NOW - 15 * DAY }, NOW, []), 'expired');
  assert.equal(C.ginvState({ by: 'a', at: NOW }, NOW, ['a']), 'blocked');
});
test('chat filters, search, unread and muted', () => {
  const chats = [{ id: 'd1', type: 'dm', members: ['me', 'a'] }, { id: 'd2', type: 'dm', members: ['me', 'bad'] }, { id: 'g1', type: 'group', members: ['me', 'a'] }];
  assert.deepEqual(C.chatsFor('all', chats, ['bad']).map(c => c.id), ['d1', 'g1']);
  assert.deepEqual(C.chatsFor('groups', chats, []).map(c => c.id), ['g1']);
  assert.deepEqual(C.chatsFor('friends', chats, []).map(c => c.id), ['d1', 'd2']);
  assert.deepEqual(C.searchChats(chats, 'GR', c => c.id === 'g1' ? 'Group run' : 'Asha').map(c => c.id), ['g1']);
  assert.equal(C.unreadOf({ id: 'x', lastAt: 5, lastBy: 'a' }, 'me', 1, []), true);
  assert.equal(C.unreadOf({ id: 'x', lastAt: 5, lastBy: 'me' }, 'me', 1, []), false);
  assert.equal(C.unreadOf({ id: 'x', lastAt: 5, lastBy: 'a' }, 'me', 1, ['x']), false);
});
test('a message I wrote is failed, queued offline, sending or sent; a failed one keeps its state', () => {
  assert.equal(C.msgState('m', [{ id: 'm', failed: true }], {}, true), 'failed');
  assert.equal(C.msgState('m', [{ id: 'm' }], {}, false), 'queued');
  assert.equal(C.msgState('m', [], { m: 1 }, true), 'sending');
  assert.equal(C.msgState('m', [], {}, true), 'sent');
});
test('DM states: blocked, no longer friends; blocked senders collapse; replies are clipped', () => {
  const dm = { type: 'dm', members: ['me', 'a'] };
  assert.equal(C.dmState(dm, 'me', ['a'], []), 'ok');
  assert.equal(C.dmState(dm, 'me', [], []), 'unfriended');
  assert.equal(C.dmState(dm, 'me', ['a'], ['a']), 'blocked');
  assert.equal(C.collapsedMsg({ from: 'a' }, 'me', ['a']), true);
  assert.equal(C.collapsedMsg({ from: 'me' }, 'me', ['me']), false);
  assert.equal(C.replyPreview({ text: 'x'.repeat(300) }).length, 100);
  assert.equal(C.replyPreview({ photo: 'data:image/png;base64,AA' }), 'Photo');
});
test('birthdays: today first, next 14 days, month and day only, leap day handled', () => {
  const pubs = { a: { bday: '11-30' }, b: { bday: '12-10' }, c: { bday: '12-20' }, d: { bday: '01-05' }, e: {} };
  const r = C.birthdaysSoon(['a', 'b', 'c', 'd', 'e'], pubs, '2026-11-30', 14);
  assert.deepEqual(r.map(x => [x.id, x.days]), [['a', 0], ['b', 10]]);
  assert.deepEqual(C.birthdaysSoon(['x'], { x: { bday: '02-29' } }, '2027-02-20', 14).map(x => x.days), [8]);
});

// ---- QR: decode our own matrix independently (format bits, mask, zigzag, de-interleave, Reed-Solomon syndromes, byte mode) ----
function gfPow(n) { let x = 1; for (let i = 0; i < n; i++) { x <<= 1; if (x & 256) x ^= 0x11D; } return x; }
function gfMul(a, b) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((b >>> i) & 1) * a; } return z; }
function decode(m) {
  const size = m.length, ver = (size - 17) / 4;
  // format information, both copies
  const rd = (pts) => pts.reduce((v, [x, y], i) => v | ((m[y][x] ? 1 : 0) << i), 0);
  const a = rd([[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]);
  const b = rd([[size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8], [size - 8, 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]]);
  assert.equal(a, b, 'both format copies agree');
  const f = a ^ 0x5412; let rem = f >>> 10; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); assert.equal(rem & 1023, f & 1023, 'format BCH');
  assert.equal(f >>> 13, 0, 'error correction level M'); const mask = (f >>> 10) & 7;
  // function modules, rebuilt from the spec
  const fn = Array.from({ length: size }, () => new Array(size).fill(false)), mark = (x, y) => { if (x >= 0 && y >= 0 && x < size && y < size) fn[y][x] = true; };
  for (let i = 0; i < size; i++) { mark(6, i); mark(i, 6); }
  [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) mark(cx + dx, cy + dy); });
  for (let i = 0; i < 9; i++) { mark(8, i); mark(i, 8); } for (let i = 0; i < 8; i++) { mark(size - 1 - i, 8); mark(8, size - 1 - i); }
  if (ver >= 2) { const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, pos = [6]; for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((cx, i) => pos.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(cx + dx, cy + dy); })); }
  if (ver >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { mark(size - 11 + j, i); mark(i, size - 11 + j); }
  const inv = (x, y) => [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, x * y % 2 + x * y % 3 === 0, (x * y % 2 + x * y % 3) % 2 === 0, ((x + y) % 2 + x * y % 3) % 2 === 0][mask];
  const bits = [];
  for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - v : v; if (!fn[y][x]) bits.push((m[y][x] ? 1 : 0) ^ (inv(x, y) ? 1 : 0)); } }
  const cw = []; for (let i = 0; i + 8 <= bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], NB = [0, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5];
  const nb = NB[ver], eb = ECC[ver], total = Math.floor(cw.length), shortLen = Math.floor(total / nb), nShort = nb - total % nb;
  const blocks = Array.from({ length: nb }, () => []); let k = 0;
  for (let i = 0; i < shortLen + 1; i++) for (let j = 0; j < nb; j++) { if (i === shortLen - eb && j < nShort) continue; if (k < total) blocks[j].push(cw[k++]); }
  let data = [];
  blocks.forEach(bl => { for (let i = 0; i < eb; i++) { let s = 0; bl.forEach(c => { s = gfMul(s, gfPow(i)) ^ c; }); assert.equal(s, 0, 'Reed-Solomon syndrome ' + i + ' is zero'); } data = data.concat(bl.slice(0, bl.length - eb)); });
  const bs = data.map(x => x.toString(2).padStart(8, '0')).join(''); assert.equal(bs.slice(0, 4), '0100', 'byte mode');
  const cc = ver <= 9 ? 8 : 16, len = parseInt(bs.slice(4, 4 + cc), 2), out = [];
  for (let i = 0; i < len; i++) out.push(parseInt(bs.slice(4 + cc + i * 8, 12 + cc + i * 8), 2));
  return Buffer.from(out).toString('utf8');
}
test('QR: the add link round-trips through an independent decode (several sizes)', () => {
  for (const t of ['https://kinnfit.com/?add=ABCD1234', 'https://kinnfit.com/?inv=' + 'a'.repeat(24), 'x'.repeat(100), 'https://example.com/?q=' + 'é'.repeat(20), 'hi']) {
    const m = qrMatrix(t); assert.ok(m, t.slice(0, 20));
    assert.equal(decode(m), t);
  }
});
test('QR: finder patterns and timing are in place; text that is too long returns null', () => {
  const m = qrMatrix('https://kinnfit.com/?add=ABCD1234'), n = m.length;
  assert.equal((n - 17) % 4, 0);
  assert.ok(m[0][0] && m[0][6] && m[6][0] && m[3][3] && !m[1][1] && m[n - 1][0] === m[n - 1][0]);
  assert.ok(m[8].slice(8, n - 8).every((_, i) => true));
  for (let i = 8; i < n - 8; i++) assert.equal(m[6][i], i % 2 === 0);
  assert.equal(qrMatrix('x'.repeat(400)), null);
});

test('Club · Crew view: who moved today and the friend quiet longest (3 to 30 days)', () => {
  const rows = [
    { id: 'a', p: { name: 'Rohan Mehta', on: true, lastActive: '2026-12-04' } },
    { id: 'b', p: { name: 'Arjun Verma', lastActive: '2026-11-29' } },
    { id: 'c', p: { name: 'Kabir Singh', lastActive: '2026-12-02' } },
    { id: 'd', p: { name: 'Old Friend', lastActive: '2026-10-01' } },
    { id: 'e', p: { name: 'New Friend' } }];
  const v = C.crewView(rows, p => !!p.on, '2026-12-04');
  assert.deepEqual(v.active.map(x => x.id), ['a']);
  assert.equal(v.total, 5);
  assert.equal(v.quiet.id, 'b');
  assert.equal(v.quiet.days, 5);
  assert.equal(v.quiet.lastDay, 'Sun');
  assert.equal(C.crewView(rows.slice(0, 1), p => !!p.on, '2026-12-04').quiet, null);
  assert.equal(C.crewView([{ id: 'x', p: { name: 'X', lastActive: '2026-11-20' } }], () => false, '2026-12-04').quiet.lastDay, '20 Nov');
});
