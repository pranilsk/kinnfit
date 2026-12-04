// Unit tests for the P6 logic: progress and streak passes (progress.js), challenges (challenges.js), couples (couples.js), alerts (alerts.js).
// Run with: node --test tests/unit/p6.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../src/ui4/progress.js';
import * as C from '../../src/ui4/challenges.js';
import * as P from '../../src/ui4/couples.js';
import * as A from '../../src/ui4/alerts.js';
import { addDays } from '../../src/ui4/core/format.js';

const T = '2026-12-02';
const run = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i)); // n days in a row starting at `from`
const set = (...lists) => new Set(lists.flat());

// ---------------- streak passes ----------------
test('passes: 7 logged days in a row earn 1; 14 earn 2; the third is capped at 2', () => {
  assert.equal(G.streakInfo(set(run(addDays(T, -6), 7)), T).passes, 1);
  assert.equal(G.streakInfo(set(run(addDays(T, -13), 14)), T).passes, 2);
  const i = G.streakInfo(set(run(addDays(T, -20), 21)), T);
  assert.equal(i.passes, 2); assert.equal(i.streak, 21); assert.equal(i.earned, 3); assert.equal(i.nextIn, null);
});
test('passes: a missed day uses a pass on its own and the streak carries on', () => {
  const logged = set(run(addDays(T, -9), 7), run(addDays(T, -1), 2)); // 7 days, a gap (-2), then yesterday and today
  const i = G.streakInfo(logged, T);
  assert.deepEqual(i.used, [addDays(T, -2)]); assert.equal(i.streak, 9); assert.equal(i.passes, 0); assert.equal(i.lastUsed, addDays(T, -2));
});
test('passes: with no pass left a miss ends the streak; nothing to protect means nothing is used', () => {
  const broken = G.streakInfo(set(run(addDays(T, -9), 5), run(addDays(T, -1), 2)), T); // 5 days, 3 missed, 2 logged
  assert.equal(broken.streak, 2); assert.deepEqual(broken.used, []); assert.equal(broken.passes, 0);
  const none = G.streakInfo(set([addDays(T, -1)]), T);
  assert.equal(none.streak, 1); assert.deepEqual(none.used, []);
});
test('passes: today is not a miss yet, and a pass is never spent on today', () => {
  const logged = set(run(addDays(T, -7), 7)); // logged through yesterday, today still open
  const i = G.streakInfo(logged, T);
  assert.equal(i.streak, 7); assert.equal(i.passes, 1); assert.deepEqual(i.used, []); assert.equal(i.atRisk, false);
  const bare = G.streakInfo(set(run(addDays(T, -3), 3)), T);
  assert.equal(bare.streak, 3); assert.equal(bare.atRisk, true); // no pass and today not logged: shown as at risk
});
test('passes: a used pass does not count toward earning the next one; nextIn counts down', () => {
  const logged = set(run(addDays(T, -9), 7), run(addDays(T, -1), 2));
  assert.equal(G.streakInfo(logged, T).nextIn, 5); // 2 logged days since the last pass was earned
});
test('passes: the Home notice shows for two days after a pass is used, and once dismissed it stays gone', () => {
  const info = G.streakInfo(set(run(addDays(T, -9), 7), run(addDays(T, -1), 2)), T);
  const n = G.passNotice(info, T, ''); assert.ok(n && /kept your 9-day streak/.test(n.text)); assert.ok(/Log today to start earning another/.test(n.text));
  assert.equal(G.passNotice(info, T, addDays(T, -2)), null);
  assert.equal(G.passNotice(info, addDays(T, 3), ''), null); // too old
  assert.equal(G.passNotice(G.streakInfo(set(run(addDays(T, -6), 7)), T), T, ''), null); // nothing used
});

