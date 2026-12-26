// QA swarm 2026-12-25 (fix-sec): account deletion, couple-sharing clear, report purge, sent list, export, listeners, legal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const APP = src('app.js');
function lift(text, head) {
  const i = text.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = text.indexOf('{', i + head.length - 1), d = 0;
  for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}' && --d === 0) break; }
  return text.slice(i, j + 1);
}

// A stand-in Firestore that records every call. o.fail(kind, path, data) returning true makes that call throw.
function fakeFb(o = {}) {
  const log = [], boom = (k, p, d) => { if (o.fail && o.fail(k, p, d)) throw Object.assign(new Error('down'), { code: o.code || 'unavailable' }); };
  return { log,
    reauth: async () => { if (o.reauthErr) throw Object.assign(new Error('x'), { code: o.reauthErr }); },
    set: async (p, d) => { log.push(['set', p, d]); boom('set', p, d); },
    del: async (p) => { log.push(['del', p]); boom('del', p); },
    get: async (p) => { log.push(['get', p]); boom('get', p); return (o.docs || {})[p] || null; },
    list: async (p) => { log.push(['list', p]); boom('list', p); return (o.lists || {})[p] || []; },
    update: async (p, d) => { log.push(['update', p, d]); boom('update', p, d); },
    batch: async (ops) => { log.push(['batch', ops]); boom('batch', ops[0] && ops[0].path, ops); },
    deleteAuthUser: async () => { log.push(['auth']); boom('auth'); },
    clearCache: async () => {}, inc: (n) => ({ inc: n }), arrDel: (x) => ({ arrDel: x }), arrAdd: (x) => ({ arrAdd: x }), delField: () => 'DEL', now: () => 1 };
}
function deleteCtx(fb, extra = {}) {
  return Object.assign({ fb, U: { uid: 'me', email: 'a@b.c' }, S: { myCmts: [], hAsks: [], sentN: [], pendingDob: '1990-01-01' }, social: {}, deleting: false,
    cancelTimers() {}, stopListeners() {}, disablePush: async () => {}, clearShare: async () => true,
    P2: { unpublishAllDiscover: async () => true, deleteAllClose: async () => {}, cleanCity: async () => {} },
    P5: { purgeMine: async () => {}, purgeKClubs: async () => {} }, P6: { purgeMine: async () => {} },
    delEventWithComments: async (p) => fb.del(p), stopNearbyDoc: async () => {}, ls: { store: {}, del(k) { delete this.store[k]; }, set(k, v) { this.store[k] = v; }, get(k) { return this.store[k] ?? null; } }, wipeLocal() {}, delStarting: false,
    setTimeout, clearTimeout, Promise, console: { warn() {}, error() {}, log() {} }, String, Array, Set, Object, Error, Math, JSON }, extra);
}
async function runDelete(fb, extra) {
  const ctx = deleteCtx(fb, extra);
  vm.runInNewContext(lift(APP, 'async function deleteAccount(pw,onStep){') + '\nthis.run=deleteAccount;', ctx);
  return { r: await ctx.run('pw', () => {}), ctx };
}
const idx = (log, pred) => log.findIndex(pred);

