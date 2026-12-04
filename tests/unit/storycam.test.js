// v4.2 (owner, 4 Dec 2026): the story + opens the camera straight away; swipe up opens the gallery.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const SC = await import('../../src/ui4/storycam.js');

test('swipe up of 50 px or more opens the gallery; taps and downward swipes do not', () => {
  assert.equal(SC.isSwipeUp(600, 540), true);
  assert.equal(SC.isSwipeUp(600, 551), false);
  assert.equal(SC.isSwipeUp(500, 600), false);
  assert.equal(SC.isSwipeUp(null, 100), false);
});

test('captured photos keep their shape and are never larger than the limit', () => {
  assert.deepEqual(SC.fitSize(1920, 1080, 1440), { w: 1440, h: 810 });
  assert.deepEqual(SC.fitSize(1080, 1920, 1440), { w: 810, h: 1440 });
  assert.deepEqual(SC.fitSize(800, 600, 1440), { w: 800, h: 600 });
  assert.deepEqual(SC.fitSize(0, 0, 1440), { w: 0, h: 0 });
});

test('camera screen has a shutter, gallery and close; when the camera is off it says so and offers the phone camera', () => {
  const on = SC.camHTML({});
  assert.match(on, /data-cam="shoot"/); assert.match(on, /data-cam="gallery"/); assert.match(on, /data-cam="close"/);
  assert.match(on, /Swipe up for gallery/);
  const off = SC.camHTML({ err: 'No camera' });
  assert.match(off, /role="alert"/); assert.match(off, /data-cam="native"/); assert.match(off, /data-cam="shoot"[^>]*disabled/);
});

test('the story + and the empty "You" ring open the camera; the site allows the camera for itself only', async () => {
  const F = await import('../../src/ui4/feed.js');
  const h = F.storiesBarHTML({ myUid: 'me', myName: 'Me', mine: false, items: [], face: () => '', eyebrow: '' });
  assert.match(h, /k-story-plus[^>]*data-k2="storycam"/);
  assert.doesNotMatch(h, /data-k2="compose"/);
  const hdr = fs.readFileSync(new URL('../../src/_headers', import.meta.url), 'utf8');
  assert.match(hdr, /Permissions-Policy:[^\n]*camera=\(self\)/);
  assert.match(hdr, /microphone=\(\)/);
});