// ---------------- series and summaries ----------------
test('series: weight points, 7-day average, weekly buckets for long ranges', () => {
  const keys = G.dayKeys(T, 14), w = {}; keys.forEach((k, i) => { if (i % 2 === 0) w[k] = 80 - i * 0.1; });
  const pts = G.weightSeries(w, keys); assert.equal(pts.length, 14); assert.equal(pts[1].v, null); assert.equal(pts[0].v, 80);
  const avg = G.weightAvgSeries(w, keys); assert.ok(avg[13].v < 80 && avg[13].v > 78.5);
  const wk = G.bucketWeeks(G.workoutSeries(keys, [{ date: keys[2], sets: [1] }, { date: keys[9], sets: [1] }], [{ date: keys[9] }]), 'sum');
  assert.equal(wk.length, 2); assert.equal(wk[0].v, 1); assert.equal(wk[1].v, 2);
  assert.equal(G.bucketFor('weight', 7), null); assert.equal(G.bucketFor('weight', 90), 'avg'); assert.equal(G.bucketFor('runs', 365), 'sum');
});
test('series: runs count distance in km from run activities only', () => {
  const acts = [{ date: T, kind: 'run', _raw: { kind: 'run', dist: 5230 } }, { date: T, kind: 'walk', _raw: { kind: 'walk', dist: 3000 } }, { date: addDays(T, -1), kind: 'run', _raw: { dist: 1000 } }];
  const pts = G.runSeries([addDays(T, -1), T], acts); assert.equal(pts[1].v, 5.2); assert.equal(pts[0].v, 1); // the 3 km walk is not a run
});
test('summaries: one honest sentence per chart; under 4 points use stat cards', () => {
  const keys = G.dayKeys(T, 30), pts = keys.map((k, i) => ({ k, v: i % 3 === 0 ? 72 - i * 0.1 : null }));
  assert.match(G.summarize('weight', pts, 30), /^69\.\d kg now, down \d\.\d kg over the last 30 days\.$/);
  assert.equal(G.summarize('weight', [{ k: T, v: null }], 7), 'No weigh-ins in the last 7 days.');
  const kc = keys.map((k, i) => ({ k, v: i < 10 ? 1900 : null })); const Tg = { kLo: 1850, kHi: 2050, p: 110 };
  assert.equal(G.summarize('kcal', kc, 30, { T: Tg, inRange: G.inRangeDays(kc, Tg) }), 'You averaged 1,900 kcal on 10 logged days; 10 of them in your 1,850 to 2,050 range.');
  assert.equal(G.summarize('workouts', G.workoutSeries(keys, [{ date: T, sets: [1] }], []), 30), '1 workout in the last 30 days, about 0.2 a week.');
  assert.equal(G.fewPoints([{ v: 1 }, { v: null }, { v: 2 }]), true); assert.equal(G.fewPoints([{ v: 1 }, { v: 2 }, { v: 3 }, { v: 4 }]), false);
  assert.deepEqual(G.statCards('weight', [{ k: T, v: 72.4 }], {})[0], ['72.4 kg', 'Latest']);
});
test('table fallback: newest first, empty days left out, weeks labelled', () => {
  const rows = G.tableRows('kcal', [{ k: '2026-12-01', v: 1900 }, { k: '2026-12-02', v: 2100 }, { k: '2026-12-03', v: null }], false);
  assert.deepEqual(rows, [['2 Dec', '2,100 kcal'], ['1 Dec', '1,900 kcal']]);
  assert.equal(G.tableRows('runs', [{ k: '2026-12-02', v: 5.2 }], true)[0][0], 'Week to 2 Dec');
});
test('personal records: best set per exercise by estimated one-rep max, bodyweight by reps; fastest pace needs 1 km', () => {
  const sessions = [{ date: '2026-11-01', sets: [{ ex: 'bench', w: 60, r: 8 }, { ex: 'pull', w: 0, r: 8 }] }, { date: '2026-11-20', sets: [{ ex: 'bench', w: 70, r: 5 }, { ex: 'bench', w: 62.5, r: 5 }, { ex: 'pull', w: 0, r: 10 }, { ex: 'gone', w: 10, r: 5 }] }];
  const prs = G.gymPRs(sessions, id => ({ bench: 'Bench press', pull: 'Pull-up' })[id]);
  assert.equal(prs.length, 2); const b = prs.find(p => p.ex === 'bench'); assert.equal(b.w, 70); assert.equal(b.date, '2026-11-20'); assert.equal(prs.find(p => p.ex === 'pull').r, 10);
  const acts = [{ date: '2026-11-05', kind: 'run', _raw: { kind: 'run', dist: 5000, dur: 1650 } }, { date: '2026-11-12', kind: 'run', _raw: { kind: 'run', dist: 10000, dur: 3600 } }, { date: '2026-11-13', kind: 'run', _raw: { kind: 'run', dist: 400, dur: 60 } }];
  const r = G.runPRs(acts); assert.equal(r.longest.m, 10000); assert.equal(r.fastest.date, '2026-11-05'); assert.equal(G.paceText(r.fastest.pace), '5:30 /km');
});

