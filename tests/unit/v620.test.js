// v6.2.0 (23-24 Dec 2026): the owner's four requests and the bugs found by the overnight check.
// Rules parts are in tests/rules/core.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as POST from '../../src/ui6/post.js';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const lift = (s, from, to) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf(to, i)); };

// ---------------- 1. Posting: a clear "Posting…", a Cancel that really cancels, and a faster photo ----------------
test('Posting: Cancel while the save is on its way deletes it, and nothing after the save runs', async () => {
  const src = read('ui4/p2.js'), code = lift(src, 'export async function publishEvent', '// v5.0.2 (owner): full-quality photos').replace('export async function', 'async function');
  const calls = []; let release;
  const fb = { set: p => { calls.push('set ' + p); return new Promise(r => { release = r; }); }, now: () => 'NOW' };
  const ctx = { A: { fb }, U: () => ({ uid: 'me' }), online: () => true, publishCity: async () => calls.push('city'), unpublishCity: () => calls.push('uncity'),
    bigPhotos: () => calls.push('big'), BIG_PHOTO: 9, publishDiscover: async () => calls.push('disc'), out: null };
  vm.runInNewContext(code + '\nthis.publishEvent = publishEvent;', ctx);
  const run = POST.newRun('win-p1', 0), go = ctx.publishEvent('win-p1', { kind: 'win', text: 'hi' }, { run, city: true });
  assert.equal(run.path, 'public/me/events/win-p1', 'the post being saved knows its place');
  const dels = POST.cancel(run, p => { calls.push('del ' + p); return Promise.resolve(); });
  assert.deepEqual(dels, ['public/me/events/win-p1']);
  release(); const r = await go;
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { ok: false, cancelled: true });
  assert.deepEqual(calls, ['set public/me/events/win-p1', 'del public/me/events/win-p1'], 'no city copy, no Discover, no big-photo note after Cancel');
  assert.equal(POST.settle(run), false, 'the composer does not go on to "Posted"');
});

test('Posting: no time limit that says "failed" while the post may still land', () => {
  const src = read('ui4/p2.js'), code = lift(src, 'export async function publishEvent', '// v5.0.2 (owner): full-quality photos');
  assert.ok(!/withTimeout|10000/.test(code), 'publishEvent waits for the real answer');
  const a = read('app.js');
  assert.match(a, /if\(view\.sheet&&view\.sheet\.posting\)\{armBack\(\);askCancelPost\(\);return;\}/, 'Back while posting asks first');
  assert.match(a, /a==='postcancel'\|\|\(a==='closesheet'&&view\.sheet&&view\.sheet\.posting\)/, 'the close button while posting asks first');
  assert.match(a, /e\.key==='Escape'&&view\.sheet&&view\.sheet\.posting/, 'Esc while posting asks first');
  assert.ok(a.includes("POST.cancel(run,p=>fb.del(p))"), 'Stop queues the delete at once (no slow reads first), so closing the app right after still holds');
  assert.ok(a.includes("if(run&&run.done){ P2.undoPost(run.id,!!run.ach); return; }") && a.includes("run.ach=true;"), 'Stop after the save finished takes it down again; an achievement stays and says so');
  assert.ok(a.includes("if(!s||!s.posting||askingStop)return; askingStop=true;"), 'Back or Cancel twice does not stack a second question');
  assert.equal((a.match(/if\(view\.sheet===s\)\{view\.sheet=null;renderLayer\(\);\}/g) || []).length, 2, 'a post that finishes late does not close another sheet');
  assert.ok(a.includes("function postFailed(s,r){if(r&&r.cancelled)return;if(view.sheet!==s)return;clearInterval(postTick);"), 'an old post coming back does not stop the new one\'s timer');
  assert.equal((a.match(/\$\{postingHTML\(s\)\}/g) || []).length, 2, 'both composers show the Posting screen');
  assert.ok(a.includes("if(busy.has('win')||s.posting)return;"), 'a second tap while posting does nothing');
});

