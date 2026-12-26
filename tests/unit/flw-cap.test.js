// D-27: raising an event's cap never moved anyone off the waiting list, and a refused join left the event in hNope forever.
// Now saving the edit re-reads the detail and lets in as many waiting people as there are free places (they are told), and a
// successful join clears hNope.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPromote } from '../../src/ui4/clubs.js';

test('toPromote: free places go to the waiting list in order', () => {
  assert.deepEqual(toPromote({ cap: 6, n: 5 }, { going: ['a', 'b', 'c', 'd', 'e'], waitlist: ['w1', 'w2'] }), ['w1']);
  assert.deepEqual(toPromote({ cap: 8, n: 5 }, { going: ['a', 'b', 'c', 'd', 'e'], waitlist: ['w1', 'w2'] }), ['w1', 'w2']);
  assert.deepEqual(toPromote({ cap: 5, n: 5 }, { going: ['a', 'b', 'c', 'd', 'e'], waitlist: ['w1'] }), []);
  assert.deepEqual(toPromote({ cap: 6 }, null), []);
});
test('saveEdit promotes after the save; join clears hNope (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p5x.js', import.meta.url), 'utf8');
  const se = s.slice(s.indexOf('export async function saveEdit('), s.indexOf('export async function cancelClub('));
  assert.ok(se.includes('const up = K.toPromote(cs.byId[h.id] || h, d2); if (up.length) moved = await promoteFromLine(cs.byId[h.id] || h, d2, up);'));
  const jo = s.slice(s.indexOf('export async function joinOpen('), s.indexOf('export async function joinWait('));
  assert.ok(jo.includes("listDel('hNope', h.id); ls.set('kinn-hnope-'"));
});
test('join still counts the plan stat and pushes the host (review of 477c82e)', () => {
  const s = readFileSync(new URL('../../src/ui4/p5x.js', import.meta.url), 'utf8');
  const jo = s.slice(s.indexOf('export async function joinOpen('), s.indexOf('export async function joinWait('));
  const line = jo.split('\n').find(l => l.includes("listAdd('hMine', h.id)"));
  assert.ok(line, 'join success line found');
  const code = line.split('//')[0];
  assert.ok(code.includes("A().bumpC('plan')"), 'bumpC not commented out');
  assert.ok(code.includes("A().pushSend({ t: 'hjoin', h: h.id })"), 'hjoin push not commented out');
});
