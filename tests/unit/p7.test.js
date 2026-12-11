// Unit tests for the P7 logic (ui4/safety.js): reasons, report status timeline, owner queue, stored path, outcome patch, helplines, Grievance contact, checkup.
// Run with: node --test tests/unit/p7.test.js (also part of npm run test:rules)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../src/ui4/safety.js';
import * as C from '../../src/ui4/challenges.js';

const H = 3600e3, DAY = 864e5, NOW = Date.parse('2026-12-03T10:00:00Z');
const rep = (id, reason, ageH, o = {}) => ({ id, reason, at: NOW - ageH * H, status: 'open', ...o });

// ---------------- reasons (LC-11) ----------------
test('reasons: child sexual abuse or exploitation is first; the three new reasons and hate are in; every label fits the 40 character rule', () => {
  assert.equal(S.REASONS[0].label, 'Child sexual abuse or exploitation');
  for (const l of ['Intimate images shared without consent', 'Hate or discrimination', 'Self-harm or eating-disorder risk', 'Threats or violence', 'This person is under 18', 'Something else']) assert.ok(S.REASON_LABELS.includes(l), l);
  for (const l of S.REASON_LABELS) assert.ok(l.length <= 40, l + ' is ' + l.length);
  assert.equal(new Set(S.REASON_LABELS).size, S.REASON_LABELS.length);
});
test('reasons: every label older apps sent is still known, so old reports sort and read correctly', () => {
  const old = ['Child sexual abuse or exploitation', 'This person is under 18', 'Threats or violence', 'Harassment or bullying', 'Sexual content or nudity', 'Scam, money or selling', 'Pretending to be someone else', 'Body shaming', 'Unsafe health advice', 'Spam', 'Something else'];
  for (const l of old) assert.ok(S.REASON_LABELS.includes(l), l);
});
test('reasons: child safety (and a report that someone is under 18) is priority 0; intimate images, threats and self-harm are urgent (1); the rest and unknown labels are 2', () => {
  assert.equal(S.reasonPrio('Child sexual abuse or exploitation'), 0);
  assert.equal(S.isChildSafety('Child sexual abuse or exploitation'), true);
  // pre-release review: an under-18 report is never ordinary: priority 1 or better, and it shows the child-safety panel (112 and CHILDLINE 1098)
  assert.ok(S.reasonPrio('This person is under 18') <= 1); assert.equal(S.isUrgent('This person is under 18'), true); assert.equal(S.isChildSafety('This person is under 18'), true);
  for (const l of ['Intimate images shared without consent', 'Threats or violence', 'Self-harm or eating-disorder risk']) { assert.equal(S.reasonPrio(l), 1, l); assert.equal(S.isUrgent(l), true); }
  for (const l of ['Spam', 'Hate or discrimination', 'Body shaming', 'something typed by an old app', '', undefined]) { assert.equal(S.reasonPrio(l), 2, String(l)); assert.equal(S.isUrgent(l), false); }
  assert.match(S.URGENT_TEXT, /112/); assert.match(S.URGENT_TEXT, /1930/); assert.match(S.URGENT_TEXT, /cybercrime\.gov\.in/);
});

// ---------------- helplines and the Grievance Officer ----------------
test('helplines: India numbers with a working tel link; cyber has its website; no duplicates', () => {
  const nums = S.HELPLINES.map(h => h.number);
  for (const n of ['112', '1930', '1098', '181', '14416']) assert.ok(nums.includes(n), n);
  assert.equal(new Set(nums).size, nums.length);
  assert.equal(S.telHref('1930'), 'tel:1930');
  assert.equal(S.telHref('+91 98765-43210'), 'tel:+919876543210');
  assert.equal(S.HELPLINES.find(h => h.id === 'cyber').url, 'https://cybercrime.gov.in');
  for (const h of S.HELPLINES) assert.ok(h.name && h.note, h.id);
});
test('grievance contact: while the owner has not set GRIEVANCE_EMAIL the app contact address is shown, never bracketed placeholder text', () => {
  assert.equal(S.isRealEmail(S.GRIEVANCE_EMAIL), false, 'the constant is still unset: an open owner decision, set it before go-live');
  const g = S.grievanceContact('hello@example.com');
  assert.equal(g.placeholder, false); assert.equal(g.email, 'hello@example.com'); assert.equal(g.label, 'hello@example.com'); assert.equal(g.fallback, 'hello@example.com'); assert.equal(g.own, false);
  for (const x of [S.GRIEVANCE_EMAIL, g.label, g.email]) assert.doesNotMatch(String(x), /\[|\]|owner to set/);
  assert.equal(S.grievanceContact('').email, ''); assert.equal(S.grievanceContact('not an email').email, ''); assert.equal(S.grievanceContact('').fallback, '');
  assert.equal(S.isRealEmail('grievance@kinnfit.com'), true);
  assert.equal(S.isRealEmail('[x@y.zz]'), false); assert.equal(S.isRealEmail('a b@c.de'), false);
  assert.equal(S.GRIEVANCE_ACK, '24 hours'); assert.equal(S.GRIEVANCE_RESOLVE, '7 days');
});