test('Posting: the words while saving, and where you land after', () => {
  const run = POST.newRun('x', 1000);
  assert.equal(POST.stageText(run, 2000, true), 'Saving your post…');
  assert.equal(POST.stageText(run, 1000 + POST.SLOW_MS, true), 'Still posting. The connection is slow.');
  assert.match(POST.stageText(run, 2000, false), /offline.*Cancel/);
  assert.equal(POST.landing({ aud: 'crew' }), 'home'); assert.equal(POST.landing({ aud: 'close' }), 'home');
  assert.equal(POST.landing({ aud: 'me' }), 'me'); assert.equal(POST.landing({ saveOnly: true, aud: 'crew' }), 'me');
  assert.deepEqual(POST.localRow('me', 'win-1', { kind: 'win', text: 't', at: 'server' }, 5), { kind: 'win', text: 't', at: 5, uid: 'me', id: 'win-1' });
  const done = POST.newRun('y', 0); assert.equal(POST.settle(done), true); assert.deepEqual(POST.cancel(done, () => assert.fail('no delete')), [], 'a finished post is not "cancelled"');
  assert.equal(POST.mark(POST.newRun('z', 100), 'saved', 4100).marks.saved, 4000);
});

test('Posting: the new post shows at the top of Kin at once', () => {
  const src = read('ui4/p2.js'), code = lift(src, 'export function afterPost', 'export const audLabel').replace(/export (async )?function/g, '$1function');
  const so = { feed: [{ uid: 'a', id: 'old', at: 1 }], myEv: {} }, t = [];
  const ctx = { POST, SO: () => so, U: () => ({ uid: 'me' }), rememberAud: () => {}, feedAt: 1, setTimeout: () => {}, loadFeed: () => {}, F: { AUD: { crew: { label: 'Crew' } } },
    A: { loadMyEvents: () => {}, toastAction: (m) => t.push(m), render: () => {}, toast: () => {} }, unpublishDiscover: () => {}, unpublishCity: () => {} };
  vm.runInNewContext(code + '\nthis.afterPost = afterPost;', ctx);
  ctx.afterPost('win-9', 'crew', false, { kind: 'win', text: 'hello', aud: 'crew' });
  assert.equal(so.feed[0].id, 'win-9'); assert.equal(so.feed[0].uid, 'me'); assert.ok(so.myEv['win-9']); assert.deepEqual(t, ['Posted to Crew.']);
});

test('Photo: the best quality that fits is found in at most 5 tries (was 9), and it is the same picture as before', () => {
  const size = { 92: 900, 88: 800, 84: 700, 80: 600, 76: 500, 72: 400, 68: 300, 64: 200, 60: 100 };
  const linear = max => { for (const q of POST.QUALITIES) if (size[q] <= max) return q; return null; };
  for (const max of [50, 100, 150, 450, 640, 700, 799, 800, 900, 5000]) {
    const log = [], d = POST.bestQuality(q => 'x'.repeat(size[q]), max, log);
    assert.equal(d ? d.length : null, linear(max) ? size[linear(max)] : null, 'max ' + max);
    assert.ok(log.length <= 5, `max ${max}: ${log.length} encodes`);
  }
  const one = []; POST.bestQuality(q => 'x'.repeat(size[q]), 5000, one); assert.deepEqual(one, [92], 'a small picture: one encode, as before');
  assert.ok(read('app.js').includes("POST.bestQuality(q=>cv.toDataURL('image/jpeg',q/100),maxBytes)"));
});

// ---------------- 2. Stories: the page behind does not move ----------------
test('Stories: while a story is open, swipes and the wheel do not reach the page, and it is back where it was after', async () => {
  const { lockScroll } = await import('../../src/ui4/core/scrolllock.js');
  const on = {}, cls = new Set(), page = { scrollTop: 340 };
  const doc = { documentElement: { classList: { add: c => cls.add(c), remove: c => cls.delete(c) } }, body: { style: {} },
    querySelectorAll: () => [page], addEventListener: (k, f, o) => { on[k] = f; assert.equal(o.passive, false, k + ' can be stopped'); }, removeEventListener: k => { delete on[k]; } };
  const win = { scrollY: 1200, to: null, scrollTo(x, y) { this.to = y; } };
  const unlock = lockScroll(doc, win, '.k-sv-reply');
  assert.ok(cls.has('kf-locked')); assert.equal(doc.body.style.top, '-1200px', 'the page stays where it was on screen');
  const ev = (inside) => ({ target: { closest: s => inside && s === '.k-sv-reply' ? {} : null }, cancelable: true, stopped: false, preventDefault() { this.stopped = true; } });
  for (const k of ['touchmove', 'wheel']) { const a = ev(false), b = ev(true); on[k](a); on[k](b); assert.ok(a.stopped, k + ' on the story is stopped'); assert.ok(!b.stopped, k + ' in the reply box still works'); }
  page.scrollTop = 0; unlock();
  assert.ok(!cls.has('kf-locked')); assert.equal(doc.body.style.top, ''); assert.equal(win.to, 1200); assert.equal(page.scrollTop, 340, 'a profile behind is back at its place');
  assert.deepEqual(Object.keys(on), [], 'nothing is left listening'); unlock();
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("unlockPage=lockScroll(document,window,'.k-sv-reply,#layer');") && p2.includes('if(unlockPage){ unlockPage(); unlockPage=null; }'));
  assert.match(read('style.css'), /html\.kf-locked body\{position:fixed/);
});

