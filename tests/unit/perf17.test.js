// Speed programme 1.1, 1.4, 1.7 and 1.8: full-screen pages update in place, data arrivals cost one redraw per frame,
// and the main screen is not rebuilt while a full-screen page covers it. pages.js runs against a small fake DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// ---------- a small DOM: enough for pages.js and morph.js ----------
const VOID = new Set(['input', 'img', 'br']);
class El {
  constructor(type, name, value) { this.nodeType = type; this.nodeName = name; this.nodeValue = value ?? null; this.childNodes = []; this.parentNode = null; this.attrs = new Map(); this.value = ''; this.checked = false; this.style = {}; this.inert = false; this.scrollTop = 0; this.focused = 0; this.dataset = {}; this.classList = { add() {}, remove() {}, contains: () => false }; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.childNodes.find((c) => c.nodeType === 1) || null; }
  get attributes() { return [...this.attrs].map(([name, value]) => ({ name, value })); }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  get textContent() { return this.nodeType === 3 ? this.nodeValue : this.childNodes.map((c) => c.textContent).join(''); }
  insertBefore(n, ref) { if (n.parentNode) n.parentNode.removeChild(n); const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === doc.body; }
  set innerHTML(h) { this.childNodes.slice().forEach((c) => this.removeChild(c)); parse(h).forEach((c) => this.appendChild(c)); }
  all() { return this.childNodes.flatMap((c) => (c.nodeType === 1 ? [c, ...c.all()] : [])); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const m = sel.startsWith('.') ? (e) => (e.getAttribute('class') || '').split(' ').includes(sel.slice(1)) : sel.startsWith('#') ? (e) => e.id === sel.slice(1) : (e) => e.nodeName === sel.toUpperCase(); return this.all().filter(m); }
  focus() { this.focused++; doc.activeElement = this; }
}
function parse(html) {
  const out = new El(1, 'ROOT'); let cur = out; const re = /<\/?([a-z0-9]+)([^>]*)>|([^<]+)/gi; let m;
  while ((m = re.exec(html))) {
    if (m[3]) { cur.appendChild(new El(3, '#text', m[3])); continue; }
    if (m[0][1] === '/') { cur = cur.parentNode || out; continue; }
    const e = new El(1, m[1].toUpperCase()); for (const a of m[2].matchAll(/([a-z-]+)="([^"]*)"/g)) e.setAttribute(a[1], a[2]);
    cur.appendChild(e); if (!VOID.has(m[1].toLowerCase())) cur = e;
  }
  return out.childNodes.slice();
}
const doc = {
  body: null, activeElement: null, listeners: [],
  getElementById(id) { return this.body.all().find((e) => e.id === id) || null; },
  createElement(t) { const e = new El(1, t.toUpperCase()); if (t === 'template') Object.defineProperty(e, 'innerHTML', { set(h) { this.content = new El(1, 'FRAG'); parse(h).forEach((c) => this.content.appendChild(c)); } }); return e; },
  addEventListener() {}, querySelector(s) { return this.body.querySelector(s); },
};
doc.body = new El(1, 'BODY'); doc.activeElement = doc.body;
const frames = [];
Object.assign(globalThis, { document: doc, CSS: { escape: (s) => s }, requestAnimationFrame: (f) => { frames.push(f); return frames.length; } });
const PG = await import('../../src/ui4/core/pages.js');

test('1.1: a redraw of an open page changes only the number; the other elements stay the same nodes', () => {
  const page = (n) => `<section class="k-page"><h1>Food</h1><p id="kcal">${n} kcal</p><input id="q" value=""><ul><li>Rice</li><li>Dal</li></ul></section>`;
  PG.show(page(1200), null, {});
  const input = doc.getElementById('q'), row = doc.body.querySelectorAll('li')[1], kcal = doc.getElementById('kcal');
  PG.show(page(1350), null, {});
  assert.equal(doc.getElementById('q'), input, 'the search field is the same element (typing and caret survive)');
  assert.equal(doc.body.querySelectorAll('li')[1], row, 'list rows are kept');
  assert.equal(doc.getElementById('kcal'), kcal);
  assert.equal(kcal.textContent, '1350 kcal');
  PG.close();
});
test('1.1: an open sheet is updated in place too, and cleared when it closes', () => {
  const page = '<section class="k-page"><h1>Gym</h1></section>', sheet = (v) => `<div class="k-scrim"></div><div class="k-sheet"><h2>Set</h2><input id="kg" value="${v}"></div>`;
  PG.show(page, sheet(20), {});
  const kg = doc.getElementById('kg');
  PG.show(page, sheet(22.5), {});
  assert.equal(doc.getElementById('kg'), kg); assert.equal(kg.value, '22.5');
  PG.show(page, null, {});
  assert.equal(doc.getElementById('kg'), null);
  PG.close();
});
test('1.8: the background is locked once, on the first open; the heading gets focus in the next frame', () => {
  const tb = new El(1, 'NAV'); tb.setAttribute('class', 'k-tabbar'); doc.body.appendChild(tb);
  let sets = 0; Object.defineProperty(tb, 'inert', { set() { sets++; }, get() { return false; }, configurable: true });
  frames.length = 0;
  PG.show('<section class="k-page"><h1>Run</h1></section>', null, {});
  const h1 = doc.body.querySelector('h1');
  assert.equal(h1.focused, 0, 'not focused straight after the DOM change');
  frames.forEach((f) => f()); assert.equal(h1.focused, 1);
  PG.show('<section class="k-page"><h1>Run</h1><p>2 km</p></section>', null, {});
  PG.show('<section class="k-page"><h1>Run</h1><p>3 km</p></section>', null, {});
  assert.equal(sets, 1, 'inert set once, not on every redraw');
  PG.close(); doc.body.removeChild(tb);
});
test('1.7: closing a page runs the close hook once (the app redraws the main screen then)', () => {
  let n = 0; PG.onClose(() => n++);
  PG.show('<section class="k-page"><h1>Chats</h1></section>', null, {});
  PG.close(); PG.close();
  assert.equal(n, 1); PG.onClose(null);
});

