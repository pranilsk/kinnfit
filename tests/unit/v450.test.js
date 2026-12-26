// v4.5.0 (owner, 11 Dec 2026): Discover, people you may know, double-tap fire, report auto-hide and two-strike ban, camera zoom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as DS from '../../src/ui4/discover.js';
import * as SF from '../../src/ui4/safety.js';
import { zoomStops, zoomLabel, cropFor, WARM_MS } from '../../src/ui4/storycam.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(text, head) {
  const i = text.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = text.indexOf('{', i + head.length - 1), d = 0;
  for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}' && --d === 0) break; }
  return text.slice(i, j + 1);
}

test('Discover copies only crew wins, runs, workouts and photos from public accounts', () => {
  const o = { uid: 'alice', name: 'Alice', private: false, now: 1, exp: 2 };
  assert.deepEqual(DS.mirrorDoc({ kind: 'win', text: 'PR', aud: 'crew' }, o), { by: 'alice', name: 'Alice', kind: 'win', text: 'PR', at: 1, exp: 2, hide: false });
  assert.equal(DS.mirrorDoc({ kind: 'gym', text: 'Squat', aud: 'crew' }, o).kind, 'workout');
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', aud: 'close' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', aud: 'me' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'meal', text: 'x', aud: 'crew' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'story', text: 'x', aud: 'crew' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', aud: 'crew' }, Object.assign({}, o, { private: true })), null);
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', photo: 'data:image/jpeg;base64,A', aud: 'crew' }, o).photo, 'data:image/jpeg;base64,A');
  // security review: a story or a meal with a photo never gets a public copy; nor does a post hidden after reports
  assert.equal(DS.mirrorDoc({ kind: 'story', text: 'x', photo: 'data:image/jpeg;base64,A', aud: 'crew' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'meal', text: 'x', photo: 'data:image/jpeg;base64,A', aud: 'crew' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'selfie', text: 'x', photo: 'data:image/jpeg;base64,A', aud: 'crew' }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', aud: 'crew', hide: true }, o), null);
  assert.equal(DS.mirrorDoc({ kind: 'win', text: 'x', aud: 'crew', nf: 2 }, o).nf, 2); // review: an edit can't reset the report count
  // a run card's picture is a route map: the words go, the map does not
  const run = DS.mirrorDoc({ kind: 'win', text: 'Shared a run', photo: 'data:image/jpeg;base64,A', aud: 'crew' }, Object.assign({ id: 'run-123' }, o));
  assert.equal(run.text, 'Shared a run'); assert.equal('photo' in run, false);
  // v5.2.2: nothing shows Discover any more, so the app makes no copy at all (old copies still go when a post is deleted)
  const p2 = src('ui4/p2.js');
  assert.ok(p2.includes('export async function publishDiscover(){ return; }') && p2.includes('export async function unpublishDiscover(id)'));
});

test('Discover hides reported, blocked, expired and hidden-after-reports posts (but the author still sees theirs)', () => {
  const list = [
    { id: 'a_1', by: 'a', at: 5 }, { id: 'b_1', by: 'b', at: 9 }, { id: 'c_1', by: 'c', at: 7, hide: true },
    { id: 'me_1', by: 'me', at: 3, hide: true }, { id: 'd_1', by: 'd', at: 8 }, { id: 'e_1', by: 'e', at: 6, exp: 10 }, { id: 'f_1', by: 'f', at: 4 }];
  const out = DS.visible(list, { me: 'me', blocked: ['b'], hidden: ['f_1'], denied: new Set(['d']), now: 100 }).map(p => p.id); // d blocked me
  assert.deepEqual(out, ['a_1', 'me_1']);
});

test('people you may know: friends of friends, most mutual friends first, never me, friends, blocked or pending', () => {
  // the card lists only friends whose own account is public (a private person is never named on someone else's card)
  assert.deepEqual(DS.palsOf(['pubA1x', 'privB2', 'unknC3', 'bad/id'], { pubA1x: { private: false }, privB2: { private: true }, unknC3: {}, 'bad/id': { private: false } }), ['pubA1x']);
  assert.match(src('app.js'), /if\(S\.private===false\)\{ const pals=DS\.palsOf\(social\.friends,social\.pubs\);/);
  const pubs = { f1: { name: 'Ravi K', pals: ['xxxxxx', 'yyyyyy', 'me', 'f2'] }, f2: { name: 'Sara', pals: ['xxxxxx', 'zzzzzz', 'blk', 'pen', '../x'] }, f3: { name: 'Pri', pals: ['xxxxxx', 'yyyyyy'] } };
  const s = DS.suggest('me', ['f1', 'f2', 'f3'], pubs, { blocked: ['blk'], pending: ['pen'] });
  assert.deepEqual(s.map(x => x.uid), ['xxxxxx', 'yyyyyy', 'zzzzzz']); // short or odd ids are ignored
  assert.deepEqual(s[0].via, ['f1', 'f2', 'f3']);
  assert.equal(DS.mutualText(s[0].via, pubs), 'Ravi and 2 more');
  assert.equal(DS.mutualText(['f2'], pubs), 'Friends with Sara');
  assert.deepEqual(DS.suggest('me', ['f1'], pubs, { dismissed: ['xxxxxx', 'yyyyyy'] }).map(x => x.uid), []); // dismissed; 'me' and 'f2' are too short to be ids
  // the row scrolls sideways
  const css = src('style.css');
  assert.match(css, /\.k-sugg-row\{display:flex;[^}]*overflow-x:auto;[^}]*scroll-snap-type:x mandatory/);
});

test('double-tap: two taps on the same post within 320 ms and 28 px; a double-tap only adds fire, never swaps a reaction', () => {
  const p2 = src('ui4/p2.js');
  const ctx = {}; vm.runInNewContext('const DTAP_MS=320, DTAP_PX=28;\n' + lift(p2, 'export function isDoubleTap(prev,now){').replace('export ', '') + '\nthis.f=isDoubleTap;', ctx);
  const a = { key: 'u/1', t: 1000, x: 100, y: 100 };
  assert.equal(ctx.f(a, { key: 'u/1', t: 1250, x: 110, y: 95 }), true);
  assert.equal(ctx.f(a, { key: 'u/1', t: 1400, x: 100, y: 100 }), false);
  assert.equal(ctx.f(a, { key: 'u/2', t: 1100, x: 100, y: 100 }), false);
  assert.equal(ctx.f(a, { key: 'u/1', t: 1100, x: 160, y: 100 }), false);
  assert.equal(ctx.f(null, a), false);
  const fire = lift(p2, 'export function fireTap(post,uid,id,e){');
  assert.match(fire, /const cur=\(ev\.reactions\|\|\{\}\)\[u\.uid\];\n  if\(cur\)\{ if\(cur==='🔥'\) burst\(post,e\); return; \}/);
  assert.match(fire, /if\(!online\(\)\)\{ A\.toast\('Needs internet to react\.'\); return; \}/);
  assert.match(fire, /react\(uid,id,'🔥'\);/);
  assert.match(src('ui4/feed.js'), /data-fire-u="\$\{esc\(ev\.uid\)\}" data-fire-id="\$\{esc\(ev\.id\)\}"/);
  assert.match(p2, /document\.addEventListener\('pointerup',onPostTap,\{passive:true\}\);/);
});

test('reports are anonymous: the post keeps a count; the 3rd hides it (a Discover copy loses words and photo); a kept post stays', () => {
  const del = { del: 1 };
  assert.deepEqual(SF.flagUpdate({}, false, del), { nf: 1 });
  assert.deepEqual(SF.flagUpdate({ nf: 2 }, false, del), { nf: 3, hide: true });
  assert.deepEqual(SF.flagUpdate({ nf: 2, photo: 'p', text: 't' }, true, del), { nf: 3, hide: true, text: '', photo: del });
  assert.deepEqual(SF.flagUpdate({ nf: 5, hide: true }, true, del), { nf: 6 });
  assert.equal(SF.flagUpdate({ nf: 1, ok: true }, false, del), null);
  assert.equal(SF.flagUpdate(null, false, del), null);
  assert.equal(SF.flaggable('post', 'public/alice/events/e1'), true);
  assert.equal(SF.flaggable('discover', 'discover/alice_e1'), true);
  assert.equal(SF.flaggable('comment', 'public/alice/events/e1/comments/c'), false);
  assert.equal(SF.reportPath({ chat: 'discover', msg: 'discover/alice_e1' }), 'discover/alice_e1');
  assert.equal(SF.surfaceOf({ chat: 'discover' }), 'Discover post');
  // the report itself counts on the post and on its other copy, writing the reporter's private flag document in the same batch
  const x = src('ui4/p7x.js');
  assert.match(lift(x, 'export async function sendReport(o) {'), /if \(SF\.flaggable\(body\.chat, body\.msg\)\) \{ await flagReported\(body\.msg\); const tw = twinOf\(body\.msg\); if \(tw\) await flagReported\(tw\); \}/);
  assert.match(lift(x, 'export async function flagReported(path) {'), /await fb\(\)\.batch\(\[\{op: 'set', path: flag, data: \{at: fb\(\)\.now\(\)\}\}, \{op: 'update', path, data\}\]\)/);
  assert.ok(!/flags\./.test(lift(x, 'export async function flagReported(path) {')), 'no reporter id is written on the post');
});

test('strikes: each removal is one strike per item; the 2nd bans', () => {
  const p = 'public/alice/events/e1';
  assert.equal(SF.strikeRef('discover/alice_e1'), p); assert.equal(SF.strikeRef(p), p); // a Discover copy counts as its post
  const a = SF.nextStrikes(null, SF.strikeRef(p)); assert.deepEqual(a, { n: 1, refs: [p], ban: false });
  assert.deepEqual(SF.nextStrikes(a, SF.strikeRef('discover/alice_e1')), { n: 1, refs: [p], ban: false }); // the same post again is one strike
  assert.deepEqual(SF.nextStrikes(a, 'public/alice/events/e2'), { n: 2, refs: [p, 'public/alice/events/e2'], ban: true });
  const rw = lift(src('ui4/p7x.js'), 'export async function removeWithStrike(path, author, refId) {');
  assert.match(rw, /if \(!cur0\) \{ toast\('It was already removed\.'\); return \{ok: false, gone: true\}; \}/);
  assert.match(rw, /SF\.nextStrikes\(cur, SF\.strikeRef\(path\)\)/);
  const x = src('ui4/p7x.js');
  assert.match(lift(x, 'export async function removeWithStrike(path, author, refId) {'), /if \(s\.ban\) ops\.push\(\{op: 'set', path: 'suspended\/' \+ author[\s\S]*ops\.push\(del\);\n\s*await fb\(\)\.batch\(ops\);/); // v6.2.1 (SP-D6): the 2nd still bans, in the same save as the strike (QA swarm D-47: and as the removal)
  assert.match(src('ui4/auth.js'), /This account is banned/);
  // the other copy of a post goes with it, and comes back with it
  const ctx = {}; vm.runInNewContext(lift(x, 'export function twinOf(path) {').replace('export ', '') + '\nthis.t=twinOf;', ctx);
  assert.equal(ctx.t('public/alice/events/e1'), 'discover/alice_e1');
  assert.equal(ctx.t('discover/alice_e1'), 'public/alice/events/e1');
  assert.equal(ctx.t('chats/x/messages/y'), null);
});

test('camera: zoom stops follow what the lens offers; digital zoom keeps the centre; the stream is kept warm for a minute', () => {
  assert.deepEqual(zoomStops({ zoom: { min: 0.5, max: 10 } }), { hw: true, stops: [0.5, 1, 2, 3] });
  assert.deepEqual(zoomStops({ zoom: { min: 1, max: 8 } }), { hw: true, stops: [1, 2, 3, 5] });
  assert.deepEqual(zoomStops({ zoom: { min: 1, max: 1 } }), { hw: false, stops: [1, 2] });
  assert.deepEqual(zoomStops(null), { hw: false, stops: [1, 2] });
  assert.equal(zoomLabel(0.5), '.5×'); assert.equal(zoomLabel(2), '2×');
  assert.deepEqual(cropFor(4000, 3000, 2), { x: 1000, y: 750, w: 2000, h: 1500 });
  assert.deepEqual(cropFor(4000, 3000, 1), { x: 0, y: 0, w: 4000, h: 3000 });
  assert.equal(WARM_MS, 60000);
  const cam = src('ui4/storycam.js');
  assert.match(cam, /width: \{ ideal: 4096 \}, height: \{ ideal: 4096 \}/);
  assert.match(cam, /if \(warm && warm\.facing === me\.facing && live\(warm\.stream\)\)/);
  assert.match(cam, /if \(document\.visibilityState === 'hidden'\) \{ if \(st\) closeCam\(\); dropWarm\(\); \}/);
  assert.match(cam, /window\.addEventListener\('pagehide'/);
  assert.match(cam, /closeCam\(false\); o\.onFile\(new File\(\[b\]/); // after a photo the camera turns off at once
  assert.match(src('app.js'), /try\{SC\.dropWarm\(\);\}catch\(e\)\{\} await signOut\(\);/);
});

test('photos: posts and stories use the high-quality path (up to 1440 px, 210 KB, quality from 0.92)', () => {
  const app = src('app.js');
  assert.match(app, /const PHOTO_HQ=\{max:1440,maxBytes:210000\};/);
  // v6.2.0: the same qualities (92 down to 60 in steps of 4) are now searched by halving in ui6/post.js bestQuality, which
  // tests/unit/v620.test.js proves gives the same picture as this loop did; the quality still starts at 0.92.
  assert.match(lift(app, 'function bestFit(img,w,h,max,maxBytes){'), /POST\.bestQuality\(q=>cv\.toDataURL\('image\/jpeg',q\/100\),maxBytes\)/);
  assert.match(src('ui6/post.js'), /QUALITIES = \[92, 88, 84, 80, 76, 72, 68, 64, 60\]/);
  assert.equal((app.match(/shrinkImage\(f,\{hq:true,full:true,ratio:/g) || []).length, 2); // v5.0.2 (owner): full quality first (PHOTO_FULL), cropped (post square, story 9:16); after a day, PHOTO_HQ
  assert.match(src('firestore.rules'), /okPhoto\(newData\(\)\.photo, 220000\)/); // the 210 KB photo fits the rules' limit
});

test('portrait, Home card removed, frosted-glass popups', () => {
  assert.match(src('manifest.webmanifest'), /"orientation": "portrait"/);
  assert.match(src('index.html'), /<div id="kf-rotate" role="alert">/);
  assert.match(src('app.js'), /screen\.orientation\.lock\('portrait'\)/);
  const css = src('style.css');
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:500px\) and \(pointer:coarse\)\{\n  #kf-rotate\{display:flex;/);
  assert.match(css, /\.k-toast,\.toast,\.kf-toast\{background:color-mix\(in srgb,var\(--kf-surface\) 70%,transparent\);color:var\(--kf-label\);\n  -webkit-backdrop-filter:blur\(22px\)/);
  assert.ok(!/\$\{seg\}\$\{crew\}/.test(src('ui4/p2.js')), 'the Today crew card is gone from Home');
});

test('load test (300 friends): one feed load at a time; a forced reload asked for mid-load runs once after it', async () => {
  const p2 = src('ui4/p2.js');
  const wrap = p2.slice(p2.indexOf('let feedBusy=null, feedAgain=false;'), p2.indexOf('export const feedLoading='));
  let runs = 0, release = [];
  const ctx = { loadFeedNow: () => { runs++; return new Promise(r => release.push(r)); } };
  vm.runInNewContext(wrap.replace('export function loadFeed', 'function loadFeed') + '\nthis.loadFeed=loadFeed;', ctx);
  ctx.loadFeed(false); ctx.loadFeed(true); ctx.loadFeed(true); ctx.loadFeed(false); // redraws and the friends list while loading
  assert.equal(runs, 1);
  release.shift()(); await new Promise(r => setTimeout(r, 0));
  assert.equal(runs, 2); // the friends list arrived mid-load: exactly one more
  release.shift()(); await new Promise(r => setTimeout(r, 0));
  assert.equal(runs, 2);
  assert.match(p2, /else \{ loadFeed\(false\); return F\.skeletonHome\(F\.homeHeaderHTML\(\{bare:true,icons:A\.headerIcons\(\)\}\)\); \}/); // Home's redraws don't force reloads
  assert.match(lift(p2, 'async function amInClose(id){'), /const v=A\.fb\.get\(`public\/\$\{id\}\/close\/\$\{U\(\)\.uid\}`\)\.then\(d=>\{ if\(many\) closeSave\(id,!!d\); return !!d; \},\(\)=>\{delete closeMemo\[id\];return false;\}\);[^\n]*\n  closeMemo\[id\]=\{v,at:Date\.now\(\)\}; return v;/);
});
