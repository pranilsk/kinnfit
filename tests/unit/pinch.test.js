// v6.4.2 (owner, 25 Dec 2026): pinch to zoom on post and story photos only; the page itself still never zooms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pinchTransform, photoFor, PINCH_PHOTOS, MAX_SCALE } from '../../src/ui4/pinch.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const rect = { left: 0, top: 100, width: 400, height: 400 };

test('pinch: fingers twice as far apart zoom 2x and keep the pinch point under the fingers', () => {
  const t = pinchTransform([{ x: 150, y: 300 }, { x: 250, y: 300 }], [{ x: 100, y: 300 }, { x: 300, y: 300 }], rect);
  assert.equal(t.scale, 2);
  // pinch point (200,300) is (200,200) on the photo; after 2x it must still be at (200,300) on screen
  assert.equal(rect.left + t.x + 200 * t.scale, 200);
  assert.equal(rect.top + t.y + 200 * t.scale, 300);
});

test('pinch: zoom stays between 1x and 4x, and moving both fingers moves the photo', () => {
  assert.equal(pinchTransform([{ x: 100, y: 0 }, { x: 300, y: 0 }], [{ x: 190, y: 0 }, { x: 210, y: 0 }], rect).scale, 1);
  assert.equal(pinchTransform([{ x: 190, y: 0 }, { x: 210, y: 0 }], [{ x: 0, y: 0 }, { x: 400, y: 0 }], rect).scale, MAX_SCALE);
  const pan = pinchTransform([{ x: 100, y: 200 }, { x: 200, y: 200 }], [{ x: 130, y: 250 }, { x: 230, y: 250 }], rect);
  assert.deepEqual(pan, { scale: 1, x: 30, y: 50 });
});

test('pinch: post, story and chat photos count; a touch on the story tap zones finds the story photo; avatars do not', () => {
  for (const c of ['k-postphoto', 'kf-win-photo', 'k-sv-photo', 'k4-img']) assert.ok(PINCH_PHOTOS.includes('.' + c), c);
  const img = { tagName: 'IMG' };
  assert.equal(photoFor({ closest: s => s === PINCH_PHOTOS ? img : null }), img);
  const story = { tagName: 'IMG' }, body = { querySelector: s => s === '.k-sv-photo' ? story : null };
  assert.equal(photoFor({ closest: s => s === '.k-sv-body' ? body : null }), story);
  assert.equal(photoFor({ closest: () => null }), null);
  assert.equal(photoFor(null), null);
});

test('pinch: wired in app.js, cached offline, the copy floats above everything, page zoom still off (ADR 0003)', () => {
  const app = read('app.js');
  assert.match(app, /import \{wirePinch\} from '\.\/ui4\/pinch\.js'/);
  assert.match(app, /wirePinch\(document\)/);
  assert.match(read('sw.js'), /'ui4\/pinch\.js'/);
  assert.match(read('style.css'), /\.k-pinchcopy\{[^}]*position:fixed[^}]*pointer-events:none/);
  assert.match(read('index.html'), /user-scalable=no/);
});
