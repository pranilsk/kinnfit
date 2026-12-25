// v6.2.0, owner's "fix all the bugs" (24 Dec 2026): the rest of the second test pass (SP- items in bugs/BUGS.md).
// Each test failed before its fix. Rules parts are in tests/rules/core.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as POST from '../../src/ui6/post.js';
import * as CR from '../../src/ui4/crew.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, to); return s.slice(i, j); };

// ---------------- Batch 1: Kin, stories, posting, friends, track ----------------
test('SP-P4: the run outline in History follows "Hide start and end"', () => {
  const s = read('ui4/p3r.js');
  assert.match(s, /raw\.o = L\.flatRoute\(L\.outline\(spts\)\)/);
  assert.doesNotMatch(s, /raw\.o = L\.flatRoute\(L\.outline\(pts\)\)/);
});
test('SP-K6: a double tap on the audience Save saves once', () => {
  const s = read('ui4/p2.js'), c = lift(s, "case 'audsave':", 'return; }');
  assert.match(c, /if\(sh\.busy\) return;/); assert.match(c, /sh\.busy=true; try\{ await A\.fb\.update/);
});
test('SP-K5: the first Esc in a typed story reply keeps the reply', () => {
  const s = read('ui4/p2.js'); assert.match(s, /t\.id==='k2sr'&&t\.value\.trim\(\)\)\{ t\.blur\(\); return; \}/);
});
test('SP-E11: Undo after posting stays for the usual toast time (owner: 2 s), not 5 s', () => {
  const s = read('ui4/p2.js'), c = lift(s, 'export function afterPost', '\n}');
  assert.doesNotMatch(c, /undoPost\(id,saved\),5000/);
});
test('SP-E6: the host does not get "You’re in" for their own event', () => {
  const s = read('ui4/p5x.js'); assert.match(s, /if \(h\.by !== me\(\)\) \{ toast\('You’re in '/);
});
test('SP-E9: a story says "Adding to your story…", a post keeps "Saving your post…"', () => {
  const run = POST.newRun('x', 0);
  assert.equal(POST.stageText(run, 100, true, true), 'Adding to your story…');
  assert.equal(POST.stageText(run, 100, true, false), 'Saving your post…');
  assert.match(POST.stageText(run, 100, false, true), /goes up when you’re back online/);
  const app = read('app.js'); assert.match(app, /s\.story\?'Adding to your story…':'Posting…'/); assert.match(read('ui4/p2.js'), /story\?'Added to your story\.'/);
});
test('SP-E4: while posting, only one Cancel shows (the editor under the overlay is hidden)', () => {
  assert.match(read('style.css'), /form:has\(\+ \.kf-posting\)\{visibility:hidden\}/);
});
test('SP-E3: the empty post hint says writing is enough', () => {
  const app = read('app.js'); assert.doesNotMatch(app, /Add a photo or an achievement to post\./); assert.match(app, /Write something, or add a photo or an achievement\./);
});

const sendReq = (acceptOk) => {
  const code = lift(read('ui4/p4.js'), 'export async function sendRequest', '\nconst SEND_MSG').replace('export async function', 'async function');
  const calls = [];
  const ctx = { U: () => ({ uid: 'me' }), online: () => true, isFriend: () => false, lookupBlocked: () => false, C: CR,
    SO: () => ({ reqIn: [{ from: 'ann', to: 'me', at: Date.now() }], reqOut: [] }), sentLog: () => [], noteSent: () => {},
    A: () => ({ acceptReq: async () => { calls.push('acc'); return acceptOk; }, fb: {}, myName: () => 'Me', pushSend: () => {} }) };
  vm.runInNewContext(code + '\nthis.go = sendRequest;', ctx);
  return { ctx, calls };
};
test('SP-F1: "You are now friends" only when the accept really saved', async () => {
  let r = sendReq(false); assert.equal(await r.ctx.go('ann', 'Ann'), 'error');
  r = sendReq(true); assert.equal(await r.ctx.go('ann', 'Ann'), 'accepted');
});
test('SP-F2: Accept on a request stops when the save failed, and a second tap while saving does nothing', async () => {
  const p4 = read('ui4/p4.js'); assert.match(p4, /if \(!\(await A\(\)\.acceptReq\(u\)\)\) return;/);
  const code = lift(read('app.js'), 'async function acceptReq(from,quiet){', '\nasync function removeFriend');
  let n = 0; const busy = new Set();
  const ctx = { social: { reqIn: [{ from: 'ann', fromName: 'Ann' }], pubs: {} }, busy, U: { uid: 'me' }, pairId: (a, b) => [a, b].sort().join('_'), toast: () => {}, sendNotif: () => {}, pushSend: () => {},
    fb: { now: () => 1, batch: () => { n++; return new Promise(r => setTimeout(r, 5)); }, del: () => Promise.resolve() }, console };
  vm.runInNewContext(code + '\nthis.acc = acceptReq;', ctx);
  const [a, b] = await Promise.all([ctx.acc('ann'), ctx.acc('ann')]);
  assert.equal(n, 1); assert.equal(a, true); assert.equal(b, false);
  ctx.fb.batch = () => Promise.reject(new Error('x')); assert.equal(await ctx.acc('ann', true), false);
});
test('SP-F3: a remove friend that could not be saved says so instead of failing silently', async () => {
  const code = lift(read('app.js'), 'async function removeFriend(uid){', '\n// ---------------- account');
  const ctx = { U: { uid: 'me' }, pairId: (a, b) => [a, b].sort().join('_'), social: { friends: ['ann'], partner: null }, P2: { onUnfriend: () => {} }, render: () => {},
    fb: { del: p => p.startsWith('friends/') ? Promise.reject(new Error('offline')) : Promise.resolve() } };
  vm.runInNewContext(code + '\nthis.rm = removeFriend;', ctx);
  await assert.rejects(ctx.rm('ann'));
});
test('SP-F5: an expired request of yours does not make you friends when they ask', async () => {
  const code = lift(read('app.js'), 'async function autoMatchRequests(){', '\n// Speed 5.3');
  const acc = [];
  const ctx = { CR4: CR, S: { blocked: [] }, busy: new Set(), setTimeout: () => {}, acceptReq: async f => acc.push(f), fb: { del: () => Promise.resolve() },
    social: { friends: [], reqIn: [{ from: 'ann' }, { from: 'bob' }], reqOut: [{ to: 'ann', at: Date.now() - 40 * 86400000 }, { to: 'bob', at: Date.now() }] } };
  vm.runInNewContext(code + '\nthis.go = autoMatchRequests;', ctx);
  await ctx.go(); assert.deepEqual(acc, ['bob']);
});

// ---------------- Batch 2: privacy and inbox spam ----------------
test('SP-P2: your story views and comment stamps on others\' posts are remembered, so account deletion removes them', async () => {
  const code = lift(read('ui4/p2.js'), 'function markViewed(uid,id){', '\n}') + '\n}';
  const kept = [], sets = [];
  const ctx = { viewed: null, U: () => ({ uid: 'me' }), isDenied: () => false, JSON,
    A: { ls: { get: () => null, set: () => {} }, rememberSent: p => kept.push(p), fb: { now: () => 1, set: p => { sets.push(p); return Promise.resolve(); } } } };
  vm.runInNewContext('let viewed=null;\n' + code + '\nthis.mv = markViewed;', ctx);
  ctx.mv('ann', 's1');
  assert.deepEqual(kept, ['public/ann/events/s1/views/me']); assert.deepEqual(sets, kept);
  assert.match(read('ui4/p2.js'), /if\(stranger\)\{ strangerAt\[key\]=Date\.now\(\); if\(A\.rememberSent\) A\.rememberSent\(`public\/\$\{uid\}\/events\/\$\{id\}\/clast\/\$\{u\.uid\}`\); \}/);
  const app = read('app.js');
  assert.match(app, /const sent=\[\.\.\.new Set\(\(S\.sentN\|\|\[\]\)\.concat\(S\.sentP\|\|\[\],[^\n]*\n\s*for\(const sp of sent\)\{try\{await fb\.del\(sp\);\}/, 'account deletion deletes every remembered path'); // QA swarm D-34: the whole list (stored doc, this phone, old field); real failures are counted
  assert.match(app, /sendNotifStrict,rememberSent,/);
});
