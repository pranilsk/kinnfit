// v4.2.1 speed: render() skips rebuilding the screen when the new markup is exactly the same, and rebuilds it when
// anything else changed the screen in between. The helper is read straight from src/app.js so the test covers the real code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const grab = (name) => { const a = SRC.indexOf('function ' + name + '('); assert.ok(a >= 0, name + ' is in app.js'); const b = SRC.indexOf('\n}', a); return SRC.slice(a, b + 2); };
const one = (name) => { const a = SRC.indexOf('function ' + name + '('); return SRC.slice(a, SRC.indexOf('\n', a)); };

// A tiny stand-in for a DOM element and MutationObserver: writing innerHTML makes new child objects.
function setup() {
  const observers = [];
  class MutationObserver { constructor(cb) { this.cb = cb; this.q = []; observers.push(this); } observe() {} takeRecords() { const r = this.q; this.q = []; return r; } }
  const ctx = { MutationObserver, writes: 0, console, morph: (el, h) => { el.innerHTML = h; } };
  vm.runInNewContext(grab('setHTML') + '\n' + one('settleHTML'), ctx);
  const el = { kids: [], writes: 0,
    set innerHTML(h) { this.writes++; this.kids = h ? h.split('|').map((t) => ({ t })) : []; },
    get firstElementChild() { return this.kids[0] || null; }, get childElementCount() { return this.kids.length; } };
  const touch = () => observers.forEach((o) => o.q.push({}));
  return { setHTML: ctx.setHTML, settleHTML: ctx.settleHTML, el, touch, observers };
}

test('redraw: the same markup twice is drawn once', () => {
  const { setHTML, el } = setup();
  assert.equal(setHTML(el, 'a|b'), true);
  assert.equal(setHTML(el, 'a|b'), false);
  assert.equal(el.writes, 1);
});
test('redraw: new markup is drawn', () => {
  const { setHTML, el } = setup();
  setHTML(el, 'a|b'); assert.equal(setHTML(el, 'a|c'), true); assert.equal(el.writes, 2);
});
test('redraw: if something else replaced the screen, it is drawn again', () => {
  const { setHTML, el } = setup();
  setHTML(el, 'a|b'); el.kids = [{ t: 'other' }];
  assert.equal(setHTML(el, 'a|b'), true);
});
test('redraw: a change made outside a redraw (button disabled, menu opened) forces a full redraw', () => {
  const { setHTML, el, touch } = setup();
  setHTML(el, 'a|b'); touch();
  assert.equal(setHTML(el, 'a|b'), true);
  assert.equal(setHTML(el, 'a|b'), false);
});
test('redraw: changes made by the redraw itself do not force the next one', () => {
  const { setHTML, settleHTML, el, touch } = setup();
  setHTML(el, 'a|b'); touch(); settleHTML(el);
  assert.equal(setHTML(el, 'a|b'), false);
});
test('redraw: a change reported later by the browser (after the redraw) forces a full redraw', () => {
  const { setHTML, el, observers } = setup();
  setHTML(el, 'a|b'); observers[0].cb([{}]);
  assert.equal(setHTML(el, 'a|b'), true);
});
