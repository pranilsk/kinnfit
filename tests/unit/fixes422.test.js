// v4.2.2: fixes from the 5 Dec 2026 live test report (docs/test-reports/2026-12-05-live-test-v4.2.0.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../../src/ui4/feed.js';

const src = (p) => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8');

test('U1: Discover without an area has a button to pick one', () => {
  const h = F.cityFeedHTML({ city: '' });
  assert.match(h, /data-sheet="homearea"/);
  assert.match(h, /Pick your area<\/button>/);
});
test('U7: Close friends says how to add people when you have friends but an empty list', () => {
  assert.match(F.audiencePickerHTML('crew', { closeCount: 0, friendCount: 2 }), /No one on your list yet\. Tap Edit Close friends\./);
  assert.match(F.audiencePickerHTML('crew', { closeCount: 0, friendCount: 0 }), /No one yet\. Add friends first\./);
});
test('C1: the make-public warning no longer says photos stay private', () => {
  const p1 = src('ui4/p1.js');
  assert.ok(!p1.includes('Photos, food and weight stay private'));
  assert.match(p1, /including their photos/);
});
test('U5: host rules say "free, public meetups" once and explain an unticked Continue', () => {
  const h = src('ui4/p5h.js');
  assert.equal((h.match(/Events are free, public meetups/g) || []).length, 1);
  assert.match(h, /Tick the box to agree to the rules first\./);
});
test('U9: What’s new describes this release', () => {
  assert.ok(!src('ui4/settings.js').includes('a new look for sign-up and settings'));
});
test('U8: settings subsections end with Back to Settings, not Cancel', () => {
  assert.match(src('app.js'), /s\.type==='settings'\?`<button class="sheetclose" data-act="setback">Back to Settings<\/button>`/);
});
test('v4.2.3 map: the map fills its box even though maplibre-gl.css loads later (it was 0 px tall)', () => {
  const css = src('style.css');
  assert.match(css, /\.k5-map>\.k5-mapinner,\.k5-hpin>\.k5-mapinner\{position:absolute;inset:0\}/);
  assert.match(src('ui4/p5.js'), /id="k5map" data-own="1"/);
});
