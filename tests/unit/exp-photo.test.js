// D-48: a broken photo becomes a quiet tile with a name; a chat photo has room reserved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markBrokenPhoto, brokenPhotos } from '../../src/ui4/core/photo.js';
const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
const fake = () => { const a = {}, c = new Set(); return { tagName: 'IMG', dataset: {}, classList: { add: x => c.add(x), has: x => c.has(x) }, getAttribute: k => a[k] || null, setAttribute: (k, v) => { a[k] = v; }, a, c }; };

test('a failed image gets the is-broken class and an alt, once', () => {
  const i = fake(); assert.equal(markBrokenPhoto(i), true); assert.ok(i.c.has('is-broken')); assert.equal(i.a.alt, 'Photo couldn’t load');
  assert.equal(markBrokenPhoto(i), false);
  const k = fake(); k.setAttribute('alt', 'Photo'); markBrokenPhoto(k); assert.equal(k.a.alt, 'Photo');
  assert.equal(markBrokenPhoto({ tagName: 'DIV' }), false);
});
test('brokenPhotos listens for error in the capture phase', () => {
  let got; brokenPhotos({ addEventListener: (t, f, cap) => { got = [t, cap]; } }); assert.deepEqual(got, ['error', true]);
});
test('CSS: the broken tile and the chat photo room exist', () => {
  assert.match(css, /img\.is-broken\{/); assert.match(css, /\.k4-img\{min-width:120px;min-height:120px/);
});
test('MF-6: a closing k3 sheet fades out in an inert ghost, and is not drawn when nothing animates', async () => {
  const { ghostOut } = await import('../../src/ui4/core/pages.js');
  const added = [], node = { animate: () => ({ finished: Promise.resolve() }), querySelectorAll: () => [{ removeAttribute() {} }], removeAttribute() {} };
  globalThis.document = { hidden: false, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {} }), body: { appendChild: g => added.push(g) } };
  assert.equal(ghostOut({ firstElementChild: node }), true); assert.equal(added.length, 1); assert.equal(added[0].inert, true);
  assert.equal(ghostOut({ firstElementChild: null }), false); assert.equal(ghostOut({ firstElementChild: {} }), false);
  delete globalThis.document;
  assert.match(readFileSync(new URL('../../src/ui4/core/pages.js', import.meta.url), 'utf8'), /if \(!sheet && hadSheet\) ghostOut\(sheetEl\)/);
});
