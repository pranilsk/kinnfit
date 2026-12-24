// Unit tests for the pure P3 logging helpers (src/ui4/log.js). No browser, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../src/ui4/log.js';

const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10); };
const TODAY = '2026-11-30';

test('foodDayState: today, 30 days of past, planned week, then locked or blocked (LC-03/04 use the shown day)', () => {
  assert.equal(L.foodDayState(TODAY, TODAY, addDays), 'today');
  assert.equal(L.foodDayState('2026-11-26', TODAY, addDays), 'past');
  assert.equal(L.foodDayState('2026-10-31', TODAY, addDays), 'past');
  assert.equal(L.foodDayState('2026-10-30', TODAY, addDays), 'locked');
  assert.equal(L.foodDayState('2026-12-02', TODAY, addDays), 'planned');
  assert.equal(L.foodDayState('2026-12-20', TODAY, addDays), 'blocked');
});

test('weightJump: 3 kg or 5 percent from the last weigh-in asks to confirm (configurable)', () => {
  assert.equal(L.weightJump(72, 72.8).big, false);
  assert.equal(L.weightJump(72, 75).big, true);
  assert.equal(L.weightJump(72, 69).big, true);
  assert.equal(L.weightJump(40, 42.2).big, true);              // 5.5 percent, under 3 kg
  assert.equal(L.weightJump(100, 102.9).big, false);
  assert.equal(L.weightJump(null, 80).big, false);              // first weigh-in never asks
  assert.equal(L.weightJump(72, 74, { kg: 1.5, pct: 50 }).big, true); // thresholds can change
  assert.deepEqual({ kg: L.WEIGHT_JUMP.kg, pct: L.WEIGHT_JUMP.pct }, { kg: 3, pct: 5 });
});
test('weightProblem and sleepProblem bound the inputs', () => {
  assert.ok(L.weightProblem(5)); assert.ok(L.weightProblem(NaN)); assert.equal(L.weightProblem(72.4), '');
  assert.ok(L.sleepProblem(15)); assert.ok(L.sleepProblem(NaN)); assert.equal(L.sleepProblem(0), ''); assert.equal(L.sleepProblem(14), '');
});
test('sleepHours handles crossing midnight', () => {
  assert.equal(L.sleepHours('23:15', '06:40'), 7.4);
  assert.equal(L.sleepHours('01:00', '08:30'), 7.5);
  assert.equal(L.sleepHours('', '08:30'), null);
});

