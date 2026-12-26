// D-24: an open sheet makes #app inert but keeps the Create "x" in the tab bar working; Tab wraps; dialogs get a name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as dom from '../../src/ui4/core/dom.js';

test('a sheet makes #app inert; the tab bar stays live while Create is open', () => {
  assert.deepEqual(dom.layerInert({ sheet: true }), { app: true, tabs: true });
  assert.deepEqual(dom.layerInert({ sheet: true, create: true }), { app: true, tabs: false });
  assert.deepEqual(dom.layerInert({ full: true, create: true }), { app: true, tabs: true });
  assert.deepEqual(dom.layerInert({}), { app: false, tabs: false });
});
test('Tab wraps at both ends and pulls stray focus in', () => {
  const [a, b, c, out] = ['a', 'b', 'c', 'out'];
  assert.equal(dom.tabWrap([a, b, c], c, false), a);
  assert.equal(dom.tabWrap([a, b, c], a, true), c);
  assert.equal(dom.tabWrap([a, b, c], b, false), null);
  assert.equal(dom.tabWrap([a, b, c], out, false), a);
  assert.equal(dom.tabWrap([a, b, c], out, true), c);
  assert.equal(dom.tabWrap([], a, false), null);
});
test('a dialog without a name takes its heading', () => {
  const attrs = {}, sh = { getAttribute: k => (k === 'role' ? 'dialog' : attrs[k] || null), setAttribute: (k, v) => { attrs[k] = v; }, querySelector: () => ({ textContent: ' Add a note ' }) };
  dom.dialogName(sh); assert.equal(attrs['aria-label'], 'Add a note');
});
test('renderLayer uses layerInert and a Tab-wrap listener exists', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /layerInert\(\{full,sheet:/);
  assert.match(app, /e\.key!=='Tab'/);
});
