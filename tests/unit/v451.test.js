// v4.5.1 (11 Dec 2026): bugs found by using the live app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(text, head) {
  const i = text.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = text.indexOf('{', i + head.length - 1), d = 0;
  for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}' && --d === 0) break; }
  return text.slice(i, j + 1);
}

// Run the real loadFeedNow with stand-ins; every friend's posts load or fail together.
async function load(fails, k) {
  const ctx = { U: () => ({ uid: 'me' }), SO: () => so, S: () => ({ blocked: [] }), K: () => k, isMuted: () => false, online: () => true,
    amInClose: async () => false, listEvents: async (id) => { if (fails) throw new Error('down'); return [{ id: 'e' + id, at: 5 }]; },
    readCache: () => [], saveCache() {}, dropOldStories() {}, feedAt: 0, feedRetryT: null, feedTries: 0, feedOkAt: 0, FEED_WAIT: 1000, FEED_SHOW_MAX: 5000, warmPhotos: async () => {}, shrinkOldPhotos() {}, within: (p) => p, retryFeedSoon() {}, setInterval, clearInterval, clearTimeout, A: { ls: { set() {} }, render() {}, loadMyEvents() {} }, Date, Object, Set, Promise, String, Error };
  const so = { friends: ['f1'], feed: [], feedLoaded: false };
  vm.runInNewContext(lift(src('ui4/p2.js'), 'async function loadFeedNow(force){') + '\nthis.run=loadFeedNow;', ctx);
  await ctx.run(true); return so;
}

test('a comment error is not a feed error: each has its own flag', async () => {
  const k = { err: 'You’re commenting fast. Wait a moment.', feedErr: false };
  await load(false, k);
  assert.equal(k.feedErr, false); assert.match(k.err, /commenting fast/); // loading the feed leaves the comment box's message alone
  const bad = { err: '', feedErr: false }; await load(true, bad);
  assert.equal(bad.feedErr, true); assert.equal(bad.err, '');
  const home = lift(src('ui4/p2.js'), 'export function homeHTML(){');
  assert.match(home, /else if\(k\.feedErr\) body=F\.feedErrorHTML\(\)/);
  assert.ok(!/k\.err\b/.test(home), 'Home never looks at the comment error');
});

test('every host the service worker fetches from is allowed by connect-src (the fonts were blocked)', () => {
  const csp = /Content-Security-Policy: (.+)/.exec(src('_headers'))[1], connect = /connect-src ([^;]+)/.exec(csp)[1].split(' ');
  const hosts = [...src('sw.js').matchAll(/url\.hostname === '([^']+)'/g)].map((m) => m[1]);
  assert.ok(hosts.includes('fonts.gstatic.com'));
  for (const h of hosts) assert.ok(connect.some((c) => c === 'https://' + h || (c.startsWith('https://*.') && h.endsWith(c.slice(9)))), h);
});

test('Share a win says what a post needs before you press Post', () => {
  assert.match(lift(src('app.js'), 'function achieveSheet(s){'), /Write something, or add a photo or an achievement\./); // v6.2.0 (SP-E3): words alone also post, so the hint says so
});

test('a quick tap on a different emoji counts; a double press on the same one counts once', async () => {
  const ev = { reactions: {} }, writes = []; let fail = false;
  const ctx = { U: () => ({ uid: 'me' }), online: () => true, findEv: () => ev, refreshViews() {}, setTimeout() {}, String,
    A: { busy: new Set(), toast() {}, sendNotif() {}, bumpStat() {}, bumpC() {}, fb: { update: async (p, o) => { writes.push(o['reactions.me']); if (fail) throw new Error('down'); }, del: async () => {} } } };
  vm.runInNewContext(lift(src('ui4/p2.js'), 'export async function react(uid,id,em){').replace('export ', '') + ';this.react=react;', ctx);
  await Promise.all([ctx.react('bob', 'e1', '🔥'), ctx.react('bob', 'e1', '🔥'), ctx.react('bob', 'e1', '👏')]);
  assert.deepEqual(writes, ['🔥', '👏']); assert.equal(ev.reactions.me, '👏');
  ctx.A.busy.clear(); fail = true; await ctx.react('bob', 'e1', '💪');
  assert.equal(ev.reactions.me, '👏'); // a failed write goes back to what it was
});
