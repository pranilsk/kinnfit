// v5.1.0 (17 Dec 2026): share card, monthly community challenges, new-people notices and more phone notifications.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }) };
globalThis.document ??= { addEventListener() {}, getElementById: () => null, querySelector: () => null, documentElement: { dataset: {} } };
const SH = await import('../../src/ui6/share.js');
const CH = await import('../../src/ui6/chal.js');
const NP = await import('../../src/ui6/newp.js');
const AL = await import('../../src/ui4/alerts.js');
const L = await import('../../src/ui4/log.js');
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('share card: an activity shows distance, time and pace, and never calories', () => {
  const pts = [{ lat: 1, lng: 1 }, { lat: 1.01, lng: 1 }];
  const m = SH.activityModel({ id: 'a1', kind: 'run', dist: 5000, dur: 1500, min: 25, kcal: 400 }, pts, 'run');
  assert.deepEqual(m.stats.map(x => x[0]), ['5.00 km', '25:00', '5:00']); assert.equal(m.route, pts); assert.equal(m.id, 'run-a1');
  assert.ok(!JSON.stringify([m.stats, m.text]).includes('400'));
  assert.equal(SH.activityModel({ id: 'a2', kind: 'yoga', min: 30 }, [], 'yoga').route, null);
});
test('share card: weight lifted stays off until switched on', () => {
  const sum = { exercises: 4, sets: 12, volume: 3200 }, w = { id: 'w1', name: 'Push day' };
  assert.ok(!SH.workoutModel(w, sum, 1800, false).stats.some(x => x[1] === 'Lifted'));
  assert.deepEqual(SH.workoutModel(w, sum, 1800, true).stats[1], ['3,200 kg', 'Lifted']);
});
test('share card: runs hand over the shared (trimmed) route only, and nothing is posted by finishing', () => {
  const r = read('ui4/p3r.js');
  assert.ok(r.includes('openShare(r.sum.raw, r.sum.spts)') && r.includes('openShare(r.det.raw, r.det.spts)'));
  assert.equal((read('ui6/share.js').match(/publishEvent\(/g) || []).length, 1, 'one place posts, behind the Post button');
});
test('pace never shows 60 seconds', () => { assert.equal(L.paceStr(359.8, 1000), '6:00'); });

test('challenge months: last day, shift, names', () => {
  assert.equal(CH.lastDay('2026-02'), '2026-02-28'); assert.equal(CH.lastDay('2028-02'), '2028-02-29');
  assert.equal(CH.shiftMonth('2026-12', 1), '2027-01'); assert.equal(CH.shiftMonth('2027-01', -1), '2026-12');
  assert.equal(CH.autoTitle('distance', 50, '2026-12'), '50 km in December');
});
test('challenge form: bad targets and names are refused', () => {
  const f = { metric: 'days', target: '20', ym: '2026-02', title: '' };
  assert.ok(CH.checkGoal(f).ok); assert.ok(CH.checkGoal({ ...f, target: '29' }).errs.target); assert.ok(CH.checkGoal({ ...f, target: '0' }).errs.target);
  assert.ok(CH.checkGoal({ ...f, title: 'rude' }, () => true).errs.title); assert.ok(CH.checkGoal({ ...f, title: 'x'.repeat(41) }).errs.title);
});
test('leaderboard: highest first, ties share a place, blocked people are left out', () => {
  const b = CH.board([{ id: 'a', name: 'A', total: 5 }, { id: 'b', name: 'B', total: 9 }, { id: 'c', name: 'C', total: 5 }, { id: 'x', name: 'X', total: 99 }], { blocked: ['x'] });
  assert.deepEqual(b.map(r => [r.uid, r.rank]), [['b', 1], ['a', 2], ['c', 2]]);
});

const now = Date.UTC(2026, 11, 17), D = 864e5;
test('new people: private accounts too, but not me, friends, asked, blocked, away, unreadable cards or over 14 days', () => {
  const ids = ['ok', 'me', 'fr', 'ask', 'bl', 'away', 'denied'], rows = ids.map(id => ({ id, name: id, at: now - D })).concat([{ id: 'old', name: 'old', at: now - 15 * D }]);
  const cards = Object.fromEntries(ids.concat('old').map(id => [id, { name: id, private: true }])); cards.away.away = true; cards.denied = null;
  assert.deepEqual(NP.pick(rows, { me: 'me', now, cards, friends: ['fr'], pending: ['ask'], blocked: ['bl'], dismissed: [] }).map(p => p.uid), ['ok']);
  assert.equal(NP.joinedText(now - 1000, now), 'Joined today'); assert.equal(NP.joinedText(now - D, now), 'Joined yesterday');
});
test('which notices ring the phone, and the app sends no text of its own', () => {
  assert.deepEqual(NP.pushFor('bob', { kind: 'reaction', ref: 'e1', text: 'hi' }), { t: 'rx', owner: 'bob', ev: 'e1' });
  assert.deepEqual(NP.pushFor('bob', { kind: 'kcinvite', ref: 'kclub:alice_1' }), { t: 'inv', to: 'bob', k: 'club', id: 'alice_1' });
  assert.deepEqual(NP.pushFor('bob', { kind: 'nudge', text: 'move!' }), { t: 'nudge', to: 'bob' });
  assert.equal(NP.pushFor('bob', { kind: 'comment', ref: 'e1' }), null, 'comments already have their own ping');
});
test('new people has its own switch, and its own group on phone and server', () => {
  assert.equal(AL.groupOf('joined'), 'people'); assert.equal(AL.groupOf('chal_new'), 'chal'); assert.ok(AL.GROUPS.some(g => g.id === 'people'));
});
test('the joined notice goes out for every new member at About you (v5.2.1, owner: no tick), and goes when the account goes', () => {
  const st = read('ui6/start.js');
  assert.ok(!st.includes('id="st-tell"') && st.includes('tellJoined(p.name); setFindMe(true, p.name)'));
  assert.ok(read('app.js').includes("fb.del('newcomers/'+uid)")); assert.ok(read('privacy.html').includes('when you set up your profile (every new member)'));
});
