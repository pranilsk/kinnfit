// v4.4.0 audit fixes (client 3, 4, 5, 8, 14, 18, 21; cost 4; security 4). Each function is lifted out of its source file and run
// on its own with small fakes, so the test checks behaviour, not wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// The text of one top-level declaration that starts with `head`, up to its matching closing brace.
function lift(text, head) {
  const i = text.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = text.indexOf('{', i + head.length - 1), d = 0;
  for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}' && --d === 0) break; }
  return text.slice(i, j + 1);
}
const app = src('app.js');

test('client 4: sign-out wipes every personal kinn- key but keeps device settings', () => {
  const keep = /const KEEP_LS=\[[^\]]*\];/.exec(app)[0] + '\n' + /const KEEP_LS_RE=[^\n]*/.exec(app)[0] + '\n' + /const keepLs=[^\n]*/.exec(app)[0];
  const code = keep + '\n' + lift(app, 'function wipeLocal(st,all){') + '\nwipeLocal(store);';
  const m = new Map([['kinn-hcenter', '{"lat":1}'], ['kinn-pst', 'x'], ['kinn-feedc-abc', '[]'], ['kinn-run-abc', '{}'], ['kinn-prefill-email', 'a@b.c'],
    ['kinn-read-chat1', '1'], ['kinn-theme', 'dark'], ['kinn-rest-sound', '0'], ['other-app', 'stay'],
    ['kinn-share-purge-abc', '1'], ['kinn-auth-next', 'signup'], ['kinn-u18-until', '9'], ['kinn-wipe-pending', '1']]);
  const store = { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, removeItem: (k) => m.delete(k) };
  vm.runInNewContext(code, { store, localStorage: store, sessionStorage: { removeItem() {} } });
  // kept: device settings, the under-18 lock, the change-email hand-over (address removed once sign-up succeeds), a partner-share clear to retry, the wipe mark
  assert.deepEqual([...m.keys()].sort(), ['kinn-auth-next', 'kinn-prefill-email', 'kinn-rest-sound', 'kinn-share-purge-abc', 'kinn-theme', 'kinn-u18-until', 'kinn-wipe-pending', 'other-app']);
  // sign-out (twice), account deletion and a sign-out from another tab all wipe, and leave the wipe-pending mark
  assert.ok((app.match(/wipeLocal\(\);/g) || []).length >= 3 && /wipeLocal\(null,true\);/.test(app));
  assert.match(lift(app, 'async function signOut(){'), /ls\.set\('kinn-wipe-pending','1'\); wipeLocal\(\);/);
});

// Owner, 10 Dec 2026: logging out must never lose data that exists nowhere else.
const UID = 'Ab12Cd34Ef56Gh78Ij90Kl12Mn34';
function wipeWith(keys, all) {
  const keep = /const KEEP_LS=\[[^\]]*\];/.exec(app)[0] + '\n' + /const KEEP_LS_RE=[^\n]*/.exec(app)[0] + '\n' + /const keepLs=[^\n]*/.exec(app)[0];
  const code = keep + '\n' + lift(app, 'function wipeLocal(st,all){') + '\nwipeLocal(store,' + (all ? 'true' : 'false') + ');';
  const m = new Map(keys.map(k => [k, 'x']));
  const store = { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, removeItem: (k) => m.delete(k) };
  vm.runInNewContext(code, { store, localStorage: store, sessionStorage: { removeItem() {} } });
  return [...m.keys()].sort();
}
const ONLY_HERE = ['kinn-tracker-v1', 'kinn-imported-' + UID, 'kinn-run-' + UID, 'kinn-wk-' + UID, 'kinn-workout-' + UID + '-2026-12-10'];

test('log-out keeps the pre-account log and a run or workout still in progress', () => {
  const left = wipeWith([...ONLY_HERE, 'kinn-hcenter', 'kinn-runkind', 'kinn-feedc-' + UID, 'kinn-theme'], false);
  assert.deepEqual(left, [...ONLY_HERE, 'kinn-theme'].sort());
});

