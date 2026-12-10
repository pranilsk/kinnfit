// v4.3.1: every tap answers at once. On a busy phone the screen can take a moment to change after a tap, which looked like
// the tap was missed. Now:
// - the button lights up the moment a finger touches it (pointerdown runs before any of the tap's work), and stays lit
//   until the screen has actually been redrawn after the tap (two animation frames), at least MIN_MS;
// - if the tap's work (saving, loading) takes longer than BUSY_MS, the button is marked busy and a thin bar runs along
//   the top of the screen until it is done.
// Nothing here changes what a tap does or when it runs.
export const MIN_MS = 180, BUSY_MS = 250;
const SEL = 'button,a[href],[data-act],[role="button"],[role="tab"],summary,label.k-chip,.kf-press';

export function tapTarget(t) {
  const el = t && t.closest ? t.closest(SEL) : null;
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
  return el;
}

export function initTap(doc, win) {
  doc = doc || document; win = win || window;
  let cur = null, downAt = 0;
  const raf = win.requestAnimationFrame ? f => win.requestAnimationFrame(f) : f => win.setTimeout(f, 16);
  const release = (el, at) => {
    // Two frames: the first runs before the redraw the tap caused is painted, the second after it.
    raf(() => raf(() => win.setTimeout(() => { if (el !== cur || at === downAt) el.classList.remove('is-tap'); if (el === cur && at === downAt) cur = null; }, Math.max(0, MIN_MS - (Date.now() - at)))));
  };
  doc.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const el = tapTarget(e.target); if (!el) return;
    if (cur && cur !== el) cur.classList.remove('is-tap');
    cur = el; downAt = Date.now(); el.classList.add('is-tap');
  }, { capture: true, passive: true });
  const up = () => { if (cur) release(cur, downAt); };
  doc.addEventListener('pointerup', up, { capture: true, passive: true });
  doc.addEventListener('pointercancel', () => { if (cur) { cur.classList.remove('is-tap'); cur = null; } }, { capture: true, passive: true });
  // A scroll that started on a button is not a tap.
  doc.addEventListener('scroll', () => { if (cur) { cur.classList.remove('is-tap'); cur = null; } }, { capture: true, passive: true });
}

let active = 0, bar = null;
function setBar(doc, on) {
  if (!bar && on) { bar = doc.createElement('div'); bar.id = 'kf-busy'; bar.setAttribute('aria-hidden', 'true'); doc.body.appendChild(bar); }
  if (bar) bar.classList.toggle('on', on);
}
// p: what the tap's handler returned. Only a promise that is still running after BUSY_MS shows anything.
export function trackBusy(el, p, doc, win) {
  doc = doc || document; win = win || window;
  if (!p || typeof p.then !== 'function') return;
  let shown = false;
  const t = win.setTimeout(() => {
    shown = true; active++;
    if (el && el.isConnected !== false) { el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); }
    setBar(doc, true);
  }, BUSY_MS);
  const done = () => {
    win.clearTimeout(t); if (!shown) return;
    active = Math.max(0, active - 1);
    if (el) { el.classList.remove('is-busy'); el.removeAttribute('aria-busy'); }
    if (!active) setBar(doc, false);
  };
  p.then(done, done);
}
