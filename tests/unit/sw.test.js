// v4.2.1 speed: the service worker answers from the saved copy first and only goes to the network for files it has not saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../src/sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://kinnfit.com';

function load(saved) {
  const store = new Map(Object.entries(saved).map(([k, v]) => [new URL(k, ORIGIN + '/').href, v]));
  const handlers = {}, net = [];
  const key = (r, o) => { const u = new URL(typeof r === 'string' ? r : r.url, ORIGIN + '/'); if (o && o.ignoreSearch) u.search = ''; return u.href; };
  const cache = {
    match: async (r, o) => store.get(key(r, o)),
    put: async (r, v) => { store.set(key(r), v); },
    addAll: async () => {},
  };
  const ctx = {
    self: { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting() {}, clients: { claim() {} }, registration: {} },
    caches: { open: async () => cache, match: async (r, o) => store.get(key(r, o)), keys: async () => [], delete: async () => true },
    location: { origin: ORIGIN },
    fetch: async (req) => { net.push(req.url); return { ok: true, body: 'net:' + req.url, clone() { return this; } }; },
    Request: class { constructor(r, o) { this.url = typeof r === 'string' ? r : r.url; this.mode = (typeof r === 'object' && r.mode) || 'cors'; Object.assign(this, o || {}); } },
    Response: { error: () => 'ERROR' },
    URL, Promise, setTimeout, clearTimeout, console,
  };
  vm.runInNewContext(SRC, ctx);
  const go = (url, mode) => new Promise((res) => {
    const request = { url: new URL(url, ORIGIN + '/').href, method: 'GET', mode: mode || 'cors' };
    handlers.fetch({ request, respondWith: (p) => Promise.resolve(p).then(res) });
  });
  const raw = (request, onAnswer) => handlers.fetch({ request, respondWith: onAnswer });
  return { go, net, raw };
}

test('sw: a saved file opens from the phone with no network call', async () => {
  const s = load({ 'app.js?v=1': 'saved app', 'ui4/p2.js': 'saved p2' });
  assert.equal(await s.go('/app.js?v=1'), 'saved app');
  assert.equal(await s.go('/ui4/p2.js'), 'saved p2');
  assert.deepEqual(s.net, []);
});
test('sw: opening the app with ?as= or ?add= uses the saved page', async () => {
  const s = load({ './': 'saved index', 'index.html': 'saved index' });
  assert.equal(await s.go('/?add=ABC123', 'navigate'), 'saved index');
  assert.deepEqual(s.net, []);
});
test('sw: a file that is not saved comes from the network', async () => {
  const s = load({});
  const r = await s.go('/assets/3d/new.webp');
  assert.equal(r.body, 'net:https://kinnfit.com/assets/3d/new.webp');
  assert.equal(s.net.length, 1);
});
test('sw: Firebase and other sites are never touched', () => {
  const s = load({});
  let answered = false;
  s.raw({ url: 'https://firestore.googleapis.com/v1/x', method: 'GET', mode: 'cors' }, () => { answered = true; });
  assert.equal(answered, false);
  assert.deepEqual(s.net, []);
});