// ---------------- 3. Who viewed my story ----------------
test('Story views: the owner sees each viewer once, newest first, without blocked people or themselves', () => {
  const src = read('ui4/p2.js'), code = lift(src, 'const tsMs=v=>', 'function viewsOf').replace('export function', 'function');
  const ctx = {}; vm.runInNewContext(code + '\nthis.viewersOf = viewersOf;', ctx);
  const out = ctx.viewersOf([{ uid: 'ann', at: 10 }, { uid: 'ben', at: 30 }, { uid: 'me', at: 40 }, { uid: 'cy', at: 20 }], { ann: { toMillis: () => 50 }, old: 5 }, 'me', ['cy']);
  assert.deepEqual(JSON.parse(JSON.stringify(out)), [{ uid: 'ann', at: 50 }, { uid: 'ben', at: 30 }, { uid: 'old', at: 5 }], 'one row each; viewers on the old app counted too');
});
test('Story views: a viewer writes only to the story\'s own list, never the "seen" field everyone can read; posts keep "seen"', () => {
  const p2 = read('ui4/p2.js'), paint = lift(p2, 'function paintStory', 'function bindHold');
  assert.ok(!paint.includes("'seen.'+"), 'no seen field on stories');
  assert.ok(p2.includes("A.fb.set(`public/${uid}/events/${id}/views/${me}`,{at:A.fb.now()},false)"));
  assert.ok(p2.includes("A.fb.list(`public/${me}/events/${id}/views`,{limit:500})"), 'the owner reads the list');
  assert.ok(read('app.js').includes("fb.list(path+'/views',{limit:200})"), 'deleting a story deletes its list');
  const SV = read('ui4/story.js'); assert.ok(SV.includes('data-k2="storyviews"') && SV.indexOf('storyviews') < SV.indexOf('function footFriend'), 'only on your own story');
  assert.match(read('firestore.rules'), /match \/views\/\{vid\} \{\n[^]*?allow read: if verified\(\) && me\(\) == uid;/);
});

// ---------------- 4. Track: a history of walks and runs, with each route as an outline ----------------
test('Track history: a route is kept as a small outline (at most 40 points, first and last kept, shape kept)', async () => {
  const L = await import('../../src/ui4/log.js');
  const pts = []; for (let i = 0; i <= 2000; i++) { const a = i / 2000 * 2 * Math.PI; pts.push({ lat: 12.97 + 0.01 * Math.sin(a) + (i % 7) * 1e-7, lng: 77.59 + 0.01 * Math.cos(a) }); } // a 7 km loop with GPS jitter
  const o = L.outline(pts);
  assert.ok(o.length <= L.OUTLINE_MAX && o.length >= 12, o.length + ' points'); assert.deepEqual(o[0], pts[0]); assert.deepEqual(o[o.length - 1], pts[pts.length - 1]);
  assert.ok(Math.abs(L.routeLength(o) - L.routeLength(pts)) / L.routeLength(pts) < 0.05, 'the outline is the same loop');
  assert.ok(JSON.stringify(L.flatRoute(o)).length < 1200, 'small enough for the day log');
  assert.deepEqual(L.outline([pts[0]]), []); assert.equal(L.outline(pts.slice(0, 2)).length, 2); assert.deepEqual(L.outline(null), []);
  const line = []; for (let i = 0; i < 500; i++) line.push({ lat: 12.9 + i * 1e-5, lng: 77.5 }); assert.equal(L.outline(line).length, 2, 'a straight line needs two points');
});
test('Track history: saved runs carry the outline, History is on the start page, and each row shows its route or says why not', async () => {
  const src = read('ui4/p3r.js');
  assert.ok(src.includes("if (gps && spts.length > 1) raw.o = L.flatRoute(L.outline(spts));") /* SP-P4: from the route with "Hide start and end" applied */, 'new runs save the outline');
  assert.match(lift(src, 'function startPage()', 'function optsSheet()'), /K\.act\('r\.history'\)\}>\$\{icon\('clock', 18\)\}Past walks and runs/);
  assert.ok(src.includes("A().fb.get(`users/${U().uid}/routes/${a.id}`)"), 'older runs get theirs from the saved route');
  const fns = lift(src, 'export const outlineSVG', 'let outBusy').replace('export const', 'const') + lift(src, 'export function historyRowHTML', 'function historyPage').replace('export function', 'function');
  const L = await import('../../src/ui4/log.js');
  const ctx = { L, esc: s => s, icon: n => `[${n}]` }; vm.runInNewContext(fns + '\nthis.row = historyRowHTML;', ctx);
  const o = { title: '5.00 km run', day: 'Mon 21 Dec', act: 'data-x' };
  const withRoute = ctx.row({ dist: 5000, dur: 1500, min: 25 }, Object.assign({ outline: [{ lat: 1, lng: 1 }, { lat: 1.01, lng: 1.01 }] }, o));
  assert.match(withRoute, /<polyline points="[\d.]+,[\d.]+ [\d.]+,[\d.]+"/); assert.match(withRoute, /Mon 21 Dec · 25:00 · 5:00 \/km</);
  assert.match(ctx.row({ dist: 5000, dur: 1500, min: 25 }, Object.assign({ outline: null }, o)), /No route saved/);
  assert.match(ctx.row({ dist: 5000, dur: 1500, min: 25 }, Object.assign({ outline: null, loading: true }, o)), /Route loading/);
  assert.match(ctx.row({ dist: 0, min: 30 }, Object.assign({ outline: null }, o)), /30 min · No route \(timed\)/);
  assert.match(ctx.row({ dist: 5000, dur: 1500, min: 25 }, Object.assign({ outline: null, offline: true }, o)), /Route needs internet/);
  assert.ok(read('ui4/couples.js').includes('acts: [{kind, min}]'), 'a partner still sees only kind and minutes, never the outline');
});

