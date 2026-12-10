// v4.2.5: text boxes sit on the iPhone keyboard; comments show at once while they send.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kbFrom, applyKb } from '../../src/ui4/core/keyboard.js';
import * as F from '../../src/ui4/feed.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');

test('K1: keyboard size comes from the visible part of the screen', () => {
  assert.deepEqual(kbFrom(812, { height: 500, offsetTop: 0 }), { open: true, h: 500, top: 0, kb: 312 });
  assert.deepEqual(kbFrom(812, { height: 500, offsetTop: 120 }), { open: true, h: 500, top: 120, kb: 192 }, 'iPhone scrolled the screen up');
  assert.deepEqual(kbFrom(812, { height: 500, offsetTop: 312 }), { open: true, h: 500, top: 312, kb: 0 }, 'iPhone scrolled the whole way to show the box');
  assert.equal(kbFrom(812, { height: 406, offsetTop: 0, scale: 2 }).open, false, 'pinch zoom is not a keyboard');
  assert.equal(kbFrom(812, { height: 790, offsetTop: 0 }).open, false, 'a small toolbar is not a keyboard');
  assert.equal(kbFrom(560, { height: 560, offsetTop: 0 }).open, false, 'Android shrinks the page itself');
  assert.equal(kbFrom(812, null).open, false);
});
test('K1: html gets kb-open and the sizes, and loses them when the keyboard closes', () => {
  const props = {}, cls = new Set();
  const root = { classList: { toggle: (c, on) => on ? cls.add(c) : cls.delete(c) }, style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: k => { delete props[k]; } } };
  applyKb(root, kbFrom(812, { height: 500, offsetTop: 0 }));
  assert.ok(cls.has('kb-open'));
  assert.deepEqual(props, { '--vvh': '500px', '--vvt': '0px', '--kbh': '312px' });
  applyKb(root, kbFrom(812, { height: 812, offsetTop: 0 }));
  assert.ok(!cls.has('kb-open'));
  assert.deepEqual(props, {});
});
test('K2: pages, chats, the comment box and sheets fit above the keyboard', () => {
  const css = src('style.css');
  assert.match(css, /html\.kb-open \.k-page\{top:var\(--vvt,0px\);bottom:auto;height:var\(--vvh,100dvh\);padding-bottom:0\}/);
  assert.match(css, /html\.kb-open \.k4-chatpage\{height:var\(--vvh,100dvh\)\}/);
  assert.match(css, /html\.kb-open \.k-composer\{bottom:var\(--kbh,0px\);padding-bottom:var\(--k-sp-2\)\}/);
  assert.match(css, /html\.kb-open \.k-sheet\{bottom:var\(--kbh,0px\)/);
  assert.match(src('app.js'), /try\{watchKeyboard\(window\);\}catch\(e\)\{\}/);
  assert.match(src('sw.js'), /'ui4\/core\/keyboard\.js'/);
});
test('C1: a comment that is still sending shows "Sending…" and no actions', () => {
  const o = { myUid: 'me', blocked: [], hidden: new Set(), show: new Set(), open: 'c1', face: () => '<i></i>', mask: t => t, when: () => 'now' };
  const h = F.commentHTML({ id: 'c1', from: 'me', name: 'Me', text: 'Nice one', at: 1, pending: true }, o);
  assert.match(h, /class="k-cmt is-pending"/);
  assert.match(h, /Sending…/);
  assert.ok(!h.includes('cmtdel'));
  assert.match(F.commentHTML({ id: 'c1', from: 'me', name: 'Me', text: 'Nice one', at: 1 }, o), /now/);
});
test('C1: the comment is added and the box cleared before the server write, and taken back if it fails', () => {
  const p = src('ui4/p2.js'), i = p.indexOf('export async function postComment'), body = p.slice(i, p.indexOf('function scrollCommentsEnd'));
  const shown = body.indexOf('c0[key].push(mineC)'), write = body.indexOf('await A.fb.batch');
  assert.ok(shown > 0 && write > shown, 'shown first, then written');
  assert.ok(body.includes("k.draft=''; k.err=''; A.renderLayer();"));
  assert.ok(body.includes('if(i>=0) l.splice(i,1);} if(!k.draft) k.draft=text;'), 'taken back on failure; newer typing is kept');
});
test('C2: only the same open post is updated in place, so the photo and the keyboard stay', () => {
  // v4.2.6: the comments sheet ('cmts') is updated in place the same way as the post page.
  // Speed 1.2 made this general: a sheet is updated in place while its kind and post (type|uid|id) stay the same.
  const a = src('app.js');
  assert.ok(a.includes("function layerKey(){const s=view.sheet;if(s)return [s.type,s.uid||'',s.id||''"));
  assert.ok(a.includes("if(had&&html&&key&&key===lastLayer&&view.sheet&&view.sheet.type!=='avcrop'){try{morph(L,html);}"));
});
test('C3: sending while comments are loading still shows the comment; a second send while one is sending says so', () => {
  const p = src('ui4/p2.js');
  assert.ok(p.includes('if(!Array.isArray(c0[key])) c0[key]=[]; c0[key].push(mineC);'));
  assert.ok(p.includes('Your last comment is still sending. Send this one in a moment.'));
  assert.ok(src('style.css').includes('html.kb-open #k3layer .k-sheet{max-height:calc(var(--vvh,100dvh) - 24px)}'));
});

// Behaviour: send a comment through postComment with a stub app.
import * as P2 from '../../src/ui4/p2.js';
function stubApp(write) {
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (f => setTimeout(f, 0));
  globalThis.document = globalThis.document || { getElementById: () => null, querySelector: () => null };
  const cache = {}, seen = [], busy = new Set();
  const app = {
    view: {}, getU: () => ({ uid: 'me' }), getS: () => ({}), getSocial: () => ({ feed: [], friends: [], pubs: {} }), online: () => true,
    myName: () => 'Me', hasBadWords: () => false, BAD_MSG: 'bad',
    busyStart: k => busy.has(k) ? false : (busy.add(k), true), busyEnd: k => busy.delete(k),
    cmtCache: () => cache, render: () => {}, saveUser: () => {}, sendNotif: () => {}, pushSend: () => {}, bumpC: () => {}, bumpStat: () => {},
    renderLayer: () => { const k = app.view.k2; seen.push({ draft: k.draft, err: k.err, list: (cache['me/p1'] || []).map(c => c.text + (c.pending ? ' (sending)' : '')) }); },
    fb: { batch: write, now: () => 0, inc: n => n, arrAdd: x => x }
  };
  P2.init(app);
  return { app, cache, seen };
}
const form = text => ({ dataset: { uid: 'me', id: 'p1' }, querySelector: () => ({ value: text }) });
test('C1 (behaviour): the comment shows as sending and the box clears before the server answers', async () => {
  let finish; const { app, cache, seen } = stubApp(() => new Promise(r => { finish = r; }));
  const sending = P2.postComment(form('Nice one'));
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(seen[0], { draft: '', err: '', list: ['Nice one (sending)'] }, 'shown and cleared while the write is still open');
  finish(); await sending;
  assert.deepEqual(cache['me/p1'].map(c => [c.text, !!c.pending]), [['Nice one', false]]);
  assert.equal(app.view.k2.draft, '');
});
test('C1 (behaviour): a failed send takes the comment back and puts the text back', async () => {
  const { app, cache } = stubApp(() => Promise.reject(new Error('offline')));
  app.view.k2 = undefined; cache['me/p1'] = [];
  await P2.postComment(form('Try this'));
  assert.deepEqual(cache['me/p1'], []);
  assert.equal(app.view.k2.draft, 'Try this');
  assert.match(app.view.k2.err, /Your text is kept/);
});
