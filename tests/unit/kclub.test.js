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
  assert.equal(KC.ACTION.join.label, 'Join club'); assert.equal(KC.ACTION.ask.label, 'Request to join');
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
  assert.deepEqual(c.map(o => o.op + ' ' + o.path), ['set clubs/alice_1', 'set clubs/alice_1/private/detail', 'set clubs/alice_1/members/alice']);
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
