// v4.2.6: tapping Comment opens a sheet from the bottom with only the comments, not the whole post page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../../src/ui4/feed.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');
const base = (extra) => Object.assign({
  ev: { uid: 'bob', id: 'p1', kind: 'run', name: 'Bob', at: 1, cheers: 0, cmts: 0 },
  myUid: 'me', online: true, face: () => '<i></i>', when: () => 'now', owner: false,
  blocked: [], hidden: new Set(), show: new Set(), open: null, mask: t => t, err: '', draft: ''
}, extra);
const cmt = (id, text, extra) => Object.assign({ id, from: 'me', name: 'Me', text, at: 1 }, extra);

test('S1: the comments sheet shows only the comments and the comment box, not the post', () => {
  const h = F.commentsSheetHTML(base({ cmts: [cmt('c1', 'Great run'), cmt('c2', 'Keep going')] }));
  assert.match(h, /class="sheet k-cmtsheet" role="dialog" aria-modal="true"/);
  assert.match(h, /<h2 id="k2ct" tabindex="-1">Comments <span class="k-cmtcount">2<\/span><\/h2>/);
  assert.match(h, /data-act="closesheet" aria-label="Close comments"/);
  assert.ok(h.includes('Great run') && h.includes('Keep going'));
  assert.ok(h.indexOf('k-cmtscroll') < h.indexOf('k-composer'), 'the list scrolls above the box');
  assert.match(h, /<form class="k-composer" data-k2form="comment" data-uid="bob" data-id="p1"/);
  assert.ok(!h.includes('k-postpage') && !h.includes('k-post"'), 'no post card or post page');
});
test('S1: a comment still sending is not counted; no comments shows the empty line', () => {
  assert.match(F.commentsSheetHTML(base({ cmts: [cmt('c1', 'a'), cmt('c2', 'b', { pending: true })] })), /Comments <span class="k-cmtcount">1<\/span>/);
  const empty = F.commentsSheetHTML(base({ cmts: [] }));
  assert.match(empty, />Comments<\/h2>/);
  assert.match(empty, /No comments yet/);
  assert.match(F.commentsSheetHTML(base({ cmts: undefined })), /k-skel/, 'loading');
  assert.match(F.commentsSheetHTML(base({ online: false, cmts: [] })), /Needs internet to comment/);
});
test('S1: the full post page still has the post and the same comment box', () => {
  const h = F.postDetailHTML(base({ cmts: [cmt('c1', 'Great run')] }));
  assert.ok(h.includes('k-postpage'));
  assert.match(h, /<form class="k-composer" data-k2form="comment" data-uid="bob" data-id="p1"/);
  assert.ok(h.includes('data-k2="post"') && !h.includes('data-k2="cmts"'), 'inside the post page, Comment does not open a second sheet');
});
test('S2: Comment on a feed card opens the sheet; tapping the post opens the full page', () => {
  const f = src('ui4/feed.js'), p = src('ui4/p2.js'), a = src('app.js');
  assert.ok(f.includes(`data-k2="\${o.inDetail?'post':'cmts'}"`));
  assert.ok(p.includes("case 'cmts': if(st) closeStory(true); openPost(d.uid,d.id,'cmts'); return;"));
  assert.ok(p.includes("view().sheet={type:type==='cmts'?'cmts':'k2post',uid,id,ev:ev||undefined,gone:false};"));
  assert.ok(p.includes("case 'cmts': if(!s.uid) return ''; return detailHTML(s,true);"));
  assert.ok(a.includes("key===lastLayer&&view.sheet&&view.sheet.type!=='avcrop'){try{morph(L,html);}"), 'typing in the sheet keeps the same box (in-place update, speed 1.2)');
  assert.ok(p.includes("const sc=document.querySelector('#layer .k-cmtscroll');if(sc){sc.scrollTop=sc.scrollHeight;return;}"), 'a new comment scrolls into view');
});
test('S3: the sheet sits on the keyboard, and nothing shows through the see-through iPhone keyboard', () => {
  const css = src('style.css');
  assert.ok(css.includes('.k-cmtscroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;'));
  assert.ok(css.includes('.k-cmtsheet .k-composer{position:static;'));
  assert.ok(css.includes('.k-cmtsheet::after{content:"";position:absolute;left:0;right:0;top:100%;height:100vh;background:inherit;box-shadow:0 0 0 100vmax var(--kf-bg);clip-path:inset(0 -100vmax -100vmax -100vmax);pointer-events:none}'));
  assert.ok(css.includes('html.kb-open .k-cmtback{top:var(--vvt,0px);bottom:auto;height:var(--vvh,100dvh)}'), 'only the comments sheet moves with the keyboard');
  assert.ok(!css.includes('html.kb-open .sheet-back{'), 'other sheets are left as they were');
  assert.ok(css.includes('html.kb-open .k-cmtsheet{height:min(78dvh,640px,calc(var(--vvh,100dvh) - 16px))}'));
  assert.ok(css.includes('html.kb-open .k-page:not(.k3-dark):not(.k7-repbase){box-shadow:0 0 0 100vmax var(--k-bg)}'));
  assert.ok(css.includes('html.kb-open .k-page.k3-dark{box-shadow:0 0 0 100vmax var(--kf-imm-bg)}'));
});

// Behaviour: Delete, Report and Retry on a comment work inside the comments sheet (the review found them dead there).
import * as P2 from '../../src/ui4/p2.js';
test('S4 (behaviour): Delete, Report and Retry work in the comments sheet as on the post page', async () => {
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (f => setTimeout(f, 0));
  globalThis.document = globalThis.document || { getElementById: () => null, querySelector: () => null };
  for (const type of ['cmts', 'k2post']) {
    const calls = [], cache = { 'bob/p1': [] };
    const app = {
      view: { sheet: { type, uid: 'bob', id: 'p1' } }, getU: () => ({ uid: 'me' }), getS: () => ({}), getSocial: () => ({ feed: [], friends: [], pubs: {} }),
      online: () => true, cmtCache: () => cache, render: () => {}, renderLayer: () => {}, toast: () => {},
      toastAction: (msg) => calls.push('toast:' + msg), deleteComment: () => Promise.resolve(),
      openCommentReport: (u, i, c) => calls.push('report:' + [u, i, c].join('/')), loadComments: (u, i) => calls.push('load:' + u + '/' + i)
    };
    P2.init(app);
    await P2.click('cmtdel', { dataset: { cid: 'c1' } });
    await P2.click('cmtreport', { dataset: { cid: 'c1' } });
    await P2.click('cmtretry', { dataset: {} });
    assert.deepEqual(calls, ['toast:Comment deleted.', 'report:bob/p1/c1', 'load:bob/p1'], type);
    assert.equal(cache['bob/p1'], undefined, 'retry clears the cached comments');
    const k = app.view.k2; clearTimeout(k.pending['gone:c1'].t);
  }
});
