// D-36: src/app.js cannot be imported (browser script), so five of its functions are lifted out of the source text and RUN with
// small fakes. They fail if the function is renamed, dead, or changes behaviour, which a text match would not notice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { addDays, validDay, MON } from '../../src/ui4/core/format.js';
import { squash, IMPOSTER, okNameRules } from '../../src/ui4/setup.js';

const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(head) { // a top-level function, up to its matching brace
  const i = app.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = app.indexOf('{', i + head.length - 1), d = 0;
  for (; j < app.length; j++) { if (app[j] === '{') d++; else if (app[j] === '}' && --d === 0) break; }
  return app.slice(i, j + 1);
}
const line = head => { const i = app.indexOf(head); if (i < 0) throw new Error('not found: ' + head); return app.slice(i, app.indexOf('\n', i)); };
const run = (code, ctx = {}) => { const c = vm.createContext(ctx); vm.runInContext(code, c); return c; };

test('badName: team names and objectionable words are refused, normal names pass', () => {
  const c = run([line('const BAD_WORDS='), line('const BAD_SRC='), lift('function plainWords('), lift('function hasBadWords('), lift('function badName('), 'this.f=badName;'].join('\n'), { squash, IMPOSTER, okNameRules }); // D-03: badName now squashes first (and mirrors the rules okName)
  for (const n of ['KinnFit', 'kinn', 'Admin Rahul', 'the official page', 'Support', 'fuck you']) assert.equal(c.f(n), true, n);
  for (const n of ['Asha', 'Ravi Kumar', 'Supporter', 'Kinnera']) assert.equal(c.f(n), false, n);
});
test('kcalFor: pace changes the burn, short or empty sessions burn nothing', () => {
  const c = run([line('const RUN_MET='), lift('function kcalFor('), 'this.f=kcalFor;'].join('\n'), { bodyKg: () => 70 });
  assert.equal(c.f('run', 2), 0); assert.equal(c.f('run', 0), 0);
  assert.equal(c.f('run', 3600, 10000), Math.round(10 * 70), '10 km/h run = MET 10');
  assert.equal(c.f('walk', 3600, 5000), Math.round(3.8 * 70), '5 km/h walk');
  assert.ok(c.f('run', 3600, 14000) > c.f('run', 3600, 7000), 'faster burns more');
  assert.equal(c.f('swim', 3600), Math.round(6 * 70), 'unknown kind: MET 6');
});
test('unsyncedMsg: singular and plural, online and offline', () => {
  const c = run(lift('function unsyncedMsg(') + '\nthis.f=unsyncedMsg;');
  assert.match(c.f(1, true).body, /^1 change hasn’t reached the cloud yet\. If you log out now, it is lost\. Wait a moment/);
  assert.match(c.f(3, false).body, /^3 changes haven’t reached the cloud yet because you’re offline\. .* they are lost\. Connect to the internet/);
  assert.equal(c.f(2, true).danger, true);
});
test('birthday helpers: next birthday, today skipped for the countdown, 29 Feb in a common year', () => {
  const ctx = { addDays, validDay, MON, today: () => '2026-12-25' };
  const c = run([lift('function nextMd('), lift('function upcomingBday('), lift('function isBday('), lift('function daysUntil('), 'this.n=nextMd;this.u=upcomingBday;this.i=isBday;this.d=daysUntil;'].join('\n'), ctx);
  assert.equal(c.n('12-31'), '2026-12-31');
  assert.equal(c.n('01-05'), '2027-01-05', 'already passed this year: next year');
  assert.equal(c.n('02-29'), '2027-02-28', 'no 29 Feb in 2027');
  assert.equal(c.i('12-25'), true); assert.equal(c.i('12-26'), false);
  assert.equal(c.u('12-25'), '2027-12-25', 'today is skipped for the countdown');
  assert.equal(c.d('2026-12-30'), 5);
});
test('liveFlow: a run, a workout or a typed message blocks an app update', () => {
  const mk = o => run(lift('function liveFlow(') + '\nthis.f=liveFlow;', Object.assign({ P3: { liveNow: () => false }, run: null, view: {}, document: { getElementById: () => null } }, o));
  assert.equal(mk({}).f(), false);
  assert.equal(mk({ P3: { liveNow: () => true } }).f(), true);
  assert.equal(mk({ run: { status: 'paused' } }).f(), true);
  assert.equal(mk({ run: { status: 'done' } }).f(), false);
  assert.equal(mk({ view: { workout: {} } }).f(), true);
  assert.equal(mk({ document: { getElementById: () => ({ value: ' hi ' }) } }).f(), true);
  assert.equal(mk({ document: { getElementById: () => ({ value: '   ' }) } }).f(), false);
});
