// v4.2.3 (flicker fix): the screen is updated in place, so photos and cards that did not change stay the same elements.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { morphChildren } from '../../src/ui4/core/morph.js';

// A small stand-in for the browser's DOM: enough for morph (child lists, attributes, text, form values).
class N {
  constructor(type, name, value) { this.nodeType = type; this.nodeName = name; this.nodeValue = value ?? null; this.childNodes = []; this.parentNode = null; this.attrs = new Map(); this.value = ''; this.checked = false; }
  get firstChild() { return this.childNodes[0] || null; }
  get attributes() { const a = [...this.attrs].map(([name, value]) => ({ name, value })); return a; }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  get textContent() { return this.nodeType === 3 ? this.nodeValue : this.childNodes.map((c) => c.textContent).join(''); }
  insertBefore(n, ref) { if (n.parentNode) n.parentNode.removeChild(n); const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
}
const h = (tag, attrs, ...kids) => { const e = new N(1, tag.toUpperCase()); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); kids.forEach((c) => e.appendChild(typeof c === 'string' ? new N(3, '#text', c) : c)); return e; };
const root = (...kids) => h('main', {}, ...kids);
const post = (id, text) => h('article', { 'data-evu': 'u1', 'data-evid': id }, h('img', { src: 'data:image/jpeg;base64,' + id }), h('p', {}, text));

test('morph: a text change keeps the photo element (no redraw, no flash)', () => {
  const live = root(post('a', '1 reaction'));
  const img = live.childNodes[0].childNodes[0];
  morphChildren(live, root(post('a', '2 reactions')));
  assert.equal(live.childNodes[0].childNodes[0], img);
  assert.equal(live.childNodes[0].childNodes[1].textContent, '2 reactions');
});
test('morph: a new post at the top keeps the existing posts and their photos', () => {
  const live = root(post('a', 'A'), post('b', 'B'));
  const [pa, pb] = live.childNodes;
  morphChildren(live, root(post('new', 'N'), post('a', 'A'), post('b', 'B')));
  assert.deepEqual(live.childNodes.map((n) => n.getAttribute('data-evid')), ['new', 'a', 'b']);
  assert.equal(live.childNodes[1], pa);
  assert.equal(live.childNodes[2], pb);
});
test('morph: removed items go, attributes are added, changed and removed', () => {
  const live = root(h('button', { class: 'x', 'aria-pressed': 'true' }, 'Like'), h('p', {}, 'old'));
  morphChildren(live, root(h('button', { class: 'y', title: 't' }, 'Like')));
  assert.equal(live.childNodes.length, 1);
  const b = live.childNodes[0];
  assert.equal(b.getAttribute('class'), 'y');
  assert.equal(b.getAttribute('title'), 't');
  assert.equal(b.hasAttribute('aria-pressed'), false);
});
test('morph: a different kind of element is replaced', () => {
  const live = root(h('div', {}, 'Loading'));
  morphChildren(live, root(h('section', {}, 'Feed')));
  assert.equal(live.childNodes[0].nodeName, 'SECTION');
  assert.equal(live.textContent, 'Feed');
});
test('morph: a box the app owns (data-own, the map) keeps what the app put in it', () => {
  const live = root(h('div', { id: 'k5map', 'data-own': '1', 'data-k5': 'club1' }, h('div', { class: 'maplibregl-map' })));
  const map = live.childNodes[0].childNodes[0];
  morphChildren(live, root(h('div', { id: 'k5map', 'data-own': '1', 'aria-label': 'Map' }, h('span', {}, 'Loading the map…'))));
  const box = live.childNodes[0];
  assert.equal(box.childNodes[0], map);
  assert.equal(box.getAttribute('aria-label'), 'Map');
  assert.equal(box.getAttribute('data-k5'), 'club1');
});
test('morph: form fields come out like fresh fields (render() then restores typing)', () => {
  const inp = h('input', { id: 'q', value: 'a' }); inp.type = 'text'; inp.value = 'typed';
  const live = root(inp);
  const nw = h('input', { id: 'q', value: 'b' }); nw.type = 'text';
  morphChildren(live, root(nw));
  assert.equal(live.childNodes[0], inp);
  assert.equal(inp.value, 'b');
});
test('morph: the same markup changes nothing', () => {
  const live = root(post('a', 'A'), h('nav', {}, 'x'));
  const before = [...live.childNodes];
  morphChildren(live, root(post('a', 'A'), h('nav', {}, 'x')));
  assert.deepEqual(live.childNodes, before);
});
