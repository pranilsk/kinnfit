// v6.4.1 (25 Dec 2026): comments - edit your own comment, replies with @name. Version check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('v6.4.1: version 6.4.1 everywhere', () => {
  assert.match(read('app.js'), /const VERSION\s*=\s*'6\.4\.1'/);
  assert.match(read('sw.js'), /const VERSION = 'kinnfit-v6\.4\.1'/);
  assert.ok(!read('sw.js').includes('?v=6.4.0') && !read('index.html').includes('?v=6.4.0'));
  assert.match(readFileSync(new URL('../../project.config.json', import.meta.url), 'utf8'), /"version": "6\.4\.1"/);
});
