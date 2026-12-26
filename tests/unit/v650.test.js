// v6.5.0 (26 Dec 2026): QA swarm fix round - 31 testers, 62 sub-testers, director, fix team. Exact version check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('v6.5.0: version 6.5.0 everywhere', () => {
  assert.match(read('app.js'), /const VERSION\s*=\s*'6\.5\.0'/);
  assert.match(read('sw.js'), /const VERSION = 'kinnfit-v6\.5\.0'/);
  assert.ok(!read('sw.js').includes('?v=6.4.3') && !read('index.html').includes('?v=6.4.3'), 'no old cache-busters');
  assert.match(readFileSync(new URL('../../project.config.json', import.meta.url), 'utf8'), /"version": "6\.5\.0"/);
});
