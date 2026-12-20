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
  // v5.9.0: the line on Kin never mentions weight; the share step leaves it out until you switch it on
  const r = { days: 3, mins: 90, weightChange: -0.4 };
  assert.ok(!F.weekLineHTML(r, []).includes('0.4') && !F.weekShareText(r, false).includes('0.4') && F.weekShareText(r, true).includes('weight -0.4 kg'));
  const html = F.weekShareHTML(r, { hasWeight: true, weightOn: false });
  assert.ok(!html.includes('-0.4'));
  assert.ok(html.includes('role="switch"') && html.includes('aria-checked="false"'));
});
// v4.2 (owner, 4 Dec 2026): no "Seen by" anywhere, not even for the owner.
test('feed card: audience label, no Seen by (owner or not), hidden numbers stay hidden', () => {
  const mine = F.feedCardHTML(ev({ uid: 'me', name: 'You', aud: 'close', seen: { x: 1, y: 2 } }), ctx);
  assert.ok(mine.includes('Close friends') && !mine.includes('Seen by'));
  const rx = F.reactorsHTML({ mine: true, name: 'You', tab: 'seen', reacts: [], seen: [{ uid: 'x', name: 'X', at: 1 }], face: () => '', when: () => '' });
  assert.ok(!/Seen by|data-v="seen"/.test(rx));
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
// v4.2 (owner, 4 Dec 2026): on posts, "N reactions" opens the four reactions (plus "See who"); my reaction shows in front.
test('reactions: "N reactions" opens them; offline says Needs internet; my reaction in front; See who only when anyone reacted', () => {
  const html = F.reactBar({ uid: 'u1', id: 'e1', reactions: { a: '🔥', b: '🔥', me: '💪' } }, { myUid: 'me', online: false });
  assert.match(html, /^<details class="k-reactpick"><summary class="k-postcount" aria-label="Your reaction: [^"]+\. 3 reactions\. Open reactions"><span aria-hidden="true">💪<\/span> 3 reactions<\/summary>/);
  assert.match(html, /data-k2="reactors"[^>]*>See who</);
  assert.ok(html.includes('Needs internet'));
  assert.ok(html.includes(', 2'));
  assert.ok(html.includes('aria-pressed="true"'));
  const none = F.reactBar({ uid: 'u1', id: 'e1' }, { myUid: 'me', online: true });
  assert.match(none, /<summary class="k-postcount"[^>]*>React<\/summary>/);
  assert.ok(!none.includes('See who'));
});
test('post footer (v5.0 Figma 3.1): Cheer · N pill, comments pill, "Cheered by … · N comments"; a photo post has no "Shared a moment" line', () => {
  const o = { myUid: 'me', online: true, face: () => '', when: () => 'now' };
  const ev = { uid: 'u1', id: 'e1', name: 'Bob', at: 1, nc: 5, photo: 'data:image/jpeg;base64,x', text: 'Shared a moment 📸', reactions: { a: '🔥', b: '👏' } };
  const h = F.feedCardHTML(ev, o);
  assert.ok(h.includes('aria-label="Cheer, 2"') && h.includes('<span aria-hidden="true">2</span>'));
  // v4.2.6: on a feed card the count opens the comments sheet; inside the post page it stays on the post.
  // v5.2.2 (owner: one object, one place): the count is only on the pill, never again as a "5 comments" line.
  assert.match(h, /kf-cmtpill[^>]*data-k2="cmts"[^>]*aria-label="5 comments"/); assert.ok(!/>5 comments<\/button>/.test(h));
  assert.match(F.feedCardHTML(ev, { ...o, inDetail: true }), /kf-cmtpill[^>]*data-k2="post"[^>]*aria-label="5 comments"/);
  assert.ok(!h.includes('Shared a moment'));
  assert.ok(!h.includes('k-posttext'));
  const cap = F.feedCardHTML({ ...ev, text: 'Sunday 10k', nc: 1 }, o);
  assert.match(cap, /k-posttext--caption">Sunday 10k</);
  assert.match(cap, /aria-label="1 comment"/);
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
test('story viewer: Pause button when it autoplays, none (and a hint) under reduced motion; owner sees Delete, never Seen by', () => {
  const c = { uid: 'a', id: 'e', name: 'Asha', mine: false, when: 'Today', text: 'ran', nc: 0, seen: 0 };
  const base = { c, list: [1, 2], pos: 0, count: 2, paused: false, manual: false, online: true, face };
  const auto = SV.storyViewerHTML(base);
  assert.ok(auto.includes('Pause stories') && auto.includes('animation-duration:6000ms'));
  const manual = SV.storyViewerHTML({ ...base, manual: true });
  assert.ok(!manual.includes('Pause stories') && !manual.includes('animation-duration') && manual.includes('Reduce motion'));
  const mine = SV.storyViewerHTML({ ...base, c: { ...c, mine: true, uid: 'me', nc: 3, seen: 5 } });
  assert.ok(!mine.includes('Seen by') && mine.includes('Delete') && mine.includes('3 comments'));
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

// v4.2 (owner, 4 Dec 2026): Kin has no greeting or title, only the bell and profile (top right); the heading is for screen readers.
// v5.0 Monochrome (Figma 3.1): the kinnfit lockup, then search (Find friends) before the bell and your photo.
test('Kin header: the kinnfit lockup, then bell and profile; no greeting or search (v5.0.2 owner)', async () => {
  const F = await import('../../src/ui4/feed.js');
  const B = await import('../../src/ui4/brand.js');
  const h = F.homeHeaderHTML({ bare: true, icons: '<div class="kf-tabhead-act"><i class="icons"></i></div>' });
  assert.ok(h.startsWith('<header class="kf-tabhead kf-tabhead--bare" data-page="kin"><h1 class="kf-wordmark kf-greet" tabindex="-1">' + B.kfLockup(22) + '<span class="k-sr">KinnFit, Kin</span></h1>'));
  assert.ok(h.endsWith('<div class="kf-tabhead-act"><i class="icons"></i></div></header>') && !h.includes('kf-search-btn'), 'v5.0.2 (owner): no search button on Kin');
  assert.ok(!/Good (morning|afternoon|evening)|crew is moving/.test(h));
});
// v4.2 (owner): a story lasts 24 hours and never shows on the wall; posts stay on the wall and the profile for good.
test('stories vs posts: the story camera makes a story; old stories expire; the profile lists posts only', async () => {
  const P = await import('../../src/ui4/p2.js');
  const ev = P.photoEvent('Sunday 10k', 'data:image/jpeg;base64,x', 'crew');
  assert.equal(ev.kind, 'win');
  assert.equal(P.asStory(ev, true).kind, 'story');
  assert.equal(P.asStory(ev, false), ev);
  const now = Date.parse('2026-12-04T12:00:00Z');
  assert.equal(P.storyExpired({ kind: 'story', at: now - 25 * 3600e3 }, now), true);
  assert.equal(P.storyExpired({ kind: 'story', at: now - 23 * 3600e3 }, now), false);
  assert.equal(P.storyExpired({ kind: 'win', at: now - 400 * 864e5 }, now), false);

  const html = P.myPostsHTML([{ id: 'win-a', kind: 'win', at: 3, text: 'PR' }, { id: 'win-b', kind: 'story', at: 4 }, { id: 'win-c', kind: 'win', at: 5, photo: 'data:image/jpeg;base64,y', text: 'Run' }, { id: 'win-w1', kind: 'win', at: 6 }], ['win-w1'], 'me');
  assert.match(html, /<h2 class="k-sr">2 posts<\/h2>/);
  assert.ok(html.indexOf('win-c') < html.indexOf('win-a'));
  assert.ok(!html.includes('win-b') && !html.includes('win-w1'));
  assert.equal(P.myPostsHTML([{ id: 's', kind: 'story', at: 1 }], []), '');
});

test('profile counts: posts skip stories and streak notes; crew skips blocked people', async () => {
  const P = await import('../../src/ui4/p2.js');
  const now = Date.now();
  assert.equal(P.myPostCount([{ id: 'a', kind: 'win', at: now }, { id: 'b', kind: 'story', at: now }, { id: 'c', kind: 'streak', at: now }, { id: 'd', kind: 'workout', at: now }]), 2);
  assert.equal(P.crewCount(['x', 'y', 'z'], ['y']), 2);
  assert.equal(P.profileStatsHTML(1, 2), '<div class="k-pstats"><span class="k-pstat"><b class="num">1</b> post</span><span class="k-pstat"><b class="num">2</b> crew members</span></div>');
});

test('visited profile posts: public for everyone, private only for crew, lock card otherwise', async () => {
  const P = await import('../../src/ui4/p2.js');
  assert.equal(P.canSeePosts({ name: 'Bob' }, false), true);
  assert.equal(P.canSeePosts({ name: 'Bob', private: true }, false), false);
  assert.equal(P.canSeePosts({ name: 'Bob', private: true }, true), true);
  assert.equal(P.canSeePosts(null, true), false);
  const lock = P.profilePostsHTML('u9', { name: 'Bob Lee', private: true }, false);
  assert.match(lock, /class="k-plock"/); assert.match(lock, /This account is private/); assert.match(lock, /Only Bob’s crew can see Bob’s posts/);
  assert.match(P.profilePostsHTML('u8', { name: 'Ann' }, false), /aria-label="Loading posts"/);
  const now = Date.now();
  const rows = P.profileGridList([{ id: 'a', kind: 'win', at: now - 5 }, { id: 'b', kind: 'story', at: now }, { id: 'c', kind: 'streak', at: now }, { id: 'd', kind: 'workout', at: now }]);
  assert.deepEqual(rows.map(r => r.id), ['d', 'a']);
  const g = P.postGridHTML(rows, 'u8', 'Ann’s post');
  assert.match(g, /data-k2="post" data-uid="u8" data-id="d" aria-label="Open Ann’s post/);
});
