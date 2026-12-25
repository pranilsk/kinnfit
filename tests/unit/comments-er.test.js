// v6.4.0 (owner): edit your own comment, and reply to a comment (one level, with the @name of the person answered).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const F = await import('../../src/ui4/feed.js');
const opts = (o = {}) => ({ myUid: 'me', blocked: [], hidden: new Set(), show: new Set(), face: () => '', when: () => '1m', mask: t => t, online: true, threads: new Set(), ...o });

test('edit: your own comment offers Edit in its menu; others\' comments do not', () => {
  const mine = { id: 'a', from: 'me', name: 'Me', text: 'Hi' }, theirs = { id: 'b', from: 'x', name: 'Ravi', text: 'Yo' };
  assert.ok(F.commentHTML(mine, opts({ open: 'a' })).includes('data-k2="cmtedit"'));
  assert.ok(!F.commentHTML(theirs, opts({ open: 'b', owner: true })).includes('data-k2="cmtedit"'), 'the post owner deletes, never edits');
  assert.ok(!F.commentHTML(mine, opts({ open: 'a', online: false })).includes('data-k2="cmtedit"'), 'offline: no Edit');
});

test('edit: in place with the words, Save and Cancel; an error keeps the words; Save is off while saving', () => {
  const c = { id: 'a', from: 'me', name: 'Me', text: 'Nice <b>run</b>' };
  let h = F.commentHTML(c, opts({ edit: 'a' }));
  assert.ok(h.includes('data-k2form="cmtedit"') && h.includes('id="k2cedit"') && h.includes('maxlength="280"'));
  assert.ok(h.includes('value="Nice &lt;b&gt;run&lt;/b&gt;"'), 'escaped');
  assert.ok(h.includes('data-k2="cmteditno"') && h.includes('>Cancel<') && h.includes('>Save<'));
  h = F.commentHTML(c, opts({ edit: 'a', editDraft: 'Changed', editErr: 'Couldn’t save', editBusy: true }));
  assert.ok(h.includes('value="Changed"') && h.includes('role="alert"') && h.includes('aria-invalid="true"') && h.includes('disabled aria-busy="true"'));
  assert.ok(!F.commentHTML({ ...c, from: 'x' }, opts({ edit: 'a' })).includes('k2cedit'), 'never someone else\'s');
});

test('edit: an edited comment shows a small "edited" mark', () => {
  assert.ok(F.commentHTML({ id: 'a', from: 'x', name: 'Ravi', text: 'Hi', edited: 5 }, opts()).includes('kf-cmtedited">edited<'));
  assert.ok(!F.commentHTML({ id: 'a', from: 'x', name: 'Ravi', text: 'Hi' }, opts()).includes('edited'));
});

test('edit: the controller writes only text and the server time, no notice, double-tap guarded; Esc cancels', () => {
  const p2 = read('ui4/p2.js');
  const fn = p2.slice(p2.indexOf('export async function saveCommentEdit'), p2.indexOf('function focusComposer'));
  assert.ok(fn.includes('{text,edited:A.fb.now()}'));
  assert.ok(!fn.includes('sendNotif') && !fn.includes('pushSend'), 'editing never notifies');
  assert.ok(fn.includes("A.busyStart(bk)") && fn.includes('A.busyEnd(bk)') && fn.includes('A.hasBadWords(text)'));
  assert.ok(p2.includes("if(name==='cmtedit') return saveCommentEdit(form);"));
  assert.ok(p2.includes("e.key==='Escape'&&(document.activeElement||{}).id==='k2cedit'") && p2.includes('e.stopPropagation(); cancelEdit()'));
  for (const n of ['cmtedit', 'cmteditno']) assert.equal(p2.split(`case '${n}':`).length, 2, n + ' used once (QA rule 22)');
});

