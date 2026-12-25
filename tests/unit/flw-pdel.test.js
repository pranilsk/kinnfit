// D-05 / D-31: a delete (post, comment, story) waits 8 s for Undo in page memory. A closed tab lost it, so the post stayed.
// Now a note is kept on the phone while it waits; Undo or commit removes it; a note left over runs exactly once at the next start.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const P2 = await import('../../src/ui4/p2.js');
const calls = [];
const gone = new Set();
const view = {}, social = { feed: [{ uid: 'me', id: 'e1' }, { uid: 'me', id: 'e2' }] };
const age = () => { const o = JSON.parse(store.get('kinn-pdel-me') || '{}'); for (const k in o) o[k].at -= 60000; store.set('kinn-pdel-me', JSON.stringify(o)); };
const A = {
  view, online: () => true, getU: () => ({ uid: 'me' }), getS: () => ({ cposts: [] }), getSocial: () => social, render() {}, renderLayer() {},
  ls: { get: () => null, set() {} }, toast() {}, saveUser() {},
  fb: { del: async p => { calls.push('del ' + p); }, get: async p => (gone.has(p) ? null : { id: p }) },
  deleteEvent: async p => { calls.push('event ' + p); },
  deleteComment: async (uid, id, cid) => { calls.push(`cmt ${uid}/${id}/${cid}`); },
};
P2.init(A);

test('a note is written while the delete waits and removed by Undo (dropDel)', () => {
  P2.noteDel('me/e1', { k: 'post', uid: 'me', id: 'e1' });
  assert.deepEqual(Object.keys(JSON.parse(store.get('kinn-pdel-me'))), ['me/e1']);
  P2.dropDel('me/e1');
  assert.equal(store.has('kinn-pdel-me'), false, 'Undo leaves nothing behind');
});

test('a note left by a closed tab runs once at the next start, then is gone', async () => {
  P2.noteDel('me/e2', { k: 'post', uid: 'me', id: 'e2' });
  P2.noteDel('gone:c9', { k: 'cmt', uid: 'ravi', id: 'p1', cid: 'c9' });
  P2.noteDel('me/s1', { k: 'story', uid: 'me', id: 's1' });
  age(); calls.length = 0;
  const [a, b] = [P2.replayPendingDeletes(), P2.replayPendingDeletes()]; // two starts racing: one run
  assert.equal(a, b);
  assert.equal(await a, 3);
  assert.ok(calls.includes('event public/me/events/e2'));
  assert.ok(calls.includes('cmt ravi/p1/c9'));
  assert.ok(calls.includes('event public/me/events/s1'));
  assert.equal(calls.filter(c => c.startsWith('event public/me/events/e2')).length, 1);
  assert.equal(store.has('kinn-pdel-me'), false);
  assert.ok(!social.feed.some(e => e.id === 'e2'), 'the deleted post leaves the feed');
  calls.length = 0;
  assert.equal(await P2.replayPendingDeletes(), 0, 'nothing runs twice');
  assert.equal(calls.length, 0);
});

test('a failed replay (offline-like error) keeps the note for the next start; a refused one drops it', async () => {
  const keep = A.deleteEvent;
  A.deleteEvent = async () => { throw Object.assign(new Error('unavailable'), { code: 'unavailable' }); };
  P2.noteDel('me/e3', { k: 'post', uid: 'me', id: 'e3' }); age();
  assert.equal(await P2.replayPendingDeletes(), 0);
  assert.ok(JSON.parse(store.get('kinn-pdel-me'))['me/e3'], 'kept');
  A.deleteEvent = async () => { throw Object.assign(new Error('denied'), { code: 'permission-denied' }); };
  age(); await P2.replayPendingDeletes();
  assert.equal(store.has('kinn-pdel-me'), false, 'refused = already gone');
  A.deleteEvent = keep;
});

test('every delayed delete writes the note and clears it on commit and Undo (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p2.js', import.meta.url), 'utf8');
  for (const k of ["noteDel(key,{k:'cmt',uid,id,cid})", "noteDel(key,{k:'post',uid,id})", "noteDel(key,{k:'story',uid,id:ev.id})"]) assert.ok(s.includes(k), k);
  assert.ok(s.includes('replayPendingDeletes(); /* D-05 */'), 'replayed at start (retryUnpublish runs 4 s after sign-in)');
  assert.equal(s.split("clearTimeout(t);delete k.pending[key];dropDel(key)").length - 1, 2, 'comment and story Undo');
  assert.ok(s.includes("clearTimeout(t); delete k.pending[key]; dropDel(key);"), 'post Undo');
});

test('review: a note younger than 15 s is left alone (another tab may still be in its Undo window)', async () => {
  calls.length = 0;
  P2.noteDel('me/e9', { k: 'post', uid: 'me', id: 'e9' });
  assert.equal(await P2.replayPendingDeletes(), 0);
  assert.equal(calls.length, 0, 'nothing sent');
  assert.ok(JSON.parse(store.get('kinn-pdel-me'))['me/e9'], 'note kept for later');
  P2.dropDel('me/e9');
});
test('review: a comment already gone is not deleted again (the count is never lowered twice)', async () => {
  calls.length = 0;
  gone.add('public/ravi/events/p1/comments/c7');
  P2.noteDel('gone:c7', { k: 'cmt', uid: 'ravi', id: 'p1', cid: 'c7' }); age();
  await P2.replayPendingDeletes();
  assert.ok(!calls.some(c => c.startsWith('cmt ')), 'no second batch with nc -1');
  assert.equal(store.has('kinn-pdel-me'), false, 'note dropped');
});