test('foodProblems: name, serving, kcal 1-4999, and macros cannot exceed calories', () => {
  const ok = { name: 'Khichdi bowl', serving: '1 bowl', kcal: 320, p: 12, c: 52, f: 6 };
  assert.deepEqual(L.foodProblems(ok), {});
  assert.ok(L.foodProblems({ ...ok, name: ' ' }).name);
  assert.ok(L.foodProblems({ ...ok, serving: '' }).serving);
  assert.ok(L.foodProblems({ ...ok, kcal: 0 }).kcal);
  assert.ok(L.foodProblems({ ...ok, kcal: 5000 }).kcal);
  assert.ok(L.foodProblems({ ...ok, p: -1 }).p);
  assert.ok(L.foodProblems({ ...ok, kcal: 100, p: 40, c: 50, f: 20 }).macros);   // 540 kcal of macros in a 100 kcal dish
  assert.deepEqual(L.foodProblems({ ...ok, kcal: 100, p: 5, c: 15, f: 2 }), {}); // 98 kcal of macros is fine
});
test('searchFoods tabs: All, Recent, Favourites, Mine, and the search text', () => {
  const all = [{ id: 'f1', name: 'Dal tadka' }, { id: 'f2', name: 'Plain rice' }, { id: 'c1', name: 'My khichdi' }, { id: 'c2', name: 'Old', hidden: true }];
  const ctx = { recent: ['f2', 'zz'], favs: ['f1'], mine: [all[2], all[3]] };
  assert.equal(L.searchFoods(all, '', 'all', ctx).length, 4);
  assert.deepEqual(L.searchFoods(all, '', 'recent', ctx).map(f => f.id), ['f2']);
  assert.deepEqual(L.searchFoods(all, '', 'favs', ctx).map(f => f.id), ['f1']);
  assert.deepEqual(L.searchFoods(all, '', 'mine', ctx).map(f => f.id), ['c1']);   // hidden dishes stay out of search
  assert.deepEqual(L.searchFoods(all, 'RICE', 'all', ctx).map(f => f.id), ['f2']);
  assert.equal(L.searchFoods(all, 'khichdi bowl', 'all', ctx).length, 0);            // no result -> custom food or quick add
});
test('copyEntries gives new ids on the chosen day and can move everything to one meal', () => {
  const es = [{ id: 'a', slot: 'Lunch', food: 'f1', qty: 1 }, { id: 'b', slot: 'Dinner', food: 'f2', qty: 2 }];
  const c = L.copyEntries(es, '2026-11-29', 99);
  assert.equal(c.length, 2); assert.notEqual(c[0].id, 'a'); assert.ok(c[0].id.startsWith('2026-11-29-')); assert.equal(c[1].slot, 'Dinner');
  assert.equal(L.copyEntries(es, '2026-11-29', 99, 'Snack')[1].slot, 'Snack');
  assert.equal(new Set(c.map(x => x.id)).size, 2);
});
test('dayComplete needs 3 meals and calories near the range', () => {
  const T = { kLo: 1800, kHi: 2100 }, es = ['Breakfast', 'Lunch', 'Dinner'].map(slot => ({ slot }));
  assert.equal(L.dayComplete(es, { kcal: 1900 }, T), true);
  assert.equal(L.dayComplete(es.slice(0, 2), { kcal: 1900 }, T), false);
  assert.equal(L.dayComplete(es, { kcal: 900 }, T), false);
  assert.equal(L.dayComplete(es, { kcal: 3500 }, T), false);
});
test('gramsOf reads a serving size in grams', () => { assert.equal(L.gramsOf('100 g'), 100); assert.equal(L.gramsOf('1 bowl'), null); assert.equal(L.gramsOf('30 g'), 30); });
test('syncState: a visible queue when offline or saving', () => {
  assert.equal(L.syncState(true, 0).kind, 'ok');
  assert.equal(L.syncState(false, 0).kind, 'offline');
  assert.deepEqual([L.syncState(false, 3).kind, L.syncState(false, 3).text], ['queued', '3 logs waiting to sync']);
  assert.equal(L.syncState(false, 1).text, '1 log waiting to sync');
  assert.equal(L.syncState(true, 2).kind, 'saving');
});

