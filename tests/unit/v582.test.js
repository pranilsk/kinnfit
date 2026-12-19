// v5.8.2: the profile photo ring must not share a style name with Track's goal ring (it pulled that ring out of its card).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streakRingHTML } from '../../src/ui4/p2.js';
const css = readFileSync(new URL('../../src/mono.css', import.meta.url), 'utf8');

test('the photo ring has its own style name', () => {
  for (const n of [0, 7]) { const h = streakRingHTML('<i></i>', n); assert.ok(h.includes('class="kf-photoring"') && !h.includes('class="kf-ring"')); }
  assert.match(css, /\.kf-photoring\{position:absolute/);
});
test("Track's goal ring has one base rule and stays inside its card", () => {
  const rules = css.match(/^\.kf-ring\{[^}]*\}/gm) || [];
  assert.equal(rules.length, 1);
  assert.match(rules[0], /position:relative/); assert.match(rules[0], /flex:none/);
});
