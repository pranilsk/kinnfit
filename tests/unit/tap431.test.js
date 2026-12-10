// v4.3.1: tap feedback (src/ui4/core/tap.js) run for real against a tiny fake DOM and fake timers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initTap, trackBusy, tapTarget, MIN_MS, BUSY_MS } from '../../src/ui4/core/tap.js';

function el(tag, attrs = {}) {
  const cls = new Set(), at = { ...attrs };
  return { tagName: tag, disabled: !!attrs.disabled, isConnected: true,
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) },
    getAttribute: (k) => (k in at ? at[k] : null), setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; },
    closest() { return this.disabled === 'skip' ? null : this; } };
}
function env() {
  let now = 1000; const timers = [], frames = [], ls = {};
  const win = { setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length; }, clearTimeout: (i) => { if (timers[i - 1]) timers[i - 1].f = null; }, requestAnimationFrame: (f) => frames.push(f) };
  const doc = { addEventListener: (t, f) => { ls[t] = f; }, body: { kids: [], appendChild(x) { this.kids.push(x); } }, createElement: (t) => el(t) };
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
    E.frame(); E.frame(); E.advance(0);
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
