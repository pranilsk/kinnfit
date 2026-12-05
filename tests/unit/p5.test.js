// Unit tests for the P5 (Clubs) logic in src/ui4/clubs.js: area-only summaries, states, hosting checks, edit plans, waitlist moves, notices, limits.
// Run with: node --test tests/unit/p5.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../src/ui4/clubs.js';
import { nearestArea, AREAS } from '../../src/ui4/areas.js';

const NOW = new Date('2026-11-30T10:00:00').getTime(), H = 3600e3, DAY = K.DAY;
const pub = (o = {}) => ({ id: 'h1', v: 2, by: 'alice', byName: 'Alice', title: 'Sunday 5k', kind: 'run', when: NOW + DAY, dur: 60, area: 'Near Cubbon Park, Bengaluru', lat: 12.97, lng: 77.59, cell: '51_310', mode: 'open', cap: 3, n: 1, wn: 0, status: 'on', ...o });
const ctx = (o = {}) => ({ me: 'bob', now: NOW, mine: [], asked: [], wait: [], nope: [], ...o });
const det = (o = {}) => ({ by: 'alice', place: 'Cubbon Park, main gate', plat: 12.9716, plng: 77.5946, note: '', going: ['alice'], names: { alice: 'Alice' }, nope: [], waitlist: [], wnames: {}, ...o });
const form = (o = {}) => ({ title: 'Sunday 5k', kind: 'run', dur: 60, areaName: 'Near Cubbon Park, Bengaluru', lat: 12.9716, lng: 77.5946, place: 'Cubbon Park, main gate', when: NOW + DAY, mode: 'open', cap: 10, note: '', ...o });

