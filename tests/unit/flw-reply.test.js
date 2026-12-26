// D-35: a reply notified the post owner (or every friend who commented), never the person answered. Now a reply sends
// notifs/<answered author>/items/cm_<reply id>_<me> with ref '<post owner>/<post id>' (the rules check exactly that), the
// notice tap opens that post, and deleting the reply takes that notice back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(head) {
  const i = app.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = app.indexOf('{', i + head.length - 1), d = 0;
  for (; j < app.length; j++) { if (app[j] === '{') d++; else if (app[j] === '}' && --d === 0) break; }
  return app.slice(i, j + 1);
}
globalThis.document = globalThis.document || { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || (f => f());
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const P2 = await import('../../src/ui4/p2.js');

function mk(comments, key) {
  const notifs = [], pushes = [], cache = { [key]: comments.slice() };
  const A = {
    view: {}, online: () => true, getU: () => ({ uid: 'me' }), getS: () => ({}), getSocial: () => ({ feed: [], friends: ['ravi', 'asha'], pubs: {}, myEv: {} }),
    render() {}, renderLayer() {}, ls: { get: () => null, set() {} }, toast() {}, saveUser() {}, myName: () => 'Me Person',
    hasBadWords: () => false, busyStart: () => true, busyEnd() {}, cmtCache: () => cache, bumpC() {}, bumpStat() {},
    sendNotif: (to, id, data) => { notifs.push({ to, id, ref: data.ref }); }, pushSend: p => { pushes.push(p); },
    fb: { now: () => 'NOW', inc: n => ({ inc: n }), arrAdd: x => x, batch: async () => {} },
  };
  P2.init(A);
  return { A, notifs, pushes };
}
const form = (uid, id, text) => ({ dataset: { uid, id }, querySelector: () => ({ value: text }) });
const cidOf = n => n.id.split('_')[1];

test('reply on someone else\'s post: the answered author gets cm_<reply>_<me> with ref owner/post; the owner keeps theirs', async () => {
  const { A, notifs } = mk([{ id: 'c1', from: 'asha', text: 'hi' }], 'ravi/p1');
  A.view.k2 = undefined; P2.init(A);
  const k = (A.view.k2 = { hide: new Set(), cHide: new Set(), cShow: new Set(), pending: {}, threads: new Set(), reTo: { id: 'c1', rt: '' }, draft: '', err: '' });
  void k;
  await P2.postComment(form('ravi', 'p1', 'Thanks'));
  const toAsha = notifs.filter(n => n.to === 'asha'), toRavi = notifs.filter(n => n.to === 'ravi');
  assert.equal(toAsha.length, 1);
  assert.match(toAsha[0].id, /^cm_c[a-z0-9]+_me$/);
  assert.equal(toAsha[0].ref, 'ravi/p1');
  assert.equal(toRavi.length, 1); assert.equal(toRavi[0].ref, 'p1');
  assert.equal(cidOf(toAsha[0]), cidOf(toRavi[0]));
});

test('reply inside a thread goes to the author of the reply answered (rt), not the thread starter', async () => {
  const { A, notifs } = mk([{ id: 'c1', from: 'asha' }, { id: 'c2', from: 'kiran', re: 'c1' }], 'ravi/p1');
  A.view.k2 = { hide: new Set(), cHide: new Set(), cShow: new Set(), pending: {}, threads: new Set(), reTo: { id: 'c1', rt: 'c2' }, draft: '', err: '' };
  await P2.postComment(form('ravi', 'p1', 'Yes'));
  assert.deepEqual(notifs.filter(n => n.to !== 'ravi').map(n => [n.to, n.ref]), [['kiran', 'ravi/p1']]);
});

test('reply on my own post: only the answered author is told (no broadcast to every commenter)', async () => {
  const { A, notifs, pushes } = mk([{ id: 'c1', from: 'asha' }, { id: 'c3', from: 'ravi' }], 'me/p9');
  A.view.k2 = { hide: new Set(), cHide: new Set(), cShow: new Set(), pending: {}, threads: new Set(), reTo: { id: 'c1', rt: '' }, draft: '', err: '' };
  await P2.postComment(form('me', 'p9', 'Cheers'));
  assert.deepEqual(notifs.map(n => [n.to, n.id.slice(0, 3), n.ref]), [['asha', 'cm_', 'me/p9']]);
  assert.deepEqual(pushes.map(p => p.to), [['asha']]);
});

test('answering the post owner\'s own comment sends one notice, not two; answering myself sends none extra', async () => {
  const a = mk([{ id: 'c1', from: 'ravi' }], 'ravi/p1');
  a.A.view.k2 = { hide: new Set(), cHide: new Set(), cShow: new Set(), pending: {}, threads: new Set(), reTo: { id: 'c1', rt: '' }, draft: '', err: '' };
  await P2.postComment(form('ravi', 'p1', 'ok'));
  assert.equal(a.notifs.length, 1);
  const b = mk([{ id: 'c1', from: 'me' }], 'me/p2');
  b.A.view.k2 = { hide: new Set(), cHide: new Set(), cShow: new Set(), pending: {}, threads: new Set(), reTo: { id: 'c1', rt: '' }, draft: '', err: '' };
  await P2.postComment(form('me', 'p2', 'ok'));
  assert.equal(b.notifs.length, 0);
});

test('deleteComment takes back the reply notice sent to the answered author', async () => {
  const dels = [];
  const ctx = vm.createContext({
    fb: { batch: async () => {}, inc: n => ({ inc: n }), del: async p => { dels.push(p); }, arrDel: x => x },
    U: { uid: 'me' }, cmtCache: { 'ravi/p1': [{ id: 'c1', from: 'asha' }, { id: 'c5', from: 'me', re: 'c1' }] }, social: { feed: [] }, S: { myCmts: [] },
    saveUser() {}, toast() {}, render() {}, renderLayer() {},
  });
  vm.runInContext(lift('async function deleteComment(') + '\nthis.f=deleteComment;', ctx);
  await ctx.f('ravi', 'p1', 'c5', true);
  assert.ok(dels.includes('notifs/ravi/items/cm_c5_me'));
  assert.ok(dels.includes('notifs/asha/items/cm_c5_me'));
});

test('the notice tap reads a ref of owner/post (source)', () => {
  const i = app.indexOf("else if(n.kind==='comment'&&n.ref)");
  const ln = app.slice(i, app.indexOf('\n', i));
  assert.ok(ln.includes(".split('/')"), 'ref owner/post is split');
});