test('addRoutine: never drops a routine, stops at 30 with a clear message (LC-22)', () => {
  let list = []; for (let i = 0; i < 30; i++) list = L.addRoutine(list, { id: 't' + i, name: 'R' + i, ex: ['bench'] }).list;
  assert.equal(list.length, 30);
  const over = L.addRoutine(list, { id: 'tx', name: 'One more', ex: ['bench'] });
  assert.equal(over.ok, false); assert.equal(over.list.length, 30); assert.equal(over.msg, 'You can keep 30 routines. Delete one to add another.');
  assert.ok(over.list.some(t => t.id === 't0'));                         // the oldest is still there
  assert.equal(L.addRoutine(list, { id: 'zz', name: 'r0', ex: ['squat'] }).ok, false);  // v6.2.0 (BUG-093, owner): a name already used is refused, never silently replaced
  assert.equal(L.addRoutine(list, { id: 't3', name: 'Renamed', ex: ['x'] }, 't3').list.find(t => t.id === 't3').name, 'Renamed');
  assert.equal(L.routineRoom(list), 0);
});
test('workoutSummary: volume, sets and a PR only when there was something to beat', () => {
  const ex = { bench: { id: 'bench', name: 'Bench press', kind: 'bb' }, pushup: { id: 'pushup', name: 'Push-ups', kind: 'bw' } };
  const exOf = id => ex[id];
  const hist = id => id === 'bench' ? [{ date: 'x', bw: false, best: L.e1rm(60, 8), sets: [] }] : [];
  const sets = [{ ex: 'bench', w: 65, r: 8 }, { ex: 'bench', w: 65, r: 8 }, { ex: 'pushup', w: 0, r: 20 }];
  const s = L.workoutSummary(sets, exOf, hist);
  assert.equal(s.sets, 3); assert.equal(s.exercises, 2); assert.equal(s.volume, 1040);
  assert.deepEqual(s.prs.map(p => p.ex), ['bench']);                       // push-ups had no history, so no PR
  assert.equal(L.workoutSummary([{ ex: 'bench', w: 50, r: 8 }], exOf, hist).prs.length, 0);
});
test('setProblem: weighted sets need a weight, every set needs reps', () => {
  assert.equal(L.setProblem({ kind: 'bb' }, 0, 8), 'Add the weight you lifted.');
  assert.equal(L.setProblem({ kind: 'bw' }, 0, 12), '');
  assert.equal(L.setProblem({ kind: 'bb' }, 40, 0), 'Add the reps you did.');
  assert.equal(L.setProblem({ kind: 'bb' }, 40, 8), '');
});
test('elapsedSec uses the stored start, so a reload does not reset the timer', () => {
  assert.equal(L.elapsedSec({ startedAt: 1000, pausedMs: 0 }, 61000), 60);
  assert.equal(L.elapsedSec({ startedAt: 1000, pausedMs: 10000 }, 61000), 50);
  assert.equal(L.elapsedSec({ startedAt: 1000, endedAt: 31000 }, 999999), 30);
  assert.equal(L.unticked({ rows: [{ done: true }, { done: false }, {}] }), 2);
});
test('intervalPlan: work, rest between rounds, none after the last', () => {
  const p = L.intervalPlan(30, 10, 3);
  assert.deepEqual(p.map(x => x.phase), ['get ready', 'work', 'rest', 'work', 'rest', 'work']);
  assert.ok(L.intervalProblem(2, 10, 3)); assert.ok(L.intervalProblem(30, 10, 0)); assert.equal(L.intervalProblem(30, 0, 8), '');
});

test('activity: kcal estimate by kind and intensity, duration 5-600, start not in the future', () => {
  assert.ok(L.estKcal('Run', 'hard', 30, 70) > L.estKcal('Run', 'light', 30, 70));
  assert.ok(L.estKcal('Run', 'moderate', 30, 70) > L.estKcal('Walk', 'moderate', 30, 70));
  assert.equal(L.estKcal('Walk', 'moderate', 60, 70), Math.round(3.5 * 70));
  assert.ok(L.actProblem(4, 0, 1)); assert.ok(L.actProblem(601, 0, 1)); assert.equal(L.actProblem(30, 0, 1), '');
  assert.ok(L.actProblem(30, 5 * 60000 + 1, 0));
});

