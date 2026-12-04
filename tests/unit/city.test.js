// Unit tests for the Discover city feed (Phase E6, spec 62): src/ui4/city.js.
// Run with: node --test tests/unit/city.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CT from '../../src/ui4/city.js';

const NOW = new Date('2026-12-04T10:00:00').getTime(), DAY = 864e5;

test('your city comes from your home area; the key is plain lowercase letters', () => {
  assert.equal(CT.cityOf('Koramangala'), 'Bengaluru'); assert.equal(CT.cityOf('Nowhere'), ''); assert.equal(CT.cityOf(null), '');
  assert.equal(CT.cityKey('Bengaluru'), 'bengaluru'); assert.equal(CT.cityKey('New Delhi'), 'new-delhi');
  assert.equal(CT.pathOf('Bengaluru', 'alice', 'win-p1'), 'city/bengaluru/posts/alice_win-p1');
});

test('only crew posts can be public, and only with a city', () => {
  assert.ok(CT.canPublic('crew', 'Bengaluru')); assert.ok(CT.canPublic(undefined, 'Bengaluru'));
  assert.ok(!CT.canPublic('close', 'Bengaluru')); assert.ok(!CT.canPublic('me', 'Bengaluru')); assert.ok(!CT.canPublic('crew', ''));
});

test('the Discover copy: first name, city, words only, 30 days', () => {
  const p = CT.cityPost({ uid: 'alice', name: 'Alice Kumar', city: 'Bengaluru', text: '  went   for a run  · Sunday 🏃 '.repeat(10), now: NOW });
  assert.deepEqual(Object.keys(p).sort(), ['by', 'city', 'exp', 'name', 'text']);
  assert.equal(p.name, 'Alice'); assert.ok(p.text.length <= 140); assert.ok(!/\s\s/.test(p.text));
  assert.equal(p.exp.getTime(), NOW + 30 * DAY);
});

test('Discover hides expired posts, people you blocked or on a break, and posts you hid; newest first', () => {
  const l = [
    { id: 'a', by: 'bob', at: NOW - 3 * DAY, exp: NOW + DAY }, { id: 'b', by: 'carol', at: NOW - DAY, exp: NOW + 20 * DAY },
    { id: 'c', by: 'dave', at: NOW, exp: NOW - 1 }, { id: 'd', by: 'erin', at: NOW, exp: NOW + DAY }, { id: 'e', by: 'fay', at: NOW, exp: NOW + DAY }, { id: 'f', by: 'gus', at: NOW, exp: NOW + DAY }
  ];
  const v = CT.visible(l, { now: NOW, blocked: ['erin'], away: u => u === 'fay', hidden: ['f'] });
  assert.deepEqual(v.map(p => p.id), ['b', 'a']);
  assert.equal(CT.daysLeft({ exp: NOW + 1.5 * DAY }, NOW), 2);
  assert.deepEqual(CT.expired([{ p: 'x', exp: NOW - 1 }, { p: 'y', exp: NOW + 1 }], NOW).map(x => x.p), ['x']);
});
