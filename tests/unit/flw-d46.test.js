// D-46 (part): feedErrorHTML put its text into the page unescaped. Today only fixed strings reach it, but an error message
// passed later must never become markup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const F = await import('../../src/ui4/feed.js');

test('feedErrorHTML escapes its text; the default text stays', () => {
  const h = F.feedErrorHTML('<img src=x onerror=alert(1)>');
  assert.ok(!h.includes('<img'), h);
  assert.ok(h.includes('&lt;img'));
  assert.ok(F.feedErrorHTML().includes('Couldn’t load your feed.'));
});
