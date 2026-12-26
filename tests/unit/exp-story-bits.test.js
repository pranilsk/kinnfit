// D-45: story viewer details: "who viewed" error badge and 500+, reply blur, shutter, reduced-motion hold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SV from '../../src/ui4/story.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('viewBadge: failed read says so; 500 rows show 500+; empty and loading differ', () => {
  assert.equal(SV.viewBadge({ list: [], loaded: false, err: true }).text, '!');
  assert.match(SV.viewBadge({ list: [], loaded: false, err: true }).label, /Couldn’t load/);
  assert.equal(SV.viewBadge({ list: new Array(500).fill(1), loaded: true }).text, '500+');
  assert.equal(SV.viewBadge({ list: [1, 2], loaded: true }).text, '2');
  assert.equal(SV.viewBadge({ list: [], loaded: true }).text, '0');
  assert.equal(SV.viewBadge({ list: [], loaded: false }).text, '…');
});
test('the viewer draws the badge from viewBadge and the sheet title says 500+', () => {
  assert.match(read('ui4/story.js'), /viewBadge\(v\)/); assert.match(read('ui4/p2.js'), /SV\.VIEWS_LIMIT\+'\+'/);
});
import { swipeFrom, holdShutter } from '../../src/ui4/storycam.js';
test('STC-8: a swipe starts on the picture or the gallery pill, not on a button', () => {
  const btn = (cam) => ({ closest: s => (s === 'button' ? { dataset: { cam } } : null) });
  assert.equal(swipeFrom({ closest: () => null }), true); assert.equal(swipeFrom(btn('gallery')), true);
  assert.equal(swipeFrom(btn('shoot')), false); assert.equal(swipeFrom(btn('zoom')), false);
});
test('STC-8: the shutter waits for the first frame, then wakes', () => {
  const ev = {}, sh = { disabled: false, a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } };
  const v = { videoWidth: 0, addEventListener: (t, f) => { ev[t] = f; } };
  const el = { querySelector: s => (s === '.k-cam-shutter' ? sh : v) };
  assert.equal(holdShutter(el), true); assert.equal(sh.disabled, true); ev.loadeddata(); assert.equal(sh.disabled, false);
  assert.equal(holdShutter({ querySelector: s => (s === '.k-cam-shutter' ? { disabled: false } : { videoWidth: 640 }) }), false);
});
test('STC-4: a sent reply lets go of focus so the story plays again', () => {
  assert.match(read('ui4/p2.js'), /inp\.blur\(\)/);
});
test('MG-2: the hold-to-finish fill keeps its duration under Reduce motion', () => {
  assert.match(read('mono.css'), /prefers-reduced-motion:reduce\)\{\.kf-roundbtn--dark\.is-held::after\{animation-duration:1\.2s!important/);
});
