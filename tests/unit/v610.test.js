// v6.1.0 (20 Dec 2026): the bugs found by the full check of v6.0.0 (BUG-048 to BUG-070, BUG-072). Worker parts are in
// worker/kinnfit-push/*.test.mjs, rules in tests/rules/core.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as AL from '../../src/ui4/alerts.js';
import * as C from '../../src/ui4/crew.js';
import * as G from '../../src/ui4/progress.js';
import * as NP from '../../src/ui6/newp.js';
import * as NAV from '../../src/ui6/nav.js';
import { keepGet, keepPut, keepWipe } from '../../src/ui4/core/keep.js';
import { groupOfKind } from '../../worker/kinnfit-push/filter.mjs';
import { noteText } from '../../worker/kinnfit-push/worker.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf(to, i)); };

test('BUG-057: muted chats travel with the push settings, newest 40, and the app agrees with the Worker', () => {
  const p = AL.normPrefs({}), out = AL.pushPayload(p, 0, [], ['a_b', '', 7, 'g1']);
  assert.deepEqual(out.chats, ['a_b', 'g1']); assert.equal('chats' in AL.pushPayload(p, 0, []), false);
  assert.equal(AL.pushPayload(p, 0, [], Array.from({ length: 60 }, (_, i) => 'c' + i)).chats[0], 'c20');
  assert.match(read('ui4/p4m.js'), /REG\.clicks\.chatmute[^\n]*A\(\)\.pushRefresh\(\)/);
});

test('BUG-058, 048, 063: every event and community notice has a ring, words, a switch and an Inbox place', () => {
  for (const k of NP.RING) { assert.ok(noteText(k, 'Asha', 'Run club', 0, 0), k); assert.ok(groupOfKind(k), k); assert.equal(AL.groupOf(k), groupOfKind(k), k); }
  const calls = NP.ringCalls(Array.from({ length: 60 }, (_, i) => ['u' + i, 'n' + i]));
  assert.deepEqual(calls.map(c => c.l.length), [8, 8, 8, 8, 8, 8]); assert.deepEqual(NP.ringCalls([]), []);
  const x = read('ui4/p5x.js'); for (const s of ["ringFor(to, kind, h)", "ringFor([promoted], 'club_promo', h)", "ringFor([a.id], 'club_declined', h)", "ringFor([uid], 'club_removed', h)", "'club_in', h);"]) assert.ok(x.includes(s), s);
  const p8 = read('ui4/p8.js'); for (const k of ['club_kcask', 'club_kcok', 'club_kcrole', 'club_kcout']) assert.ok(p8.includes(`'${k}', `), k);
  assert.ok(read('ui4/p6a.js').includes("'kcreqopen'"));
});

test('BUG-049: a second tap on the same spot right after the list moved is not a request to the next person', async () => {
  const src = read('ui4/p4.js'), code = lift(src, 'let lastAdd = null;', 'REG.clicks.person').replace('export const strayTap', 'const strayTap');
  let now = 1000; const sent = [], REG = { clicks: {} };
  vm.runInNewContext(code, { REG, Date: { now: () => now }, st: { lk: {} }, toast: () => {}, SEND_MSG: {}, A: () => ({ render: () => {} }), draw: () => {}, sendRequest: async u => { sent.push(u); return 'ok'; } });
  const b = (uid, top, left = 0) => ({ dataset: { uid }, getBoundingClientRect: () => ({ top, left, height: 40, width: 80 }) });
  await REG.clicks.sendreq(b('asha', 200)); now += 250; await REG.clicks.sendreq(b('ben', 200)); assert.deepEqual(sent, ['asha']);
  { const x = b('eve', 700); const go = REG.clicks.sendreq(x); x.dataset.uid = 'fay'; await go; const k = sent.length; await REG.clicks.sendreq(x); assert.equal(sent.length, k, 'the same button, now for the next person'); sent.pop(); }
  { const real = sent.length, slow = REG.clicks.sendreq(b('asha', 500)); await REG.clicks.sendreq(b('ben', 500)); await slow; assert.equal(sent.length, real + 1, 'also while the first is being saved'); sent.length = real; }
  await REG.clicks.sendreq(b('cy', 300)); assert.deepEqual(sent, ['asha', 'cy'], 'another row is fine');
  await REG.clicks.sendreq(b('dee', 300, 136)); assert.deepEqual(sent, ['asha', 'cy', 'dee'], 'the next card in a sideways row is fine');
  now += 1500; await REG.clicks.sendreq(b('ben', 200)); assert.deepEqual(sent, ['asha', 'cy', 'dee', 'ben']);
});