test('account deletion still removes them, keeping only device settings', () => {
  const left = wipeWith([...ONLY_HERE, 'kinn-hcenter', 'kinn-theme', 'kinn-share-purge-' + UID], true);
  assert.deepEqual(left, ['kinn-share-purge-' + UID, 'kinn-theme']);
  assert.match(lift(app, 'async function deleteAccount('), /wipeLocal\(null,true\)/);
});

async function runSafe(pend, answer) {
  const calls = [];
  const code = lift(app, 'function unsyncedMsg(n,isOnline){') + '\n' + lift(app, 'async function safeSignOut(){') + '\nthis.go=safeSignOut;';
  const ctx = { pendingWrites: pend, online: false, showBlocker: () => {}, hideBlocker: () => {}, waitPending: async () => {},
    confirmDialog: async (o) => { calls.push(o); return answer; }, signOut: async () => { calls.push('out'); } };
  vm.runInNewContext(code, ctx);
  const r = await ctx.go();
  return { r, calls };
}

test('log-out with changes not yet in the cloud warns, and staying logged in keeps them', async () => {
  const stay = await runSafe(2, false);
  assert.equal(stay.r, false); assert.equal(stay.calls.length, 1);
  assert.match(stay.calls[0].body, /2 changes haven.t reached the cloud yet because you.re offline/);
  const go = await runSafe(1, true);
  assert.deepEqual(go.calls.slice(1), ['out']);
  const clean = await runSafe(0, false);
  assert.deepEqual(clean.calls, ['out']);
  // every Log out button goes through the warning
  assert.match(app, /if\(a==='signout'\)\{await safeSignOut\(\);return;\}/);
  const p1 = src('ui4/p1.js');
  assert.match(p1, /case 'rclogout': return A\.safeSignOut\(\);/);
  assert.match(lift(p1, 'async function doLogout(){'), /A\.safeSignOut\(\)/);
});

test('security review: the next start deletes Firestore\'s offline copy when a sign-out left the mark, and only then', () => {
  const code = lift(app, 'function dropFsCache(pid,st,idb){') + '\nthis.drop=dropFsCache;';
  const ctx = {}; vm.runInNewContext(code, ctx);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k) }, dropped = [];
  const idb = { deleteDatabase: (n) => { dropped.push(n); const r = {}; setTimeout(() => r.onsuccess && r.onsuccess()); return r; } };
  assert.equal(ctx.drop('kinn-d90ff', st, idb), false); assert.deepEqual(dropped, []);
  m.set('kinn-wipe-pending', '1');
  assert.equal(ctx.drop('kinn-d90ff', st, idb), true); assert.deepEqual(dropped, ['firestore/[DEFAULT]/kinn-d90ff/main']);
  return new Promise((res) => setTimeout(() => { assert.equal(m.has('kinn-wipe-pending'), false); res(); }, 5));
});

test('security review: dropFsCache runs before Firestore starts', () => {
  assert.ok(app.indexOf('dropFsCache(CFG.firebase&&CFG.firebase.projectId);') < app.indexOf('fb.init(CFG.firebase, CFG.appCheckKey);'));
});

test('client 5: chat reads waiting to be saved are collected, not replaced', () => {
  const code = 'let pendReads={},readsT=0;\n' + lift(app, 'function markReadId(id){') + '\nmarkReadId("a"); markReadId("b"); fire();';
  const saves = []; let cb = null;
  const ctx = { U: { uid: 'me' }, S: {}, ls: { set() {} }, saveUser: (p) => saves.push(p), setTimeout: (f) => { cb = f; return 1; }, clearTimeout() {}, fire: () => cb(), Date };
  vm.runInNewContext(code, ctx);
  assert.equal(saves.length, 1); assert.deepEqual(Object.keys(saves[0].reads).sort(), ['a', 'b']);
});

test('cost 4 and client 5: a chat opens with 25 messages and "Load earlier" keeps it marked read', () => {
  const m = src('ui4/p4m.js');
  assert.match(m, /export const CHAT_PAGE = 25;/);
  assert.doesNotMatch(m, /limit: 80|limit \+= 80/);
  assert.match(lift(m, 'REG.clicks.moremsgs = () => {'), /markReadId\(ch\.id\)/);
});

