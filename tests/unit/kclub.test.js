// Unit tests for persistent clubs (Phase E5, spec 27-40, ADR-0002): src/ui4/kclub.js.
// Run with: node --test tests/unit/kclub.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as KC from '../../src/ui4/kclub.js';

const form = (over = {}) => ({ name: 'Cubbon Park Runners', kind: 'run', about: 'Easy Sunday runs', mode: 'open', lat: 12.97163, lng: 77.59461, areaName: 'Near Cubbon Park, Bengaluru', place: 'Bal Bhavan gate', ...over });

test('a free club id: {uid}_1 to _3, none when all three are used', () => {
  assert.equal(KC.freeId('u', []), 'u_1'); assert.equal(KC.freeId('u', ['u_1', 'u_3']), 'u_2'); assert.equal(KC.freeId('u', ['u_1', 'u_2', 'u_3']), '');
});

test('create: checks the form; the public summary has the rounded area only, the detail the exact spot', () => {
  assert.deepEqual(KC.checkForm(form()), {});
  const e = KC.checkForm(form({ name: 'x', kind: '', about: 'a'.repeat(201), place: '', areaName: '', mode: 'secret' }));
  assert.deepEqual(Object.keys(e).sort(), ['about', 'area', 'kind', 'mode', 'name', 'place']);
  const { pub, det, mem } = KC.build(form(), { me: 'alice', name: 'Alice Kumar' });
  assert.deepEqual([pub.by, pub.byName, pub.lat, pub.lng, pub.cell, pub.n, pub.status], ['alice', 'Alice', 12.97, 77.59, '51_310', 1, 'on']);
  assert.ok(!('place' in pub) && !('plat' in pub));
  assert.deepEqual(det, { place: 'Bal Bhavan gate', plat: 12.97163, plng: 77.59461 });
  assert.deepEqual(mem, { name: 'Alice', role: 'owner' });
});

test('join state by mode: open, ask (asked / approved), invite, removed, member, owner', () => {
  const c = m => ({ by: 'alice', mode: m });
  assert.equal(KC.joinState(c('open'), 'bob', {}), 'join');
  assert.equal(KC.joinState(c('ask'), 'bob', {}), 'ask');
  assert.equal(KC.joinState(c('ask'), 'bob', { ask: {} }), 'asked');
  assert.equal(KC.joinState(c('ask'), 'bob', { ask: { ok: true } }), 'approved');
  assert.equal(KC.joinState(c('invite'), 'bob', {}), 'invite-only');
  assert.equal(KC.joinState(c('invite'), 'bob', { invite: {} }), 'invited');
  assert.equal(KC.joinState(c('open'), 'bob', { member: true }), 'member');
  assert.equal(KC.joinState(c('open'), 'alice', {}), 'owner');
  assert.equal(KC.joinState(c('open'), 'bob', { nope: true }), 'removed');
  assert.equal(KC.ACTION.join.label, 'Join community'); assert.equal(KC.ACTION.ask.label, 'Request to join');
});

test('upcoming events from the club list: future only, soonest first; adding keeps 10, upcoming first, then recent past', () => {
  const now = 1e12, H = 36e5, evs = [{ id: 'a', title: 'A', when: now + 5 * H }, { id: 'b', title: 'B', when: now - H }, { id: 'c', title: 'C', when: now + H }];
  assert.deepEqual(KC.upcoming({ evs }, now).map(e => e.id), ['c', 'a']);
  const next = KC.addEvent(evs, { id: 'd', title: 'D', when: now + 2 * H }, now);
  assert.deepEqual(next.map(e => e.id), ['b', 'c', 'd', 'a']);
  assert.deepEqual(KC.pastEvs({ evs: next }, now).map(e => e.id), ['b']);
  const olds = Array.from({ length: 10 }, (_, i) => ({ id: 'p' + i, title: 'P', when: now - (i + 1) * H }));
  const kept = KC.addEvent(olds, { id: 'n', title: 'N', when: now + H }, now);
  assert.equal(kept.length, 10); assert.ok(kept.some(e => e.id === 'n')); assert.ok(!kept.some(e => e.id === 'p9'), 'the oldest past event goes');
  const many = Array.from({ length: 12 }, (_, i) => ({ id: 'e' + i, title: 'E', when: now + (i + 1) * H }));
  const ten = KC.addEvent(many, { id: 'z', title: 'Z', when: now + 99 * H }, now);
  assert.equal(ten.length, 10); assert.ok(!ten.some(e => e.id === 'z'), 'the furthest upcoming event is the one left out');
});

