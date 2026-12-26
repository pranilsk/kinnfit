// D-48: every small control that is shorter than 44 px has the invisible 44 px ring (a ::after with top/bottom min(-2px, 50% - 22px)).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = ['style.css', 'mono.css', 'lap.css'].map(f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')).join('\n');
const ring = new Set([...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter(r => /::after/.test(r[1]) && /top:min\(-2px/.test(r[2])).flatMap(r => [...r[1].matchAll(/\.[\w-]+/g)].map(m => m[0])));
test('known small controls have the 44 px ring', () => {
  const need = ['.kf-psum-btn', '.kcr-seeall', '.kcr-morelink', '.kcr-nudgebtn', '.kf-btn-s', '.kl-seeall', '.kl-filter', '.kcr-backlink', '.kf-markread', '.kf-cmtreply', '.kf-coveredit', '.kf-streakc-more'];
  assert.deepEqual(need.filter(c => !ring.has(c)), []);
});
test('the busy bar moves with transform, not left (MF-7)', () => {
  const k = /@keyframes kf-busy\{[^@]*?\}\}/.exec(css)[0];
  assert.match(k, /transform:translateX/); assert.doesNotMatch(k, /left:/);
});
