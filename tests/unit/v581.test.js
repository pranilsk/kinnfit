// v5.8.1 (owner): Undo goes after 2 seconds or on any touch; the photo wears the streak; three even numbers without boxes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOAST_ACTION_MS, closesToast, dismissOnTouch } from '../../src/ui4/core/toast.js';
import { profileStatsHTML, streakRingHTML, photoLabel, shortCount } from '../../src/ui4/p2.js';
const read = p => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('Undo lasts 2 seconds and no caller can make it longer', () => {
  assert.equal(TOAST_ACTION_MS, 2000);
  assert.ok(read('app.js').includes('function toastAction(msg,label,fn){') && read('app.js').includes('arm(TOAST_ACTION_MS);'));
});
test('a touch anywhere closes the toast, except on its own button', () => {
  let h, open = true, closed = 0;
  dismissOnTouch({ addEventListener: (t, f, cap) => { assert.equal(t, 'pointerdown'); assert.equal(cap, true); h = f; } }, () => open, () => { closed++; });
  h({ target: { closest: () => null } }); assert.equal(closed, 1);
  h({ target: { closest: s => (s === '#toast button' ? {} : null) } }); assert.equal(closed, 1, 'Undo itself still works');
  open = false; h({ target: { closest: () => null } }); assert.equal(closed, 1, 'nothing to close');
  assert.equal(closesToast(null), true);
  assert.ok(read('mono.css').includes('@keyframes kf-toast-up{from{opacity:0;transform:translate(-50%,12px)}'), 'it stays centred while it rises, so Undo is reachable at once');
});
test('the photo wears the streak: an open ring, a flame and the days; a plain ring at zero', () => {
  const on = streakRingHTML('<i>pic</i>', 24), off = streakRingHTML('<i>pic</i>', 0);
  assert.ok(on.includes('<b class="num">24</b>') && on.includes('M31 98.48A51 51 0 1 1 73 98.48') && on.includes('<i>pic</i>'));
  assert.ok(off.includes('<circle') && !off.includes('kf-ringmark') && off.includes('<i>pic</i>'));
  for (const n of [7, 181, 1200]) assert.ok(!streakRingHTML('', n).includes('NaN') && streakRingHTML('', n).includes(`>${n}</b>`));
  assert.equal(photoLabel(3), 'Change your photo. 3 day streak'); assert.equal(photoLabel(0), 'Change your photo');
});
test('posts, crew and level: three numbers, evenly spaced, with no boxes (owner)', () => {
  const h = profileStatsHTML(1240, 8, 4); assert.equal((h.match(/class="kf-pnum"/g) || []).length, 3); assert.ok(!h.includes('streak') && h.includes('>1,240<'));
  assert.equal(shortCount(12540), '12.5K'); assert.equal(shortCount(0), '0');
  const css = read('mono.css'); assert.ok(css.includes('.kf-prof--row .kf-pnums{display:flex;justify-content:space-between'));
  for (const rule of css.match(/\.kf-prof--row \.kf-pnum\{[^}]*\}/g)) assert.ok(!/background|border|shadow/.test(rule), rule);
});
