// D-28: the community "Coming next" list dropped an event the moment it started and kept a cancelled one (a non-admin host
// cannot update the community's list); the dashboard counted cancelled events as held; "knope" was read but never written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as KC from '../../src/ui4/kclub.js';
const now = Date.parse('2026-12-25T10:00:00Z'), M = 60e3;
const c = { evs: [{ id: 'a', when: now + 60 * M }, { id: 'b', when: now - 30 * M }, { id: 'c', when: now - 90 * M }, { id: 'x', when: now + 120 * M }] };

test('a started event stays in Coming next until it ends; a cancelled one is left out', () => {
  assert.deepEqual(KC.upcoming(c, now, id => id === 'x').map(e => e.id), ['b', 'a']);
  assert.deepEqual(KC.pastEvs(c, now, id => id === 'x').map(e => e.id), ['c']);
});
test('dashboard: a cancelled past event is not counted as held', () => {
  const d = KC.dashStats({ members: [], past: [{ going: ['u'], checked: ['u'] }, { going: ['v'], checked: [], off: true }], asks: 0, now });
  assert.equal(d.held, 1); assert.equal(d.avgGoing, 1);
});
test('knope is gone; the page and dashboard pass the cancelled check (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p8.js', import.meta.url), 'utf8');
  assert.ok(!s.includes('kinn-knope-'));
  assert.ok(s.includes('KC.upcoming(c, now, evOff)'));
  assert.ok(s.includes('off: evOff(past[i].id)'));
});