test('reply: a reply shows the @name it answers; answering a reply names that person and stays in the thread', () => {
  const o = opts({ threads: new Set(['a']) });
  const c = [{ id: 'a', from: 'x', name: 'Ravi Kumar', text: 'Great run' }, { id: 'b', from: 'y', name: 'Asha', text: 'Agreed', re: 'a' },
    { id: 'c', from: 'z', name: 'Neel', text: 'Me too', re: 'a', rt: 'b' }, { id: 'd', from: 'x', name: 'Ravi', text: 'Thanks you', re: 'a', rt: 'm' }, { id: 'm', from: 'me', name: 'Me', text: 'Nice', re: 'a' }];
  const h = F.threadHTML(c, o);
  assert.ok(h.includes('<span class="kf-cmtat">@Ravi</span> Agreed'), 'a reply names the top comment\'s author');
  assert.ok(h.includes('<span class="kf-cmtat">@Asha</span> Me too'), 'a reply to a reply names that reply\'s author');
  assert.ok(h.includes('<span class="kf-cmtat">@you</span> Thanks you'), 'answering me says @you');
  assert.ok(h.includes('data-cid="c" data-re="a"'), 'replying to a reply joins the same thread');
  const byId = Object.fromEntries(c.map(x => [x.id, x]));
  assert.equal(F.replyTo({ id: 'q', from: 'z', re: 'a', rt: 'zz' }, byId, 'me'), 'Ravi', 'an unknown rt falls back to the top comment');
  assert.equal(F.replyTo({ id: 'q', from: 'x', re: 'a' }, byId, 'me'), '', 'no @name for answering yourself');
  assert.equal(F.replyTo({ id: 'q', from: 'z' }, byId, 'me'), '', 'a top comment has none');
});

test('reply: the controller sends re (the top comment) and rt (the reply answered); a new post forgets the reply bar', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(p2.includes("k.reTo={id:top,name:d.name||''}; k.reTo.rt=d.re?d.cid:'';"));
  assert.ok(p2.includes('at:A.fb.now()},rt?{rt}:{},re?{re}:{})}'), 'rt is written with the comment');
  assert.ok(/export function openPost[^]*?k\.reTo=null/.test(p2.slice(p2.indexOf('export function openPost'), p2.indexOf('function detailHTML'))));
});

test('reply: a deleted top comment leaves its replies under "Comment deleted", open, and they take no new replies', () => {
  const c = [{ id: 'b', from: 'y', name: 'Asha', text: 'Agreed', re: 'gone' }, { id: 'e', from: 'z', name: 'Neel', text: 'Fresh' }];
  const h = F.threadHTML(c, opts());
  assert.ok(h.includes('Comment deleted') && h.includes('Agreed') && h.includes('Fresh'));
  assert.ok(h.indexOf('Comment deleted') < h.indexOf('Agreed'));
  assert.ok(!h.slice(0, h.indexOf('Fresh')).includes('data-k2="cmtreply"'), 'no Reply under a deleted comment');
  assert.ok(h.slice(h.indexOf('Fresh')).includes('data-k2="cmtreply"'));
});

test('rules: replies must point at a real top comment on the same post; only the author edits, text and edited only', () => {
  const r = read('firestore.rules');
  assert.ok(r.includes("newData().keys().hasOnly(['from', 'name', 'text', 'at', 're', 'rt'])"));
  assert.ok(r.includes("comments/$(c)).data.get('re', '') == ''"));
  assert.ok(r.includes("changed().hasOnly(['text', 'edited']) && cmtText(newData().text) && newData().edited == request.time"));
  assert.ok(r.includes('resource.data.from == me()') && r.includes("allow update: if verified() && notSusp() && resource.data.from == me()"));
});

test('style: edit and reply bits have light/dark-safe tokens and 44 px targets', () => {
  const css = read('mono.css');
  assert.ok(css.includes('.kf-cmtat{') && css.includes('.kf-cmtedited{') && css.includes('.k-cmtedit-row .k-btn{min-height:44px}'));
  assert.ok(!/\.k-cmtedit[^{]*\{[^}]*border:1px/.test(css), 'no boxes');
});