test('client 8: the food page moves from yesterday to today after midnight, but a day you picked stays', () => {
  const code = 'let f;\n' + lift(src('ui4/p3f.js'), 'export function rollDay(now) {').replace('export ', '') + '\nthis.rollDay=rollDay; this.set=v=>{f=v;}; this.get=()=>f;';
  const ctx = { today: () => '2026-12-10' }; vm.runInNewContext(code, ctx);
  ctx.set({ day: '2026-12-09', opened: '2026-12-09', sheet: { edit: 'e1' } });
  assert.equal(ctx.rollDay('2026-12-10'), true); assert.equal(ctx.get().day, '2026-12-10');
  assert.equal(ctx.get().sheet, null);   // yesterday's edit sheet is closed, not saved into today
  assert.match(lift(src('ui4/p3f.js'), 'export function submit(name, form) {'), /rollDay\(\)/);
  ctx.set({ day: '2026-12-05', opened: '2026-12-09' });         // the person went back to the 5th on purpose
  assert.equal(ctx.rollDay('2026-12-10'), false); assert.equal(ctx.get().day, '2026-12-05');
  ctx.set({ day: '2026-12-10', opened: '2026-12-10' });
  assert.equal(ctx.rollDay('2026-12-10'), false);
});

test('client 21: a long route keeps its first and last points and is thinned evenly', () => {
  const code = lift(src('ui4/p3r.js'), 'export function thinRoute(pts, max = 6000) {').replace('export ', '') + '\nthis.thinRoute=thinRoute;';
  const ctx = {}; vm.runInNewContext(code, ctx);
  const pts = Array.from({ length: 20001 }, (_, i) => [i, i]);
  const out = ctx.thinRoute(pts);
  assert.equal(out.length, 6000); assert.deepEqual(out[0], [0, 0]); assert.deepEqual(out.at(-1), [20000, 20000]);
  const short = [[1, 1], [2, 2]]; assert.equal(ctx.thinRoute(short), short);
});

test('client 3: a camera that finishes starting after the camera was closed, or after a second flip, is turned off', async () => {
  const cam = src('ui4/storycam.js');
  // v4.5.0: start() also uses the warm stream and zoom helpers; stand-ins with no warm stream and no zoom
  const code = 'let st = null;\nlet warm = null; function dropWarm() {} const live = () => false; function zoomStops() { return { hw: false, stops: [1, 2] }; } function repaintZoom() {}\n' + lift(cam, 'function stopStream() {') + '\nlet camGen = 0;\n' + lift(cam, 'async function start() {') + '\nthis.start=start; this.set=v=>{st=v;};';
  const stopped = [], resolvers = [];
  const mkStream = (n) => ({ n, getTracks: () => [{ stop: () => stopped.push(n) }] });
  const video = { classList: { toggle() {} }, play: async () => {} };
  const ctx = { navigator: { mediaDevices: { getUserMedia: () => new Promise((r) => resolvers.push(r)) } }, paint() {} };
  vm.runInNewContext(code, ctx);
  const s1 = { facing: 'user', el: { querySelector: () => video } }; ctx.set(s1);
  const p1 = ctx.start(); const p2 = ctx.start();                // double flip: two starts in flight
  resolvers[1](mkStream(2)); await p2; resolvers[0](mkStream(1)); await p1;
  assert.deepEqual(stopped, [1]); assert.equal(s1.stream.n, 2);   // the old one is stopped, the newest is kept
  const p3 = ctx.start(); ctx.set(null); resolvers[2](mkStream(3)); await p3;  // closed while starting
  assert.ok(stopped.includes(3));
  // an older start that fails does not paint an error over the newer one
  const rejecters = []; ctx.navigator.mediaDevices.getUserMedia = () => new Promise((_, rej) => rejecters.push(rej));
  let painted = 0; ctx.paint = () => { painted++; };
  const s2 = { facing: 'user', el: { querySelector: () => video } }; ctx.set(s2);
  const q1 = ctx.start(); const q2 = ctx.start();
  rejecters[0](Object.assign(new Error('busy'), { name: 'NotReadableError' })); await q1;
  assert.equal(painted, 0); rejecters[1](new Error('x')); await q2; assert.equal(painted, 1);
});

