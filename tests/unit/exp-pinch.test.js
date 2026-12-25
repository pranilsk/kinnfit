// D-45 (MF-3): the first spring-back must not un-hide a photo a second pinch is already using.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { wirePinch } from '../../src/ui4/pinch.js';

test('a new pinch during the spring-back keeps the original photo hidden when the old timer fires', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const L = {}, mk = () => ({ style: {}, remove() {}, addEventListener() {}, removeAttribute() {}, setAttribute() {}, cloneNode() { return mk(); }, className: '' });
  const img = Object.assign(mk(), { complete: true, naturalWidth: 10, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }), closest: () => null });
  const body = { querySelector: () => img };
  const target = { closest: s => (s === '.k-sv-body' ? body : null) };
  const doc = { addEventListener: (t, f) => { (L[t] = L[t] || []).push(f); }, defaultView: { matchMedia: () => ({ matches: false }), getComputedStyle: () => ({}) }, body: { appendChild() {} } };
  wirePinch(doc);
  const two = { target, touches: [{ clientX: 0, clientY: 0 }, { clientX: 5, clientY: 0 }], preventDefault() {} };
  L.touchstart.forEach(f => f(two)); assert.equal(img.style.visibility, 'hidden');
  (L.touchend || []).forEach(f => f({ touches: [] }));
  L.touchstart.forEach(f => f(two));               // second pinch inside the 400 ms window
  mock.timers.tick(500);                            // the first gesture's timer fires
  assert.equal(img.style.visibility, 'hidden');
  mock.timers.reset();
});