// ---------------- challenges ----------------
test('challenges: only metrics the data supports (no steps); a built challenge matches the rules limits', () => {
  assert.deepEqual(C.METRIC_LIST.map(m => m.id), ['workouts', 'minutes', 'distance', 'days']);
  const ch = C.buildChallenge({ title: '  December moves ', metric: 'workouts', target: 12.4, days: 14 }, T);
  assert.equal(ch.title, 'December moves'); assert.equal(ch.target, 12); assert.equal(ch.start, T); assert.equal(ch.end, '2026-12-15');
  assert.equal(C.durationDays(ch), 14); assert.ok(ch.endAt > ch.startAt && ch.endAt - ch.startAt <= 31 * 864e5);
  assert.equal(C.buildChallenge({ title: 'x', metric: 'days', target: 3, days: 99 }, T).end, '2026-12-08'); // an unknown length falls back to 7 days
});
test('challenges: the form is checked field by field', () => {
  const ok = { title: 'Run club', metric: 'distance', target: 50, days: 30 };
  assert.equal(C.checkForm(ok).ok, true);
  assert.ok(C.checkForm({ ...ok, title: '  ' }).errs.title); assert.ok(C.checkForm({ ...ok, title: 'x'.repeat(41) }).errs.title);
  assert.ok(C.checkForm({ ...ok, title: 'rude' }, t => t === 'rude').errs.title);
  assert.ok(C.checkForm({ ...ok, target: 0 }).errs.target); assert.ok(C.checkForm({ ...ok, target: 5000 }).errs.target); assert.ok(C.checkForm({ ...ok, metric: 'steps' }).errs.metric);
  assert.ok(C.checkForm({ title: 'a', metric: 'days', target: 20, days: 7 }).errs.target, 'logging days cannot exceed the length');
});
test('challenges: daily totals per metric, never above the daily cap the rules allow', () => {
  const day = { sets: 10, acts: [{ min: 30, dist: 5000 }, { min: 20, dist: 0 }], logged: true };
  assert.equal(C.dayValue('workouts', day), 3); assert.equal(C.dayValue('minutes', day), 80); assert.equal(C.dayValue('distance', day), 5000); assert.equal(C.dayValue('days', day), 1);
  assert.equal(C.dayValue('workouts', { sets: 0, acts: [], logged: false }), 0);
  assert.equal(C.dayValue('minutes', { sets: 0, acts: [{ min: 99999 }] }), 1440); assert.equal(C.dayValue('distance', { acts: [{ dist: 9e9 }] }), 200000);
  assert.equal(C.dayValue('steps', day), 0);
});
test('challenges: a score lists each day from the start to today (at most 31) and sums them', () => {
  const ch = { metric: 'workouts', start: '2026-12-01', end: '2026-12-10', target: 5 };
  const s = C.scoreFor(ch, '2026-12-03', k => ({ sets: k === '2026-12-02' ? 6 : 0, acts: [], logged: false }));
  assert.deepEqual(s, { d: [0, 1, 0], total: 1 });
  assert.equal(C.scoreFor(ch, '2026-12-20', () => ({ sets: 1 })).d.length, 10); // after the end: the whole challenge
  assert.deepEqual(C.scoreFor(ch, '2026-11-30', () => ({ sets: 1 })), { d: [0], total: 0 }); // before the start
  assert.equal(C.sameScore({ total: 1, d: [0, 1] }, { total: 1, d: [0, 1] }), true); assert.equal(C.sameScore({ total: 1, d: [0, 1] }, { total: 1, d: [1, 0] }), false);
});
test('challenges: phases, days left, active count and the three-challenge limit', () => {
  const now = new Date('2026-12-05T12:00:00').getTime(), ch = C.buildChallenge({ title: 'a', metric: 'days', target: 3, days: 7 }, '2026-12-03');
  assert.equal(C.phase(ch, now), 'active'); assert.equal(C.phase(ch, now - 5 * 864e5), 'upcoming'); assert.equal(C.phase(ch, now + 9 * 864e5), 'ended'); assert.equal(C.phase({ ...ch, ended: true }, now), 'ended');
  assert.equal(C.daysLeft(ch, '2026-12-05'), 5); assert.equal(C.daysLeft(ch, '2026-12-20'), 0);
  const mk = (id, extra) => ({ id, ...ch, members: ['me'], invited: [], ...extra });
  const list = [mk('a'), mk('b'), mk('c', { ended: true }), mk('d', { members: ['x'], invited: ['me'] })];
  assert.equal(C.active(list, 'me', now).length, 2); assert.equal(C.hasFreeSlot(list, 'me', now), true);
  assert.equal(C.hasFreeSlot([mk('a'), mk('b'), mk('e')], 'me', now), false);
  assert.deepEqual(C.invitesFor(list, 'me', now).map(c => c.id), ['d']);
});
test('challenges: the slot to claim is the first free one (empty, left, gone or over); none when all three hold live challenges', () => {
  const now = Date.now(), live = { endAt: now + 1e6 }, over = { endAt: now - 1e6 }, ended = { endAt: now + 1e6, ended: true };
  assert.equal(C.slotToClaim(null, {}, now), 'a');
  assert.equal(C.slotToClaim({ a: 'x', b: 'y', c: 'z' }, { x: live, y: live, z: live }, now), '');
  assert.equal(C.slotToClaim({ a: 'x', b: 'y', c: 'z' }, { x: live, y: over, z: live }, now), 'b');
  assert.equal(C.slotToClaim({ a: 'x', b: 'y', c: 'z' }, { x: live, y: live, z: ended }, now), 'c');
  assert.equal(C.slotToClaim({ a: 'x', b: 'y', c: 'z' }, { x: live, z: live }, now), 'b'); // y is not mine any more
  assert.equal(C.slotToClaim({ a: 'x' }, { x: live }, now), 'b');
});
test('challenges: the leaderboard ranks by total, ties share a rank, members with no score show 0', () => {
  const ch = { metric: 'distance', target: 10 };
  const rows = C.leaderboard(ch, [{ id: 'a', name: 'Asha', total: 4000 }, { id: 'b', name: 'Bo', total: 4000 }, { id: 'c', name: 'Cy', total: 12000 }], ['a', 'b', 'c', 'd']);
  assert.deepEqual(rows.map(r => [r.uid, r.rank]), [['c', 1], ['a', 2], ['b', 2], ['d', 4]]);
  assert.equal(rows[0].pct, 100); assert.equal(rows[0].done, true); assert.equal(rows[1].pct, 40); assert.equal(rows[3].has, false);
  assert.equal(C.valueText('distance', 4200), '4.2 km'); assert.equal(C.valueText('workouts', 1), '1 workout'); assert.equal(C.valueText('minutes', 95), '95 min');
});
test('challenges: invite choices leave out members, invited and blocked people; a full or ended challenge refuses', () => {
  const ch = { members: ['me', 'a'], invited: ['b'] };
  assert.deepEqual(C.inviteChoices(ch, ['a', 'b', 'c', 'd'], ['d']), ['c']);
  assert.equal(C.inviteBlock({ ...ch, endAt: Date.now() + 1e6 }, Date.now()), '');
  assert.match(C.inviteBlock({ ...ch, ended: true, endAt: 1 }, Date.now()), /ended/);
  assert.match(C.inviteBlock({ endAt: Date.now() + 1e6, members: Array.from({ length: 15 }, (_, i) => 'm' + i), invited: Array.from({ length: 5 }, (_, i) => 'i' + i) }, Date.now()), /full/);
  assert.ok(C.noticeText('chal_invite', { title: 'Run club' }).length < 140);
});

