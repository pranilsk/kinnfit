// D-22: story clock uses real elapsed time while running; a live update morphs instead of rewriting; reduced-motion bars differ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SV from '../../src/ui4/story.js';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('a 300 ms late tick advances 300 ms; paused or first tick adds nothing; a frozen phone is capped', () => {
  assert.deepEqual(SV.tickStep(1000, 1300, true), { last: 1300, add: 300 });
  assert.deepEqual(SV.tickStep(1000, 1300, false), { last: 1300, add: 0 });
  assert.deepEqual(SV.tickStep(0, 1300, true), { last: 1300, add: 0 });
  assert.equal(SV.tickStep(1000, 61000, true).add, 1000);
  assert.equal(SV.tickStep(2000, 1500, true).add, 0);
});
test('tick() uses the step, not a fixed 100 ms', () => {
  const p2 = read('ui4/p2.js'); const t = p2.slice(p2.indexOf('function tick()'));
  assert.match(t, /SV\.tickStep\(/); assert.doesNotMatch(t.slice(0, 600), /elapsed\+=TICK/);
});
test('paintStory morphs a live update and only a new story is drawn fresh', () => {
  const p2 = read('ui4/p2.js'); const b = p2.slice(p2.indexOf('function paintStory('), p2.indexOf('// ---------------- v6.2.0 (owner): who viewed'));
  assert.match(b, /morph\(L,html\)/); assert.doesNotMatch(b, /\n\s*L\.innerHTML=SV\.storyViewerHTML/);
  assert.match(p2, /st\.fresh=true; paintStory\(\)/);
});
test('reduced-motion (manual) bars are marked so finished bars can look different', () => {
  const html = SV.storyViewerHTML({ c: { uid: 'a', name: 'A', when: '', mine: false, aud: 'crew' }, list: [1, 2], pos: 1, count: 2, manual: true, online: true, face: () => '', elapsed: 0 });
  assert.match(html, /k-sv-bars is-manual/);
  assert.match(read('style.css'), /\.k-sv-bars\.is-manual \.is-done i/);
});