// ---------------- status, reference, timeline ----------------
test('status: the four statuses have plain labels; unknown or missing counts as received', () => {
  assert.deepEqual(S.STATUSES, ['open', 'reviewing', 'actioned', 'dismissed']);
  assert.equal(S.statusLabel('open'), 'Received'); assert.equal(S.statusLabel('reviewing'), 'In review');
  assert.equal(S.statusLabel('actioned'), 'Action taken'); assert.equal(S.statusLabel('dismissed'), 'No violation found');
  assert.equal(S.statusOf({}), 'open'); assert.equal(S.statusOf({ status: 'weird' }), 'open'); assert.equal(S.statusOf(null), 'open');
  assert.equal(S.isClosed({ status: 'actioned' }), true); assert.equal(S.isClosed({ status: 'reviewing' }), false); assert.equal(S.isClosed({}), false);
});
test('reference: short, upper case, from the report id', () => {
  assert.equal(S.refOf('k7f2Qx9ZtA'), 'K7F2Q'); assert.equal(S.refOf('ab'), 'AB'); assert.equal(S.refOf(''), ''); assert.equal(S.refOf(null), '');
  assert.equal(S.refOf('a-b_c d'), 'ABCD');
});
test('timeline: received first, then each change in order with its time; a status with no history still shows once', () => {
  const t = S.timeline({ at: 1000, status: 'dismissed', hist: [{ s: 'reviewing', t: 2000 }, { s: 'dismissed', t: 3000 }] });
  assert.deepEqual(t.map(x => [x.s, x.label, x.at]), [['open', 'Received', 1000], ['reviewing', 'In review', 2000], ['dismissed', 'No violation found', 3000]]);
  const noHist = S.timeline({ at: 1000, status: 'actioned', upd: 5000 });
  assert.deepEqual(noHist.map(x => [x.s, x.at]), [['open', 1000], ['actioned', 5000]]);
  assert.equal(S.timeline({ at: 1000 }).length, 1);
  assert.equal(S.timeline({ at: { toMillis: () => 777 } })[0].at, 777);
  assert.equal(S.timeline({ at: 1, hist: [{ s: 'nonsense', t: 2 }, null] }).length, 1);
});
test('outcome text: plain words for the reporter; nothing for a plain open report', () => {
  assert.match(S.outcomeText('action', 'actioned'), /took action/);
  assert.match(S.outcomeText('none', 'dismissed'), /did not find/);
  assert.match(S.outcomeText('info', 'reviewing'), /more information/);
  assert.match(S.outcomeText(undefined, 'reviewing'), /looking at/);
  assert.equal(S.outcomeText(undefined, 'open'), '');
});

