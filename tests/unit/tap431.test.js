// v4.3.1: tap feedback (src/ui4/core/tap.js) run for real against a tiny fake DOM and fake timers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initTap, trackBusy, tapTarget, MIN_MS, BUSY_MS } from '../../src/ui4/core/tap.js';

function el(tag, attrs = {}) {
  const cls = new Set(), at = { ...attrs };
  return { tagName: tag, disabled: !!attrs.disabled, isConnected: true,
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) },
    getAttribute: (k) => (k in at ? at[k] : null), hasAttribute: (k) => k in at, setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; },
    closest() { return this.disabled === 'skip' ? null : this; } };
}
function env() {
  let now = 1000; const timers = [], frames = [], ls = {};
  const win = { setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: (i) => { if (timers[i - 1]) timers[i - 1].f = null; }, requestAnimationFrame: (f) => frames.push(f) };
  const doc = { addEventListener: (t, f) => { ls[t] = f; }, querySelector: () => null, body: { kids: [], appendChild(x) { this.kids.push(x); } }, createElement: (t) => el(t) };
  const realNow = Date.now; Date.now = () => now;
  return { win, doc, ls, frames, advance(ms) { now += ms; for (const t of timers) if (t.f && t.at <= now) { const f = t.f; t.f = null; f(); } }, frame() { frames.splice(0).forEach((f) => f()); }, done() { Date.now = realNow; } };
}

test('v4.3.1: a button lights up the moment it is touched and stays lit until the screen has been redrawn', () => {
  const E = env(); try {
    initTap(E.doc, E.win);
    const b = el('BUTTON');
    E.ls.pointerdown({ target: b, button: 0 });
    assert.ok(b.classList.contains('is-tap'), 'lit on touch, before any work');
    E.ls.pointerup({ target: b });
    E.advance(1000); assert.ok(b.classList.contains('is-tap'), 'still lit while the phone has not drawn a frame (busy)');
    E.advance(600); assert.ok(!b.classList.contains('is-tap'), 'never lit longer than MAX_MS'); E.ls.pointerdown({ target: b, button: 0 }); E.ls.pointerup({ target: b });
    E.frame(); E.frame(); E.advance(MIN_MS);
    assert.ok(!b.classList.contains('is-tap'), 'off once two frames have been drawn');
  } finally { E.done(); }
});
test('v4.3.1: a quick tap stays lit at least MIN_MS; a scroll or another touch clears it', () => {
  const E = env(); try {
    initTap(E.doc, E.win);
    const a = el('BUTTON'), b = el('BUTTON');
    E.ls.pointerdown({ target: a, button: 0 }); E.ls.pointerup({ target: a }); E.frame(); E.frame();
    E.advance(MIN_MS - 10); assert.ok(a.classList.contains('is-tap'));
    E.advance(20); assert.ok(!a.classList.contains('is-tap'));
    E.ls.pointerdown({ target: a, button: 0 }); E.ls.scroll(); assert.ok(!a.classList.contains('is-tap'), 'scrolling is not a tap');
    E.ls.pointerdown({ target: a, button: 0 }); E.ls.pointerdown({ target: b, button: 0 });
    assert.ok(!a.classList.contains('is-tap') && b.classList.contains('is-tap'));
    assert.equal(tapTarget(el('BUTTON', { disabled: true })), null, 'a disabled button does not light up');
  } finally { E.done(); }
});
test('v4.3.1: only work still running after BUSY_MS marks the button busy and shows the top bar', async () => {
  const E = env(); try {
    const b = el('BUTTON');
    trackBusy(b, Promise.resolve(), E.doc, E.win); await null; E.advance(BUSY_MS + 1);
    assert.ok(!b.classList.contains('is-busy'), 'a quick action shows nothing');
    let end; const p = new Promise((r) => { end = r; });
    trackBusy(b, p, E.doc, E.win); E.advance(BUSY_MS + 1);
    assert.ok(b.classList.contains('is-busy')); assert.equal(b.getAttribute('aria-busy'), 'true');
    const bar = E.doc.body.kids[0]; assert.ok(bar.classList.contains('on'));
    end(); await p; await null;
    assert.ok(!b.classList.contains('is-busy')); assert.equal(b.getAttribute('aria-busy'), null); assert.ok(!bar.classList.contains('on'));
    trackBusy(b, undefined, E.doc, E.win); // a tap that returns nothing is fine
  } finally { E.done(); }
});
test('v4.3.1: taps report their work to the busy tracker; the styles exist in light, dark and reduced motion', () => {
  const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('TAP.initTap(document,window);'));
  assert.ok(app.includes("const p=onActClick(e); if(b) TAP.trackBusy(b,p);"));
  for (const k of ['return P1.click(', 'return P2.click(', 'return P4.click(', 'return P3.click(']) assert.ok(app.includes(k), k);
  const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.is-tap{box-shadow:inset 0 0 0 100vmax color-mix(in srgb,currentColor 18%,transparent)'));
  assert.ok(/prefers-reduced-motion:reduce\)\{\.is-tap/.test(css));
});

