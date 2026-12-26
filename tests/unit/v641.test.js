// v6.4.1 (25 Dec 2026): comments - edit your own comment, replies with @name. Version check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
// Full semver compare (6.5.0 is later than 6.4.x); was a 6.4.x-only pattern.
const ver = () => { const m = /const VERSION\s*=\s*'(\d+)\.(\d+)\.(\d+)'/.exec(read('app.js')); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +m[3] : -1; };

test('v6.4.1: version is 6.4.1 or later everywhere (6.4.2 has its own exact check)', () => {
  assert.ok(ver() >= 6004001, 'version >= 6.4.1');
  assert.ok(!read('sw.js').includes('?v=6.4.0') && !read('index.html').includes('?v=6.4.0'));
});

test('v6.4.2: version is 6.4.2 or later (6.4.3 has its own exact check)', () => {
  assert.ok(ver() >= 6004002, 'version >= 6.4.2');
  assert.ok(!read('sw.js').includes('?v=6.4.1') && !read('index.html').includes('?v=6.4.1'));
});
