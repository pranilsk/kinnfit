// D-37: the photo cropper has keys and + / - buttons, not just dragging.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cropKey } from '../../src/ui4/core/photo.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const st = { scale: 1, min: 1, tx: -50, ty: -50 };

test('an arrow key moves the crop; Shift moves it further', () => {
  assert.equal(cropKey(st, 'ArrowLeft', false, 256).tx, -58);
  assert.equal(cropKey(st, 'ArrowRight', false, 256).tx, -42);
  assert.equal(cropKey(st, 'ArrowUp', false, 256).ty, -58);
  assert.equal(cropKey(st, 'ArrowDown', true, 256).ty, -18);
  assert.equal(st.tx, -50, 'the original is not changed');
});
test('+ and - zoom around the middle and stay between 1x and 4x', () => {
  const up = cropKey(st, '+', false, 256); assert.ok(up.scale > 1 && up.scale <= 4);
  assert.equal(cropKey(st, '-', false, 256).scale, 1);
  assert.equal(cropKey({ ...st, scale: 4 }, '+', false, 256).scale, 4);
  assert.equal(cropKey(st, 'a', false, 256), null); assert.equal(cropKey(null, '+', false, 256), null);
});
test('the sheet has Zoom in / out buttons and a keyboard-focusable picture', () => {
  const a = read('app.js'); assert.match(a, /id="cropminus" aria-label="Zoom out"/); assert.match(a, /id="cropplus" aria-label="Zoom in"/);
  assert.match(a, /id="cropcv"[^>]*tabindex="0"/); assert.match(a, /cv\.onkeydown=/);
  assert.match(read('style.css'), /\.cropstep\{[^}]*width:44px;height:44px/);
});
