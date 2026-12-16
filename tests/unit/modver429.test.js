// v4.2.9: every module address carries the version, so an old copy held by a browser or by Cloudflare can never be
// mixed into a new release (BUG-005: Cloudflare served a 7-day-old p4x.js and the app stuck on the logo).
// Also: photos can't be saved through the long-press menu, right-click or dragging.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { guardPhotos } from '../../src/ui4/core/photo.js';

const SRC = new URL('../../src/', import.meta.url);
const read = (f) => readFileSync(new URL(f, SRC), 'utf8');
const VERSION = /const VERSION = '([^']+)'/.exec(read('app.js'))[1];
function walk(dir, out = []) {
  for (const n of readdirSync(new URL(dir, SRC))) {
    const rel = dir + n;
    if (statSync(new URL(rel, SRC)).isDirectory()) walk(rel + '/', out); else if (n.endsWith('.js')) out.push(rel);
  }
  return out;
}
const MODULES = ['fb.js', ...walk('ui4/'), ...walk('ui6/')];

function importMap() {
  const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(read('index.html'));
  assert.ok(m, 'index.html has an import map');
  return JSON.parse(m[1]).imports;
}

test('MV1: the import map gives every module (fb.js and all of ui4 and ui6) the current version', () => {
  const map = importMap();
  for (const f of MODULES) assert.equal(map['./' + f], './' + f + '?v=' + VERSION, f);
  assert.equal(Object.keys(map).length, MODULES.length, 'no entries for files that do not exist');
});

test('MV2: the import map comes before any module script or module preload', () => {
  const html = read('index.html');
  const at = html.indexOf('type="importmap"');
  assert.ok(at > 0 && at < html.indexOf('type="module"'));
  // v4.5.1: Cloudflare Pages sends modulepreload tags as a Link header, so the browser resolved the app's imports before
  // the import map existed. Plain preloads (with crossorigin, which Pages leaves alone) don't resolve imports.
  assert.ok(!/rel="modulepreload"/.test(html), 'no modulepreload: it makes Cloudflare defeat the import map');
  assert.match(html, /<link rel="preload" as="script" crossorigin="anonymous" href="fb\.js\?v=/, 'the preload uses the same versioned address as the import');
});

test('MV3: every module import is relative, so the import map applies to it', () => {
  for (const f of ['app.js', ...MODULES.filter((x) => x !== 'fb.js')]) {
    const src = read(f);
    const specs = [
      ...src.matchAll(/(?:^|[;\n}])\s*(?:import|export)\b[^'"`;]*?from\s*['"]([^'"]+)['"]/g), // import x from / export x from
      ...src.matchAll(/(?:^|[;\n}])\s*import\s*['"]([^'"]+)['"]/g), // import './x.js'
      ...src.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]/g), // import('./x.js')
    ];
    assert.ok(specs.length > 0 || f !== 'app.js', 'app.js has imports');
    for (const m of specs) {
      assert.match(m[1], /^\.\.?\//, f + ' imports ' + m[1]);
      assert.ok(!m[1].includes('?'), f + ': the version comes from the import map, not the import line');
    }
  }
});

function swInstall() {
  const added = [];
  const ctx = {
    self: { addEventListener: (t, fn) => { if (t === 'install') ctx.install = fn; }, skipWaiting() {}, clients: { claim() {} }, registration: {} },
    caches: { open: async () => ({ addAll: async (list) => { added.push(...list); } }) },
    Request: class { constructor(u, o) { this.url = u; Object.assign(this, o || {}); } },
    location: { origin: 'https://kinnfit.com' }, URL, Promise, console,
  };
  vm.runInNewContext(read('sw.js'), ctx);
  let wait; ctx.install({ waitUntil: (p) => { wait = p; } });
  return wait.then(() => added);
}

test('MV4: the service worker saves the versioned module addresses, fetched past every cache', async () => {
  const added = await swInstall();
  const urls = added.map((r) => r.url);
  const mods = urls.filter((u) => u.startsWith('ui4/') || u.startsWith('ui6/') || u.startsWith('fb.js')).sort();
  assert.deepEqual(mods, MODULES.map((f) => f + '?v=' + VERSION).sort(), 'exactly the real modules: a missing file would make every later install fail');
  assert.ok(!urls.includes('fb.js') && !urls.includes('ui4/p4x.js'), 'no unversioned module copies');
  assert.ok(added.every((r) => r.cache === 'reload'), 'install never takes a copy from the browser cache');
});

