// Unit tests for the v2 component library (src/ui4/kf.js, docs/ui-spec/02-components.md).
// Run with: node --test tests/unit/kf.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../src/ui4/kf.js';

const EVIL = '<img src=x onerror=alert(1)>"\'';
const clean = (html, label) => { assert.ok(!html.includes('<img src=x'), label + ' leaks raw markup'); assert.ok(!/onerror=alert\(1\)>"/.test(html), label); };

test('every text option is escaped', () => {
  const cases = {
    btn: K.kfBtn({ label: EVIL }), pill: K.kfPill({ label: EVIL }), iconbtn: K.kfIconBtn({ icon: 'close', label: EVIL }), chip: K.kfChip({ label: EVIL }),
    field: K.kfField({ label: EVIL, value: EVIL, unit: EVIL, error: EVIL, placeholder: EVIL }), search: K.kfSearch({ placeholder: EVIL, value: EVIL }),
    toggle: K.kfToggle({ label: EVIL }), seg: K.kfSeg({ options: [['a', EVIL]], selected: 'a', label: EVIL }), composer: K.kfComposer({ placeholder: EVIL }),
    nav: K.kfNav({ title: EVIL }), navchat: K.kfNav({ type: 'group-chat', title: EVIL, subtitle: EVIL }), section: K.kfSection({ type: 'title+link', title: EVIL, link: EVIL }),
    menu: K.kfMenu([{ label: EVIL }]), row: K.kfRow({ title: EVIL, subtitle: EVIL, value: EVIL, trailing: 'value' }), prow: K.kfPersonRow({ name: EVIL, detail: EVIL }),
    chatrow: K.kfChatRow({ name: EVIL, preview: EVIL, time: EVIL, unread: 2 }), logitem: K.kfLogItem({ title: EVIL, meta: EVIL, value: EVIL }),
    avatar: K.kfAvatar({ name: EVIL, photo: EVIL }), story: K.kfStoryBubble({ name: EVIL }), stat: K.kfStat({ label: EVIL, value: EVIL, unit: EVIL }),
    wd: K.kfWeekDay({ weekday: EVIL, date: EVIL }), sd: K.kfStreakDay({ day: EVIL }), cd: K.kfCalDate({ date: EVIL, note: EVIL }), tag: K.kfTag({ label: EVIL }),
    win: K.kfWinCard({ name: EVIL, value: EVIL, unit: EVIL, caption: EVIL, tag: EVIL, media: 'photo', photo: EVIL }), nudge: K.kfNudgeChip({ name: EVIL, text: EVIL }),
    msg: K.kfMsg({ type: 'in', sender: EVIL, text: EVIL, time: EVIL }), sys: K.kfSysNote({ text: EVIL }), tip: K.kfTip(EVIL), banner: K.kfBanner(EVIL),
    sheet: K.kfSheet(EVIL, ''), confirm: K.kfConfirm({ title: EVIL, text: EVIL }), toast: K.kfToast(EVIL), empty: K.kfEmpty({ title: EVIL, text: EVIL }),
    header: K.kfTabHeader({ eyebrow: EVIL, title: EVIL, avatar: { name: EVIL } }),
  };
  for (const [k, h] of Object.entries(cases)) clean(h, k);
});

test('button: styles, sizes, disabled and loading keep the label for width', () => {
  assert.match(K.kfBtn({ label: 'Save' }), /class="kf-btn kf-btn--primary kf-btn--large is-full kf-press"/);
  assert.match(K.kfBtn({ label: 'x', style: 'nope', size: 'huge' }), /kf-btn--primary kf-btn--large/);
  const d = K.kfBtn({ label: 'Save', state: 'disabled' });
  assert.ok(d.includes('disabled aria-disabled="true"'));
  const l = K.kfBtn({ label: 'Save', state: 'loading' });
  assert.ok(l.includes('aria-busy="true"') && l.includes('kf-spin') && l.includes('>Save<') && l.includes('disabled'));
  assert.match(K.kfBtn({ label: 'Delete', style: 'danger', act: 'data-act="del"' }), /kf-btn--danger[^>]*data-act="del"/);
  assert.match(K.kfBtn({ label: 'Go', href: 'x.html' }), /^<a class="kf-btn/);
});

test('controls carry the right roles and states', () => {
  assert.match(K.kfIconBtn({ icon: 'bell', label: 'Inbox' }), /aria-label="Inbox"/);
  assert.match(K.kfChip({ label: 'Run', selected: true }), /aria-pressed="true"/);
  assert.match(K.kfToggle({ on: true, label: 'Show my birthday' }), /role="switch" aria-checked="true" aria-label="Show my birthday"/);
  const seg = K.kfSeg({ options: [['crew', 'Crew'], ['clubs', 'Clubs']], selected: 'clubs', act: v => `data-v="${v}"` });
  assert.match(seg, /role="tablist"/);
  assert.match(seg, /aria-selected="false" tabindex="-1" data-v="crew"/);
  assert.match(seg, /aria-selected="true" tabindex="0" data-v="clubs"/);
  assert.match(K.kfSteps({ steps: 4, done: 1 }), /role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="1" aria-label="Step 2 of 4"/);
  assert.equal((K.kfSteps({ steps: 3, done: 2 }).match(/is-done/g) || []).length, 2);
  assert.match(K.kfMenu([{ label: 'Report' }, { label: 'Block', tone: 'danger' }]), /role="menu".*role="menuitem".*is-danger/);
});

test('field: visible label, unit read out, error wired to the input', () => {
  const f = K.kfField({ id: 'w', label: 'Weight', unit: 'kg', size: 'large', error: 'Enter a number' });
  assert.match(f, /<label class="kf-field-label" for="w">Weight<span class="sr"> \(kg\)<\/span><\/label>/);
  assert.match(f, /aria-describedby="w-m" aria-invalid="true"/);
  assert.match(f, /id="w-m" role="alert">Enter a number/);
  assert.ok(f.includes('is-large'));
  assert.match(K.kfSearch({ placeholder: 'Search clubs' }), /type="search" enterkeyhint="search"[^>]*aria-label="Search clubs"/);
});

test('tab bar: Kin, Club, plus, Track, Profile (v5.5); active tab marked; badges capped at 9+', () => {
  const t = K.kfTabBar('track', { badges: { me: 14, club: 2 } });
  assert.deepEqual(K.TABS.map(x => x[0]), ['kin', 'club', 'plus', 'track', 'me']);
  assert.match(t, /kf-tab--track kf-press" aria-current="page"/);
  assert.equal((t.match(/aria-current/g) || []).length, 1);
  assert.ok(t.includes('>9+<') && t.includes('aria-label="Profile, more than 9 new"'));
  assert.ok(t.includes('aria-label="Club, 2 new"'));
  assert.match(t, /class="kf-tab-plus kf-press" aria-label="Create" data-act="quick"/);
  assert.ok(!t.includes('kf-tab--profile'), 'never a 6th tab');
});

test('badge: hidden at 0, 99+ cap', () => {
  assert.equal(K.kfBadge(0), '');
  assert.equal(K.kfBadge(-3), '');
  assert.match(K.kfBadge(150), />99\+</);
  assert.match(K.kfBadge(7), />7</);
});

test('avatar: initials on a stable tint, photo, deleted account, story ring', () => {
  assert.equal(K.initials('Rohan Mehta'), 'RM');
  assert.equal(K.initials('zed'), 'Z');
  assert.equal(K.initials(''), '?');
  assert.equal(K.tintFor('u1'), K.tintFor('u1'));
  const a = K.kfAvatar({ name: 'Rohan Mehta', uid: 'u1', size: 's' });
  assert.match(a, new RegExp(`kf-av kf-av--s kf-tint--${K.tintFor('u1')}"`));
  assert.ok(a.includes('aria-label="Rohan Mehta"') && a.includes('>RM<'));
  assert.match(K.kfAvatar({ name: 'A', photo: 'p.jpg' }), /<img src="p\.jpg" alt=""/);
  assert.match(K.kfAvatar({ deleted: true }), /kf-tint--gray.*>\?</);
  assert.ok(K.kfAvatar({ name: 'A', ring: true }).includes('has-ring'));
  const me = K.kfStoryBubble({ me: true, name: 'Alice Rao' });
  assert.ok(me.includes('>You<') && me.includes('kf-story-plus') && me.includes('aria-label="Your story"'));
  assert.ok(K.kfStoryBubble({ name: 'Rohan Mehta', ring: true }).includes(">Rohan<"), 'first names only');
});

test('week and streak days are never red; missed is grey and said in words', () => {
  const m = K.kfWeekDay({ weekday: 'M', date: 30, state: 'missed', label: 'Monday 30' });
  assert.ok(m.includes('is-missed') && m.includes('Monday 30, not logged'));
  assert.ok(!/danger|rose/.test(m));
  assert.ok(K.kfWeekDay({ weekday: 'T', date: 1, state: 'today' }).includes('is-today'));
  // v4.2.2 (A1): each day is read once, with its state said once.
  const t = K.kfWeekDay({ weekday: 'Sat', date: 5, state: 'today', logged: true, label: 'Sat 5' });
  const said = (t.match(/<span class="sr">([^<]*)</) || [])[1];
  assert.equal(said, 'Sat 5, today, logged');
  assert.ok(!/danger|rose/.test(K.kfStreakDay({ day: 'M' })));
  assert.ok(K.kfStreakDay({ day: 'M', active: true }).includes('is-on'));
  assert.match(K.kfCalDate({ state: 'empty' }), /aria-hidden="true"/);
});

test('reactions use the fixed set as line icons (v5.0 Monochrome), never emoji; my reaction is pressed', async () => {
  const A = await import('../../src/ui4/art.js');
  const r = K.kfReaction({ icon: 'muscle', count: 3, mine: true });
  assert.ok(r.includes(A.i3d('muscle', 16)) && r.includes('aria-pressed="true"') && r.includes('aria-label="Strong, 3"'));
  assert.ok(K.kfReaction({ icon: 'poop' }).includes(A.i3d('fire', 16)), 'unknown icons fall back to fire');
  assert.ok(!/<img/.test(r), 'no image files');
});

test('message: outgoing status, failed retry, incoming sender', () => {
  assert.match(K.kfMsg({ type: 'out', text: 'hi', status: 'Seen' }), /is-out.*kf-msg-status">Seen/);
  const f = K.kfMsg({ type: 'out', text: 'hi', status: 'failed', retryAct: 'data-act="retry"' });
  assert.ok(f.includes('Failed to send · Tap to retry') && f.includes('data-act="retry"') && f.includes('role="alert"'));
  assert.ok(K.kfMsg({ type: 'in', text: 'yo', sender: 'Sid · host' }).includes('kf-msg-who">Sid · host'));
});

test('rows: buttons when they do something, static otherwise; danger tone; one trailing thing', () => {
  assert.match(K.kfRow({ title: 'Privacy', act: 'data-act="p"' }), /^<button type="button" class="kf-row kf-press" data-act="p">/);
  assert.match(K.kfRow({ title: 'Version' }), /^<div class="kf-row">/);
  assert.ok(K.kfRow({ title: 'Log out', tone: 'danger', act: 'data-act="o"' }).includes('is-danger'));
  const t = K.kfRow({ title: 'Show birthday', trailing: 'html', trailingHTML: K.kfToggle({ on: true, label: 'Show birthday' }), act: 'data-act="x"' });
  assert.match(t, /^<div class="kf-row">/, 'a row holding a toggle is not itself a button');
  assert.ok(K.kfRow({ title: 'Food', leading: { art: 'curry', tone: 'peach' } }).includes('kf-tile--peach'));
});

test('sheets and confirm: dialog with a labelled heading, grabber first, danger + keep', () => {
  const s = K.kfSheet('Plus', '<p>x</p>', { id: 'sh' });
  assert.match(s, /role="dialog" aria-modal="true" aria-labelledby="sh"><div class="kf-grabber"/);
  const c = K.kfConfirm({ title: 'Remove Rohan from your friends?', text: 'They won’t see your logs.', confirm: 'Remove', confirmAct: 'data-act="rm"', keepAct: 'data-act="keep"' });
  assert.ok(c.indexOf('kf-btn--danger') < c.indexOf('kf-btn--gray'));
  assert.ok(c.includes('data-act="rm"') && c.includes('>Keep<'));
});

test('empty and error states: a line icon in a round well (v5.0), Try again', async () => {
  const A = await import('../../src/ui4/art.js');
  assert.ok(K.kfEmpty({ title: 'No chats yet' }).includes(A.kinni('curious', { size: 120 })));
  const e = K.kfErrorState({ retryAct: 'data-act="retry"', code: 'E12' });
  assert.ok(e.includes(A.kinni('rest', { size: 120 })) && e.includes('Your data is safe') && e.includes('>Try again<') && e.includes('Code E12'));
});

// ---- Shell (Reskin C1) and offline banner (Phase D1): ui4/shell.js ----
import * as SH from '../../src/ui4/shell.js';
test('shell: tabs map to the existing routes and the right tab is active', () => {
  assert.equal(SH.activeTabId({ tab: 'home' }), 'kin');
  assert.equal(SH.activeTabId({ tab: 'people', clubSeg: 'crew' }), 'club');
  assert.equal(SH.activeTabId({ tab: 'track' }), 'track');
  assert.equal(SH.activeTabId({ tab: 'chats' }), '', 'v5.5: Chats is the header icon');
  assert.equal(SH.activeTabId({ tab: 'alerts' }), '');
  assert.equal(SH.activeTabId({ tab: 'me' }), 'me', 'v5.5: Profile is a tab');
  const bar = SH.tabBarHTML({ tab: 'track' }, { club: 2, chats: 12 });
  for (const r of ['data-tab="home"', 'data-tab="people"', 'data-tab="track"', 'data-tab="me"', 'data-act="quick"']) assert.ok(bar.includes(r), r);
  assert.ok(!bar.includes('data-tab="chats"'), 'v5.5: no Chats tab');
  assert.ok(!bar.startsWith('<nav'), 'inner markup only: the nav lives in index.html');
  assert.ok(/kf-tab--track"? aria-current="page"|kf-tab--track kf-press" aria-current="page"/.test(bar), 'Track is current');
  const head = SH.headerIconsHTML({ tab: 'track' }, 0, {}, 12);
  assert.ok(head.includes('>12<') && head.includes('Chats, more than 9 new') && head.includes('kf-tabhead-chats') && !head.includes('data-tab="me"'), 'v5.5: Chats icon top left with its badge; no photo in the header');
});
// v6 nav (CORE-03): one sheet of 44 px circles in Share · Log · Together (was four groups of tiles incl. Track and Win).
test('shell: Create sheet (v6 CORE-03) keeps every log route, in Share · Log · Together circles', () => {
  const s = SH.logSheetHTML({ online: true });
  for (const q of ['food', 'gym', 'weight', 'water', 'sleep', 'run', 'activity']) assert.ok(s.includes(`data-q="${q}"`), q);
  assert.ok(s.includes('data-act="opentimer"') && s.includes('data-act="kc" data-kc="chcreate"') && s.includes('data-act="kc" data-kc="planpick"'));
  assert.equal((SH.logSheetHTML({ online: false }).match(/, Needs internet</g) || []).length, 2, 'sharing needs internet');
  assert.ok(SH.logSheetHTML({ run: true }).includes('Back to your run'));
  for (const g of ['Log', 'Together']) assert.ok(new RegExp(`class="kx-cgroup" id="kfcg-[a-z]+">${g}<`).test(s), g); // v5.9.0: plain icons; Post and Story are two wide buttons on top
  assert.ok(s.includes('role="group" aria-label="Share"'));
  assert.ok(!s.includes('kf-ctile') && !s.includes('>Track<') && (s.match(/class="kx-act /g) || []).length === 12 && (s.match(/class="kx-wide /g) || []).length === 2, '14 choices, no tiles');
  for (const a of ['data-k2="storycam"', 'data-k2="compose"', 'data-act="kc" data-kc="clhost"', 'data-act="kc" data-kc="kcnew"']) assert.ok(s.includes(a), a); // v5.0.1: these are Club (kc) actions; as k3 they did nothing
  assert.equal((SH.logSheetHTML({ online: false }).match(/ disabled /g) || []).length, 2, 'Story and Post need internet');
  assert.ok(SH.logSheetHTML({ workout: true }).includes('Resume<'), 'a running workout shows Resume');
});
test('shell: Club segments route through clubs / pods (v5.4: Crew moved to Chats)', () => {
  const c = SH.clubSegHTML('pods', true);
  assert.ok(!c.includes('data-tab="friends"') && c.includes('data-tab="clubs"') && /aria-selected="true"[^>]*data-tab="pods"/.test(c));
});
test('offline banner (spec 46): queued count, singular, and no count', () => {
  assert.match(SH.offlineBannerHTML(2), /You’re offline[\s\S]*2 logs will sync when you’re back/);
  assert.match(SH.offlineBannerHTML(1), /1 log will sync/);
  const none = SH.offlineBannerHTML(0);
  assert.ok(!/\d log/.test(none) && none.includes('saved on this phone') && none.includes('role="status"'));
});

test('onboarding plan steps use the v2 option cards and the targets hero (Phase D5, spec 04-07)', async () => {
  const SU = await import('../../src/ui4/setup.js');
  const steps = SU.stepsFor(true);
  // 04 Goal: the same three goals, each an option card with a 3D tile and a check when picked.
  const goal = SU.setupHTML({ step: 'goal', goal: 'gain', err: {} }, steps, {});
  assert.equal((goal.match(/class="k-opt-card kf-optcard/g) || []).length, 3);
  assert.equal((goal.match(/class="i3d"/g) || []).length, 3);
  assert.match(goal, /What’s your main goal\?/);
  assert.match(goal, /data-v="gain"[^>]*>[\s\S]*?kf-optcard-check/);
  assert.ok(goal.includes('data-v="lose"') && goal.includes('data-v="keep"'));
  // 05/06 Body and activity: activity choices keep their radio inputs and gain 3D tiles; the privacy line is there.
  const body = SU.setupHTML({ step: 'body', err: {}, act: '1' }, steps, {});
  assert.equal((body.match(/type="radio" name="act"/g) || []).length, 4);
  assert.match(body, /name="act" value="1"[^>]*checked/);
  assert.ok(body.includes('Only you see your body stats'));
  const A = await import('../../src/ui4/art.js');
  assert.ok(body.includes(A.i3d('chair', 40)), 'resting choice has its icon');
  assert.ok(body.includes(A.i3d('bolt', 40)), 'very active choice has its icon');
  // 07 Targets: peach hero with DAILY CALORIES and the range, protein as a stat tile, Adjust goes back.
  const tg = SU.setupHTML({ step: 'targets', err: {} }, steps, { T: { kLo: 1710, kHi: 1910, p: 96 } });
  assert.match(tg, /kf-hero kf-tint--peach/);
  assert.match(tg, /DAILY CALORIES[\s\S]*1,710–1,910/);
  assert.match(tg, /kf-stat[\s\S]*96/);
  assert.match(tg, /Your daily plan is ready/);
  assert.match(tg, /data-k4="setback"[^>]*>Adjust targets/);
});
