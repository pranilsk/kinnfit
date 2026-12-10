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
  const keep = /const KEEP_LS=\[[^\]]*\];/.exec(app)[0];
  const code = keep + '\n' + lift(app, 'function wipeLocal(st){') + '\nwipeLocal(store);';
  const m = new Map([['kinn-hcenter', '{"lat":1}'], ['kinn-pst', 'x'], ['kinn-feedc-abc', '[]'], ['kinn-run-abc', '{}'], ['kinn-prefill-email', 'a@b.c'],
    ['kinn-read-chat1', '1'], ['kinn-theme', 'dark'], ['kinn-rest-sound', '0'], ['other-app', 'stay']]);
  const store = { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, removeItem: (k) => m.delete(k) };
  vm.runInNewContext(code, { store, localStorage: store, sessionStorage: { removeItem() {} } });
  assert.deepEqual([...m.keys()].sort(), ['kinn-rest-sound', 'kinn-theme', 'other-app']);
  // both places that end a session use it
  assert.equal((app.match(/wipeLocal\(\);/g) || []).length, 2);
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
  ctx.set({ day: '2026-12-09', opened: '2026-12-09' });
  assert.equal(ctx.rollDay('2026-12-10'), true); assert.equal(ctx.get().day, '2026-12-10');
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
  const code = 'let st = null;\n' + lift(cam, 'function stopStream() {') + '\nlet camGen = 0;\n' + lift(cam, 'async function start() {') + '\nthis.start=start; this.set=v=>{st=v;};';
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
});

test('client 14 and 18: updates wait for a run or workout; closing the timer any way stops it; beeps close their audio', () => {
  assert.match(lift(app, 'function liveFlow(){'), /P3\.liveNow\(\)/);
  assert.match(app, /controllerchange',\(\)=>\{if\(reloading\|\|!view\.updateReady\)return;if\(liveFlow\(\)\)/);
  assert.match(app, /if\(a==='reload'\)\{if\(liveFlow\(\)\)/);
  const p3 = src('ui4/p3.js'); assert.match(p3, /export const liveNow = \(\) => \{ try \{ return R\.isLive\(\) \|\| W\.isLive\(\);/);
  assert.match(src('ui4/p3r.js'), /export const isLive = \(\) => !!\(run && \(run\.status === 'live' \|\| run\.status === 'paused' \|\| run\.status === 'pre'\)\);/);
  assert.match(lift(app, 'function renderLayer(){'), /if\(tmr&&!\(view\.sheet&&view\.sheet\.type==='timer'\)\) stopTmr\(\);/);
  assert.match(lift(app, 'function tmrBeep(){'), /a\.close\(\)/);
});

test('security 4: the moderation tool suspends the author of the reported item, not the person the reporter named', async () => {
  const SF = await import(new URL('../../src/ui4/safety.js', import.meta.url));
  const code = lift(src('ui4/p7x.js'), 'export async function reportedAuthor(r, get) {').replace('export ', '') + '\nthis.reportedAuthor=reportedAuthor;';
  const ctx = { SF, fb: () => null }; vm.runInNewContext(code, ctx);
  const docs = { 'chats/c1/messages/m1': { from: 'realAuthor1' }, 'clubs/k1': { by: 'clubOwner1' } };
  const get = async (p) => docs[p] || null;
  assert.equal(await ctx.reportedAuthor({ chat: 'c1', msg: 'm1', about: 'innocentUser' }, get), 'realAuthor1');
  assert.equal(await ctx.reportedAuthor({ chat: 'kclub', msg: 'k1', about: 'innocentUser' }, get), 'clubOwner1');
  assert.equal(await ctx.reportedAuthor({ chat: 'post', msg: 'public/postAuthor1/events/e1', about: 'innocentUser' }, get), 'postAuthor1');
  assert.equal(await ctx.reportedAuthor({ chat: 'c1', msg: 'gone', about: 'innocentUser' }, get), '');   // deleted: can't tell
  assert.equal(await ctx.reportedAuthor({ chat: 'nearby', msg: '', about: 'nearbyUser1' }, get), 'nearbyUser1');
  assert.match(lift(src('ui4/p7o.js'), 'REG.clicks.osusp = async b => {'), /X\.markSuspended\(who, r\.id\)/);
});