test('owner dashboard numbers: members, new this week, events held, show-up rate, average per event', () => {
  const now = 1e12, D = 864e5;
  const members = [{ at: now - 10 * D }, { at: now - 2 * D }, { at: now - D }];
  const past = [{ going: ['a', 'b', 'c', 'd'], checked: ['a', 'b', 'c'] }, { going: ['a', 'b'], checked: ['a'] }, { going: ['a', 'b', 'c'], checked: [] }];
  const s = KC.dashStats({ members, past, asks: 2, now });
  assert.deepEqual([s.members, s.newWeek, s.held, s.asks], [3, 2, 3, 2]);
  assert.equal(s.showRate, 67); // (3 + 1) of (4 + 2) on the events that used check-in
  assert.equal(s.avgGoing, 3);
  assert.equal(KC.dashStats({ members: [], past: [], asks: 0, now }).showRate, null);
});

test('writes: create, join, leave and remove use the shapes the rules check', () => {
  const f = { now: () => 'NOW', inc: n => 'inc' + n }, b = KC.build(form(), { me: 'alice', name: 'Alice Kumar' });
  const c = KC.createOps('alice_1', b, 'alice', f);
  // v5.0.2 (owner): the name is reserved first, in the same batch (names are unique).
  assert.deepEqual(c.map(o => o.op + ' ' + o.path), ['set kcnames/cubbon-park-runners', 'set clubs/alice_1', 'set clubs/alice_1/private/detail', 'set clubs/alice_1/members/alice']);
  assert.deepEqual(c[0].data, { cid: 'alice_1', by: 'alice', name: 'Cubbon Park Runners', w: ['cubbon', 'park', 'runners'] }); c.shift();
  assert.equal(c[0].data.at, 'NOW'); assert.equal(c[2].data.role, 'owner'); assert.equal(c[2].data.kg, 'NOW', 'the owner carries the club generation'); assert.ok(!('evs' in c[0].data), 'a new club has no event list');
  const j = KC.joinOps('alice_1', 'bob', 'Bob Roy', f, { kg: 'AT' });
  assert.deepEqual(j[0].data, { name: 'Bob', role: 'member', at: 'NOW', kg: 'AT' }); assert.deepEqual(j[1].data, { n: 'inc1' }); assert.equal(j.length, 2);
  // An approved request or an invite is cleared in the same write.
  assert.deepEqual(KC.joinOps('alice_1', 'bob', 'Bob', f, { kg: 'AT', ask: true, invite: true }).slice(2).map(o => o.op + ' ' + o.path), ['delete clubs/alice_1/asks/bob', 'delete clubs/alice_1/invites/bob']);
  assert.deepEqual(KC.leaveOps('alice_1', 'bob', f).map(o => o.op + ' ' + o.path + ' ' + JSON.stringify(o.data || {})), ['delete clubs/alice_1/members/bob {}', 'update clubs/alice_1 {"n":"inc-1"}']);
  const r = KC.removeOps('alice_1', 'bob', f); assert.equal(r.length, 3); assert.equal(r[2].path, 'clubs/alice_1/nope/bob');
  assert.equal(KC.SUBS[KC.SUBS.length - 1], 'members', 'member documents are cleared on delete');
});

test('a member document from an older club in the same slot is stale', () => {
  const at = { toMillis: () => 5000 };
  assert.ok(!KC.staleMember({ kg: { toMillis: () => 5000 } }, { at }));
  assert.ok(KC.staleMember({ kg: { toMillis: () => 4000 } }, { at }));
  assert.ok(KC.staleMember({}, { at }), 'no generation: stale');
  assert.ok(KC.staleMember({ kg: at }, null), 'the club is gone');
  assert.ok(!KC.staleMember(null, { at }), 'no document: nothing to clear');
});

test('a club event entry is id, title (60 characters) and the time as a date', () => {
  const e = KC.evOf({ id: 'h1', title: 'x'.repeat(80), when: 1767225600000, place: 'Gate 2' });
  assert.deepEqual(Object.keys(e).sort(), ['id', 'title', 'when']);
  assert.equal(e.title.length, 60); assert.ok(e.when instanceof Date); assert.equal(e.when.getTime(), 1767225600000);
});