test('client 14 and 18: updates wait for a run or workout; closing the timer any way stops it; beeps close their audio', () => {
  assert.match(lift(app, 'function liveFlow(){'), /P3\.liveNow\(\)/);
  assert.match(app, /controllerchange',\(\)=>\{if\(reloading\|\|!view\.updateReady\)return;if\(liveFlow\(\)\)/);
  assert.match(app, /if\(a==='reload'\)\{if\(liveFlow\(\)\)/);
  const p3 = src('ui4/p3.js'); assert.match(p3, /export const liveNow = \(\) => \{ try \{ return R\.isLive\(\) \|\| W\.isLive\(\);/);
  assert.match(src('ui4/p3r.js'), /export const isLive = \(\) => !!\(active\(\) \|\| \(run && run\.status === 'pre'\)\);/);
  const wl = /export const isLive = \(now = Date\.now\(\)\) => [^\n]*/.exec(src('ui4/p3w.js'))[0].replace('export ', '');
  const wc = { w: null }; vm.runInNewContext('var w;' + wl + ';this.isLive=isLive;this.setW=v=>{w=v;};', wc);
  wc.setW({ startedAt: 1000 }); assert.equal(wc.isLive(1000 + 3600e3), true); assert.equal(wc.isLive(1000 + 9 * 3600e3), false);
  assert.doesNotMatch(app, /reloadAfter/);
  assert.match(lift(app, 'function renderLayer(){'), /if\(tmr&&!\(view\.sheet&&view\.sheet\.type==='timer'\)\) stopTmr\(\);/);
  assert.match(lift(app, 'function tmrBeep(){'), /a\.close\(\)/);
});

test('security 4: the moderation tool suspends the author of the reported item, not the person the reporter named', async () => {
  const SF = await import(new URL('../../src/ui4/safety.js', import.meta.url));
  const code = lift(src('ui4/p7x.js'), 'export async function reportedAuthor(r, get) {').replace('export ', '') + '\nthis.reportedAuthor=reportedAuthor;';
  const ctx = { SF, fb: () => null }; vm.runInNewContext(code, ctx);
  const docs = { 'chats/c1/messages/m1': { from: 'realAuthor1' }, 'clubs/k1': { by: 'clubOwner1' }, 'public/postAuthor1/events/e1': { text: 'x' } };
  const get = async (p) => docs[p] || null;
  assert.equal(await ctx.reportedAuthor({ chat: 'c1', msg: 'm1', about: 'innocentUser' }, get), 'realAuthor1');
  assert.equal(await ctx.reportedAuthor({ chat: 'kclub', msg: 'k1', about: 'innocentUser' }, get), 'clubOwner1');
  assert.equal(await ctx.reportedAuthor({ chat: 'post', msg: 'public/postAuthor1/events/e1', about: 'innocentUser' }, get), 'postAuthor1');
  assert.equal(await ctx.reportedAuthor({ chat: 'c1', msg: 'gone', about: 'innocentUser' }, get), '');   // deleted: can't tell
  // a person, a group or a challenge: the reporter picks it, or the creator may not be who filled it, so it is a claim to check
  assert.equal(await ctx.reportedAuthor({ chat: 'nearby', msg: '', about: 'nearbyUser1' }, get), '');
  assert.equal(await ctx.reportedAuthor({ chat: 'profile', msg: 'someone1', about: 'someone1' }, get), '');
  docs['chats/grp1'] = { createdBy: 'creator1' };
  assert.equal(await ctx.reportedAuthor({ chat: 'group', msg: 'grp1', about: 'x1' }, get), '');
  assert.equal(await ctx.reportedAuthor({ chat: 'post', msg: 'public/ghost1/events/e9', about: 'x1' }, get), '');   // the post is gone
  const o = src('ui4/p7o.js');
  assert.match(o, /const target = \(r, v\) => v\.who \|\| \(SF\.uidOk\(r\.about\) \? r\.about : ''\);/);
  assert.match(lift(o, 'REG.clicks.ounsusp = async b => {'), /X\.unsuspend\(who\)/);
  assert.match(lift(o, 'REG.clicks.osusp = async b => {'), /body: 'Account ' \+ who/);
  assert.match(lift(src('ui4/p7o.js'), 'REG.clicks.osusp = async b => {'), /X\.markSuspended\(who, r\.id\)/);
});