// ---------- app.js pieces ----------
const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const line = (start) => { const a = SRC.indexOf(start); assert.ok(a >= 0, start); return SRC.slice(a, SRC.indexOf('\n', a)); };
test('1.4: three data arrivals in a row cause exactly one redraw, in the next frame', () => {
  const q = [], ctx = { n: 0, soon: 0, render() { ctx.n++; }, requestAnimationFrame: (f) => { q.push(f); return q.length; } };
  vm.runInNewContext(line('function renderSoon(){'), ctx);
  ctx.renderSoon(); ctx.renderSoon(); ctx.renderSoon();
  assert.equal(ctx.n, 0); q.splice(0).forEach((f) => f()); assert.equal(ctx.n, 1);
  ctx.renderSoon(); q.splice(0).forEach((f) => f()); assert.equal(ctx.n, 2, 'a later arrival gets its own frame');
});
test('1.4: listeners and loaders use renderSoon', () => {
  for (const s of ['autoMatchRequests();renderSoon();', 'renderSoon(); refreshAllPlans(false);', 'social.notifs=rows;renderSoon();', 'social.areas=out.sort((a,b)=>b.w-a.w); renderSoon();']) assert.ok(SRC.includes(s), s);
});
test('1.7: with a full-screen page open the main screen is not built; closing the page redraws it once', () => {
  const body = SRC.slice(SRC.indexOf('function renderNow(){'), SRC.indexOf('applyTheme(); normTab();', SRC.indexOf('function renderNow(){')));
  const ctx = { rgen: 0, view: { screen: 'app' }, open: true, built: 0, p4: 0, pendingMain: false, pageOpen: () => ctx.open, P4: { onRender() { ctx.p4++; } }, console, afterT: 0, afterDraw() {}, timers: 0 };
  ctx.setTimeout = () => { ctx.timers++; return 1; };
  vm.runInNewContext(body + ' ctx.built++; }\nfunction render(){ renderNow(); }\n' + line('onPageClose(()=>'), Object.assign(ctx, { ctx, onPageClose: (f) => { ctx.hook = f; } }));
  ctx.render(); ctx.render();
  assert.equal(ctx.built, 0); assert.equal(ctx.p4, 2, 'the Chats page still checks for new data');
  assert.equal(ctx.timers, 1, 'review: starter and XP checks still run (once) while a page is open');
  ctx.open = false; ctx.hook(); assert.equal(ctx.built, 1); ctx.hook(); assert.equal(ctx.built, 2, 'v5.2.2: closing always redraws, since loggers save without asking for a redraw (Track kept saying Nothing logged)');
});

test('1.2: an open sheet of the same kind is updated in place; a different post, step or kind is drawn fresh', () => {
  const ctx = { view: { sheet: null } };
  vm.runInNewContext(line('function layerKey(){'), ctx);
  ctx.view.sheet = { type: 'cmts', uid: 'u1', id: 'p1' }; const a = ctx.layerKey();
  ctx.view.sheet = { type: 'cmts', uid: 'u1', id: 'p1', draft: 'hi' }; assert.equal(ctx.layerKey(), a, 'typing does not change the sheet');
  ctx.view.sheet = { type: 'cmts', uid: 'u1', id: 'p2' }; assert.notEqual(ctx.layerKey(), a, 'another post');
  ctx.view.sheet = { type: 'onboard', step: 1 }; const b = ctx.layerKey(); ctx.view.sheet = { type: 'onboard', step: 2 }; assert.notEqual(ctx.layerKey(), b, 'next step starts at the top');
  assert.ok(SRC.includes("if(had&&html&&key&&key===lastLayer&&view.sheet&&view.sheet.type!=='avcrop'){try{morph(L,html);}"));
});
test('1.2: sheet forms get their listeners once, even when the form survives a redraw', () => {
  for (const id of ['winform', 'wtime', 'pform', 'bgform', 'fbform']) assert.ok(new RegExp(String.raw`\$\('#` + id + String.raw`'\); if\(\w+&&!\w+\._kb\)\{\w+\._kb=1;`).test(SRC), id);
  // run the real bgform binding twice against one element: one listener
  const body = line("  const bgf=$('#bgform');");
  const el = { n: 0, addEventListener() { this.n++; } }, ctx = { $: () => el };
  vm.runInNewContext('function bind(){' + body + '}\nbind(); bind();', ctx);
  assert.equal(el.n, 1);
});
test('1.3: chat messages and plans are changed in place (earlier bubbles and photos stay); each bubble has a key', () => {
  const read = (f) => readFileSync(new URL('../../src/ui4/' + f, import.meta.url), 'utf8');
  assert.ok(read('p4m.js').includes('morph(el, msgsHTML())') && read('p4m.js').includes('data-key="m:${esc(m.id)}"'));
  assert.ok(read('p4m.js').includes('if (el) morph(el, plansHTML());'));
  for (const f of ['p5.js', 'p8.js']) assert.ok(read(f).includes('morph(el, chatBody(t));'), f);
  assert.ok(read('p7.js').includes('morph(w, urgentHTML(v))')); assert.ok(read('p7o.js').includes('morph(el, listHTML())'));
});