// ===== v4.6.0: Communities =====
const fbx = { now: () => 'NOW', inc: n => ['inc', n] };
test('v4.6: who may post or chat, by role; an older club stays open to everyone', () => {
  for (const [who, member, mentor, admin] of [['all', true, true, true], ['mentors', false, true, true], ['admins', false, false, true]]) {
    assert.deepEqual([KC.may(who, 'member'), KC.may(who, 'mentor'), KC.may(who, 'admin'), KC.may(who, 'owner')], [member, mentor, admin, true]);
  }
  assert.deepEqual(KC.settingsOf({}), { post: 'all', talk: 'all', host: 'admins', photos: true, links: true, slow: false, rules: '' });
});
test('v4.6: a new community starts with house rules, photos on and links off; 200 people fill it', () => {
  const { pub } = KC.build(form(), { me: 'alice', name: 'Alice' });
  assert.equal(pub.rules, KC.DEFAULT_RULES); assert.deepEqual([pub.post, pub.talk, pub.photos, pub.links, pub.slow], ['all', 'all', true, false, false]);
  assert.equal(KC.joinState({ by: 'a', mode: 'open', n: 200 }, 'bob', {}), 'full'); assert.equal(KC.joinState({ by: 'a', mode: 'open', n: 199 }, 'bob', {}), 'join'); assert.equal(KC.joinState({ by: 'a', mode: 'open', n: 200 }, 'bob', { member: true }), 'member');
  assert.ok(KC.SUBS.includes('posts') && KC.SUBS.includes('last'), 'deleting a community clears them');
});
test('v4.6: phone numbers are always stopped, links only when the owner turned them off', () => {
  for (const x of ['call 9876543210', '+91 98765 43210', '98765-43210 pls', 'no:09876543210']) assert.ok(KC.hasPhone(x), x);
  for (const x of ['ran 10.5 km in 55:30', '10000 steps', 'id 12345678901234', '2026-12-11 06:30', '5 x 100 kg']) assert.ok(!KC.hasPhone(x), x);
  for (const x of ['https://x.com', 'WWW.x.com', 'chat.whatsapp.com/abc']) assert.ok(KC.hasLink(x), x);
  const o = l => ({ links: l, badWords: t => /rude/.test(t), badMsg: 'BAD' });
  assert.equal(KC.textProblem('https://x.com', o(true)), ''); assert.match(KC.textProblem('https://x.com', o(false)), /Links/); assert.equal(KC.textProblem('rude', o(true)), 'BAD'); assert.match(KC.textProblem('9876543210', o(true)), /phone/); assert.equal(KC.textProblem('hi', o(false)), '');
});
test('v4.6: the writes for a post and a message carry the exact fields the rules check', () => {
  const ops = KC.postOps('a_1', 'p1', { uid: 'bob', mem: { name: 'Bob', role: 'member', at: 1, kg: 1 }, kind: 'win', text: ' 5k ', photo: 'data:x' }, fbx);
  assert.deepEqual(ops, [{ op: 'set', path: 'clubs/a_1/posts/p1', data: { from: 'bob', name: 'Bob', role: 'member', kind: 'win', text: '5k', at: 'NOW', photo: 'data:x' } }, { op: 'set', path: 'clubs/a_1/last/bob', data: { p: 'NOW' }, merge: true }]);
  assert.equal(KC.msgOps('a_1', 'm', { uid: 'bob', text: 'x', mem: { name: 'Bob', role: 'member' } }, fbx).length, 1); assert.deepEqual(KC.msgOps('a_1', 'm', { uid: 'bob', text: 'x', slow: true }, fbx)[1].data, { m: 'NOW' });
});
test('v4.6: the feed hides blocked people, posts I reported and posts under review; admins still see those under review', () => {
  const posts = [{ id: 'a', from: 'x', at: 1 }, { id: 'b', from: 'bad', at: 2 }, { id: 'c', from: 'x', at: 3, hide: true }, { id: 'd', from: 'x', at: 4 }, { id: 'a', from: 'x', at: 1 }];
  const o = { me: 'me', cid: 'k', blocked: ['bad'], flagged: new Set(['clubs/k/posts/d']) };
  assert.deepEqual(KC.feedOf(posts, o).map(p => p.id), ['a']); assert.deepEqual(KC.feedOf(posts, { ...o, mod: true }).map(p => p.id), ['c', 'a']);
});
test('v4.6: near me: the whole city, only my area, or one activity', () => {
  const l = [{ id: 'a', km: 1, kind: 'run' }, { id: 'b', km: 12, kind: 'run' }, { id: 'c', km: 2, kind: 'gym' }], ids = o => KC.filterNear(l, o).map(x => x.id);
  assert.deepEqual(ids({ scope: 'city' }), ['a', 'b', 'c']); assert.deepEqual(ids({ scope: 'area' }), ['a', 'c']); assert.deepEqual(ids({ scope: 'area', kind: 'run' }), ['a']);
  assert.deepEqual(KC.kindsIn(l).map(k => k[0]), ['run', 'gym']);
});
