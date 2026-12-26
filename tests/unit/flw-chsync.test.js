// D-31: a challenge score update waited 20 s in page memory after a log; closing KinnFit lost it. Now a note stays on the phone
// until the scores are saved, and the next start (after the older days load) replays it once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const P4 = await import('../../src/ui4/p4x.js');
const X = await import('../../src/ui4/p6x.js');
const { today, addDays } = await import('../../src/ui4/core/format.js');
const t = today();
const writes = [];
let fail = false;
const ch = { id: 'c1', metric: 'workouts', target: 5, start: addDays(t, -2), end: addDays(t, 4), days: 7, members: ['me'], by: 'me' };
const api = {
  getU: () => ({ uid: 'me' }), getS: () => ({ sessions: [{ date: t, sets: [{}] }], acts: [] }), getSocial: () => ({}), online: () => true,
  activeOn: k => k === t, myName: () => 'Asha', render() {}, toast() {}, ensurePubs: async () => {}, maskBad: x => x,
  fb: { now: () => 'NOW', list: async (p, o) => (o.where[0][0] === 'members' ? [ch] : []), set: async (p, d) => { if (fail) throw new Error('offline'); writes.push(p); } },
};
P4.X.A = api; X.X6.A = api;

test('a log leaves a note; a failed save keeps it; the replay at start sends the score once and clears it', async () => {
  X.onLog(); // the 20 s timer would run later; the tab is "closed" before it fires
  assert.ok(store.get('kinn-chsync-me'), 'note written at log time');
  fail = true; assert.equal(await X.replayScores(), false); assert.ok(store.get('kinn-chsync-me'), 'kept after a failed save');
  fail = false; X.ps.last = {};
  const [a, b] = [X.replayScores(), X.replayScores()];
  assert.equal(a, b, 'one replay at a time');
  assert.equal(await a, true);
  assert.equal(writes.filter(p => p === 'challenges/c1/scores/me').length, 1);
  assert.equal(store.has('kinn-chsync-me'), false, 'cleared after saving');
  assert.equal(await X.replayScores(), false, 'no note: nothing runs');
  assert.equal(writes.length, 1);
});
test('offline log still leaves the note; replay is wired after older days load (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p6x.js', import.meta.url), 'utf8');
  assert.ok(s.includes('export function onLog() { if (!U()) return; chNote(true); if (!online()) return;'));
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  const i = app.indexOf('async function loadOlderDays('), j = app.indexOf('\n}', i);
  assert.ok(app.slice(i, j).includes('P6.replayScores()'));
  assert.ok(readFileSync(new URL('../../src/ui4/p6.js', import.meta.url), 'utf8').includes('replayScores = X.replayScores'));
});
test.after(() => X.reset());