function fakeDoc() {
  const on = {};
  return { on, addEventListener: (t, fn, opt) => { (on[t] = on[t] || []).push({ fn, opt }); } };
}
function el(tag, style, parent) {
  const self = { tagName: tag, style: style || '', parent };
  const hit = (n, s) => s === n.tagName.toLowerCase() || (s.includes('background-image') && n.style.includes('background-image'));
  self.closest = (sel) => { for (let n = self; n; n = n.parent) if (sel.split(',').some((s) => hit(n, s.trim()))) return n; return null; };
  return self;
}
function fire(doc, type, target) {
  const e = { type, target, prevented: false, preventDefault() { this.prevented = true; } };
  for (const h of doc.on[type] || []) h.fn(e);
  return e.prevented;
}

test('PG1: long-press menu, right-click and dragging are blocked on photos', () => {
  const doc = fakeDoc(); guardPhotos(doc);
  assert.equal(fire(doc, 'contextmenu', el('IMG')), true, 'Android long-press and desktop right-click');
  assert.equal(fire(doc, 'dragstart', el('IMG')), true, 'drag the photo out');
  assert.equal(fire(doc, 'contextmenu', el('VIDEO')), true);
  assert.equal(fire(doc, 'contextmenu', el('DIV', "background-image:url('blob:x')")), true, 'photo cards drawn as backgrounds');
  assert.equal(fire(doc, 'contextmenu', el('SPAN', '', el('DIV', "background-image:url('blob:x')"))), true, 'text on a photo card');
});

test('PG2: text fields and other elements keep their normal menu (copy and paste still work)', () => {
  const doc = fakeDoc(); guardPhotos(doc);
  assert.equal(fire(doc, 'contextmenu', el('INPUT')), false);
  assert.equal(fire(doc, 'contextmenu', el('TEXTAREA')), false);
  assert.equal(fire(doc, 'contextmenu', el('P')), false);
  assert.equal(fire(doc, 'contextmenu', null), false, 'no target: nothing breaks');
  assert.equal(fire(doc, 'contextmenu', { tagName: '#text' }), false, 'a text node has no closest()');
});

test('PG3: photos are not draggable and have no iPhone save menu in the stylesheet', () => {
  const css = read('style.css');
  const rule = /img,video\{[^}]*\}/.exec(css);
  assert.ok(rule, 'a rule for img,video');
  for (const p of ['-webkit-touch-callout:none', '-webkit-user-drag:none', 'user-select:none']) assert.ok(rule[0].includes(p), p);
  assert.match(read('app.js'), /guardPhotos\(document\)/, 'the app turns the guard on');
});

test('MV5: the service worker answers only the exact versioned address from its saved copy', async () => {
  const saved = new Map([['https://kinnfit.com/ui4/p4x.js?v=' + VERSION, 'saved']]);
  const handlers = {}, net = [];
  const cache = { match: async (r) => saved.get(typeof r === 'string' ? r : r.url), put: async () => {} };
  const ctx = {
    self: { addEventListener: (t, fn) => { handlers[t] = fn; }, skipWaiting() {}, clients: { claim() {} }, registration: {} },
    caches: { open: async () => cache, match: async () => undefined },
    location: { origin: 'https://kinnfit.com' },
    fetch: async (r) => { net.push(r.url); return { ok: false, clone() { return this; } }; },
    Request: class { constructor(r, o) { this.url = typeof r === 'string' ? r : r.url; this.mode = (typeof r === 'object' && r.mode) || 'cors'; Object.assign(this, o || {}); } },
    Response: { error: () => 'ERROR' }, URL, Promise, console,
  };
  vm.runInNewContext(read('sw.js'), ctx);
  const go = (url) => new Promise((res) => handlers.fetch({ request: { url, method: 'GET', mode: 'cors' }, respondWith: (p) => Promise.resolve(p).then(res) }));
  assert.equal(await go('https://kinnfit.com/ui4/p4x.js?v=' + VERSION), 'saved');
  await go('https://kinnfit.com/ui4/p4x.js?v=4.2.8'); await go('https://kinnfit.com/ui4/p4x.js');
  assert.deepEqual(net, ['https://kinnfit.com/ui4/p4x.js?v=4.2.8', 'https://kinnfit.com/ui4/p4x.js'], 'another version is never answered with this one');
});

test('MV6: the page itself is always checked with the server', () => {
  const lines = read('_headers').split(String.fromCharCode(10)).map((l) => l.trimEnd());
  for (const p of ['/', '/index.html']) { const i = lines.indexOf(p); assert.ok(i >= 0, p); assert.equal(lines[i + 1].trim(), 'Cache-Control: no-cache', p); }
});
