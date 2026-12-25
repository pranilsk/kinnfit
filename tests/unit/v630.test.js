// v6.3.0 (24 Dec 2026): the 15 product choices the owner approved from the second-pass report
// (docs/test-reports/2026-12-24-second-pass.md, "Parked for the owner"). Each test failed before its change.
// Rules parts are in tests/rules/core.test.js ("v6.3.0 ...").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }) };
globalThis.document ??= { addEventListener() {}, getElementById: () => null, querySelector: () => null, documentElement: { dataset: {} } };
await import('../../src/ui6/share.js'); const CH = await import('../../src/ui6/chal.js'); // first, as v510.test.js does (its imports go round in a circle)

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, to); return s.slice(i, j); };

// 1. "Show numbers" starts ON, like every other sharing switch; a switch you turned off stays off.
test('1 (Show numbers): the switch starts on, and toggling from the default turns it off', () => {
  const feed = read('ui4/feed.js'), app = read('app.js');
  assert.ok(feed.includes('aria-checked="${s.showNums!==false}" aria-labelledby="k2nums"'));
  assert.ok(feed.includes('Distance, time, weight and reps appear on the post. On by default.'));
  assert.ok(!feed.includes('Off by default'));
  assert.ok(!app.includes('!!s.showNums'), 'every post path treats a missing choice as on');
  assert.ok(app.includes('{nums:s.showNums!==false,aud'));
  const c = lift(read('ui4/p2.js'), "case 'nums': {", 'return; }');
  const run = sh => { vm.runInNewContext('(function(){ switch (1) { case 1: { ' + c.replace("case 'nums': {", '') + ' } } })()', { sh, A: { readWinForm() {}, renderLayer() {} } }); return sh.showNums; };
  assert.equal(run({ type: 'achieve' }), false, 'from the default (on), one tap turns it off');
  assert.equal(run({ type: 'achieve', showNums: false }), true);
});

// 3. "Use my location" saves the event pin to about 100 m.
test('3 (TS4): "Use my location" rounds the event pin to 3 decimal places (about 100 m)', async () => {
  const s = read('ui4/p5h.js');
  const code = lift(s, 'const round3 = ', '\n') + '\n' + lift(s, 'REG.clicks.clhloc = async () => {', '\n};') + '\n};';
  const cs = { hf: { lat: 0, lng: 0 } }, REG = { clicks: {} };
  const ctx = { cs, REG, grab() {}, draw() {}, nearestArea: () => null, A: () => ({ getPos: async () => ({ latitude: 12.9716389, longitude: 77.5946211 }) }) };
  vm.runInNewContext(code, ctx);
  await REG.clicks.clhloc();
  assert.equal(cs.hf.lat, 12.972); assert.equal(cs.hf.lng, 77.595);
  assert.deepEqual({ ...cs.hf.gps }, { lat: 12.972, lng: 77.595 }, 'the "you are here" check uses the same rounded point');
  assert.match(lift(s, 'REG.clicks.clhareago = ', '\n'), /f\.lat = \+b\.dataset\.lat;/, 'a picked area is unchanged');
});

