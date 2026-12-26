// D-10: the rules now refuse a bare comment-count change. Every nc +1/-1 must carry ncid (the comment id) in the SAME batch as
// the comment create or delete. postComment (ui4/p2.js) and deleteComment (app.js, also used by the D-05 replay) are RUN here.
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

export function mkA(over = {}) {
  const batches = [], notifs = [], pushes = [], cache = {};
  const A = Object.assign({
    view: {}, online: () => true, getU: () => ({ uid: 'me' }), getS: () => ({}), getSocial: () => ({ feed: [], friends: ['ravi', 'asha'], pubs: {}, myEv: {} }),
    render() {}, renderLayer() {}, ls: { get: () => null, set() {} }, toast() {}, saveUser() {}, myName: () => 'Me Person',
    hasBadWords: () => false, busyStart: () => true, busyEnd() {}, cmtCache: () => cache, bumpC() {}, bumpStat() {},
    sendNotif: (to, id, data) => { notifs.push({ to, id, data }); }, pushSend: p => { pushes.push(p); },
    fb: { now: () => 'NOW', inc: n => ({ inc: n }), arrAdd: x => x, batch: async ops => { batches.push(ops); } },
  }, over);
  P2.init(A);
  return { A, batches, notifs, pushes, cache };
}
export const form = (uid, id, text) => ({ dataset: { uid, id }, querySelector: () => ({ value: text }) });

test('postComment sends nc +1 with ncid = the new comment id, in the same batch as the comment', async () => {
  const { batches } = mkA();
  await P2.postComment(form('ravi', 'p1', 'Nice run'));
  assert.equal(batches.length, 1);
  const ops = batches[0], set = ops.find(o => o.op === 'set' && o.path.includes('/comments/')), up = ops.find(o => o.op === 'update' && o.path === 'public/ravi/events/p1');
  assert.ok(set && up, 'comment create and count update in one batch');
  const cid = set.path.split('/comments/')[1];
  assert.deepEqual(up.data, { nc: { inc: 1 }, ncid: cid });
  assert.match(cid, /^[A-Za-z0-9_-]{1,40}$/);
});

test('deleteComment (app.js) sends nc -1 with ncid in the same batch as the delete', async () => {
  const batches = [];
  const ctx = vm.createContext({
    fb: { batch: async ops => { batches.push(ops); }, inc: n => ({ inc: n }), del: async () => {}, arrDel: x => x },
    U: { uid: 'me' }, cmtCache: {}, social: { feed: [] }, S: { myCmts: [] }, saveUser() {}, toast() {}, render() {}, renderLayer() {},
  });
  vm.runInContext(lift('async function deleteComment(') + '\nthis.f=deleteComment;', ctx);
  await ctx.f('ravi', 'p1', 'c123', true);
  const up = batches[0].find(o => o.op === 'update');
  assert.ok(batches[0].some(o => o.op === 'delete' && o.path === 'public/ravi/events/p1/comments/c123'));
  assert.deepEqual(JSON.parse(JSON.stringify(up.data)), { nc: { inc: -1 }, ncid: 'c123' }); // vm objects: compare by value
});

test('no bare nc change is left anywhere in src (every nc write names its comment)', () => {
  const files = ['src/app.js', 'src/ui4/p2.js'];
  for (const f of files) {
    const s = readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
    const hits = s.match(/nc:\s*(?:A\.)?fb\.inc\([^)]*\)[^}]*}/g) || [];
    for (const h of hits) assert.ok(/ncid:/.test(h), f + ': ' + h);
  }
});