// ---- review fixes: a fake DOM with real parents, so the element picked is the one a phone would pick ----
function node(tag, attrs = {}, parent = null) {
  const at = { ...attrs }, cls = new Set(String(at.class || '').split(' ').filter(Boolean));
  const n = { tagName: tag, parent, disabled: false, isConnected: true, dataset: {},
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) },
    getAttribute: (k) => (k === 'class' ? [...cls].join(' ') : k in at ? at[k] : null), hasAttribute: (k) => k in at, setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; } };
  for (const k of Object.keys(at)) if (k.startsWith('data-')) n.dataset[k.slice(5)] = at[k];
  const one = (sel) => { sel = sel.trim();
    if (sel.startsWith('.')) return cls.has(sel.slice(1));
    if (sel === '[class*="scrim"]') return [...cls].some((c) => c.includes('scrim'));
    const m = /^\[([a-z-]+)(?:="([^"]*)")?\]$/.exec(sel); if (m) return m[1] in at && (m[2] == null || at[m[1]] === m[2]);
    const t = /^([a-z]+)(?:\[([a-z]+)\])?(\.[a-z0-9-]+)?$/.exec(sel); if (t) return tag.toLowerCase() === t[1] && (!t[2] || t[2] in at) && (!t[3] || cls.has(t[3].slice(1)));
    return false; };
  n.matches = (sel) => sel.split(',').some(one);
  n.closest = (sel) => { for (let x = n; x; x = x.parent) if (x.matches(sel)) return x; return null; };
  return n;
}
test('review: typing in a sheet, dragging the photo crop or tapping a backdrop never lights up the whole sheet', () => {
  const back = node('DIV', { class: 'sheet-back', 'data-act': 'closesheet' }), sheet = node('DIV', { class: 'sheet' }, back);
  assert.equal(tapTarget(node('TEXTAREA', {}, sheet)), null, 'comment box');
  assert.equal(tapTarget(node('CANVAS', { id: 'cropcv' }, sheet)), null, 'photo crop');
  assert.equal(tapTarget(node('P', {}, sheet)), null, 'plain text inside the sheet');
  assert.equal(tapTarget(back), null, 'the backdrop itself');
  const btn = node('BUTTON', { 'data-act': 'cmtsend' }, sheet), icon = node('SVG', {}, btn);
  assert.equal(tapTarget(icon), btn, 'the icon inside a button lights the button');
  assert.equal(tapTarget(node('BUTTON', { class: 'k-sv-zone' })), null, 'story tap zones keep the photo clear');
  assert.equal(tapTarget(node('BUTTON', { class: 'k3-hold k3-finish' })), null, 'hold buttons have their own fill');
});
test('review: a scroll the tap itself causes (a tab jumping to the top) keeps the highlight; a finger scroll clears it', () => {
  const E = env(); try {
    initTap(E.doc, E.win); const b = node('BUTTON', { 'data-act': 'tab' });
    E.ls.pointerdown({ target: b, button: 0 }); E.ls.pointerup({ target: b }); E.ls.scroll();
    assert.ok(b.classList.contains('is-tap'), 'scrollTo after the tap');
    E.ls.pointerdown({ target: b, button: 0 }); E.ls.scroll(); assert.ok(!b.classList.contains('is-tap'), 'finger scroll');
  } finally { E.done(); }
});
test('review: no busy mark while the app waits for the person; a failing tap still logs; own aria-busy is left alone', async () => {
  const E = env(); const errs = []; const ce = console.error; console.error = (...a) => errs.push(a); try {
    const share = node('BUTTON', { 'data-act': 'shareuser' }); let end; const p = new Promise((r) => { end = r; });
    trackBusy(share, p, E.doc, E.win); E.advance(BUSY_MS + 1); assert.ok(!share.classList.contains('is-busy'), 'share sheet');
    E.doc.querySelector = (q) => (q.includes('.k-dialog') ? {} : null);
    const del = node('BUTTON', { 'data-act': 'k2', 'data-k2': 'del' }); trackBusy(del, new Promise(() => {}), E.doc, E.win); E.advance(BUSY_MS + 1);
    assert.ok(!del.classList.contains('is-busy'), 'confirm dialog open'); delete E.doc.querySelector;
    const own = node('BUTTON', { 'data-act': 'save', 'aria-busy': 'true' }); let fin; const q = new Promise((r) => { fin = r; });
    trackBusy(own, q, E.doc, E.win); E.advance(BUSY_MS + 1); fin(); await q; await null;
    assert.equal(own.getAttribute('aria-busy'), 'true', "the button's own loading state stays");
    const bad = Promise.reject(new Error('boom')); trackBusy(node('BUTTON', { 'data-act': 'x' }), bad, E.doc, E.win); await bad.catch(() => {}); await null; await null;
    assert.equal(errs.length, 1); end();
  } finally { console.error = ce; E.done(); }
});
test('review: an in-place redraw (morph) keeps the highlight and busy mark on the tapped button', async () => {
  const vm = await import('node:vm');
  const src = readFileSync(new URL('../../src/ui4/core/morph.js', import.meta.url), 'utf8');
  const NL = String.fromCharCode(10), body = src.replace(/\r\n/g, NL);
  const code = body.slice(body.indexOf('const TAP_CLASSES'), body.indexOf(NL + '}', body.indexOf('function syncAttrs(')) + 2);
  const fake = (attrs) => { const at = new Map(Object.entries(attrs)); const cls = () => new Set((at.get('class') || '').split(' ').filter(Boolean));
    const o = { get attributes() { const a = [...at].map(([name, value]) => ({ name, value })); return a; },
      getAttribute: (k) => (at.has(k) ? at.get(k) : null), hasAttribute: (k) => at.has(k), setAttribute: (k, v) => at.set(k, String(v)), removeAttribute: (k) => at.delete(k),
      classList: { contains: (c) => cls().has(c), add: (c) => { const x = cls(); x.add(c); at.set('class', [...x].join(' ')); } } };
    return o; };
  const ctx = {}; vm.runInNewContext(code + NL + 'this.syncAttrs = syncAttrs;', ctx);
  const a = fake({ class: 'b is-tap is-busy', 'aria-busy': 'true', 'data-tap-busy': '1' }), b = fake({ class: 'b x' });
  ctx.syncAttrs(a, b);
  assert.ok(a.classList.contains('x') && a.classList.contains('is-tap') && a.classList.contains('is-busy'));
  assert.equal(a.getAttribute('aria-busy'), 'true');
  const c = fake({ class: 'b', 'aria-busy': 'true' }); ctx.syncAttrs(c, fake({ class: 'b' }));
  assert.equal(c.getAttribute('aria-busy'), null, 'an aria-busy the markup dropped (not ours) goes, as before');
});
