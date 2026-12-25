// v6.4.0 (25 Dec 2026): the owner's forgiving streak. The streak is the number of ACTIVE days since it began; missing 1 or 2 days
// in a row keeps it, 3 full missed days in a row break it. Worker parts (last-chance reminder) are in worker/kinnfit-push/worker.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../../src/ui4/progress.js';
import * as CO from '../../src/ui4/couples.js';
import { addDays } from '../../src/ui4/core/format.js';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');
const T = '2026-12-25'; // a Friday
const d = n => addDays(T, n);
const set = (...days) => new Set(days.map(d));

test('owner example: 3 active days a week, two weeks running, makes 6 (not calendar days)', () => {
  // Mon, Wed, Fri last week and this week (T = Friday)
  const logged = set(-11, -9, -7, -4, -2, 0);
  assert.equal(G.streakInfo(logged, T).streak, 6);
  assert.equal(G.streakInfo(set(-11, -9, -7), d(-7)).streak, 3, 'after the first week: 3');
});
test('owner example: 2 active, 2 missed, 2 active counts the 4 active days', () => {
  const i = G.streakInfo(set(-5, -4, -1, 0), T);
  assert.equal(i.streak, 4); assert.equal(i.atRisk, false);
});
test('3 missed days in a row break it; 2 do not', () => {
  assert.equal(G.streakInfo(set(-6, -5, -1), T).streak, 1, '-4, -3, -2 missed: broken, yesterday starts again');
  assert.equal(G.streakInfo(set(-6, -5, -2), T).streak, 3, '-4 and -3 missed only: kept');
  assert.equal(G.streakInfo(set(-6, -5, -4), T).streak, 0, '-3, -2, -1 missed: broken even though today is open');
  assert.equal(G.streakInfo(set(-6, -5, -4), T).best, 3, 'the best is remembered');
});
test('today is the last chance after 2 missed days: atRisk, keepBy today; one missed day says when to log by', () => {
  const r = G.streakInfo(set(-5, -4, -3), T);
  assert.equal(r.streak, 3); assert.equal(r.atRisk, true); assert.equal(r.keepBy, T); assert.equal(r.gap, 2);
  const one = G.streakInfo(set(-3, -2), T);
  assert.equal(one.atRisk, false); assert.equal(one.keepBy, d(1)); assert.equal(one.gap, 1);
  const done = G.streakInfo(set(-5, -4, -3, 0), T);
  assert.equal(done.atRisk, false); assert.equal(done.streak, 4); assert.equal(done.gap, 0); assert.equal(done.keepBy, d(3));
  assert.equal(G.streakInfo(new Set(), T).atRisk, false);
  assert.equal(G.streakInfo(new Set(), T).passes, 0, 'no passes any more');
});
test('milestones and the big-day celebration work on active days, also with gaps', () => {
  const logged = set(-12, -10, -8, -6, -4, -2, 0); // 7 active days over 13 calendar days
  const i = G.streakInfo(logged, T);
  assert.equal(i.streak, 7);
  assert.deepEqual(G.streakMilestone(i, true, ''), { n: 7, best: 7, isBest: true });
  const lap = read('ui6/lap.js');
  assert.ok(lap.includes('<span>active days</span>') && !lap.includes('days in a row'));
});
test('Home note on the last day, gone for the day after Got it', () => {
  const i = G.streakInfo(set(-5, -4, -3), T);
  assert.match(G.lastChanceNotice(i, T, '').text, /Today keeps your 3-day streak going/);
  assert.equal(G.lastChanceNotice(i, T, T), null);
  assert.equal(G.lastChanceNotice(G.streakInfo(set(-2), T), T, ''), null);
  const p6 = read('ui4/p6.js');
  assert.ok(p6.includes("G.lastChanceNotice(X.passInfo(), today(), ls.get('kinn-risk-seen-' + me()) || '')") && p6.includes('REG.clicks.riskok'));
});
test('no visible "pass" wording is left for the streak; the card says active days and the 3-day rule', () => {
  const p6 = read('ui4/p6.js'), pg = read('ui4/progress.js');
  for (const w of ['rest pass', 'streak pass', 'A pass kept', 'no pass left', 'Next pass', 'passNotice', 'passok']) assert.ok(!p6.includes(w) && !pg.includes(w), w);
  assert.ok(p6.includes("info.streak === 1 ? 'active day' : 'active days'") && p6.includes('esc(G.STREAK_HELP)'));
  assert.equal(G.STREAK_HELP, 'Keeps going as long as you don’t miss 3 days in a row.');
  assert.ok(p6.includes('it ends only after 3 days in a row with nothing logged'));
  assert.ok(!p6.includes('days in a row!') && p6.includes("esc(G.activeDays(m.n))}!"));
  assert.equal(G.activeDays(1), '1 active day'); assert.equal(G.activeDays(12), '12 active days');
  assert.ok(read('app.js').includes("['streak','explore','Reach a 3-day streak','today','Log today']"));
});
test('a friend’s streak stays visible until 3 full days are missed (same rule as your own)', () => {
  const a = read('app.js');
  assert.ok(a.includes("function liveStreak(p){const l=lastDayOf(p);return p&&l>=addDays(today(),-3)?(p.streak||0):0;}"));
  // re-run the line on made-up friends
  const lastDayOf = p => p.lastActive, today = () => T;
  const liveStreak = p => { const l = lastDayOf(p); return p && l >= addDays(today(), -3) ? (p.streak || 0) : 0; };
  assert.equal(liveStreak({ lastActive: d(-3), streak: 9 }), 9);
  assert.equal(liveStreak({ lastActive: d(-4), streak: 9 }), 0);
});
test('the reminder summary tells the Worker the last active day', () => {
  const a = read('app.js');
  assert.ok(a.includes("const ac=activity(), body={day:k,meals,water:S.water[k]||0,moved:movedOn(k),streak:ac.streak,la:ac.lastActive||'',name:"));
  assert.ok(read('privacy.html').includes('your streak, the last day you were active, your protein target'));
});
test('couples: the "both of you" streak uses the same forgiving rule', () => {
  const me = set(-6, -5, -4, -1, 0), them = set(-6, -5, -4, -1, 0, -3);
  assert.equal(CO.coupleStreak(me, them, T), 5, '-3 and -2 not both: kept');
  assert.equal(CO.coupleStreak(set(-6, -5, -1), set(-6, -5, -1), T), 1, '-4..-2 not both: broken');
  assert.equal(CO.coupleStreak(set(-2), set(-2), T), 1, 'an open today and one missed day keep it');
  assert.deepEqual(CO.coupleStreak(me, them, T, true), { n: 5, from: d(-6) });
  const c = read('ui4/p6c.js');
  assert.ok(c.includes("${streak === 1 ? 'day' : 'days'} together${more ? ' or more' : ''}") && !c.includes('in a row${'));
});
test('v6.4.0: version is 6.4.0 or later everywhere (6.4.1 has its own exact check)', () => {
  const v = (read('app.js').match(/const VERSION\s*=\s*'(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number);
  assert.ok(v.length === 3 && (v[0] > 6 || (v[0] === 6 && (v[1] > 4 || (v[1] === 4 && v[2] >= 0)))), 'version >= 6.4.0');
  assert.ok(!read('sw.js').includes('?v=6.3.0') && !read('index.html').includes('?v=6.3.0'));
});