// ---------------- the owner's change ----------------
test('resolution: each choice maps to a status and outcome, appends to the history, and only outcomes make a notice', () => {
  const r = { id: 'k7f2Qx9ZtA', hist: [] };
  const a = S.resolution('action', r, 5000); assert.equal(a.status, 'actioned'); assert.equal(a.outcome, 'action'); assert.deepEqual(a.hist, [{ s: 'actioned', t: 5000 }]); assert.match(a.notice, /K7F2Q/); assert.match(a.notice, /took action/);
  const n = S.resolution('none', r, 5000); assert.equal(n.status, 'dismissed'); assert.equal(n.outcome, 'none'); assert.match(n.notice, /did not find/);
  const i = S.resolution('info', r, 5000); assert.equal(i.status, 'reviewing'); assert.equal(i.outcome, 'info'); assert.match(i.notice, /more information/);
  const v = S.resolution('reviewing', r, 5000); assert.equal(v.status, 'reviewing'); assert.equal(v.outcome, null); assert.equal(v.notice, '');
  const o = S.resolution('reopen', r, 5000); assert.equal(o.status, 'open'); assert.equal(o.outcome, null);
  assert.equal(S.resolution('banish', r, 5000), null);
  for (const k of ['action', 'none', 'info']) assert.ok(S.resolution(k, { id: 'abcdefghij' }, 1).notice.length <= 140, 'the rules cap a notice at 140');
  for (const x of [a, n, i, v, o]) { assert.ok(S.STATUSES.includes(x.status)); assert.ok(x.outcome === null || S.OUTCOMES.includes(x.outcome)); }
});
test('resolution: the history keeps the earlier entries (as plain numbers) and never grows past the rules cap of 12', () => {
  const hist = Array.from({ length: 12 }, (_, k) => ({ s: 'reviewing', t: k + 1 }));
  const x = S.resolution('action', { id: 'abc', hist }, 99);
  assert.equal(x.hist.length, S.HIST_MAX); assert.equal(x.hist[x.hist.length - 1].s, 'actioned'); assert.equal(x.hist[0].t, 2);
  const withStamp = S.resolution('none', { id: 'abc', hist: [{ s: 'reviewing', t: { toMillis: () => 42 } }, { s: 'bad', t: 1 }] }, 100);
  assert.deepEqual(withStamp.hist, [{ s: 'reviewing', t: 42 }, { s: 'dismissed', t: 100 }]);
});
test('notice ids end with the owner uid and carry the report id; the ref matches the rule pattern', () => {
  const id = S.noticeId('k7f2Qx9ZtA', 'actioned', 'ownerUid1'); assert.ok(id.endsWith('_ownerUid1')); assert.match(id, /^ru_k7f2Qx9ZtA_actioned_ownerUid1$/);
  assert.match(S.noticeRef('k7f2Qx9ZtA'), /^rep:[A-Za-z0-9_-]{1,40}$/);
  assert.equal(S.noticeRef('a/b c'), 'rep:abc');
  assert.ok(S.noticeId('x'.repeat(90), 'info', 'o').length < 80);
});

// ---------------- owner queue ----------------
test('queue: child-safety reports first, then other urgent ones, then the rest, oldest first inside each; closed reports last', () => {
  const rows = [rep('a', 'Spam', 50), rep('b', 'Child sexual abuse or exploitation', 2), rep('c', 'Threats or violence', 30), rep('d', 'Spam', 70), rep('e', 'Child sexual abuse or exploitation', 40, { status: 'actioned' }),
    rep('f', 'Child sexual abuse or exploitation', 20), rep('g', 'Hate or discrimination', 10, { status: 'dismissed' })];
  assert.deepEqual(S.sortQueue(rows, NOW).map(r => r.id), ['f', 'b', 'c', 'd', 'a', 'e', 'g']);
  assert.deepEqual(rows.map(r => r.id), ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'the input is not changed');
});
test('queue: filters Open, Urgent, Overdue (open and over 24 hours), Closed; search by reference', () => {
  const rows = [rep('aaaaa1', 'Spam', 30), rep('bbbbb2', 'Spam', 5), rep('ccccc3', 'Threats or violence', 1), rep('ddddd4', 'Spam', 60, { status: 'reviewing' }), rep('eeeee5', 'Spam', 90, { status: 'actioned' }), rep('fffff6', 'Child sexual abuse or exploitation', 99, { status: 'dismissed' })];
  const ids = (f, q) => S.filterQueue(rows, f, NOW, q).map(r => r.id);
  assert.deepEqual(ids('open'), ['ccccc3', 'ddddd4', 'aaaaa1', 'bbbbb2']);
  assert.deepEqual(ids('urgent'), ['ccccc3']);
  assert.deepEqual(ids('overdue'), ['aaaaa1'], 'a report in review is not overdue');
  assert.deepEqual(ids('closed'), ['fffff6', 'eeeee5']);
  assert.equal(ids('all').length, 6);
  assert.deepEqual(ids('all', 'bbbbb'), ['bbbbb2']); assert.deepEqual(ids('all', ' ccc '), ['ccccc3']); assert.deepEqual(ids('all', 'zzz'), []);
});
test('queue: counts for the dashboard header', () => {
  const rows = [rep('a1', 'Child sexual abuse or exploitation', 30), rep('b1', 'Spam', 25), rep('c1', 'Intimate images shared without consent', 2), rep('d1', 'Spam', 3, { status: 'actioned' }), rep('e1', 'Spam', 90, { status: 'reviewing' })];
  assert.deepEqual(S.queueCounts(rows, NOW), { open: 4, urgent: 2, overdue: 2, closed: 1, child: 1 });
  assert.deepEqual(S.queueCounts([], NOW), { open: 0, urgent: 0, overdue: 0, closed: 0, child: 0 });
});
test('queue: a report without a time is treated as new, not as overdue', () => {
  assert.equal(S.isOverdue({ id: 'x', status: 'open' }, NOW), false);
  assert.equal(S.isOverdue({ id: 'x', status: 'open', at: NOW - DAY - 1 }, NOW), true);
  assert.equal(S.isOverdue({ id: 'x', status: 'open', at: NOW - DAY + 1000 }, NOW), false);
  assert.equal(S.sortQueue([{ id: 'n', reason: 'Spam' }, rep('o', 'Spam', 5)], NOW).length, 2);
});

