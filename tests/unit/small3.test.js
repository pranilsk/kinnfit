// v6.4.3 (owner, 25 Dec 2026): three small open bugs - one comment sender (BUG-003), sheets fit above the iPhone
// keyboard (BUG-004), no inline scripts allowed by the CSP (BUG-002).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('BUG-003: comments have one sender (ui4/p2.js); the unreachable old one in app.js is gone', () => {
  const app = read('app.js');
  assert.ok(!/async function postComment\(/.test(app), 'old postComment removed');
  assert.ok(!app.includes("closest('.cmtform')"), 'old .cmtform submit listener removed');
  assert.match(read('ui4/p2.js'), /export async function postComment\(form\)/);
});

// BUG-002: the CSP no longer lets any inline script run. The splash timeout and the legal pages' contact filler moved
// into files; the import map (it has to stay inline) is allowed by its exact sha256 hash, which tools/csp-hash.mjs
// rewrites after every version bump. This test fails the gate if someone forgets.
import { createHash } from 'node:crypto';
import { importMapHash } from '../../tools/csp-hash.mjs';
test('BUG-002: no unsafe-inline in script-src; only the current import map is allowed, by hash', () => {
  const csp = /Content-Security-Policy: (.+)/.exec(read('_headers'))[1], ss = /script-src ([^;]+)/.exec(csp)[1];
  assert.ok(!ss.includes("'unsafe-inline'"), 'script-src has no unsafe-inline');
  const html = read('index.html'), map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1];
  const want = "'sha256-" + createHash('sha256').update(map.replace(/\r\n?/g, '\n'), 'utf8').digest('base64') + "'";
  assert.equal(importMapHash(html), want);
  assert.ok(ss.includes(want), 'run: node tools/csp-hash.mjs (the import map changed, its hash in src/_headers is old)');
  assert.equal((ss.match(/'sha256-/g) || []).length, 1, 'one hash only, no leftovers from old releases');
});
test('BUG-002: no inline scripts or inline event handlers left in any page', () => {
  for (const f of ['index.html', 'privacy.html', 'terms.html', 'guidelines.html', '404.html', 'ds.html']) {
    const h = read(f).replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(h), f + ' has an inline <script>');
    assert.ok(!/\son[a-z]+=["']/.test(h), f + ' has an inline on…= handler');
  }
  assert.match(read('splash.js'), /getElementById\('splash'\)/);
  assert.match(read('legal.js'), /KINN_CONFIG/);
  assert.match(read('sw.js'), /'splash\.js\?v=/);
});

test('v6.4.3: version 6.4.3 everywhere', () => {
  assert.match(read('app.js'), /const VERSION\s*=\s*'6\.4\.3'/);
  assert.match(read('sw.js'), /const VERSION = 'kinnfit-v6\.4\.3'/);
  assert.ok(!read('sw.js').includes('?v=6.4.2') && !read('index.html').includes('?v=6.4.2'));
  assert.match(readFileSync(new URL('../../project.config.json', import.meta.url), 'utf8'), /"version": "6\.4\.3"/);
});