// ---------- D-01: account deletion counts failures and keeps the account when anything failed ----------
test('D-01: a failed step keeps users/{uid}, the deleting marker and the sign-in, and says so', async () => {
  const fb = fakeFb({ lists: { chats: [{ id: 'c1', members: ['me', 'b'] }] }, fail: (k, p) => k === 'list' && p === 'chats/c1/messages' });
  const { r } = await runDelete(fb);
  assert.ok(r.err, 'an error is returned'); assert.ok(!r.ok);
  assert.match(r.err, /1 step/);
  assert.equal(idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me'), -1, 'users/me is not deleted');
  assert.equal(idx(fb.log, (x) => x[0] === 'auth'), -1, 'the sign-in is not deleted');
  assert.ok(fb.log.some((x) => x[0] === 'set' && x[1] === 'users/me' && x[2].deleting === true), 'the marker was written');
  assert.ok(!fb.log.some((x) => x[0] === 'set' && x[1] === 'users/me' && x[2].deleting === false), 'the marker is never cleared');
});

test('D-01: a swallowed failure inside a step (a .catch) is counted too', async () => {
  const fb = fakeFb({ lists: { chats: [{ id: 'c1', members: ['me', 'b'], lastBy: 'me' }] }, fail: (k, p) => k === 'update' && p === 'chats/c1' });
  const { r } = await runDelete(fb);
  assert.ok(r.err); assert.equal(idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me'), -1);
});

test('D-01: when the marker cannot be written nothing is deleted', async () => {
  const fb = fakeFb({ fail: (k, p) => k === 'set' && p === 'users/me' });
  const { r, ctx } = await runDelete(fb);
  assert.ok(r.err); assert.match(r.err, /Nothing was deleted/);
  assert.equal(fb.log.filter((x) => x[0] === 'del' || x[0] === 'batch').length, 0);
  assert.equal(ctx.deleting, false);
});

test('D-01: when deleting the sign-in fails the marker is written again (with the dob the rules need)', async () => {
  const fb = fakeFb({ fail: (k) => k === 'auth' });
  const { r } = await runDelete(fb);
  assert.ok(r.err); assert.ok(!r.ok);
  const du = idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me'), again = fb.log.findLastIndex((x) => x[0] === 'set' && x[1] === 'users/me');
  assert.ok(du > 0 && again > du, 'deleting:true is set again after users/me went');
  assert.equal(JSON.stringify(fb.log[again][2]), '{"deleting":true,"dob":"1990-01-01"}');
});

test('D-01: a clean run deletes the days, then users/{uid}, then the sign-in, last', async () => {
  const fb = fakeFb({ lists: { 'users/me/days': [{ id: '2026-12-01' }] } });
  const { r } = await runDelete(fb);
  assert.equal(JSON.stringify(r), '{"ok":true}');
  const days = idx(fb.log, (x) => x[0] === 'batch' && x[1][0].path.startsWith('users/me/days/')),
    rep = idx(fb.log, (x) => x[0] === 'list' && x[1] === 'reports'), du = idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me'), au = idx(fb.log, (x) => x[0] === 'auth');
  assert.ok(rep < days && days < du && du < au, 'order: other data, days, users doc, sign-in');
});

test('D-01: a failed clearShare (couple copy) blocks the final delete', async () => {
  const fb = fakeFb();
  const { r } = await runDelete(fb, { clearShare: async () => false });
  assert.ok(r.err); assert.equal(idx(fb.log, (x) => x[0] === 'auth'), -1);
});

test('D-01: only a wrong password says "wrong password"', async () => {
  for (const [code, wrong] of [['auth/wrong-password', true], ['auth/invalid-credential', true], ['auth/network-request-failed', false], ['auth/too-many-requests', false], ['auth/internal-error', false]]) {
    const { r } = await runDelete(fakeFb({ reauthErr: code }));
    assert.equal(r.wrongPassword, wrong, code);
    if (!wrong) assert.doesNotMatch(r.err, /isn’t right/, code);
  }
});

// startListeners with stand-ins: returns the callbacks it registered.
function listenCtx(extra = {}) {
  const watches = {}, calls = { loadFeed: [], refreshPubs: 0, stop: 0, cancel: 0, render: 0 };
  const ctx = Object.assign({ U: { uid: 'me' }, S: { blocked: [] }, deleting: false, delStarting: false, unsubs: [], view: {}, calls, watches,
    social: { friends: [], feed: [], reqOut: [] }, CR4: { reqInVisible: () => true },
    fb: { watch: (p, q, cb, err) => { watches[p] = { cb, err }; return () => {}; }, watchDoc: (p, cb, err) => { watches['doc:' + p] = { cb, err }; return () => {}; }, del: async () => {} },
    stopListeners() { calls.stop++; }, cancelTimers() { calls.cancel++; }, render() { calls.render++; }, renderSoon() {}, refreshPubs() { calls.refreshPubs++; }, loadFeed(f) { calls.loadFeed.push(f); },
    autoMatchRequests() {}, watchNotifs() {}, watchPartner() {}, refreshAllPlans() {}, daysChanged: () => false, addDays: () => 'x', today: () => 'y',
    laterCode() {}, userSig: () => 's', applyUserDoc() {}, P2: { cleanCity() {} }, P4: { start: () => () => {} }, P5: { start: () => () => {} }, P6: { start: () => () => {} }, P7: { start: () => () => {} },
    setTimeout: () => 0, console: { warn() {} }, Set, Array, Object }, extra);
  vm.runInNewContext(lift(APP, 'function startListeners(){') + '\nthis.run=startListeners;', ctx);
  ctx.run(); return ctx;
}

test('D-01: a deleting:true snapshot from another phone stops this one and shows the finish screen', () => {
  const ctx = listenCtx();
  ctx.watches['doc:users/me'].cb({ deleting: true, profile: {} });
  assert.equal(ctx.view.finishDelete, true); assert.equal(ctx.view.screen, 'auth');
  assert.ok(ctx.calls.stop >= 2, 'listeners stopped'); assert.ok(ctx.calls.cancel >= 1, 'timers stopped');
});

// ---------- D-02: couple-sharing clear keeps every pending key until it is really cleared ----------
function shareCtx() {
  const store = {}, st = { fail: false };
  const ctx = { U: { uid: 'me' }, social: { partner: 'p' }, deleting: false, shareFullDone: true, st, store,
    ls: { get: (k) => store[k] ?? null, set: (k, v) => { store[k] = v; }, del: (k) => { delete store[k]; } },
    fb: { list: async () => { if (st.fail) throw new Error('down'); return [{ id: 'd1', food: 1, water: 1 }]; }, batch: async () => { if (st.fail) throw new Error('down'); }, del: async () => { if (st.fail) throw new Error('down'); }, delField: () => 'DEL' },
    toast() {}, shareMeta: () => ({}), addDays: () => 'k', today: () => 't', syncShareOnce() {}, Array, JSON, Set };
  vm.runInNewContext(lift(APP, 'async function shareApply(purgeKeys,resync){') + '\n' + lift(APP, 'async function clearShare(uid){') + '\nthis.apply=shareApply;this.clear=clearShare;', ctx);
  ctx.pending = () => JSON.parse(store['kinn-share-purge-me'] || '[]');
  return ctx;
}
test('D-02: a failed clear then an unrelated success keeps the pending key', async () => {
  const c = shareCtx();
  c.st.fail = true; assert.equal(await c.apply(['food'], false), false);
  c.st.fail = false; assert.equal(await c.apply([], false), true);
  assert.deepEqual(c.pending(), ['food']);
});
test('D-02: two failed clears keep both keys; a success removes only the keys it cleared', async () => {
  const c = shareCtx();
  c.st.fail = true; await c.apply(['food'], false); await c.apply(['water'], false);
  assert.deepEqual(c.pending().sort(), ['food', 'water']);
  c.st.fail = false; await c.apply(['food'], false);
  assert.deepEqual(c.pending(), ['water']);
  await c.apply(['water'], false); assert.equal(c.store['kinn-share-purge-me'], undefined);
});
test('D-02: clearShare says whether it worked, and unlinking waits for it', async () => {
  const c = shareCtx();
  assert.equal(await c.clear('me'), true);
  c.st.fail = true; assert.equal(await c.clear('me'), false);
  assert.match(src('ui4/p6c.js'), /await A\(\)\.clearShare\(me\(\)\)/);
});

// ---------- D-07: the admin purge asks with a count and keeps open and child-safety reports ----------
async function purge(rows, answer) {
  const dels = [], asked = [], toasts = [];
  const ctx = { a: 'admpurge', social: {}, Date, String, toasts, dels, asked,
    fb: { list: async () => rows, del: async (p) => { dels.push(p); } },
    confirmDialog: async (o) => { asked.push(o); return answer; }, toast: (t) => toasts.push(t), loadAdmin() {},
    SF: { isChildSafety: (r) => /child/i.test(r || '') } };
  vm.runInNewContext('async function run(){' + lift(APP, "if(a==='admpurge'){") + '}\nthis.run=run;', ctx);
  await ctx.run(); return ctx;
}
const OLD = [{ id: 'open1', status: 'open', reason: 'Spam' }, { id: 'rev1', status: 'reviewing', reason: 'Spam' }, { id: 'kid1', status: 'actioned', reason: 'Child safety' },
  { id: 'done1', status: 'actioned', reason: 'Spam' }, { id: 'done2', status: 'dismissed', reason: 'Hate' }, { id: 'legacy', reason: 'Spam' }];
test('D-07: nothing is deleted before the owner confirms, and the question gives the count', async () => {
  const c = await purge(OLD, false);
  assert.equal(c.dels.length, 0); assert.equal(c.asked.length, 1);
  assert.match(c.asked[0].body, /Delete 2 reports older than 12 months\? This cannot be undone\./);
});
test('D-07: only closed reports go; open, in-review, unmarked and child-safety reports stay', async () => {
  const c = await purge(OLD, true);
  assert.deepEqual([...c.dels].sort(), ['reports/done1', 'reports/done2']);
  assert.match(c.toasts.at(-1), /Deleted 2/);
});

// ---------- D-10 (deleteAccount part): a comment and its counter go in one batch that names the comment ----------
test('D-10: account deletion removes each comment with its post counter in one batch carrying ncid', async () => {
  const fb = fakeFb();
  const { r } = await runDelete(fb, { S: { myCmts: ['public/ann/events/e1/comments/c9', 'public/me/events/e2/comments/c3'], hAsks: [], sentN: [] } });
  assert.equal(r.ok, true);
  const b = fb.log.find((x) => x[0] === 'batch' && x[1][0].path === 'public/ann/events/e1/comments/c9');
  assert.ok(b, 'one batch for the comment');
  assert.equal(b[1].length, 2); assert.equal(b[1][0].op, 'delete');
  assert.equal(b[1][1].op, 'update'); assert.equal(b[1][1].path, 'public/ann/events/e1');
  assert.equal(b[1][1].data.ncid, 'c9'); assert.equal(b[1][1].data.nc.inc, -1);
  assert.ok(!fb.log.some((x) => x[0] === 'update' && x[1] === 'public/ann/events/e1'), 'no separate counter write');
  assert.ok(fb.log.some((x) => x[0] === 'del' && x[1] === 'public/me/events/e2/comments/c3'), 'a comment on my own post is just deleted');
});
test('D-10: when the counter batch is refused (post gone), the comment is still deleted on its own', async () => {
  const fb = fakeFb({ fail: (k, p) => k === 'batch' && p === 'public/ann/events/e1/comments/c9', code: 'permission-denied' });
  const { r } = await runDelete(fb, { S: { myCmts: ['public/ann/events/e1/comments/c9'], hAsks: [], sentN: [] } });
  assert.equal(r.ok, true);
  assert.ok(fb.log.some((x) => x[0] === 'del' && x[1] === 'public/ann/events/e1/comments/c9'));
});

// ---------- D-34: the erasure list lives in users/{uid}/private/sent, whole ----------
test('D-34: rememberSent keeps all 500 paths and writes them to users/{uid}/private/sent, never cut', () => {
  const sets = [], saves = [];
  const ctx = { U: { uid: 'me' }, S: { sentN: [] }, saveUser: (p) => saves.push(p),
    console: { warn() {} }, fb: { set: (p, d, m) => { sets.push([p, d, m]); return Promise.resolve(); }, arrAdd: (...x) => ({ arrAdd: x }), now: () => 1 } };
  vm.runInNewContext(lift(APP, 'function rememberSent(path){') + '\nthis.rs=rememberSent;', ctx);
  for (let i = 0; i < 500; i++) ctx.rs('notifs/x/items/n' + i);
  ctx.rs('notifs/x/items/n1'); // a repeat is not written again
  assert.equal(sets.length, 500); assert.equal(saves.length, 0, 'the users doc is not used');
  assert.ok(sets.every((s) => s[0] === 'users/me/private/sent' && s[2] === true && s[1].paths.arrAdd));
  assert.equal(ctx.S.sentP.length, 500);
});
test('D-34: account deletion visits every path (500 on this phone plus the stored list) and then the list itself', async () => {
  const local = Array.from({ length: 500 }, (_, i) => 'notifs/x/items/n' + i), stored = ['public/b/events/s1/views/me', local[0]];
  const fb = fakeFb({ docs: { 'users/me/private/sent': { paths: stored } } });
  const { r } = await runDelete(fb, { S: { myCmts: [], hAsks: [], sentN: ['notifs/y/items/old'], sentP: local, pendingDob: '1990-01-01' } });
  assert.equal(r.ok, true);
  const dels = new Set(fb.log.filter((x) => x[0] === 'del').map((x) => x[1]));
  for (const p of local.concat(stored, ['notifs/y/items/old'])) assert.ok(dels.has(p), p);
  const lst = idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me/private/sent'), du = idx(fb.log, (x) => x[0] === 'del' && x[1] === 'users/me');
  assert.ok(lst > 0 && lst < du, 'the list doc goes before the account record');
});
test('D-34: a stored list that cannot be read blocks the final delete', async () => {
  const fb = fakeFb({ fail: (k, p) => k === 'get' && p === 'users/me/private/sent' });
  const { r } = await runDelete(fb);
  assert.ok(r.err); assert.equal(idx(fb.log, (x) => x[0] === 'auth'), -1);
});
test('D-34: the app loads the stored list at start, and the export reads it', () => {
  assert.match(lift(APP, 'async function loadAllNow(forUid){'), /fb\.get\(`users\/\$\{U\.uid\}\/private\/sent`\)/);
  assert.match(lift(APP, 'async function exportData(){'), /S\.sentP/);
});

// ---------- D-17: the data export reads everything and says what it could not read ----------
test('D-17: the export pages all comments and challenges and lists every failed read in the file', () => {
  const ex = lift(APP, 'async function exportData(){'), reads = ex.slice(0, ex.indexOf('// Build a human-readable text report.'));
  assert.doesNotMatch(ex, /slice\(-300\)/, 'every comment, not the last 300');
  assert.doesNotMatch(ex, /'challenges',\{[^}]*limit:20/, 'every challenge, not 20');
  assert.doesNotMatch(reads, /catch\(e\)\{\}/, 'no read fails silently');
  assert.match(ex, /'Could not read: '\+missed\.join\(', '\)/);
  for (const w of ['chat messages', 'chat plans', 'events', 'run routes', 'comments', 'account record', 'challenges', 'partner link', 'reports']) assert.ok(reads.includes(`'${w}'`), w);
});

// ---------- D-25: the feed is forced only when the friend list really changed ----------
test('D-25: a friends snapshot with the same ids does not force the feed again', () => {
  const ctx = listenCtx(), w = ctx.watches.friends, rows = [{ members: ['me', 'a'] }, { members: ['b', 'me'] }];
  w.cb(rows); assert.deepEqual(ctx.calls.loadFeed, [true], 'the first snapshot loads');
  w.cb([rows[1], rows[0]]); assert.equal(ctx.calls.loadFeed.length, 1, 'same ids (other order): no forced reload');
  assert.equal(ctx.calls.refreshPubs, 1);
  w.cb([rows[0]]); assert.equal(ctx.calls.loadFeed.length, 2, 'a friend left: reload'); assert.equal(ctx.calls.refreshPubs, 2);
});

// ---------- D-15 (friends listener): a failed friends read is flagged, not shown as "no friends" ----------
test('D-15: the friends listener sets social.friendsErr on error and clears it on the next good snapshot', () => {
  const ctx = listenCtx(), w = ctx.watches.friends;
  w.err(new Error('down')); assert.equal(ctx.social.friendsErr, true);
  w.cb([{ members: ['me', 'a'] }]); assert.equal(ctx.social.friendsErr, false);
});

// ---------- D-12 (app part): no adult:true without a date of birth ----------
test('D-12: a recreated account record says adult only when a date of birth is there', () => {
  const l = lift(APP, 'async function loadAllNow(forUid){'), line = l.split('\n').find((x) => x.includes('if(!u){u={termsVersion:TERMS_VERSION'));
  assert.ok(line); assert.doesNotMatch(line.slice(0, line.indexOf('const d0')), /adult:true/, 'not in the empty record');
  assert.match(line, /if\(d0\)\{u\.dob=d0; u\.adult=true;/);
});

// ---------- D-47: admin and safety small items ----------
const P7X = src('ui4/p7x.js');
function strikeCtx(o = {}) {
  const log = [];
  const ctx = { log, String, console: { warn() {} }, toast: (t) => log.push(['toast', t]), me: () => 'owner', twinOf: () => null, dropDiscover: async () => {}, closeTheirs: async () => {},
    SF: { removable: () => true, uidOk: (u) => /^[a-z]+$/.test(u || ''), strikeRef: (p) => p, nextStrikes: (cur) => ({ n: (cur ? cur.n : 0) + 1, refs: [], ban: !!o.ban }) },
    fb: () => ({ get: async (p) => (p.startsWith('strikes/') ? null : { text: 'x' }), del: async (p) => { log.push(['del', p]); }, set: async (p) => { log.push(['set', p]); },
      batch: async (ops) => { log.push(['batch', ops.map((x) => x.op + ' ' + x.path)]); if (o.batchFail) throw Object.assign(new Error('x'), { code: 'unavailable' }); }, now: () => 1 }) };
  vm.runInNewContext(lift(P7X, 'export async function removeWithStrike(path, author, refId) {').replace('export ', '') + '\nthis.run=removeWithStrike;', ctx);
  return ctx;
}
test('D-47 (ADM-4): the strike and the removal are one save; if it fails nothing is removed', async () => {
  const ok = strikeCtx(), r = await ok.run('public/bob/events/e1', 'bob', 'rep1');
  assert.equal(r.ok, true); assert.equal(r.n, 1);
  const b = ok.log.find((x) => x[0] === 'batch'); assert.ok(b, 'one batch');
  assert.deepEqual([...b[1]], ['set strikes/bob', 'delete public/bob/events/e1']);
  assert.ok(!ok.log.some((x) => x[0] === 'del' && x[1] === 'public/bob/events/e1'), 'not deleted on its own first');
  const bad = strikeCtx({ batchFail: true }), r2 = await bad.run('public/bob/events/e1', 'bob', 'rep1');
  assert.equal(r2.ok, false); assert.ok(!bad.log.some((x) => x[0] === 'del'));
  const ban = strikeCtx({ ban: true }); await ban.run('public/bob/events/e1', 'bob', 'rep1');
  assert.deepEqual([...ban.log.find((x) => x[0] === 'batch')[1]], ['set strikes/bob', 'set suspended/bob', 'delete public/bob/events/e1']);
});
test('D-47 (ADM-7): closing a report also closes the other open reports about the same item, in one save', async () => {
  const batches = [], rows = [{ id: 'r1', chat: 'post', msg: 'public/b/events/e1', status: 'open', by: 'ann' }, { id: 'r2', chat: 'post', msg: 'public/b/events/e1', status: 'open', by: 'cat' },
    { id: 'r3', chat: 'post', msg: 'public/b/events/e1', status: 'actioned', by: 'dan' }, { id: 'r4', chat: 'post', msg: 'public/b/events/e9', status: 'open', by: 'eve' }];
  const ctx = { rs: { q: { rows } }, Date, Object, String, console: { warn() {} }, toast() {}, me: () => 'owner',
    SF: { resolution: (k, r) => ({ status: 'actioned', outcome: 'removed', hist: [], notice: 'done' }), uidOk: () => true, noticeId: (id) => 'n_' + id, noticeRef: (id) => id },
    fb: () => ({ batch: async (ops) => { batches.push(ops.map((x) => x.path)); }, delField: () => 'DEL', now: () => 1 }) };
  vm.runInNewContext(lift(P7X, 'export async function resolve(r, kind) {').replace('export ', '') + '\nthis.run=resolve;', ctx);
  assert.equal(await ctx.run(rows[0], 'actioned'), true);
  assert.equal(batches.length, 1);
  assert.ok(batches[0].includes('reports/r1') && batches[0].includes('reports/r2'), 'the twin report is closed too');
  assert.ok(batches[0].includes('notifs/cat/items/n_r2'), 'its reporter is told');
  assert.ok(!batches[0].includes('reports/r3') && !batches[0].includes('reports/r4'));
  assert.equal(rows[1].status, 'actioned');
});
test('D-47 (CE GAP-3): the phone-number check catches dots, brackets and number words', async () => {
  const { hasPhone } = await import('../../src/ui4/kclub.js');
  for (const t of ['+91 98765 43210', 'call 98765.43210', '(987) 654-3210', '9 8 7 6 5 4 3 2 1 0', 'nine eight seven six five four three two one zero', '+91-987/654/3210'])
    assert.equal(hasPhone(t), true, t);
  for (const t of ['Meet at 6:30, 5 km easy', 'We ran 10 km in 55 min', 'Gate 2, 7am Sunday', 'Pace 5:45 for 21.1 km', ''])
    assert.equal(hasPhone(t), false, t);
});

// ---------- Review changes (fix-rev-sec, D-01) ----------
test('D-01 review 1: the marker write\'s local echo does not flip this phone to the finish screen, even when the write fails', async () => {
  // One context holds both the watcher and deleteAccount, so they share `deleting` and `delStarting` like app.js does.
  const watches = {};
  const fb = fakeFb({ fail: (k, p) => k === 'set' && p === 'users/me' });
  const set0 = fb.set; fb.set = async (p, d, m) => { if (watches['doc:users/me']) watches['doc:users/me'].cb({ deleting: true, profile: {} }); return set0(p, d, m); }; // Firestore fires the local echo at once
  fb.watch = (p, q, cb, err) => { watches[p] = { cb, err }; return () => {}; }; fb.watchDoc = (p, cb, err) => { watches['doc:' + p] = { cb, err }; return () => {}; };
  const ctx = deleteCtx(fb, { unsubs: [], view: {}, social: { friends: [], feed: [], reqOut: [] }, CR4: { reqInVisible: () => true }, render() {}, renderSoon() {}, refreshPubs() {}, loadFeed() {},
    autoMatchRequests() {}, watchNotifs() {}, watchPartner() {}, refreshAllPlans() {}, daysChanged: () => false, addDays: () => 'x', today: () => 'y', laterCode() {}, userSig: () => 's', applyUserDoc() {},
    P4: { start: () => () => {} }, P7: { start: () => () => {} } });
  ctx.P2.cleanCity = () => {}; ctx.P5.start = () => () => {}; ctx.P6.start = () => () => {};
  vm.runInNewContext(lift(APP, 'function startListeners(){') + '\n' + lift(APP, 'async function deleteAccount(pw,onStep){') + '\nthis.listen=startListeners;this.del=deleteAccount;', ctx);
  ctx.listen();
  const r = await ctx.del('pw', () => {});
  assert.match(r.err, /Nothing was deleted/);
  assert.notEqual(ctx.view.finishDelete, true, 'this phone stays on the delete flow');
  assert.equal(ctx.delStarting, false, 'the in-progress flag is cleared again');
});
test('D-01 review 2: a resumed run keeps the date of birth (loadAllNow sets it before the finish screen; deleteAccount falls back to the phone copy)', async () => {
  const l = lift(APP, 'async function loadAllNow(forUid){');
  assert.ok(l.indexOf('S.pendingDob=u.dob||null;') > -1 && l.indexOf('S.pendingDob=u.dob||null;') < l.indexOf('if(u.deleting===true){view.finishDelete=true'), 'dob kept before the resume return');
  const fb = fakeFb({ fail: (k) => k === 'auth' });
  const ctx = deleteCtx(fb, { S: { myCmts: [], hAsks: [], sentN: [], pendingDob: null } }); ctx.ls.store['kinn-dob-me'] = '1991-02-03';
  vm.runInNewContext(lift(APP, 'async function deleteAccount(pw,onStep){') + '\nthis.run=deleteAccount;', ctx);
  await ctx.run('pw', () => {});
  const again = fb.log.findLast((x) => x[0] === 'set' && x[1] === 'users/me');
  assert.equal(again[2].dob, '1991-02-03');
});
test('D-01 review 3: after the record is gone, a retry works without a new marker write (phone note), and the next open shows the finish screen', async () => {
  // First run: the sign-in delete fails and even the marker re-set is refused. The phone keeps a note.
  const fb1 = fakeFb({ fail: (k, p) => k === 'auth' || (k === 'set' && p === 'users/me' && fb1.log.some((x) => x[0] === 'del' && x[1] === 'users/me')) });
  const c1 = deleteCtx(fb1); vm.runInNewContext(lift(APP, 'async function deleteAccount(pw,onStep){') + '\nthis.run=deleteAccount;', c1);
  const r1 = await c1.run('pw', () => {}); assert.ok(r1.err); assert.equal(c1.ls.store['kinn-del-pending-me'], '1');
  // Second run: the record is gone, so the marker write is refused; the note lets it go on and finish.
  const fb2 = fakeFb({ fail: (k, p) => k === 'set' && p === 'users/me' });
  const c2 = deleteCtx(fb2); c2.ls.store['kinn-del-pending-me'] = '1';
  vm.runInNewContext(lift(APP, 'async function deleteAccount(pw,onStep){') + '\nthis.run=deleteAccount;', c2);
  const r2 = await c2.run('pw', () => {}); assert.equal(r2.ok, true); assert.ok(fb2.log.some((x) => x[0] === 'auth'));
  assert.match(lift(APP, 'async function loadAllNow(forUid){'), /if\(!u0&&ls\.get\('kinn-del-pending-'\+U\.uid\)==='1'\)\{view\.finishDelete=true;view\.screen='auth';render\(\);return;\}/);
});

// ---------- Part 3: fix-sys contracts ----------
test('Part 3 (D-34): the sent list is written as {paths, at: now} to users/{uid}/private/sent only; a failed write is retried, never sent to the users doc', async () => {
  const sets = [], saves = []; let fail = true;
  const ctx = { U: { uid: 'me' }, S: { sentN: [] }, saveUser: (p) => saves.push(p), Promise,
    fb: { set: (p, d, m) => { sets.push([p, d, m]); return fail ? Promise.reject(new Error('down')) : Promise.resolve(); }, arrAdd: (...x) => ({ arrAdd: x }), now: () => 'NOW' } };
  vm.runInNewContext(lift(APP, 'function rememberSent(path){') + '\nthis.rs=rememberSent;', ctx);
  ctx.rs('notifs/x/items/a'); await new Promise((r) => setImmediate(r));
  assert.equal(saves.length, 0, 'no users-doc fallback');
  fail = false; ctx.rs('notifs/x/items/b'); await new Promise((r) => setImmediate(r));
  assert.ok(sets.every((s) => s[0] === 'users/me/private/sent' && s[1].at === 'NOW' && s[2] === true));
  assert.deepEqual([...sets.at(-1)[1].paths.arrAdd].sort(), ['notifs/x/items/a', 'notifs/x/items/b'], 'the failed path goes again with the next one');
  assert.doesNotMatch(lift(APP, 'function rememberSent(path){'), /sentN:/);
});
test('Part 3 (D-13): a refused delete of a fresh clast stamp is not a deletion failure', async () => {
  const cl = 'public/bob/events/e1/clast/me';
  const fb = fakeFb({ fail: (k, p) => k === 'del' && p === cl, code: 'permission-denied' });
  const { r } = await runDelete(fb, { S: { myCmts: [], hAsks: [], sentN: [], sentP: [cl], pendingDob: '1990-01-01' } });
  assert.equal(r.ok, true);
});
test('Part 3 (D-50): account deletion does not free community names itself (it goes through the community delete)', () => {
  assert.doesNotMatch(lift(APP, 'async function deleteAccount(pw,onStep){'), /kcnames|NAMES/);
});