// ---------------- where the reported thing is stored ----------------
test('reportPath: known shapes map to one document; anything else is refused', () => {
  const p = (chat, msg) => S.reportPath({ chat, msg });
  assert.equal(p('post', 'public/u1/events/e1'), 'public/u1/events/e1');
  assert.equal(p('comment', 'public/u1/events/e1/comments/c1'), 'public/u1/events/e1/comments/c1');
  assert.equal(p('huddle', 'h1'), 'huddles/h1'); assert.equal(p('club', 'h1'), 'huddles/h1');
  assert.equal(p('hud:h1', 'm1'), 'huddles/h1/messages/m1');
  assert.equal(p('group', 'g1'), 'chats/g1'); assert.equal(p('challenge', 'c1'), 'challenges/c1'); assert.equal(p('profile', 'u1'), 'public/u1');
  assert.equal(p('chat123', 'm9'), 'chats/chat123/messages/m9');
  assert.equal(p('post', 'users/u1'), null); assert.equal(p('post', 'public/u1/events/e1/../../x'), null);
  assert.equal(p('comment', 'public/u1/events/e1'), null); assert.equal(p('club', '../users/u1'), null); assert.equal(p('hud:../x', 'm'), null);
  // v2 E5/E6: persistent clubs, club chat messages and Discover city posts reach the owner's queue.
  assert.equal(p('kclub', 'alice_1'), 'clubs/alice_1'); assert.equal(p('kclub:alice_1', 'm1'), 'clubs/alice_1/messages/m1');
  assert.equal(p('city', 'city/bengaluru/posts/alice_win-p1'), 'city/bengaluru/posts/alice_win-p1');
  assert.equal(p('kclub', '../x'), null); assert.equal(p('kclub:../x', 'm1'), null); assert.equal(p('city', 'users/alice'), null); assert.equal(p('city', 'city/x/posts/a/../../b'), null);
  assert.ok(S.removable('clubs/alice_1/messages/m1') && S.removable('city/bengaluru/posts/alice_win-p1'));
  assert.equal(p('', ''), null); assert.equal(p('nearby', 'x'), null); assert.equal(p('chat/../x', 'm'), null); assert.equal(S.reportPath(null), null);
});
test('removable: posts, comments, messages and Clubs yes; a profile, group or challenge no (those are for suspension)', () => {
  for (const x of ['public/u1/events/e1', 'public/u1/events/e1/comments/c1', 'chats/c1/messages/m1', 'huddles/h1', 'huddles/h1/messages/m1']) assert.equal(S.removable(x), true, x);
  for (const x of ['public/u1', 'chats/g1', 'challenges/c1', null, '']) assert.equal(S.removable(x), false, String(x));
});
test('uidOk: only a plain id can become a suspended/{uid} document', () => {
  assert.equal(S.uidOk('abCDef123456XYZ'), true);
  for (const x of ['', 'short', 'a/b/c/d/e/f', 'has space 123456', 'x'.repeat(129), null, 12345678, '../users/abcdef']) assert.equal(S.uidOk(x), false, String(x));
  assert.equal(S.SUSPEND_STEPS.length, 3); assert.match(S.SUSPEND_STEPS[1], /Disable account/);
});