test('cells: 0.25 degree squares, nine around a point, public coordinates rounded to 0.01', () => {
  assert.equal(K.cellOf(12.97, 77.59), '51_310');
  const c = K.cellsAround(12.97, 77.59); assert.equal(c.length, 9); assert.ok(c.includes('51_310') && c.includes('50_309') && c.includes('52_311'));
  assert.ok(c.length <= K.MAX_CELLS);
  assert.equal(K.round2(12.9716), 12.97); assert.equal(K.round2(77.5946), 77.59);
});
test('distance is shown rounded ("about 3 km"), never exact', () => {
  assert.equal(K.kmAbout(0.4), 'under 1 km'); assert.equal(K.kmAbout(3.4), 'about 3 km'); assert.equal(K.kmAbout(12.6), 'about 13 km'); assert.equal(K.kmAbout(23), 'about 25 km');
});
test('SEC-04: the public summary built for a new Club has the rounded area only; the private detail has the exact spot and the people', () => {
  const f = form(), o = { me: 'alice', name: 'Alice Kumar Sharma' }, p = K.buildPub(f, o), d = K.buildDet(f, o);
  assert.equal(p.v, 2); assert.equal(p.byName, 'Alice'); assert.equal(p.lat, 12.97); assert.equal(p.lng, 77.59); assert.equal(p.cell, '51_310'); assert.equal(p.n, 1);
  for (const k of ['place', 'plat', 'plng', 'going', 'names', 'note', 'nope', 'waitlist']) assert.ok(!(k in p), k + ' must not be public');
  assert.equal(d.place, 'Cubbon Park, main gate'); assert.equal(d.plat, 12.9716); assert.deepEqual(d.going, ['alice']); assert.deepEqual(d.names, { alice: 'Alice' });
  assert.ok(Math.abs(d.plat - p.lat) < 0.0051 && Math.abs(d.plng - p.lng) < 0.0051, 'the exact spot stays inside the public circle');
  assert.ok(!(p.fee || p.women), 'no fee and no women-only');
});
test('an old-shape Club never shows its exact place in lists; the host and people going still see their own Club', () => {
  const old = { id: 'o1', by: 'bob', byName: 'Bob Roy', title: 'Run', kind: 'run', when: NOW + DAY, dur: 60, place: 'My street 12', lat: 12.9716, lng: 77.5946, cell: '51_310', mode: 'open', cap: 5, going: ['bob', 'carol'], names: {}, status: 'on' };
  assert.equal(K.areaOf(old), 'Nearby'); assert.equal(K.countOf(old), 2); assert.equal(K.shape(old), 1);
  assert.equal(K.stateOf(old, ctx({ me: 'carol' })), 'in'); assert.equal(K.stateOf(old, ctx({ me: 'zed' })), 'open'); assert.equal(K.stateOf(old, ctx({ me: 'bob' })), 'host');
});
test('states: host, in, removed, waitlisted, asked, cancelled, ended, started, full, ask, open', () => {
  const s = (h, c) => K.stateOf(pub(h), ctx(c));
  assert.equal(s({}, {}), 'open'); assert.equal(s({ mode: 'ask' }, {}), 'ask'); assert.equal(s({ n: 3 }, {}), 'full');
  assert.equal(s({}, { me: 'alice' }), 'host'); assert.equal(s({}, { mine: ['h1'] }), 'in'); assert.equal(s({}, { nope: ['h1'] }), 'removed');
  assert.equal(s({ n: 3 }, { wait: ['h1'] }), 'waitlisted'); assert.equal(s({ mode: 'ask' }, { asked: ['h1'] }), 'asked');
  assert.equal(s({ status: 'off' }, { mine: ['h1'] }), 'cancelled'); assert.equal(s({ when: NOW - 4 * H }, {}), 'ended'); assert.equal(s({ when: NOW - 10 * 60000 }, {}), 'started');
});
test('actions: a full open Club offers the waiting list; a full approve-mode Club does not; closed states disable the button with a reason', () => {
  assert.deepEqual(K.actionFor('full', pub({ mode: 'open' })), { label: 'Join the waiting list', on: true });
  assert.equal(K.actionFor('full', pub({ mode: 'ask' })).on, false);
  for (const s of ['cancelled', 'ended', 'started', 'removed']) assert.equal(K.actionFor(s, pub()).on, false, s);
  assert.match(K.STATE_NOTE.full, /spot opens/);
});
test('Discover: blocked hosts, my own, cancelled, ended and "away" hosts are hidden; filters for kind, distance and day work; no fee wording anywhere', () => {
  const rows = [pub({ id: 'a', km: 2, kind: 'run' }), pub({ id: 'b', km: 8, kind: 'yoga', by: 'x' }), pub({ id: 'c', km: 3, by: 'blocked' }), pub({ id: 'd', status: 'off' }), pub({ id: 'e', when: NOW - 5 * H }), pub({ id: 'f', by: 'bob' }), pub({ id: 'g', by: 'gone', km: 1 }), pub({ id: 'h', when: NOW + 9 * DAY, km: 1, by: 'y' })];
  const c = { me: 'bob', now: NOW, blocked: ['blocked'], away: u => u === 'gone' };
  const ids = f => K.filterClubs(rows, f, c).map(h => h.id);
  assert.deepEqual(ids({ kinds: [], when: 'all', maxKm: 10 }), ['a', 'b', 'h'].sort((x, y) => rows.find(r => r.id === x).when - rows.find(r => r.id === y).when || x.localeCompare(y)));
  assert.deepEqual(ids({ kinds: ['yoga'], when: 'all', maxKm: 10 }), ['b']); assert.deepEqual(ids({ kinds: [], when: 'all', maxKm: 5 }), ['a', 'h']); assert.ok(!ids({ kinds: [], when: 'week', maxKm: 10 }).includes('h'));
  assert.equal(K.KINDS.length, 9, 'all nine kinds');
});
test('My Clubs buckets: Going, Hosting, Requested, Past (kept 90 days)', () => {
  const clubs = [pub({ id: 'g1' }), pub({ id: 'h1', by: 'bob' }), pub({ id: 'r1', mode: 'ask' }), pub({ id: 'w1', n: 3 }), pub({ id: 'p1', when: NOW - 2 * DAY }), pub({ id: 'p2', when: NOW - 120 * DAY }), pub({ id: 'x1', status: 'off', cxat: NOW - DAY })];
  const b = K.myBuckets(clubs, ctx({ mine: ['g1', 'h1', 'p1', 'p2', 'x1'], asked: ['r1'], wait: ['w1'] }));
  assert.deepEqual(b.going.map(h => h.id), ['g1']); assert.deepEqual(b.hosting.map(h => h.id), ['h1']); assert.deepEqual(b.requested.map(h => h.id).sort(), ['r1', 'w1']);
  assert.deepEqual(b.past.map(h => h.id).sort(), ['p1', 'x1']);
});
test('after the Club: offered for a week after it ends, once', () => {
  const h = pub({ when: NOW - 3 * H }); assert.equal(K.afterDue(h, NOW, false), true); assert.equal(K.afterDue(h, NOW, true), false);
  assert.equal(K.afterDue(pub({ when: NOW - 9 * DAY }), NOW, false), false); assert.equal(K.afterDue(pub({ status: 'off', when: NOW - 3 * H }), NOW, false), false); assert.equal(K.afterDue(pub(), NOW, false), false);
  assert.deepEqual(K.feedback('skip', 'yes', 0), { how: 'skip', host: 'na', rep: false }); assert.deepEqual(K.feedback('great', 'yes', true), { how: 'great', host: 'yes', rep: true });
});
test('hosting checks: name, time window, spot, people, payment words and filtered words', () => {
  const o = { now: NOW, bad: t => /badword/i.test(t) };
  assert.deepEqual(K.validateHost(form(), o), {});
  assert.ok(K.validateHost(form({ title: '' }), o).title); assert.equal(K.validateHost(form({ title: 'Run, pay ₹200' }), o).title, K.PAY_MSG);
  assert.equal(K.validateHost(form({ title: 'badword club' }), o).title, K.NAME_MSG);
  assert.ok(K.validateHost(form({ when: NOW + 10 * 60000 }), o).when, 'less than 30 minutes ahead'); assert.ok(K.validateHost(form({ when: NOW + 61 * DAY }), o).when, 'more than 60 days ahead');
  assert.ok(K.validateHost(form({ cap: 1 }), o).cap); assert.ok(K.validateHost(form({ cap: 51 }), o).cap); assert.ok(K.validateHost(form({ place: '' }), o).place);
  assert.equal(K.validateHost(form({ note: 'UPI only please' }), o).note, K.PAY_MSG); assert.equal(K.validateHost(form({ place: 'Cash at the gate' }), o).place, K.PAY_MSG);
  assert.ok(K.validateHost(form({ nearMe: true, publicOk: false }), o).publicOk, 'pin at my location needs the public-place tick'); assert.deepEqual(K.validateHost(form({ nearMe: true, publicOk: true }), o), {});
  assert.ok(K.validateHost(form({ cap: 2 }), Object.assign({ minGoing: 3 }, o)).cap, 'cannot go below people already in');
  assert.equal(K.stepOfError({ title: 'x' }), 1); assert.equal(K.stepOfError({ place: 'x' }), 2); assert.equal(K.stepOfError({ cap: 'x' }), 3);
  assert.equal(K.payWords('Free 5k at the park'), false); assert.equal(K.payWords('entry fee 100'), true);
});
test('preview chip tells the host what non-members see', () => { assert.equal(K.previewChip({ areaName: 'Near Cubbon Park, Bengaluru' }), 'People see: Near Cubbon Park, Bengaluru'); });
test('edit: the spot is locked once others joined; a time change tells everyone going; other edits carry the Edited tag', () => {
  const h = pub({ n: 2 }), d = det({ going: ['alice', 'bob'], names: { alice: 'Alice', bob: 'Bob' } });
  assert.match(K.planEdit(h, d, form({ place: 'Lalbagh', lat: 12.95, lng: 77.58 }), NOW).error, /can’t change once people have joined/);
  const t = K.planEdit(h, d, form({ when: NOW + 2 * DAY }), NOW); assert.equal(t.timeChanged, true); assert.deepEqual(t.notify, ['bob']); assert.equal(t.count, 1); assert.ok(t.pub.when instanceof Date && t.pub.edited);
  const n = K.planEdit(h, d, form({ title: 'Easy 5k', note: 'Bring water' }), NOW); assert.equal(n.timeChanged, false); assert.equal(n.pub.title, 'Easy 5k'); assert.equal(n.det.note, 'Bring water');
  assert.equal(K.planEdit(h, d, form({ cap: 3 }), NOW).any, false, 'no change, nothing to write');
  const alone = K.planEdit(pub(), det(), form({ place: 'Lalbagh west gate', lat: 12.95, lng: 77.58, areaName: 'Near Lalbagh, Bengaluru' }), NOW);
  assert.equal(alone.pub.lat, 12.95); assert.equal(alone.pub.cell, K.cellOf(12.95, 77.58)); assert.equal(alone.det.plat, 12.95);
});
test('leave: the first in line is promoted, in order, with their own name; nobody promoted when the line is empty or the head was removed', () => {
  const d = det({ going: ['alice', 'bob', 'carol'], names: { alice: 'A', bob: 'B', carol: 'C' }, waitlist: ['dave', 'erin'], wnames: { dave: 'Dave', erin: 'Erin' } });
  const r = K.planLeave(d, 'bob'); assert.equal(r.promoted, 'dave'); assert.deepEqual(r.going, ['alice', 'carol', 'dave']); assert.equal(r.names.dave, 'Dave'); assert.ok(!('bob' in r.names)); assert.deepEqual(r.waitlist, ['erin']); assert.deepEqual(r.wnames, { erin: 'Erin' });
  const e = K.planLeave(det({ going: ['alice', 'bob'], names: { alice: 'A', bob: 'B' } }), 'bob'); assert.equal(e.promoted, null); assert.deepEqual(e.going, ['alice']);
  assert.equal(K.planLeave(Object.assign({}, d, { nope: ['dave'] }), 'bob').promoted, null);
  assert.equal(K.waitPos(d, 'erin'), 2); assert.equal(K.waitPos(d, 'zed'), 0);
});
test('approve, remove, fill: counts follow the lists; removed people cannot rejoin; raising the limit lets the line in', () => {
  const d = det({ going: ['alice'], names: { alice: 'A' }, waitlist: ['dave', 'erin', 'fay'], wnames: { dave: 'D', erin: 'E', fay: 'F' } });
  const a = K.planApprove(d, 'bob', 'Bob Roy'); assert.deepEqual(a.going, ['alice', 'bob']); assert.equal(a.names.bob, 'Bob');
  const r = K.planRemove(Object.assign({}, d, a), 'bob'); assert.deepEqual(r.going, ['alice']); assert.deepEqual(r.nope, ['bob']); assert.ok(!('bob' in r.names));
  assert.deepEqual(K.planFill(d, 3), ['dave', 'erin']); const p = K.planPromote(d, ['dave', 'erin']); assert.deepEqual(p.going, ['alice', 'dave', 'erin']); assert.deepEqual(p.waitlist, ['fay']); assert.equal(p.names.erin, 'E');
});
test('notices read as sentences after the person’s name and fit the 140 character limit', () => {
  const h = pub();
  assert.equal(K.NOTE.cancel(h, 'weather', 'Heavy rain'), 'cancelled Sunday 5k (weather): Heavy rain'); assert.match(K.NOTE.time(h, NOW + DAY), /changed the time of Sunday 5k to .*Still going\?/);
  assert.match(K.NOTE.declined(h), /didn’t accept your request for Sunday 5k/); assert.match(K.NOTE.promo(h), /a spot opened and you’re in/); assert.ok(K.NOTE.cancel(pub({ title: 'x'.repeat(60) }), 'other', 'y'.repeat(140)).length <= 140);
  assert.match(K.noteId('club_cancel', 'h1', 'alice'), /^club_cancel_h1_alice$/);
});
test('Club chat: open until 24 hours after the Club, closed after, closed when cancelled', () => {
  assert.equal(K.chatState(pub({ when: NOW + DAY }), NOW), 'open'); assert.equal(K.chatState(pub({ when: NOW - 2 * H }), NOW), 'open');
  assert.equal(K.chatState(pub({ when: NOW - 26 * H }), NOW), 'closed'); assert.equal(K.chatState(pub({ status: 'off' }), NOW), 'cancelled');
});
test('host limit: a free slot is one that is empty, cancelled, over or gone; three live Clubs mean no slot', () => {
  const live = id => pub({ id }), byId = { a1: live('a1'), b1: live('b1'), c1: live('c1') };
  assert.equal(K.slotToClaim({ a: 'a1', b: 'b1', c: 'c1' }, byId, NOW), ''); assert.equal(K.slotToClaim({ a: 'a1', b: 'b1' }, byId, NOW), 'c'); assert.equal(K.slotToClaim(null, {}, NOW), 'a');
  assert.equal(K.slotToClaim({ a: 'a1', b: 'b1', c: 'c1' }, Object.assign({}, byId, { b1: pub({ status: 'off' }) }), NOW), 'b');
  assert.equal(K.slotToClaim({ a: 'a1', b: 'b1', c: 'c1' }, Object.assign({}, byId, { a1: pub({ when: NOW - H }) }), NOW), 'a'); assert.equal(K.slotToClaim({ a: 'a1', b: 'b1', c: 'c1' }, Object.assign({}, byId, { c1: null }), NOW), 'c');
  assert.equal(K.liveSlotIds({ a: 'a1', b: 'b1', c: 'c1' }, byId, NOW).length, 3);
});
test('areas: an India-wide list, the nearest area names the public circle', () => {
  assert.ok(AREAS.length >= 60); const cities = new Set(AREAS.map(a => a[1])); assert.ok(cities.size >= 25, 'many cities');
  assert.equal(nearestArea(12.97, 77.59).area[0], 'Cubbon Park'); assert.equal(K.areaFor(19.06, 72.83), 'Near Bandra, Mumbai');
  AREAS.forEach(a => { assert.equal(K.round2(a[2]), a[2]); assert.equal(K.round2(a[3]), a[3]); });
});
test('calendar event for a Club uses its length and, for members, the exact place', () => {
  const ev = K.calEvent(pub({ dur: 90 }), det()); assert.equal(ev.durMin, 90); assert.equal(ev.place, 'Cubbon Park, main gate'); assert.equal(K.calEvent(pub(), null).place, 'Near Cubbon Park, Bengaluru');
});
test('check-in (Phase E1, spec 41): open from an hour before to three hours after the end; only people going count; toggling', () => {
  const MIN = 60000, when = 1e12, h = { v: 2, when, dur: 60, status: 'on' };
  assert.equal(K.checkinOpen(h, when - 61 * MIN), false);
  assert.equal(K.checkinOpen(h, when - 59 * MIN), true);
  assert.equal(K.checkinOpen(h, when + (60 + 179) * MIN), true);
  assert.equal(K.checkinOpen(h, when + (60 + 181) * MIN), false);
  assert.equal(K.checkinOpen({ ...h, status: 'off' }, when), false);
  assert.equal(K.checkinOpen({ when, dur: 60 }, when), false); // old-shape Clubs have no private detail
  const det = { going: ['a', 'b', 'c'], checked: ['b', 'x'] };
  assert.deepEqual(K.checkedOf(det), ['b']);
  assert.deepEqual(K.toggleChecked(det, 'a'), ['b', 'a']);
  assert.deepEqual(K.toggleChecked(det, 'b'), []);
  assert.deepEqual(K.toggleChecked(det, 'zz'), ['b']); // not going: no change
  assert.deepEqual(K.checkedOf({ going: ['a'] }), []);
});
test('pace groups (Phase E2, spec 30/39): runs and walks only, up to 4 from the fixed list, sorted; members pick one', () => {
  const o = { me: 'alice', name: 'Alice' };
  assert.ok(K.PACES.includes('6:00') && K.PACES.length <= 12);
  assert.equal(K.hasPaces('run'), true); assert.equal(K.hasPaces('walk'), true); assert.equal(K.hasPaces('gym'), false);
  assert.deepEqual(K.buildPub({ ...form(), kind: 'run', paces: ['6:30', '5:30', '6:00'] }, o).paces, ['5:30', '6:00', '6:30']);
  assert.ok(!('paces' in K.buildPub({ ...form(), kind: 'run', paces: [] }, o)));
  assert.ok(!('paces' in K.buildPub({ ...form(), kind: 'gym', paces: ['6:00'] }, o)));
  assert.deepEqual(K.buildPub({ ...form(), kind: 'run', paces: ['4:30', '5:00', '5:30', '6:00', '6:30', 'x'] }, o).paces, ['4:30', '5:00', '5:30', '6:00']);
  assert.deepEqual(K.togglePace(['5:30'], '6:00'), ['5:30', '6:00']);
  assert.deepEqual(K.togglePace(['5:30'], '5:30'), []);
  assert.deepEqual(K.togglePace(['4:30', '5:00', '5:30', '6:00'], '6:30'), ['4:30', '5:00', '5:30', '6:00']); // at most 4
  const det = { going: ['a', 'b', 'c'], pace: { a: '6:00', b: '6:00', c: '5:30', gone: '6:00' } };
  assert.deepEqual(K.paceCounts({ paces: ['5:30', '6:00', '6:30'] }, det), [['5:30', 1], ['6:00', 2], ['6:30', 0]]);
  assert.equal(K.paceOf(det, 'c'), '5:30'); assert.equal(K.paceOf(det, 'gone'), ''); assert.equal(K.paceOf({ going: ['a'] }, 'a'), '');
});

test('Club list art, widen step and short times (Figma 27 and 64)', async () => {
  const K = await import('../../src/ui4/clubs.js');
  const { I3D_NAMES } = await import('../../src/ui4/art.js');
  for (const k of K.KINDS) { const [ic, tint] = K.kindArt(k[0]); assert.ok(I3D_NAMES.includes(ic), k[0] + ' has a 3D icon'); assert.ok(['mint', 'butter', 'rose', 'lavender', 'sky', 'peach'].includes(tint)); }
  assert.deepEqual(K.kindArt('nope'), K.KIND_ART.other);
  assert.equal(K.widerKm(2), 5); assert.equal(K.widerKm(20), 50); assert.equal(K.widerKm(50), null);
  assert.equal(K.shortWhen(new Date(2026, 11, 6, 6, 0).getTime()), 'Sun 6 am');
  assert.equal(K.shortWhen(new Date(2026, 11, 5, 17, 45).getTime()), 'Sat 5:45 pm');
});