// ---------------- couples ----------------
test('couples: six categories; old shapes follow the v3.13.1 defaults (weight off, the rest on)', () => {
  assert.equal(P.CATS.length, 6);
  assert.deepEqual(P.normCats({ weight: false }), { food: true, water: true, sleep: true, workouts: true, acts: true, weight: false });
  assert.deepEqual(P.normCats({ weight: true, food: false }), { food: false, water: true, sleep: true, workouts: true, acts: true, weight: true });
  assert.deepEqual(P.onKeys(P.noCats()), []);
});
test('couples: a shared day holds only the categories switched on, never routes, nothing while paused', () => {
  const src = { food: [{ food: 'rice' }], water: 5, sleep: 7, sets: [{ ex: 'bench' }], acts: [{ kind: 'run', min: 30, dist: 5000, rp: 200, id: 'r1' }], weight: 71 };
  const all = P.shareDayDoc(src, { food: true, water: true, sleep: true, workouts: true, acts: true, weight: true });
  assert.deepEqual(Object.keys(all).sort(), ['acts', 'food', 'sets', 'sleep', 'water', 'weight']); assert.deepEqual(all.acts, [{ kind: 'run', min: 30 }]);
  assert.deepEqual(P.shareDayDoc(src, { ...P.noCats(), water: true }), { water: 5 });
  assert.deepEqual(P.shareDayDoc(src, { ...P.noCats(), food: true, weight: true }, true), {});
  assert.deepEqual(P.shareDayDoc({ water: 0 }, P.normCats({})), { food: [], water: 0, sets: [], acts: [] });
});
test('couples: turning a category off (or pausing) lists the fields to clear from the shared days already written', () => {
  const before = P.normCats({ weight: true });
  assert.deepEqual(P.purgeKeys(before, { ...before, weight: false, workouts: false }), ['sets', 'weight']);
  assert.deepEqual(P.purgeKeys(before, before), []);
  assert.deepEqual(P.purgeKeys(P.noCats(), P.normCats({})), []); // turning on never clears
  assert.equal(P.purgeKeys(before, before, true).length, 6); // pause clears everything that was shared
});
test('couples: the preview and states read plainly', () => {
  assert.equal(P.previewText('Rohan', { ...P.noCats(), food: true, weight: true }), 'Rohan will see: Food and calories, Weight.');
  assert.equal(P.previewText('Rohan', P.noCats()), 'Pick at least one thing to share.');
  assert.equal(P.youShareText('Asha', P.noCats()), 'Asha isn’t sharing anything yet.');
  assert.equal(P.linkState({ partner: 'a' }), 'linked'); assert.equal(P.linkState({ partnerReq: {} }), 'incoming'); assert.equal(P.linkState({ partnerOut: {} }), 'pending'); assert.equal(P.linkState({}), 'none');
  assert.deepEqual(P.notShared({ weight: false }, false), ['Weight']); assert.equal(P.notShared({}, true).length, 6);
});
test('couples: the couple streak counts days you both logged, back from today (or yesterday when today is still open)', () => {
  const a = set(run(addDays(T, -5), 6)), b = set(run(addDays(T, -3), 4), [addDays(T, -5)]);
  assert.equal(P.coupleStreak(a, b, T), 4); // -3..0 both
  assert.equal(P.coupleStreak(a, set(run(addDays(T, -3), 3)), T), 3); // today only I logged: starts yesterday
  assert.equal(P.coupleStreak(a, set(), T), 0);
  assert.equal(P.dayHasContent({ food: [], water: 0, sets: [], acts: [] }), false); assert.equal(P.dayHasContent({ food: [], water: 2 }), true); assert.equal(P.dayHasContent({ weight: 70 }), true);
  assert.equal(P.bothDays(a, b, T, 3).filter(d => d.a && d.b).length, 3);
});