// ---------------- sending a report: duplicates and the daily limit ----------------
test('sending: the same item is not reported twice; 20 a day at most; old entries expire', () => {
  const key = S.reportKey({ chat: 'post', msg: 'public/u1/events/e1', about: 'u1' });
  assert.equal(S.reportBlock([], key, NOW), '');
  assert.equal(S.reportBlock([{ k: key, t: NOW - 5 * DAY }], key, NOW), 'You already reported this.');
  assert.equal(S.reportBlock([{ k: 'other', t: NOW }], key, NOW), '');
  assert.equal(S.reportBlock([], '||', NOW), '', 'a report with no target (from an alert) is never a duplicate');
  assert.equal(S.reportBlock([{ k: '||', t: NOW }], '||', NOW), '');
  const many = Array.from({ length: 20 }, (_, i) => ({ k: 'k' + i, t: NOW - i * H }));
  assert.match(S.reportBlock(many, key, NOW), /20 reports today/);
  assert.equal(S.reportBlock(many.map(x => ({ k: x.k, t: NOW - 2 * DAY })), key, NOW), '');
  assert.equal(S.reportBlock(null, key, NOW), '');
  let l = []; for (let i = 0; i < 130; i++) l = S.noteSentReport(l, 'k' + i, NOW + i);
  assert.equal(l.length, 100); assert.equal(l[99].k, 'k129');
  assert.equal(S.noteSentReport([{ k: 'old', t: NOW - 40 * DAY }], 'new', NOW).length, 1);
});
test('queue rows: what a report is about, and how long it has waited', () => {
  const sf = (c) => S.surfaceOf({ chat: c });
  assert.deepEqual(['post', 'comment', 'profile', 'group', 'club', 'huddle', 'hud:h1', 'challenge', '', 'chat9'].map(sf), ['Post', 'Comment', 'Profile', 'Group', 'Club', 'Club', 'Club message', 'Challenge', 'Alert', 'Message']);
  assert.equal(S.ageText(NOW - 30000, NOW), '1 min'); assert.equal(S.ageText(NOW - 5 * 60000, NOW), '5 min'); assert.equal(S.ageText(NOW - 3 * H, NOW), '3 h');
  assert.equal(S.ageText(NOW - 50 * H, NOW), '2 d'); assert.equal(S.ageText(undefined, NOW), ''); assert.equal(S.ageText(NOW + 5000, NOW), '1 min');
});

// ---------------- challenge members (P6-04) ----------------
test('invite choices skip people the creator removed (nope), as well as members, invited and blocked people', () => {
  const ch = { members: ['me', 'a'], invited: ['b'], nope: ['c'] };
  assert.deepEqual(C.inviteChoices(ch, ['a', 'b', 'c', 'd', 'e'], ['e']), ['d']);
  assert.deepEqual(C.inviteChoices({ members: ['me'], invited: [] }, ['a', 'c'], []), ['a', 'c'], 'a challenge without a nope list still works');
});