test('BUG-050, 051: saving a bio records no weigh-in and an already reached goal does not block it', () => {
  const a = read('app.js');
  assert.ok(a.includes("if(!wSame) S.weights[today()]=r1(p.weight);") && a.includes("if(!wSame) dayWrite(today(),{weight:r1(p.weight)});"));
  assert.equal((a.match(/\(!gSame&&p\./g) || []).length, 4);
});

test('BUG-052: a new person sees their own post on Kin, above Fill your crew', () => {
  const s = read('ui6/nav.js'); assert.ok(s.includes("dayCardHTML(o.day) + (o.mine || '') + fillCrewHTML()"));
  assert.ok(read('ui4/p2.js').includes('mine:ownFeedHTML(shown)'));
});

test('BUG-053, 055: an opened but empty chat is not listed; a first plan can start from a friend', () => {
  const l = [{ id: 'e', type: 'dm', members: ['a', 'b'], lastText: '', lastBy: '' }, { id: 'p', type: 'dm', members: ['a', 'c'], lastText: '', lastBy: 'c' }, { id: 'g', type: 'group', lastText: '', lastBy: '' }];
  assert.deepEqual(C.chatsFor('all', l, []).map(c => c.id), ['p', 'g']);
  assert.ok(read('ui4/p4m.js').includes('REG.clicks.planfriend'));
});

test('BUG-054: weekly points are called weeks', () => {
  const pts = [{ k: 'a', v: 3 }, { k: 'b', v: 2 }];
  assert.deepEqual(G.statCards('workouts', pts, { weekly: true }).map(c => c[1]), ['Workouts', 'Weeks moved', 'Best week']);
  assert.deepEqual(G.statCards('workouts', pts, {}).map(c => c[1]), ['Workouts', 'Days moved', 'Best day']);
  assert.equal(G.statCards('kcal', pts, { weekly: true, T: {} })[2][1], 'Weeks in range');
});

test('BUG-059, 067: typed hours do not save our guessed times; Undo leaves no leftover details', () => {
  const src = read('ui4/p3f.js'), code = lift(src, 'function saveSleep(form) {', 'function clearSleep()');
  const run = (form, pre) => {
    const S0 = {}, writes = [], undo = [];
    const ctx = { f: { day: 'd1', sd: { pre } }, S: () => S0, num: parseFloat, r1: x => Math.round(x * 10) / 10, draw: () => {}, document: {},
      L: { sleepHours: () => 8, sleepProblem: () => '' }, A: () => ({ dayWrite: (k, d) => writes.push(d), fb: { delField: () => 'DEL' }, toastAction: (t, l, fn) => undo.push(fn) }) };
    vm.runInNewContext(code + '\nthis.save=saveSleep;', ctx); ctx.save({ elements: Object.fromEntries(Object.entries(form).map(([k, v]) => [k, { value: v }])) });
    return { S0, writes, undo };
  };
  const pre = { bed: '23:00', wake: '07:00' };
  assert.equal(run({ bed: '23:00', wake: '07:00', hours: '6' }, pre).writes[0].sleepd, 'DEL');
  assert.equal(run({ bed: '22:00', wake: '07:00', hours: '6' }, pre).writes[0].sleepd.bed, '22:00');
  assert.equal(run({ bed: '23:00', wake: '07:00', hours: '' }, pre).writes[0].sleepd.bed, '23:00');
  const u = run({ bed: '22:00', wake: '06:00', hours: '' }, pre); u.undo[0](); assert.deepEqual(Object.keys(u.S0.sleepd), []);
});

test('BUG-060: Back closes the scanner; nothing open = nothing to close', () => {
  assert.equal(NAV.stopScan(), false); const a = read('app.js');
  assert.ok(a.indexOf('if(NAV.stopScan()){armBack();return;}') > a.indexOf('function onPopBack(){'));
});

test('BUG-064: deleting a post clears every comment; comments load 100 more on request', async () => {
  const a = read('app.js'), left = new Set(Array.from({ length: 250 }, (_, i) => 'c' + i)), gone = [];
  const ctx = { fb: { list: async () => [...left].slice(0, 100).map(id => ({ id })), del: async p => { gone.push(p); left.delete(p.split('/').pop()); } } };
  vm.runInNewContext(lift(a, 'async function delEventWithComments(path){', '\n// ----') + '\nthis.go=delEventWithComments;', ctx);
  await ctx.go('public/u/events/e'); assert.equal(left.size, 0); assert.equal(gone.pop(), 'public/u/events/e');
  assert.ok(read('ui4/feed.js').includes('data-k2="cmtloadmore"') && read('ui4/p2.js').includes("case 'cmtloadmore':")); // v6.2.0 (BUG-073): renamed, the old name was taken by the comment menu
});

test('BUG-072: kept lists last their time, are per person, and go on log out', async () => {
  const m = new Map(), box = { match: async k => (m.has(k) ? new Response(m.get(k)) : undefined), put: async (k, r) => { m.set(k, await r.text()); } };
  globalThis.caches = { open: async () => box, delete: async () => m.clear() };
  await keepPut('u1', 'disc', [1, 2], 1000);
  assert.deepEqual((await keepGet('u1', 'disc', 500, 1400)).v, [1, 2]); assert.equal(await keepGet('u1', 'disc', 500, 1600), null);
  assert.equal(await keepGet('u2', 'disc', 500, 1400), null); await keepWipe(); assert.equal(await keepGet('u1', 'disc', 500, 1400), null);
  delete globalThis.caches; assert.equal(await keepGet('u1', 'disc', 500, 1400), null, 'no cache storage: reads as before');
  const a = read('app.js'); assert.ok(a.includes('if(!st) keepWipe();')); assert.ok(read('sw.js').includes("k !== 'kinnfit-keep'"));
});

test('BUG-072: with many friends the feed reads 3 posts each, then 10 only where older ones could still show, and shows the same', async () => {
  const src = read('ui4/p2.js'), code = lift(src, 'async function loadFeedNow(force){', '\n// A story lasts 24 hours');
  const now = Date.now(), friends = Array.from({ length: 40 }, (_, i) => 'f' + i), posts = {};
  friends.forEach((f, i) => { posts[f] = Array.from({ length: 10 }, (_, j) => ({ id: f + '-' + j, at: now - (i < 3 ? j * 60e3 : 3 * 864e5 + i * 3600e3 + j * 864e5) })); });
  const run = async (few, off) => {
    let reads = 0, retries = 0; const no = []; const so = { friends, feed: [], feedLoaded: true };
    const ctx = { U: () => ({ uid: 'me' }), SO: () => so, S: () => ({ blocked: [] }), isMuted: () => false, online: () => true, readCache: () => [], feedAt: 0, feedRetryT: null, feedTries: 0, feedOkAt: 0, clearTimeout, setInterval, clearInterval, Date, Math, Promise, Set, Object,
      FEED_WAIT: 1000, FEED_SHOW_MAX: 5000, within: p => p, warmPhotos: async () => {}, amInClose: async id => id === off, isDenied: e => e.code === 'permission-denied', closeNo: id => no.push(id), K: () => ({}), saveCache: () => {}, dropOldStories: () => {}, shrinkOldPhotos: () => {}, retryFeedSoon: () => { retries++; },
      A: { render: () => {}, ls: { set: () => {} }, loadMyEvents: () => {} }, listEvents: async (id, aud, c, max) => { if (aud === 'close') throw Object.assign(new Error('no'), { code: 'permission-denied' }); const r = (posts[id] || []).slice(0, few ? max : 10); reads += r.length; return r; } };
    vm.runInNewContext(code + '\nthis.go=loadFeedNow;', ctx); await ctx.go(true); return { reads, retries, no, ids: so.feed.map(e => e.id) };
  };
  const a = await run(true), b = await run(false); assert.deepEqual([...a.ids], [...b.ids]); assert.ok(a.reads < b.reads * 0.6, `${a.reads} of ${b.reads}`);
  const c = await run(true, 'f1'); assert.equal(c.retries, 0, 'taken off someone’s close friends is not a failed feed'); assert.deepEqual([...new Set(c.no)], ['f1']);
});

test('v6.1.0 review: a lost connection never deletes requests or hides people; deleting a comment keeps Show more', () => {
  const p8 = read('ui4/p8.js'), p2 = read('ui4/p2.js');
  assert.ok(p8.includes("getK(id).catch(() => undefined); if (c === undefined) { toast(")); assert.equal((p8.match(/dropNote\(kcNid\('club_kcok', c\.id, c\.by\)\)/g) || []).length, 3);
  assert.ok(p2.includes('else delete DST.cardAt[id]') && p2.includes('Date.now()-x[0]<CARD_MS')); assert.ok(read('app.js').includes('{more:old.more}'));
});

test('v6.1.0: a button that waits (a question, a save) keeps the person it was pressed for, even if a redraw reuses it', () => {
  for (const [f, n] of [['p4', 'invdel'], ['p4m', 'makeadmin'], ['p4m', 'handgo'], ['p5', 'clinv'], ['p6', 'chmemremove'], ['p7o', 'ores']]) assert.ok(read(`ui4/${f}.js`).includes(`REG.clicks.${n} = async b => { b = { dataset: { ...b.dataset } };`), n);
});
