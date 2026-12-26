// D-19: the toast must sit above every sheet, camera, scanner and lock layer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const css = ['style.css', 'mono.css', 'lap.css'].map(src).join('\n');
test('toast z-index is above every other layer', () => {
  let toast = 0, top = 0;
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const m = /z-index:\s*(\d+)/.exec(body); if (!m) continue;
    const z = +m[1];
    if (/#toast\s*>\s*\.k-toast/.test(sel) && /#toast\s*>\s*\.toast/.test(sel)) toast = Math.max(toast, z);
    else if (!/pinchcopy|kf-busy|kf-rotate|k-toast|\.toast|kf-toast/.test(sel)) top = Math.max(top, z);
  }
  assert.ok(toast > 0, 'no #toast>.k-toast z-index rule');
  assert.ok(toast > top, `toast z ${toast} must exceed highest layer ${top}`);
});