// ---------------- Bugs found overnight ----------------
test('BUG-073: "Show more comments" loads more (it shared its name with the comment menu, which always won)', () => {
  const p2 = read('ui4/p2.js'), labels = [...p2.matchAll(/case '([a-z0-9]+)':/g)].map(m => m[1]);
  const k2 = lift(p2, 'export async function click', '\n}\n'), inK2 = [...k2.matchAll(/case '([a-z0-9]+)':/g)].map(m => m[1]);
  const dup = inK2.filter((x, i) => inK2.indexOf(x) !== i); assert.deepEqual(dup, [], 'every action name has one handler');
  assert.ok(read('ui4/feed.js').includes('data-k2="cmtloadmore">Show more comments'));
  assert.match(p2, /case 'cmtloadmore': if\(onPost\(sh\)\)\{b\.disabled=true;A\.loadComments\(sh\.uid,sh\.id,true\);\}/);
  assert.ok(labels.includes('cmtmore'), 'the comment menu keeps its name');
});
test('BUG-074: the phone\'s Back closes an open story and turns the camera off', () => {
  const a = read('app.js'), back = lift(a, 'function onPopBack(){', 'function enableBackGuard');
  assert.ok(back.includes('if(SC.camOpen()){SC.closeCam(false);armBack();return;}'), 'camera off at once, not kept warm');
  assert.ok(back.includes('if(P2.storyOpen()&&!view.sheet&&!view.confirm){P2.closeStory();armBack();return;}'), 'a sheet over the story closes first');
  assert.ok(back.indexOf('SC.camOpen()') < back.indexOf("if(view.tab&&view.tab!=='home')"), 'before Back changes the tab underneath');
  assert.ok(read('ui4/p2.js').includes('export const storyOpen=()=>!!st;'));
});
test('BUG-075: a double tap does not send a story reply twice, decline or block an invite twice, or make two groups', () => {
  const p2 = read('ui4/p2.js'), reply = lift(p2, 'async function sendReply(form){', 'async function storyDelete');
  assert.ok(reply.includes("if(!A.busyStart(bk)) return;") && reply.includes('finally{ A.busyEnd(bk); }'));
  const m = read('ui4/p4m.js');
  assert.match(m, /REG\.clicks\.ginvdecline = async b => \{ if \(b\.disabled\) return; const id = b\.dataset\.id;[^\n]*b\.disabled = true;[^\n]*catch \(e\) \{ b\.disabled = false;/);
  assert.match(m, /REG\.clicks\.ginvblock = async b => \{ if \(b\.disabled\) return;[^\n]*b\.disabled = true;/);
  assert.match(m, /REG\.submits\.mkgroup = async \(\) => \{\n  if \(st\.f\.gbusy\) return;/);
});
test('BUG-076: a camera photo says it is being prepared while it shrinks', () => {
  assert.ok(lift(read('app.js'), 'function openPostCam(mode){', 'function openStoryCam').includes("toast('Preparing your photo…');"));
});
test('Track history: a run whose route is missing is remembered, so it is not read again on every visit', () => {
  const src = read('ui4/p3r.js');
  assert.ok(src.includes("m[a.id] = o ? L.flatRoute(o) : [];") && src.includes("m[a.id].length >= 4 ? L.unflatRoute(m[a.id]) : null"));
  assert.ok(src.includes("catch (e) { if (!online()) break; outMem[a.id] = null; continue; }"), 'offline: try again later, not "No route"');
});
test('BUG-078: one weight save at a time, and a report notice that cannot open says so', async () => {
  const f = read('ui4/p3f.js'), code = lift(f, 'let weightBusy = false;', 'async function saveWeightNow');
  let runs = 0, release; const ctx = { saveWeightNow: () => { runs++; return new Promise(r => { release = r; }); } };
  vm.runInNewContext(code + '\nthis.saveWeight = saveWeight;', ctx);
  const a = ctx.saveWeight({}); ctx.saveWeight({}); assert.equal(runs, 1, 'Enter twice: one save, one question'); release(); await a;
  ctx.saveWeight({}); assert.equal(runs, 2, 'free again after it ends'); release();
  assert.ok(read('ui4/p6a.js').includes("else toast('That report is no longer available.');"));
});
test('BUG-077: editing a food entry or a set is saved in one batch, so it is never half done', () => {
  const a = read('app.js'), fn = lift(a, 'function dayEdit(k, field, oldItem, newItem){', 'const actRaw');
  assert.ok(fn.includes("fb.batch([{op:'set',path,data:{[field]:fb.arrDel(oldItem)},merge:true},{op:'set',path,data:{[field]:fb.arrAdd(newItem)},merge:true}])"));
  const f = read('ui4/p3f.js'), w = read('ui4/p3w.js');
  assert.ok(f.includes("A().dayEdit(k, 'food', old, nw);") && f.includes("A().dayEdit(k, 'food', nw, old);") && w.includes("A().dayEdit(k, 'sets', old, nw);"));
  assert.ok(!/dayWrite\(k, \{ (food|sets): A\(\)\.fb\.arrDel\((old|nw)\) \}\); A\(\)\.dayWrite/.test(f + w), 'no two-step edits left');
});

// ---------------- QA team pass on 6.2.0 (BUG-079 to BUG-083) ----------------
const viewsCtx = (list) => {
  const calls = { render: 0 }; const ctx = { A: { fb: { list }, ls: { get: () => null, set: () => {} }, av: () => '', renderLayer: () => { calls.render++; } },
    U: () => ({ uid: 'me' }), S: () => ({ blocked: [] }), SO: () => ({ pubs: {}, myEv: {} }), online: () => true, view: () => ({ sheet: { type: 'k2views', id: 's1' } }),
    F: { sheet: (t, b) => t + '|' + b }, esc: x => x, nm: x => x, ago: () => 'now', findEv: () => ({ at: 1000 }), st: null, paintStory: () => {}, isDenied: () => false, nameTried: new Set() };
  return { ctx, calls };
};
test('BUG-079: when the viewers list cannot load, it says so with Retry, never "Nobody has opened this story yet"', async () => {
  const src = read('ui4/p2.js'), code = lift(src, 'let viewed=null;', 'function bindHold').replace('export function viewersOf', 'function viewersOf');
  const { ctx, calls } = viewsCtx(() => Promise.reject(new Error('unavailable')));
  vm.runInNewContext(code + '\nthis.loadViews = loadViews; this.sheet = viewsSheetHTML;', ctx);
  ctx.loadViews('s1'); await new Promise(r => setTimeout(r, 5));
  const html = ctx.sheet({ id: 's1' });
  assert.ok(!html.includes('Nobody has opened'), html); assert.ok(/Couldn.t load/.test(html) && html.includes('storyviewsretry'), html);
  assert.ok(calls.render >= 1, 'the open sheet is redrawn, so it does not stay on "Loading…"');
});
test('BUG-083: a story posted again with the same id does not show the viewers of the old one', () => {
  const src = read('ui4/p2.js'), code = lift(src, 'export function viewersOf', 'function viewsOf').replace('export function', 'function');
  const ctx = {}; vm.runInNewContext('const tsMs=v=>+v||0;\n' + code + '\nthis.viewersOf = viewersOf;', ctx);
  const got = ctx.viewersOf([{ uid: 'a', at: 500 }, { uid: 'b', at: 2000 }], {}, 'me', [], 1000);
  assert.deepEqual(JSON.parse(JSON.stringify(got)), [{ uid: 'b', at: 2000 }]);
  assert.ok(src.includes('viewersOf(c&&c.list,ev&&ev.seen,U().uid,S().blocked,tsMs(ev&&ev.at)'));
});
test('BUG-080: Undo says "removed" only when the delete worked; otherwise the post stays and it says so', async () => {
  const src = read('ui4/p2.js'), code = lift(src, 'export async function undoPost', 'export const audLabel').replace('export async function', 'async function');
  const toasts = [], so = { feed: [{ uid: 'me', id: 'p1' }], myEv: { p1: {} } };
  const ctx = { A: { deleteEvent: () => Promise.reject(new Error('offline')), render: () => {}, toast: t => toasts.push(t) }, U: () => ({ uid: 'me' }), SO: () => so, unpublishDiscover: () => {}, unpublishCity: () => {}, undone: new Set() };
  vm.runInNewContext(code + '\nthis.undoPost = undoPost;', ctx);
  await ctx.undoPost('p1', false);
  assert.equal(so.feed.length, 1, 'the post is kept'); assert.ok(toasts.length === 1 && /Couldn.t remove/.test(toasts[0]), toasts.join());
});
test('BUG-081: Past walks and runs waits for older days instead of saying "none", and shows more than 80', () => {
  const page = lift(read('ui4/p3r.js'), 'function historyPage()', 'async function openDetail');
  assert.ok(page.includes('S().olderDone') && page.includes('Loading your walks and runs'), 'loading, not empty, while older days arrive');
  assert.ok(page.includes("K.act('r.histmore')") && read('ui4/p3r.js').includes("case 'r.histmore':"), 'Show more');
  assert.ok(/histWait \|\| 0\) < 20/.test(page), 'the wait for older days is time-limited');
});
test('BUG-082: a cancelled post answering late does not unlock the next post (no double post)', () => {
  const app = read('app.js');
  assert.equal(app.split("postFailed(s,r);if(!run.cancelled)busy.delete('win');return;").length - 1, 2);
  assert.ok(!app.includes("postFailed(s,r);busy.delete('win');return;"));
});
test('BUG-085: closing a story puts the page back where it was (focus on the story ring must not scroll to the top)', () => {
  const close = lift(read('ui4/p2.js'), 'export function closeStory(silent){', 'function onKey(e)');
  assert.ok(close.includes('o.focus({preventScroll:true})'), 'focus without scrolling');
  assert.ok(!/o\.focus\(\)/.test(close));
});
test('BUG-086: Edit set closes its sheet and says "Set updated." (a comment had hidden those statements)', () => {
  const line = read('ui4/p3w.js').split('\n').find(l => l.includes("A().dayEdit(k, 'sets', old, nw)"));
  const code = line.replace(/\/\/.*$/, '');
  assert.ok(code.includes('g.sheet = null') || read('ui4/p3w.js').split('\n').some(l => /^\s*g\.sheet = null; draw\(\); A\(\)\.toast\('Set updated\.'\);/.test(l)), line);
});
test('Posting overlay: Cancel gets the focus, and the status line is only rewritten when its words change', () => {
  const sp = lift(read('app.js'), 'function startPosting(s,id,evd){', 'function stopPosting');
  assert.ok(sp.includes(".kf-posting [data-act=postcancel]") && sp.includes('focus({preventScroll:true})'), 'focus moves to Cancel');
  assert.ok(sp.includes('if(l&&l.textContent!==t)l.textContent=t;'), 'no re-announcing every second');
});
test('Group invite Block: if blocking fails, the button comes back and says so (not stuck off)', () => {
  const l = read('ui4/p4m.js').split('\n').find(x => x.startsWith('REG.clicks.ginvblock'));
  assert.ok(l.includes("catch (e) { b.disabled = false; toast('Couldn’t block. Try again.'); }"), l);
});
test('BUG-089: Block on a group invite without internet says so instead of hanging; a post save that throws never leaves "Posting…" up; Undo twice removes once', () => {
  const l = read('ui4/p4m.js').split('\n').find(x => x.startsWith('REG.clicks.ginvblock'));
  assert.ok(l.includes("if (!online()) { toast('Needs internet.'); return; }"), l);
  const app = read('app.js');
  assert.equal(app.split(".catch(()=>({ok:false}));if(!r.ok||!POST.settle(run))").length - 1, 2, 'both post saves catch');
  const u = lift(read('ui4/p2.js'), 'export async function undoPost', 'export const audLabel');
  assert.ok(u.includes('if(undone.has(id)) return; undone.add(id);'), 'once');
});

// ---------------- Second pass, the six high bugs (owner: "Fix the 6 first", 24 Dec 2026) ----------------
test('BUG-090: a sent story reply leaves the box empty, so a second tap does not send it again', async () => {
  const code = lift(read('ui4/p2.js'), 'async function sendReply(form){', 'async function storyDelete');
  const inp = { value: 'Second reply', focus() {} }, sent = [], busy = new Set();
  const ctx = { st: { reply: '' }, document: { getElementById: id => id === 'k2sr' ? inp : null }, online: () => true, first: s => s, nm: () => 'Priya', out: null,
    A: { hasBadWords: () => false, busyStart: k => busy.has(k) ? false : (busy.add(k), true), busyEnd: k => busy.delete(k), sendDMQuiet: async (u, t) => { sent.push(t); }, toast() {} } };
  // the real redraw reads the box back first: that is what put the old text back
  ctx.paintStory = () => { const r = ctx.document.getElementById('k2sr'); if (r) ctx.st.reply = r.value; };
  vm.runInNewContext(code + '\nthis.sendReply = sendReply;', ctx);
  const form = { dataset: { uid: 'u002' }, querySelector: () => inp };
  await ctx.sendReply(form);
  assert.equal(inp.value, '', 'the box is empty after "Reply sent"');
  assert.equal(ctx.st.reply, '');
  await ctx.sendReply(form);
  assert.deepEqual(sent, ['Second reply'], 'a second tap sends nothing');
});
test('BUG-091: "A little about you" shows why "See my targets" did nothing (Lose fat at a low weight, or no date of birth)', async () => {
  const SETUP = await import('../../src/ui4/setup.js');
  const s = { step: 'body', goal: 'lose', sex: 'm', h: 175, w: 50, act: '1', err: {} };
  s.err = SETUP.checkBody(s, (w, h) => w / ((h / 100) ** 2), () => 57);
  assert.ok(s.err.goal, 'the goal check fails for this person');
  s.err.dob = 'We need your date of birth.';
  const h = SETUP.setupHTML(s, SETUP.stepsFor(true), {});
  assert.ok(h.includes(s.err.goal.replace(/’/g, '&#39;').slice(0, 30)) || h.includes('Lose fat isn'), 'the goal message is on this screen');
  assert.ok(h.includes('We need your date of birth.'), 'the date-of-birth message is on this screen');
  const plain = SETUP.setupHTML(Object.assign({}, s, { err: {} }), SETUP.stepsFor(true), {}), n = x => (x.match(/role="alert"/g) || []).length;
  assert.equal(n(h) - n(plain), 2, 'two messages, nothing else changed');
});
test('BUG-092: a run restored after the app closed starts GPS again on Resume, and the closed time adds no distance', async () => {
  const L = await import('../../src/ui4/log.js'), src = read('ui4/p3r.js');
  const resume = lift(src, 'function resume2() {', '\n'), onPos = lift(src, 'function onPos(pos) {', 'function startTiming');
  const calls = [];
  const ctx = { Date, L, run: null, draw: () => calls.push('draw'), announce: t => calls.push(t), watch: () => { calls.push('watch'); ctx.run.watchId = 7; },
    updateGps() {}, updateStats() {}, voiceCheck() {}, persist() {}, startTiming() {}, updateFinding() {} };
  vm.runInNewContext(resume + '\n' + onPos + '\nthis.resume2 = resume2; this.onPos = onPos;', ctx);
  // as recoverSaved builds it: paused, no watch running, GPS state "none"
  vm.runInNewContext('run = { kind: "walk", status: "paused", src: "gps", pts: [{ lat: 12.95, lng: 77.6, t: Date.now() - 3600e3, acc: 5 }], dist: 1200, pausedMs: 0, pausedAt: Date.now() - 3600e3, gps: { state: "none" } };', ctx);
  ctx.resume2();
  const run = vm.runInNewContext('run', ctx);
  assert.equal(run.status, 'live');
  assert.ok(calls.includes('watch'), 'GPS is started again');
  assert.equal(run.gps.state, 'finding', 'the screen shows it is looking for GPS, so "GPS lost" can show if it never comes');
  // first fix 2 km away (walked while the app was closed and the clock was paused): no distance for that gap
  ctx.onPos({ coords: { latitude: 12.968, longitude: 77.6, accuracy: 8 }, timestamp: Date.now() });
  assert.equal(run.dist, 1200, 'the closed time adds no distance');
  assert.equal(run.pts.length, 2, 'tracking goes on from here');
  ctx.onPos({ coords: { latitude: 12.9682, longitude: 77.6, accuracy: 8 }, timestamp: Date.now() + 20000 });
  assert.ok(run.dist > 1200 && run.dist < 1250, 'then each step counts again');
});
test('BUG-093: a new routine with the name of an old one is refused with a clear message; the old one is kept', async () => {
  const L = await import('../../src/ui4/log.js');
  const old = [{ id: 't1', name: 'Push day', ex: ['bench'] }, { id: 't2', name: 'Legs', ex: ['squat'] }];
  const r = L.addRoutine(old, { id: 't9', name: 'push DAY', ex: ['curl'] }, null);
  assert.equal(r.ok, false);
  assert.equal(r.field, 'name');
  assert.match(r.msg, /already have a routine called “Push day”/);
  assert.deepEqual(r.list.find(t => t.id === 't1').ex, ['bench'], 'the old routine is untouched');
  // editing keeps working, also with its own name; renaming an edited one onto another name is refused too
  assert.equal(L.addRoutine(old, { id: 't1', name: 'Push day', ex: ['dips'] }, 't1').ok, true);
  assert.equal(L.addRoutine(old, { id: 't1', name: 'Legs', ex: ['dips'] }, 't1').ok, false);
  // an edit whose routine was deleted elsewhere does not overwrite a different routine
  assert.equal(L.addRoutine(old, { id: 'gone', name: 'Legs', ex: ['x'] }, 'gone').ok, false);
  const src = read('ui4/p3w.js');
  assert.ok(lift(src, 'function saveTpl(form) {', 'function deleteTpl').includes("if (res.field === 'name') b.nameErr = res.msg;"), 'the message shows at the name field');
});
test('BUG-094: Back in the routine builder asks before throwing away a routine you started', async () => {
  const src = read('ui4/p3w.js'), back = lift(src, 'export function back() {', '\n}\n'), leave = lift(src, 'const bdSnap = ', '\nfunction saveTpl');
  assert.ok(back.includes("if (g.page === 'builder') { leaveBuilder(); return true; }"));
  const asked = [];
  const run = async (bd, typed, answer) => {
    const ctx = { g: { page: 'builder', bd }, draw() {}, document: { getElementById: id => id === 'k3tn' ? { value: typed } : null },
      confirmDialog: async o => { asked.push(o.title); return answer; }, JSON };
    vm.runInNewContext(leave + '\nthis.leaveBuilder = leaveBuilder;', ctx);
    await ctx.leaveBuilder(); return ctx.g;
  };
  let g = await run({ id: '', name: '', ex: [], orig: '{"name":"","ex":[]}' }, '', true);
  assert.equal(g.page, 'hub', 'nothing typed: leaves at once'); assert.equal(asked.length, 0);
  g = await run({ id: '', name: '', ex: ['bench', 'squat'], orig: '{"name":"","ex":[]}' }, 'Push day', false);
  assert.equal(asked.length, 1); assert.equal(g.page, 'builder', '"Keep editing" stays'); assert.deepEqual(g.bd.ex, ['bench', 'squat']);
  assert.equal(g.bd.name, 'Push day', 'the typed name is kept');
  g = await run({ id: 't1', name: 'Legs', ex: ['squat'], orig: '{"name":"Legs","ex":["squat"]}' }, 'Legs', true);
  assert.equal(asked.length, 1, 'an unchanged edit leaves without asking'); assert.equal(g.page, 'hub');
  assert.equal(src.split('orig: bdSnap(').length - 1, 2, 'a new routine and an edited one remember how they started');
});