// ---------------- alerts ----------------
test('alerts: every notice kind belongs to a group; club_*, chal_* and report kinds route correctly', () => {
  assert.equal(A.groupOf('reaction'), 'crew'); assert.equal(A.groupOf('club_cancel'), 'plans'); assert.equal(A.groupOf('chal_invite'), 'chal'); assert.equal(A.groupOf('report'), 'safety');
  assert.equal(A.groupOf('partner_end'), 'partner'); assert.equal(A.groupOf('plan_change'), 'plans'); assert.equal(A.groupOf('mystery'), 'crew');
  assert.deepEqual(A.legacyOff(['chats', 'rem', 'chal']).sort(), ['msg', 'rem']); assert.deepEqual(A.legacyOff(['crew']).sort(), ['cmt', 'req']);
});
test('alerts: preferences are cleaned (unknown groups, bad times, expired or odd mutes), defaults keep quiet hours 10 pm to 7 am', () => {
  const p = A.normPrefs({ off: ['crew', 'bogus'], mutedP: { a: 0, b: 'x', c: 5 }, quiet: { from: '25:00', to: '06:30' }, remT: ['1:00', 'x'], remN: 7 });
  assert.deepEqual(p.off, ['crew']); assert.deepEqual(p.mutedP, { a: 0, c: 5 }); assert.equal(p.quiet.from, '22:00'); assert.equal(p.quiet.to, '06:30'); assert.deepEqual(p.remT, ['13:30', '19:00']); assert.equal(p.remN, 2);
  assert.equal(A.normPrefs(null).quiet.on, true); assert.equal(A.normPrefs({}, { remN: 1 }).remN, 1);
  assert.deepEqual(A.normPrefs(null, { pushOff: ['msg', 'cmt', 'rem'] }).off, ['chats', 'rem']); // crew needs both cmt and req off
  assert.deepEqual(A.normPrefs({ off: [] }, { pushOff: ['msg'] }).off, []); // saved settings win over the old list
  assert.deepEqual(A.pruneMutes(A.normPrefs({ mutedP: { a: 0, b: 100, c: 9e12 } }), 1000).mutedP, { a: 0, c: 9e12 });
});
test('alerts: quiet hours cross midnight; equal times mean none; off means none', () => {
  const q = { on: true, from: '22:00', to: '07:00' }, at = (h, m) => h * 60 + m;
  assert.equal(A.inQuietMin(q, at(23, 0)), true); assert.equal(A.inQuietMin(q, at(6, 59)), true); assert.equal(A.inQuietMin(q, at(7, 0)), false); assert.equal(A.inQuietMin(q, at(12, 0)), false); assert.equal(A.inQuietMin(q, at(22, 0)), true);
  assert.equal(A.inQuietMin({ on: true, from: '13:00', to: '14:00' }, at(13, 30)), true); assert.equal(A.inQuietMin({ on: true, from: '08:00', to: '08:00' }, at(8, 0)), false); assert.equal(A.inQuietMin({ ...q, on: false }, at(23, 0)), false);
  assert.equal(A.inQuiet(q, new Date('2026-12-02T23:30:00')), true);
});
test('alerts: shouldPush honours pause, group switches, muted people and quiet hours in the recipient\'s time zone', () => {
  const prefs = A.normPrefs({ off: ['chal'], mutedP: { asha: 0, rohan: Date.parse('2026-12-02T20:00:00Z') }, pause: 0 });
  const noon = Date.parse('2026-12-02T12:00:00Z');
  assert.equal(A.shouldPush({ prefs, kind: 'reaction', from: 'bo', nowMs: noon, tzMin: 0 }).push, true);
  assert.equal(A.shouldPush({ prefs, kind: 'chal_invite', from: 'bo', nowMs: noon }).why, 'group');
  assert.equal(A.shouldPush({ prefs, kind: 'comment', from: 'asha', nowMs: noon }).why, 'person');
  assert.equal(A.shouldPush({ prefs, kind: 'comment', from: 'rohan', nowMs: noon }).why, 'person'); // muted until 20:00 UTC
  assert.equal(A.shouldPush({ prefs, kind: 'comment', from: 'rohan', nowMs: Date.parse('2026-12-02T21:00:00Z'), tzMin: -300 }).push, true); // muted until 20:00 UTC and 16:00 for them: over
  assert.equal(A.shouldPush({ prefs, kind: 'reaction', from: 'bo', nowMs: Date.parse('2026-12-02T17:00:00Z'), tzMin: 330 }).why, 'quiet'); // 22:30 in India
  assert.equal(A.shouldPush({ prefs, kind: 'reaction', from: 'bo', nowMs: Date.parse('2026-12-02T17:00:00Z'), tzMin: 0 }).push, true); // 17:00 in London
  assert.equal(A.shouldPush({ prefs: { ...prefs, pause: noon + 1000 }, kind: 'reaction', from: 'bo', nowMs: noon }).why, 'paused');
  assert.equal(A.shouldPush({ prefs: { ...prefs, pause: noon - 1 }, kind: 'reaction', from: 'bo', nowMs: noon }).push, true);
});
test('alerts: what goes to the Worker is small and leaves out expired mutes and quiet hours that are off', () => {
  const p = A.normPrefs({ off: ['rem'], mutedP: { a: 0, b: 5 }, quiet: { on: false } }), out = A.pushPayload(p, 1000);
  assert.deepEqual(out, { off: ['rem'], mute: { a: 0 }, quiet: null, pause: 0 });
  assert.deepEqual(A.pushPayload(A.normPrefs({}), 0).quiet, { from: '22:00', to: '07:00' });
});
test('alerts: unread is per item (read and unread flags beat the old seen time); blocked and muted people do not count', () => {
  assert.equal(A.isUnread({ at: 100 }, 50), true); assert.equal(A.isUnread({ at: 100 }, 150), false);
  assert.equal(A.isUnread({ at: 100, rd: true }, 50), false); assert.equal(A.isUnread({ at: 100, rd: false }, 150), true);
  const prefs = A.normPrefs({ mutedP: { m: 0 } }), list = [{ from: 'a', at: 100 }, { from: 'blocked', at: 100 }, { from: 'm', at: 100 }, { from: 'a', at: 100, rd: true }];
  assert.equal(A.counts(list, { blocked: ['blocked'], prefs, seenAt: 0, nowMs: 5 }), 1);
});
test('alerts: reactions on one post collapse into one row ("Asha and 2 others reacted to your win"); other kinds stay as they are', () => {
  const list = [{ id: '1', kind: 'reaction', from: 'a', ref: 'win-1', emoji: '🔥', at: 3 }, { id: '2', kind: 'reaction', from: 'b', ref: 'win-1', at: 5 }, { id: '3', kind: 'reaction', from: 'c', ref: 'win-1', at: 4 },
    { id: '4', kind: 'reaction', from: 'd', ref: 'e2', at: 1 }, { id: '5', kind: 'comment', from: 'a', text: 'nice', at: 2 }];
  const c = A.collapse(list); assert.equal(c.length, 3); assert.equal(c[0].others.length, 2); assert.equal(c[0].at, 5);
  assert.equal(A.phrase(c[0]), 'and 2 others reacted 🔥 to your win'); assert.equal(A.phrase(c[1]), 'reacted to your post'); assert.equal(A.phrase(c[2]), 'commented: “nice”');
  const b = A.buckets(list, { seenAt: 2, blocked: [] }); assert.equal(b.fresh.length, 1); assert.equal(b.earlier.length, 2); // the collapsed reactions are new; the post reaction (1) and the comment (2) are not after seenAt 2
});
test('alerts: Club notices and report outcomes show their own phrase after the name; non-friend senders keep their name', () => {
  assert.equal(A.phrase({ kind: 'club_cancel', text: 'cancelled Sunday 5k: weather' }), 'cancelled Sunday 5k: weather');
  assert.equal(A.phrase({ kind: 'club_promo', text: 'You are in off the waiting list' }), 'You are in off the waiting list');
  assert.equal(A.phrase({ kind: 'chal_invite', text: 'invited you to the challenge “Run club”' }), 'invited you to the challenge “Run club”');
  assert.equal(A.phrase({ kind: 'report', text: 'Your report was reviewed. Action was taken.' }), 'Your report was reviewed. Action was taken.');
  assert.equal(A.phrase({ kind: 'report' }), 'There is an update on your report'); assert.equal(A.phrase({ kind: 'partner_end' }), 'ended partner sharing');
  assert.equal(A.phrase({ kind: 'unknown_thing' }), '');
  const b = A.buckets([{ id: 'x', kind: 'club_in', from: 'stranger', fromName: 'Host', text: 'let you in', at: 9 }], { seenAt: 0, blocked: [] }); assert.equal(b.fresh[0].fromName, 'Host');
});
test('reminders: due inside a three-hour window, skipped when you have already logged, in quiet hours, paused, off or already shown', () => {
  const prefs = A.normPrefs({ remN: 2, remT: ['13:30', '19:00'], quiet: { on: true, from: '22:00', to: '07:00' } });
  const at = (h, m) => new Date(2026, 11, 2, h, m), base = { prefs, today: T, day: { food: 0, moved: false }, shown: [] };
  assert.equal(A.dueReminder({ ...base, now: at(13, 45) }).need, 'food'); assert.equal(A.dueReminder({ ...base, now: at(13, 45) }).action, 'food');
  assert.equal(A.dueReminder({ ...base, now: at(12, 0) }), null); // before
  assert.equal(A.dueReminder({ ...base, now: at(17, 0) }), null); // after the window of the first, before the second
  assert.equal(A.dueReminder({ ...base, now: at(19, 10), day: { food: 3, moved: false } }).need, 'move');
  assert.equal(A.dueReminder({ ...base, now: at(19, 10), day: { food: 3, moved: true } }), null); // already logged: skipped
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), shown: [T + '|13:30'] }), null);
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), prefs: A.normPrefs({ off: ['rem'] }) }), null);
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), prefs: A.normPrefs({ remN: 0 }) }), null);
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), prefs: { ...prefs, pause: at(13, 45).getTime() + 5000 } }), null);
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), prefs: A.normPrefs({ remT: ['13:30', '19:00'], quiet: { on: true, from: '13:00', to: '14:00' } }) }), null); // quiet hours win
  assert.equal(A.dueReminder({ ...base, now: at(13, 45), prefs: A.normPrefs({ remN: 1 }) }), null); // one a day means the evening one only
  assert.equal(A.dueReminder({ ...base, now: at(19, 30), prefs: A.normPrefs({ remN: 1 }) }).need, 'food');
});