// ---------------- privacy checkup ----------------
test('checkup: five steps, each built from settings that already exist (no new data)', () => {
  assert.deepEqual(S.CHECKUP_STEPS, ['find', 'dm', 'loc', 'partner', 'alerts']);
  for (const id of S.CHECKUP_STEPS) { const s = S.checkupStep(id, {}); assert.equal(s.id, id); assert.ok(s.title && s.why && s.items.length, id); for (const it of s.items) assert.ok(['switch', 'info', 'link'].includes(it.kind) && it.label, id); }
  assert.equal(S.checkupStep('nope', {}), null);
  const keys = S.CHECKUP_STEPS.flatMap(id => S.checkupStep(id, { linked: true, area: 'Indiranagar' }).items.filter(i => i.key).map(i => i.key));
  assert.deepEqual(keys.sort(), ['alerts', 'area', 'bday', 'blocked', 'couple', 'nudge', 'private']);
});
test('checkup: switches show the real current state, and the nudge switch is the opposite of noNudge', () => {
  const on = S.checkupStep('find', { private: true, bday: false }).items;
  assert.equal(on.find(i => i.key === 'private').on, true); assert.equal(on.find(i => i.key === 'bday').on, false);
  assert.equal(S.checkupStep('dm', { noNudge: true }).items.find(i => i.key === 'nudge').on, false);
  assert.equal(S.checkupStep('dm', {}).items.find(i => i.key === 'nudge').on, true);
  assert.match(S.checkupStep('dm', { blocked: 3 }).items.find(i => i.key === 'blocked').help, /3 blocked/);
  assert.ok(S.checkupStep('find', { away: true }).items.some(i => /break/.test(i.label)));
  assert.ok(!S.checkupStep('find', {}).items.some(i => /break/.test(i.label)));
});
test('checkup: location step explains when location is asked, shows the run trim, and only offers the area switch when an area is set', () => {
  const s = S.checkupStep('loc', { routeM: 500, area: '' });
  assert.match(s.why, /only when you start a run/); assert.match(s.items[0].help, /500 m/); assert.ok(!s.items.some(i => i.key === 'area'));
  assert.equal(S.checkupStep('loc', { area: 'Koramangala' }).items.find(i => i.key === 'area').on, true);
  assert.match(S.checkupStep('loc', {}).items[0].help, /300 m/);
});
test('checkup: partner and alerts steps follow the link and the push state', () => {
  assert.ok(!S.checkupStep('partner', {}).items.some(i => i.key));
  const lk = S.checkupStep('partner', { linked: true, shares: 'food, water' }); assert.match(lk.items[0].help, /food, water/); assert.ok(lk.items.some(i => i.key === 'couple'));
  assert.match(S.checkupStep('partner', { linked: true, paused: true }).items[0].label, /paused/);
  assert.match(S.checkupStep('alerts', { pushOn: true, quiet: true }).items[0].help, /On/); assert.match(S.checkupStep('alerts', { quiet: true }).items[1].help, /on/);
});
test('checkup: the finish summary has one line per area and reflects the choices', () => {
  const rows = S.checkupSummary({ private: true, noNudge: true, blocked: 2, linked: true, shares: 'food', pushOn: true, quiet: true, routeM: 200 });
  assert.equal(rows.length, 7); const m = Object.fromEntries(rows);
  assert.match(m['Account'], /Private/); assert.equal(m['Nudges'], 'Off'); assert.equal(m['Blocked people'], '2'); assert.match(m['Runs'], /200 m/); assert.match(m['Partner'], /food/); assert.match(m['Alerts'], /quiet/);
  assert.match(Object.fromEntries(S.checkupSummary({}))['Account'], /Public/);
  assert.equal(S.checkupKey('u1'), 'kinn-checkup-u1');
});
// ---------------- v4.6.0: communities and the 2026 complaint times ----------------
test('v4.6: community posts and chat messages can be flagged, read and removed; other paths cannot', () => {
  for (const p of ['clubs/alice_1/posts/p1', 'clubs/alice_1/messages/m1']) { assert.equal(S.reportPath({ chat: 'kpost', msg: p }), p); assert.ok(S.flaggable('kpost', p)); assert.ok(S.removable(p)); }
  for (const p of ['clubs/alice_1/members/bob', 'clubs/alice_1', 'clubs/a/posts/b/../../x', 'users/bob']) { assert.equal(S.reportPath({ chat: 'kpost', msg: p }), null, p); assert.ok(!S.flaggable('kpost', p)); }
  assert.equal(S.surfaceOf({ chat: 'kpost', msg: 'clubs/a/messages/m' }), 'Community message'); assert.equal(S.surfaceOf({ chat: 'kpost', msg: 'clubs/a/posts/m' }), 'Community post');
  assert.deepEqual(S.flagUpdate({ nf: 2, text: 'x' }, false, 'DEL'), { nf: 3, hide: true });
});
test('LEGAL-1: an intimate-image report is late after 2 hours, others after 24', () => {
  const r = (reason, h) => ({ reason, status: 'open', at: NOW - h * H });
  assert.equal(S.isOverdue(r('Intimate images shared without consent', 3), NOW), true); assert.equal(S.isOverdue(r('Intimate images shared without consent', 1), NOW), false);
  assert.equal(S.isOverdue(r('Spam', 3), NOW), false); assert.equal(S.isOverdue(r('Spam', 25), NOW), true);
});
