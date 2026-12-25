// v6.4.1 (25 Dec 2026): comments - edit your own comment, replies with @name. Version check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('v6.4.1: version is 6.4.1 or later everywhere (6.4.2 has its own exact check)', () => {
  const v = (read('app.js').match(/const VERSION\s*=\s*'6\.4\.(\d+)'/) || [])[1];
  assert.ok(v !== undefined && +v >= 1, 'version >= 6.4.1');
  assert.ok(!read('sw.js').includes('?v=6.4.0') && !read('index.html').includes('?v=6.4.0'));
});

test('v6.4.2: version 6.4.2 everywhere', () => {
  assert.match(read('app.js'), /const VERSION\s*=\s*'6\.4\.2'/);
  assert.match(read('sw.js'), /const VERSION = 'kinnfit-v6\.4\.2'/);
  assert.ok(!read('sw.js').includes('?v=6.4.1') && !read('index.html').includes('?v=6.4.1'));
  assert.match(readFileSync(new URL('../../project.config.json', import.meta.url), 'utf8'), /"version": "6\.4\.2"/);
});