test('streak milestone (Phase D4, spec 50): every 7 days, once, only once today is logged', () => {
  const info = n => ({ streak: n, best: n });
  assert.equal(G.streakMilestone(info(6), true, ''), null);
  assert.deepEqual(G.streakMilestone(info(7), true, ''), { n: 7, best: 7, isBest: true });
  assert.equal(G.streakMilestone(info(7), false, ''), null, 'not before today is logged');
  assert.equal(G.streakMilestone(info(7), true, '7'), null, 'shown once');
  assert.equal(G.streakMilestone(info(8), true, '7'), null);
  assert.equal(G.streakMilestone(info(14), true, '7').n, 14);
  assert.equal(G.streakMilestone({ streak: 14, best: 31 }, true, '').isBest, false);
});
test('inbox sections (Phase D6, spec 25/25b): For you vs Updates by kind, newest first, unread counted, blocked hidden', () => {
  const list = [
    { id: '1', kind: 'reaction', from: 'a', ref: 'w1', at: 9 }, { id: '2', kind: 'reaction', from: 'b', ref: 'w1', at: 8 },
    { id: '3', kind: 'club_cancel', from: 'h', text: 'cancelled Sunday 5K', at: 7 }, { id: '4', kind: 'comment', from: 'c', text: 'nice', at: 3 },
    { id: '5', kind: 'report_update', from: 'sys', at: 6 }, { id: '6', kind: 'plan_change', from: 'd', at: 1 }, { id: '7', kind: 'nudge', from: 'x', at: 10 }];
  const s = A.sections(list, { seenAt: 5, blocked: ['x'] });
  assert.deepEqual(s.forYou.map(n => n.id), ['1', '4']);
  assert.deepEqual(s.updates.map(n => n.id), ['3', '5', '6']);
  assert.equal(s.unread, 3); // the reaction group (9), the club cancel (7) and the report update (6) are after seenAt 5
  assert.deepEqual(A.sections([], { seenAt: 0 }), { forYou: [], updates: [], unread: 0 });
});
test('levels and XP (Phase E4, spec 51): XP from logged days, workouts and full weeks; levels never go down', () => {
  const keys = G.dayKeys('2026-12-14', 14);
  const logged = new Set(keys); // 14 logged days in a row
  const xp = G.xpFrom({ keys, logged: k => logged.has(k), workoutsOn: k => (k === '2026-12-10' ? 2 : 0) });
  assert.equal(xp, 14 * 10 + 2 * 20 + 2 * 50); // two full 7-day runs
  assert.equal(G.xpFrom({ keys, logged: () => false, workoutsOn: () => 0 }), 0);
  assert.equal(G.levelOf(0).n, 1); assert.equal(G.levelOf(0).name, 'Starter');
  const l = G.levelOf(1020); assert.equal(l.n, 5); assert.equal(l.name, 'Steady'); assert.equal(l.nextName, 'Unstoppable'); assert.equal(l.nextAt, 1500);
  assert.ok(l.pct > 0 && l.pct < 1);
  const top = G.levelOf(1e7); assert.ok(top.n >= 12 && top.nextAt > 1e7);
  assert.equal(G.bestXp(800, 1020), 1020); assert.equal(G.bestXp(1500, 1020), 1500); assert.equal(G.bestXp(undefined, 30), 30);
  assert.equal(G.levelUpTo(1020, 4), 5); assert.equal(G.levelUpTo(1020, 5), 0); assert.equal(G.levelUpTo(50, 0), 0); // level 1 is never announced
});
