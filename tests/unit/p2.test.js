// Unit tests for the pure P2 helpers (feed markup, audience, recap, story queue). No browser, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../../src/ui4/feed.js';
import * as SV from '../../src/ui4/story.js';

const face = (id, n) => `<i>${String(n).replace(/</g, "&lt;")}</i>`;
const ctx = { myUid: 'me', online: true, face, when: () => '5m' };
const ev = (o = {}) => ({ uid: 'u1', id: 'e1', name: 'Asha', kind: 'win', text: 'ran 5 km', at: 1, ...o });

test('audOf: missing or unknown audience behaves as crew', () => {
  assert.equal(F.audOf({}), 'crew');
  assert.equal(F.audOf({ aud: 'weird' }), 'crew');
  assert.equal(F.audOf({ aud: 'close' }), 'close');
  assert.equal(F.audOf({ aud: 'me' }), 'me');
});
test('kindOf picks the body: photo, run, workout, meal, win', () => {
  assert.equal(F.kindOf({ photo: 'data:image/jpeg;base64,AA' }), 'photo');
  assert.equal(F.kindOf({ kind: 'win', win: { type: 'run' } }), 'run');
  assert.equal(F.kindOf({ kind: 'gym' }), 'workout');
  assert.equal(F.kindOf({ kind: 'win', win: { type: 'gym' } }), 'workout');
  assert.equal(F.kindOf({ kind: 'meal' }), 'meal');
  assert.equal(F.kindOf({ kind: 'win', win: { type: 'other' } }), 'win');
});
test('filter chips: Wins keeps wins, Workouts keeps workouts, All keeps everything', () => {
  const list = [{ kind: 'win', win: { type: 'other' } }, { kind: 'win', win: { type: 'run' } }, { kind: 'gym' }, { kind: 'activity' }];
  assert.equal(F.filterFeed(list, 'all').length, 4);
  assert.equal(F.filterFeed(list, 'wins').length, 2);
  assert.equal(F.filterFeed(list, 'workouts').length, 3);
});
test('seenList: real times, never NaN, newest first, owner left out', () => {
  const stamp = { toMillis: () => 5000 };
  const l = F.seenList({ seen: { me: 9, a: stamp, b: { seconds: 7 }, c: undefined } }, 'me');
  assert.deepEqual(l.map(x => x.uid), ['b', 'a', 'c']);
  assert.ok(l.every(x => Number.isFinite(x.at)));
  assert.equal(l[1].at, 5000); assert.equal(l[0].at, 7000); assert.equal(l[2].at, 0);
});
test('recap never includes weight unless it was turned on', () => {
  assert.equal(F.buildRecap({ days: 3, mins: 90, weightChange: -0.4 }).weightChange, undefined);
  assert.equal(F.buildRecap({ days: 3, mins: 90, weightChange: -0.4, includeWeight: true }).weightChange, -0.4);
  assert.equal(F.buildRecap({}).empty, true);
  const html = F.recapCardHTML(F.buildRecap({ days: 3, mins: 90, weightChange: -0.4 }), { hasWeight: true, weightOn: false });
  assert.ok(!html.includes('-0.4'));
  assert.ok(html.includes('role="switch"') && html.includes('aria-checked="false"'));
});
test('feed card: audience label, owner-only Seen by, hidden numbers stay hidden', () => {
  const mine = F.feedCardHTML(ev({ uid: 'me', name: 'You', aud: 'close', seen: { x: 1, y: 2 } }), ctx);
  assert.ok(mine.includes('Close friends') && mine.includes('Seen by 2'));
  const theirs = F.feedCardHTML(ev({ seen: { me: 1 }, win: { type: 'run' } }), ctx);
  assert.ok(!theirs.includes('Seen by'));
  assert.ok(!theirs.includes('class="k-postnums"'), 'no numbers when the win has none');
  const nums = F.feedCardHTML(ev({ win: { type: 'run', dist: 5, sec: 1650 } }), ctx);
  assert.ok(nums.includes('27:30'));
});
test('feed card escapes user text and names', () => {
  const html = F.feedCardHTML(ev({ name: '<img src=x onerror=alert(1)>', text: '"><script>alert(1)</script>' }), ctx);
  assert.ok(!html.includes('<script>') && !html.includes('<img src=x'));
});
test('reaction buttons say Needs internet when offline and show counts', () => {
  const html = F.reactBar({ uid: 'u1', id: 'e1', reactions: { a: '🔥', b: '🔥', me: '💪' } }, { myUid: 'me', online: false });
  assert.ok(html.includes('Needs internet'));
  assert.ok(html.includes('<b>2</b>'));
  assert.ok(html.includes('aria-pressed="true"'));
});
test('audience picker: three radios, one checked, Close friends disabled while the list is empty', () => {
  const html = F.audiencePickerHTML('me', { closeCount: 0 });
  assert.equal((html.match(/role="radio"/g) || []).length, 3);
  assert.equal((html.match(/aria-checked="true"/g) || []).length, 1);
  assert.ok(/data-v="close"[^>]*aria-disabled="true"/.test(html));
});
test('post menu: own post has Edit, Change who sees this, Delete; others have Hide, Report, Block', () => {
  const own = F.postMenuHTML({ uid: 'me', id: 'e', mine: true, name: 'You', aud: 'crew', canEdit: true, canShare: true });
  assert.ok(own.includes('Edit caption') && own.includes('Change who sees this') && own.includes('Delete post') && own.includes('Share picture'));
  const other = F.postMenuHTML({ uid: 'u', id: 'e', mine: false, name: 'Asha Rao', canShout: true });
  assert.ok(other.includes('Hide Asha') && other.includes('Report post') && other.includes('Block Asha') && !other.includes('Delete post'));
});
test('comments: owner can delete any, others get Report/Hide/Block, blocked people are collapsed', () => {
  const o = { myUid: 'me', owner: true, blocked: ['bad'], hidden: new Set(), show: new Set(), open: 'c1', face, when: () => 'now', mask: (t) => t };
  const theirs = F.commentHTML({ id: 'c1', from: 'u', name: 'Asha', text: 'hi', at: 1 }, o);
  assert.ok(theirs.includes('Delete') && theirs.includes('Report') && theirs.includes('Hide') && theirs.includes('Block'));
  const nonOwner = F.commentHTML({ id: 'c1', from: 'u', name: 'Asha', text: 'hi', at: 1 }, { ...o, owner: false });
  assert.ok(!nonOwner.includes('>Delete<'));
  const collapsed = F.commentHTML({ id: 'c2', from: 'bad', name: 'X', text: 'secret', at: 1 }, o);
  assert.ok(collapsed.includes('Show') && !collapsed.includes('secret'));
});
test('first run: no mention of nearby, has Add friends and Share my @username', () => {
  const html = F.firstRunHTML({ friend: false, logged: false, win: false });
  assert.ok(html.includes('Your crew starts here') && html.includes('Add friends') && html.includes('Share my @username'));
  assert.ok(!/nearby/i.test(html));
  assert.ok(!/missing from the crew/i.test(F.quietDayHTML() + F.homeHeaderHTML({ date: 'x', greeting: 'y', icons: '' })));
});
test('hero ring always carries the numbers as text and clamps the ring', () => {
  const html = F.todayHeroHTML({ kcal: 1200, kcalGoal: 2000, prot: 50, protGoal: 100, water: 9, waterGoal: 8, mins: 10, minsGoal: 150, streak: 4 });
  assert.ok(html.includes('1,200') && html.includes('4 day streak') && html.includes('of 8'));
  assert.ok(!/stroke-dashoffset="-/.test(html), 'over 100% does not go negative');
});
test('story queue: advance moves through stories and people, ends with null, never goes below the start', () => {
  const st = { order: ['a', 'b'], g: { a: [1, 2], b: [3] }, ui: 0, si: 0 };
  assert.deepEqual(SV.advance(st, 1), { ui: 0, si: 1 });
  assert.deepEqual(SV.advance({ ...st, si: 1 }, 1), { ui: 1, si: 0 });
  assert.equal(SV.advance({ ...st, ui: 1, si: 0 }, 1), null);
  assert.deepEqual(SV.advance({ ...st, ui: 1, si: 0 }, -1), { ui: 0, si: 1 });
  assert.deepEqual(SV.advance(st, -1), { ui: 0, si: 0 });
});
test('story viewer: Pause button when it autoplays, none (and a hint) under reduced motion; owner sees Seen by and Delete', () => {
  const c = { uid: 'a', id: 'e', name: 'Asha', mine: false, when: 'Today', text: 'ran', nc: 0, seen: 0 };
  const base = { c, list: [1, 2], pos: 0, count: 2, paused: false, manual: false, online: true, face };
  const auto = SV.storyViewerHTML(base);
  assert.ok(auto.includes('Pause stories') && auto.includes('animation-duration:6000ms'));
  const manual = SV.storyViewerHTML({ ...base, manual: true });
  assert.ok(!manual.includes('Pause stories') && !manual.includes('animation-duration') && manual.includes('Reduce motion'));
  const mine = SV.storyViewerHTML({ ...base, c: { ...c, mine: true, uid: 'me', nc: 3, seen: 5 } });
  assert.ok(mine.includes('Seen by 5') && mine.includes('Delete') && mine.includes('3 comments'));
  const confirm = SV.storyViewerHTML({ ...base, c: { ...c, mine: true, uid: 'me', nc: 3 }, confirmDel: true });
  assert.ok(confirm.includes('Its 3 comments will be deleted too.'));
});
test('story viewer: offline disables reply and reactions say Needs internet; a removed story says so', () => {
  const c = { uid: 'a', id: 'e', name: 'Asha', mine: false, when: 'Today', text: 'ran', nc: 0, seen: 0 };
  const html = SV.storyViewerHTML({ c, list: [1], pos: 0, count: 1, online: false, face });
  assert.ok(html.includes('Needs internet') && /<input[^>]*disabled/.test(html));
  const gone = SV.storyViewerHTML({ c: { ...c, removed: true }, list: [1], pos: 0, count: 1, online: true, face });
  assert.ok(gone.includes('This story was removed.'));
});
test('shout-out and nudge sheets: consent copy, limit message, offline disables Send', () => {
  const s = F.shoutHTML({ name: 'Asha Rao', presets: F.SHOUT_PRESETS, pick: 0, note: '', offline: true });
  assert.ok(/<button type="submit"[^>]*disabled/.test(s));
  const n = F.nudgeHTML({ name: 'Asha Rao', presets: F.NUDGE_PRESETS, pick: 0 });
  assert.ok(n.includes('Asha allows nudges. You can send one a day.'));
  assert.ok(F.nudgeHTML({ name: 'Asha Rao', presets: [], done: true }).includes('You nudged Asha today. Try again tomorrow.'));
});
