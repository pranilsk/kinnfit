// v4.5.2 (11 Dec 2026, owner): "I only see my posts, and have to close and reopen the app to see my crew's".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const p2 = src('ui4/p2.js');
const code = p2.slice(p2.indexOf('let feedBusy=null, feedAgain=false;'), p2.indexOf('// A story lasts 24 hours')).replace(/^export /gm, '');

// The real feed loader, with stand-ins for the database. list(id, n) answers the n-th read of that person's posts.
function app(list, over) {
  const so = Object.assign({ friends: ['bob', 'cat'], feed: [], feedLoaded: false }, over), k = {}, retries = [], calls = {};
  const ctx = {
    U: () => ({ uid: 'me' }), SO: () => so, S: () => ({ blocked: [] }), K: () => k, isMuted: () => false, online: () => true, document: { hidden: false },
    amInClose: async () => false, listEvents: (id) => { calls[id] = (calls[id] || 0) + 1; return list(id, calls[id]); },
    readCache: () => [], saveCache() {}, dropOldStories() {}, shrinkOldPhotos() {}, feedAt: 0, A: { ls: { set() {} }, render() {}, loadMyEvents() {} },
    Date, Object, Set, Promise, String, Error, setInterval, clearInterval, clearTimeout,
    // Long waits (the 12 s limit, the retries) don't hold the test up: limits run at once, retries are kept for the test to run.
    setTimeout: (fn, ms) => { if (ms === 12000) return setTimeout(fn, 40); retries.push({ fn, ms }); return 0; },
  };
  vm.runInNewContext(code + ';this.loadFeed=loadFeed;this.wakeFeed=wakeFeed;', ctx);
  return { so, k, retries, calls, load: ctx.loadFeed, wake: ctx.wakeFeed, ctx, who: () => [...new Set(so.feed.map((e) => e.uid))].sort().join() };
}
const post = (id) => [{ id: 'p-' + id, at: id === 'me' ? 3 : 2, aud: 'crew' }];
const down = () => Promise.reject(new Error('unavailable'));
const saved = () => Promise.resolve(Object.assign([], { fromCache: true }));
const hang = () => new Promise(() => {});

for (const [name, bad] of [['fail', down], ['hang', hang], ['come back empty from the saved copy', saved]]) {
  test(`friends' reads that ${name}: Kin says so, tries again by itself, and then shows the crew`, async () => {
    const a = app((id, n) => (id === 'me' || n > 1 ? Promise.resolve(post(id)) : bad()));
    await a.load(true);
    assert.equal(a.who(), 'me'); assert.equal(a.k.feedPart, true); assert.equal(a.retries.length, 1); assert.equal(a.retries[0].ms, 4000);
    a.retries[0].fn(); await a.load(false);
    assert.equal(a.who(), 'bob,cat,me'); assert.equal(a.k.feedPart, false);
  });
}

test('a friend who could not be read keeps the posts already on screen', async () => {
  const a = app((id) => (id === 'cat' ? down() : Promise.resolve(post(id))));
  a.so.feed = [{ uid: 'cat', id: 'old', at: 1 }, { uid: 'bob', id: 'gone', at: 1 }]; a.so.feedLoaded = true;
  await a.load(true);
  assert.deepEqual([...a.so.feed.map((e) => e.uid + '/' + e.id)], ['me/p-me', 'bob/p-bob', 'cat/old']); // bob was read: his deleted post goes
  assert.equal(a.k.feedPart, false);
});

test('it gives up after four tries, and coming back to the app starts again', async () => {
  const a = app((id) => (id === 'me' ? Promise.resolve(post(id)) : down()));
  await a.load(true); for (let i = 0; i < 6 && a.retries[i]; i++) { a.retries[i].fn(); await a.load(false); }
  assert.deepEqual(a.retries.map((r) => r.ms), [4000, 15000, 60000, 180000]);
  a.wake(); await a.load(false); assert.equal(a.retries.length, 5);
});

test('coming back soon after a good load reads nothing', async () => {
  const a = app((id) => Promise.resolve(post(id))); await a.load(true); a.wake();
  assert.equal(a.calls.bob, 1); assert.equal(a.retries.length, 0);
});

test('nothing loads until the friends list is known', async () => {
  const a = app((id) => Promise.resolve(post(id)), { friendsReady: false });
  await a.load(true); assert.equal(a.so.feedLoaded, false);
  a.so.friendsReady = true; await a.load(true); assert.equal(a.who(), 'bob,cat,me');
  assert.match(src('app.js'), /social\.friendsReady=true;\n {4}social\.friends=/);
});

test('signing in as someone else mid-load never shows the first person’s feed', async () => {
  let go; const a = app((id) => (id === 'bob' ? new Promise((r) => { go = () => r(post('bob')); }) : Promise.resolve(post(id))));
  const run = a.load(true); a.ctx.U = () => ({ uid: 'other' }); go(); await run;
  assert.equal(a.so.feed.length, 0);
});

test('the database wrapper says when a read came from the phone’s saved copy', () => {
  assert.match(src('fb.js'), /outRows\.fromCache=fromSrv\.metadata\.fromCache;return outRows\}/);
});