// 4. The privacy page says who sees story views; the re-agree date in config is untouched.
test('4 (P1): privacy.html explains who viewed a story, with its own date; legalUpdated is not bumped', () => {
  const p = read('privacy.html');
  assert.ok(p.includes('While your story is up (24 hours) you can see who viewed it; when you view someone else’s story, including a public account’s story, its owner can see that you viewed it.'));
  assert.ok(p.includes('24 December 2026: who viewed your story)'), 'v6.4.0 moved this note behind its own 25 December date, still dated'); // v6.4.0: the page date moved to 25 December (streak reminder)
  assert.ok(!p.includes('<span data-c="legalUpdated">4 December 2026</span>. KinnFit is in beta'), 'the config date no longer overwrites this page’s date');
  assert.match(read('config.js'), /legalUpdated: "18 December 2026/);
});

// 5. Stories carry an expiry time for the Firestore TTL policy.
test('5 (P3): a story carries exp = posted + 24 h; a post does not', async () => {
  const P = await import('../../src/ui4/p2.js');
  const now = Date.UTC(2026, 11, 24, 10), ev = { kind: 'win', text: 'ran' };
  const st = P.asStory(ev, true, now);
  assert.equal(st.kind, 'story'); assert.ok(st.exp instanceof Date); assert.equal(st.exp.getTime(), now + 864e5);
  assert.equal(P.asStory(ev, false, now), ev);
  const setup = read('SETUP.txt');
  assert.match(setup, /Time-to-live \(TTL\)[\s\S]{0,400}Collection group: events[\s\S]{0,200}Timestamp field: exp/);
});

// 6. Blocking takes the person out of communities you own.
test('6 (C2): blocking removes the person from communities you own', () => {
  const p8 = read('ui4/p8.js');
  const ctx = {}; vm.runInNewContext(lift(p8, 'export const ownedIds = ', '\n').replace('export const', 'this.ownedIds ='), ctx);
  assert.deepEqual(ctx.ownedIds(['me_1', 'ann_2', 'me_3', 'meg_1', null], 'me'), ['me_1', 'me_3']);
  const drop = lift(p8, 'export async function dropBlocked(uid) {', '\n}\n');
  assert.match(drop, /KC\.staleMember\(m, c\)/); assert.match(drop, /fb\(\)\.batch\(KC\.leaveOps\(id, uid, fb\(\)\)\)/); assert.match(drop, /c\.by !== me\(\)/);
  assert.match(lift(read('ui4/p4.js'), 'export async function doBlock(uid, o) {', '\nfunction openReportLater'), /A\(\)\.kcDropBlocked\(uid\)/);
  assert.ok(read('app.js').includes('kcDropBlocked:u=>P8.dropBlocked(u)'));
});

// 7. Suspending closes the person's upcoming events and communities.
test('7 (TS3): suspending closes upcoming events and communities; lifting it opens the communities again', async () => {
  const s = read('ui4/p7x.js');
  assert.match(lift(s, 'export async function markSuspended(', '\n}'), /await closeTheirs\(uid, false\)/);
  assert.match(lift(s, 'export async function unsuspend(uid)', '\n'), /await closeTheirs\(uid, true\)/);
  assert.match(lift(s, 'if (s.ban) {', '\n'), /closeTheirs\(author, false\)/, 'the third-strike ban too');
  const code = lift(s, 'export async function closeTheirs(uid, open) {', '\n}\n').replace('export async function', 'async function') + '\n}\nthis.go = closeTheirs;';
  const now = Date.now(), writes = [];
  const rows = { huddles: [{ id: 'h1', v: 2, status: 'on', when: now + 864e5 }, { id: 'h2', v: 2, status: 'on', when: now - 864e5 }, { id: 'h3', v: 2, status: 'off', when: now + 864e5 }],
    clubs: [{ id: 'z_1', status: 'on' }, { id: 'z_2', status: 'off' }] };
  const ctx = { fb: () => ({ list: async (c, o) => { assert.equal(JSON.stringify(o.where), '[["by","==","z"]]'); return rows[c]; }, update: async (p, d) => { writes.push([p, d]); }, now: () => 'NOW' }) };
  vm.runInNewContext(code, ctx);
  assert.equal(await ctx.go('z', false), 2);
  const J = x => JSON.stringify(x);
  assert.equal(J(writes), J([['huddles/h1', { status: 'off', cx: 'other', cxat: 'NOW' }], ['clubs/z_1', { status: 'off' }]]));
  writes.length = 0; assert.equal(await ctx.go('z', true), 1); assert.equal(J(writes), J([['clubs/z_2', { status: 'on' }]]));
  const KC = await import('../../src/ui4/kclub.js');
  assert.equal(KC.joinState({ by: 'a', mode: 'open', n: 3, status: 'off' }, 'bob', {}), 'closed');
  assert.equal(KC.joinState({ by: 'a', mode: 'open', n: 3, status: 'off' }, 'bob', { member: true }), 'member', 'members still get in');
  assert.ok(KC.ACTION.closed && KC.ACTION.closed.off);
});

// 8. A removed admin's old messages and posts no longer say Admin.
test('8 (W7): the Admin label follows the sender\'s role now, once it is known', async () => {
  const KC = await import('../../src/ui4/kclub.js'), c = { by: 'own' };
  assert.equal(KC.shownRole('admin', 'ann', c, undefined), 'admin', 'not checked yet: the saved role');
  assert.equal(KC.shownRole('admin', 'ann', c, ''), '', 'no longer a member');
  assert.equal(KC.shownRole('admin', 'ann', c, 'member'), '', 'made an ordinary member');
  assert.equal(KC.shownRole('mentor', 'ann', c, 'admin'), 'admin');
  assert.equal(KC.shownRole('owner', 'own', c, ''), 'owner');
  assert.ok(read('ui4/p8.js').includes("tag = KC.roleLabel(CO.tagRole(c, m.from, m.role))"));
  assert.ok(read('ui4/p8c.js').includes('${roleTag(tagRole(c, p.from, p.role))}'));
  assert.match(lift(read('ui4/p8c.js'), 'export function tagRole(', '\n}'), /PX5\.redraw\(\)/, 'redraws the app, never a bare draw() that closes an open sheet (robots: water after food)');
});

// 9. Only the creator removes an admin; nobody removes the creator.
test('9 (C3): only a group\'s creator can remove an admin, and nobody can remove the creator', async () => {
  const C = await import('../../src/ui4/crew.js');
  const g = { createdBy: 'cre', members: ['cre', 'adm', 'bob'], admins: ['cre', 'adm'] };
  assert.equal(C.canRemove(g, 'adm', 'cre'), false, 'an admin can\'t remove the creator');
  assert.equal(C.canRemove(g, 'adm', 'bob'), true);
  assert.equal(C.canRemove(g, 'cre', 'adm'), true, 'the creator removes an admin');
  assert.equal(C.canRemove({ ...g, admins: ['cre', 'adm', 'ad2'], members: ['cre', 'adm', 'ad2'] }, 'adm', 'ad2'), false, 'an admin can\'t remove another admin');
  assert.equal(C.canRemove({ createdBy: 'cre', members: ['adm', 'ad2'], admins: ['adm', 'ad2'] }, 'adm', 'ad2'), true, 'once the creator has left, admins can');
  assert.equal(C.canRemove(g, 'bob', 'adm'), false, 'not an admin');
  assert.match(lift(read('ui4/p4m.js'), 'REG.sheets.gmember = ', '\n'), /C\.canRemove\(c, U\(\)\.uid, s\.uid\) \?/);
});

// 11. Public accounts can switch off comments and cheers from people who aren't friends.
test('11 (TS8): the "comment and cheer" switch is on by default, saved on the card, and hides the actions for strangers', async () => {
  const app = read('app.js'), set = read('ui4/settings.js');
  assert.ok(set.includes("switchRow('swstr','Let people who aren’t friends comment and cheer',c.strangers!==false"));
  assert.ok(read('ui4/p1.js').includes('strangers:S.strOff!==true'));
  assert.ok(app.includes('if(S.strOff===true) body.strOff=true;'), 'the rules read it from the public card');
  assert.ok(app.includes("'shareWeight','strOff','templates'") && app.includes('S.strOff=u.strOff===true;'));
  const F = await import('../../src/ui4/feed.js');
  const ev = { uid: 'pub', id: 'e1', nc: 2, reactions: {} }, o = { myUid: 'me', online: true };
  assert.match(F.cheerBarHTML(ev, o), /data-k2="react"/);
  const was = F.LOCK.is; F.LOCK.is = uid => uid === 'pub';
  try {
    assert.doesNotMatch(F.cheerBarHTML(ev, o), /data-k2="react"/, 'no cheer button for a stranger');
    assert.match(F.cheerBarHTML(ev, o), /kf-cmtpill/, 'comments can still be read');
    assert.match(F.cheerBarHTML({ ...ev, reactions: { me: '🔥' } }, o), /data-k2="react"/, 'an earlier cheer can be taken back');
    assert.match(F.cheerBarHTML({ ...ev, uid: 'me' }, o), /data-k2="react"/);
  } finally { F.LOCK.is = was; }
  const P = await import('../../src/ui4/p2.js');
  assert.equal(F.LOCK.is, P.strangerLocked, 'p2.js plugs the check in');
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("case 'react': if(cheerOk(d.uid,d.id)) react(d.uid,d.id,d.e); return;") && p2.includes('if(!cheerOk(uid,id)) return; // v6.3.0 (TS8)'));
  assert.match(lift(p2, 'export async function postComment(form){', '\n  const bk='), /if\(strangerLocked\(uid\)\)\{k\.err='Only friends can comment on this post\.'/);
});

// 12. The leaderboard shows a "You" row when you are below the top 50.
test('12 (G7): a "You" row with the place 50+ when you joined but are not in the 50 loaded', async () => {
  const rows = [{ uid: 'a', total: 9, rank: 1 }];
  assert.deepEqual(CH.youRow(rows, { isIn: true, mine: 3, me: 'me', full: true }), { uid: 'me', name: 'You', total: 3, rank: '50+' });
  assert.equal(CH.youRow(rows, { isIn: true, mine: 3, me: 'me', full: false }), null, 'fewer than 50: everyone is already listed');
  assert.equal(CH.youRow([...rows, { uid: 'me', total: 3 }], { isIn: true, mine: 3, me: 'me', full: true }), null, 'already in the list');
  assert.equal(CH.youRow(rows, { isIn: false, mine: null, me: 'me', full: true }), null, 'not joined');
  assert.match(read('ui6/chal.js'), /full: \(x\.list \|\| \[\]\)\.length >= BOARD/);
});

// 13. The story viewer shows a photo that isn't tall whole, with a blurred copy behind.
test('13 (E8): a photo that isn\'t tall shows whole over a blurred copy of itself', async () => {
  const SV = await import('../../src/ui4/story.js');
  assert.equal(SV.wideShot(1080, 1920), false, 'a tall story photo still fills the screen');
  assert.equal(SV.wideShot(1200, 1600), true, '3:4');
  assert.equal(SV.wideShot(1000, 1000), true);
  assert.equal(SV.wideShot(0, 0), false);
  assert.match(read('ui4/story.js'), /<img class="k-sv-bg" src="\$\{pic\(c\.photo\)\}" alt="" aria-hidden="true"/);
  const css = read('mono.css');
  assert.ok(css.includes('.k-sv-body.is-wide .k-sv-photo{position:relative;object-fit:contain!important}'));
  assert.match(css, /\.k-sv-body\.is-wide \.k-sv-bg\{display:block;[^}]*filter:blur\(/);
  assert.ok(read('ui4/p2.js').includes('bindHold(L); fitStoryPhoto(L);'));
});

// 14. "Cancel event" moves from beside Edit to the bottom of the Edit screen, in red.
test('14 (E10): Cancel event is at the bottom of Edit, in red, and still asks first', () => {
  const p5 = read('ui4/p5.js'), h = read('ui4/p5h.js');
  assert.ok(!/small\('Cancel event', 'clcancel'/.test(p5), 'no longer beside Edit');
  const ed = lift(h, 'REG.views.cledit = t => {', '\nREG.views.cledit.after');
  assert.ok(ed.indexOf("btn('Cancel event', 'clcancel', { cls: 'k-btn--danger'") > ed.indexOf("btn('Save changes', 'clsave'"), 'below Save');
  assert.match(lift(h, 'REG.clicks.clcancelgo = async () => {', '\n};'), /confirmDialog\(/);
});

// 15. Error reporting: small fixed fields, nothing about the person, at most 5 a session.
test('15 (L3): errors are cleaned (no links, emails or ids) and at most 5 different ones are sent', async () => {
  const SF = await import('../../src/ui4/safety.js');
  const d = SF.cleanErr('Load failed for https://kinnfit.com/p?uid=x ana@example.test AbCdEfGhIjKlMnOpQrStUvWxYz12', 'https://kinnfit.com/ui4/p2.js?v=6.3.0', 41, '6.3.0');
  assert.deepEqual(d, { m: 'Load failed for <link> <email> <id>', v: '6.3.0', src: 'p2.js:41' });
  assert.equal(SF.cleanErr('ab '.repeat(200), '', 0, '6.3.0').m.length, 300);
  assert.equal(SF.cleanErr('', 'a.js', 1, '6.3.0'), null);
  const g = SF.errGate(5), ok = ['a', 'a', 'b', 'c', 'd', 'e', 'f'].map(g);
  assert.deepEqual(ok, [true, false, true, true, true, true, false]);
  const app = read('app.js');
  assert.ok(app.includes("window.addEventListener('error',e=>{ if(e&&e.message) reportErr(e.message,e.filename,e.lineno); });"));
  assert.match(app, /fb\.add\('errs',Object\.assign\(d,\{at:fb\.now\(\)\}\)\)/);
  assert.ok(app.includes("safe(fb.list('errs',{orderBy:['at','desc'],limit:20}))"), 'the owner dashboard lists the latest 20');
});

test('v6.3.0: version 6.3.0 or later everywhere', () => {
  // v6.4.0: checks "at least 6.3.0" so later releases keep this test; the exact version is in the newest release test (v640).
  const ver = s => s.split('.').map(Number), atLeast = (v, m) => { for (let i = 0; i < 3; i++) { if (v[i] !== m[i]) return v[i] > m[i]; } return true; };
  assert.ok(atLeast(ver(read('app.js').match(/const VERSION\s*=\s*'([\d.]+)'/)[1]), [6, 3, 0]));
  assert.ok(atLeast(ver(read('sw.js').match(/const VERSION = 'kinnfit-v([\d.]+)'/)[1]), [6, 3, 0]));
  assert.ok(!read('sw.js').includes('6.2.2') && !read('index.html').includes('?v=6.2.2'));
});