// A straight 2 km line north from a start point, one fix every 20 m, 5 m/s
const LINE = Array.from({ length: 101 }, (_, i) => ({ lat: 12.9 + (i * 20) / 111195, lng: 77.6, t: 1000000 + i * 4000 }));
test('haversine and routeLength agree on a 2 km line', () => {
  assert.ok(Math.abs(L.routeLength(LINE) - 2000) < 5);
});
test('trimRoute hides the first and last 300 m of the shared copy (TS-14)', () => {
  const t = L.trimRoute(LINE, 300), d0 = L.haversine(LINE[0], t[0]), d1 = L.haversine(LINE[LINE.length - 1], t[t.length - 1]);
  assert.ok(d0 >= 300 && d0 < 330, 'start gap ' + d0);
  assert.ok(d1 >= 300 && d1 < 330, 'end gap ' + d1);
  assert.ok(t.length < LINE.length && t.length > 60);
  assert.ok(!t.includes(LINE[0]) && !t.includes(LINE[LINE.length - 1]));
});
test('trimRoute: a route too short to hide anything shares nothing; 1000 m is the widest setting', () => {
  assert.deepEqual(L.trimRoute(LINE.slice(0, 20), 300), []);                  // 380 m run
  assert.deepEqual(L.trimRoute(LINE, 1000), []);                              // 2 km run, 1 km each end: no middle left
  assert.deepEqual(L.trimRoute([], 300), []);
  assert.deepEqual(L.ROUTE_PRIVACY, [200, 300, 500, 1000]);
  assert.equal(L.ROUTE_DEFAULT, 300);
});
test('the raw route is never changed by trimming', () => {
  const before = JSON.stringify(LINE); L.trimRoute(LINE, 500); assert.equal(JSON.stringify(LINE), before);
});
test('flatRoute and unflatRoute round trip to 1e-5 degrees and read the old pair shape', () => {
  const f = L.flatRoute(LINE.slice(0, 3)); assert.equal(f.length, 6); assert.ok(f.every(Number.isInteger));
  const back = L.unflatRoute(f); assert.ok(Math.abs(back[1].lat - LINE[1].lat) < 1e-5);
  assert.deepEqual(L.unflatRoute([[12.9, 77.6], [12.91, 77.61]]), [{ lat: 12.9, lng: 77.6 }, { lat: 12.91, lng: 77.61 }]);
  assert.deepEqual(L.unflatRoute(null), []);
});
test('splits: one entry per km at the right time, plus a partial last km', () => {
  const s = L.splits(LINE);
  assert.equal(s.length, 2);
  assert.ok(Math.abs(s[0].sec - 200) <= 3, 'first km ' + s[0].sec);
  assert.equal(s[0].m, 1000);
  assert.deepEqual(L.splits(LINE.slice(0, 5)), []);                           // 80 m: nothing to show
  assert.equal(L.paceStr(300, 1000), '5:00');
});
test('acceptFix drops noisy, jittery and impossible fixes', () => {
  const a = { lat: 12.9, lng: 77.6, t: 0, acc: 5 };
  assert.equal(L.acceptFix(a, { ...a, acc: 60 }, 'run').ok, false);
  assert.equal(L.acceptFix(a, { lat: 12.90001, lng: 77.6, t: 5000, acc: 5 }, 'run').why, 'jitter');
  assert.equal(L.acceptFix(a, { lat: 12.95, lng: 77.6, t: 2000, acc: 5 }, 'run').why, 'jump');
  assert.equal(L.acceptFix(a, { lat: 12.9003, lng: 77.6, t: 8000, acc: 5 }, 'run').ok, true);
});
test('routePath scales into the box and stays inside the padding', () => {
  const pts = L.routePath(LINE, 320, 200, 20).split(' ').map(s => s.split(',').map(Number));
  assert.ok(pts.every(([x, y]) => x >= 19.9 && x <= 300.1 && y >= 19.9 && y <= 180.1));
});

test('interval presets (Phase D4, spec 69): Tabata and EMOM are valid plans and are recognised', () => {
  assert.deepEqual(L.presetValues('tabata'), { work: 20, rest: 10, rounds: 8 });
  assert.deepEqual(L.presetValues('emom'), { work: 60, rest: 0, rounds: 10 });
  assert.equal(L.presetValues('nope'), null);
  for (const [key, , work, rest, rounds] of L.INTERVAL_PRESETS) {
    assert.equal(L.intervalProblem(work, rest, rounds), '', key + ' passes validation');
    assert.equal(L.presetOf({ work, rest, rounds }), key);
  }
  assert.equal(L.presetOf({ work: 30, rest: 15, rounds: 8 }), 'custom');
  assert.equal(L.presetOf({ work: '20', rest: '10', rounds: '8' }), 'tabata', 'form strings still match');
  const plan = L.intervalPlan(60, 0, 10);
  assert.equal(plan.filter(x => x.phase === 'work').length, 10, 'EMOM: 10 work rounds');
});
