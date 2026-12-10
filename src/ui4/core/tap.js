// v4.3.1: every tap answers at once. On a busy phone the screen can take a moment to change after a tap, which looked like
// the tap was missed. Now:
// - the button lights up the moment a finger touches it (pointerdown runs before any of the tap's work), and stays lit
//   until the screen has actually been redrawn after the tap (two animation frames), at least MIN_MS. morph keeps the
//   class through an in-place redraw (core/morph.js);
// - if the tap's work (saving, loading) takes longer than BUSY_MS, the button is marked busy and a thin bar runs along
//   the top of the screen until it is done. Not while the app is waiting for the person (a confirm dialog, the share
//   sheet, a permission prompt): that is not work.
// Nothing here changes what a tap does or when it runs.
export const MIN_MS = 180, MAX_MS = 1500, BUSY_MS = 250;
const SEL = 'button,a[href],[data-act],[role="button"],[role="tab"],summary,label.k-chip,.kf-press';
// Backdrops (a whole sheet sits inside them), story tap zones, hold buttons and the camera shutter have their own feel.
const SKIP = '.sheet-back,.k-scrim,.kf-scrim,[class*="scrim"],.k-sv-zone,.k3-hold,.k-cam-shutter';
const FIELD = /^(INPUT|TEXTAREA|SELECT|CANVAS|OPTION)$/;
// Taps that wait for the person, not for work: share sheets, install and notification prompts.
const WAITS = /share|install|^push|pushyes|logout/i;

export function tapTarget(t) {
  if (!t || !t.closest || FIELD.test(t.tagName || '') || t.isContentEditable) return null;
  const el = t.closest(SEL);
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
  if (el.matches && el.matches(SKIP)) return null;
  return el;
}

export function initTap(doc, win) {
  doc = doc || document; win = win || window;
  let cur = null, downAt = 0, down = false;
  const raf = win.requestAnimationFrame ? f => win.requestAnimationFrame(f) : f => win.setTimeout(f, 16);
  const clear = () => { if (cur) cur.classList.remove('is-tap'); cur = null; down = false; };
  const release = (el, at) => {
    let gone = false;
    const off = () => {
      if (gone) return; gone = true;
      if (el !== cur) { el.classList.remove('is-tap'); return; }     // another button was touched since: it owns cur
      if (at === downAt && !down) { el.classList.remove('is-tap'); cur = null; }
    };
    // Two frames: the first runs before the redraw the tap caused is painted, the second after it.
    raf(() => raf(() => win.setTimeout(off, Math.max(0, MIN_MS - (Date.now() - at)))));
    win.setTimeout(off, MAX_MS); // where frames are paused (a hidden webview), never stay lit
  };
  doc.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.isPrimary === false) return;
    const el = tapTarget(e.target); if (!el) return;
    if (cur && cur !== el) cur.classList.remove('is-tap');
    cur = el; downAt = Date.now(); down = true; el.classList.add('is-tap');
  }, { capture: true, passive: true });
  doc.addEventListener('pointerup', e => { if (e.isPrimary === false) return; down = false; if (cur) release(cur, downAt); }, { capture: true, passive: true });
  doc.addEventListener('pointercancel', clear, { capture: true, passive: true });
  // A finger that starts a scroll on a button did not tap it. Scrolls the tap itself causes (a tab jumping to the top) don't count.
  doc.addEventListener('scroll', () => { if (down) clear(); }, { capture: true, passive: true });
}

let active = 0, bar = null;
function setBar(doc, on) {
  if (!bar && on) { bar = doc.createElement('div'); bar.id = 'kf-busy'; bar.setAttribute('aria-hidden', 'true'); doc.body.appendChild(bar); }
  if (bar) bar.classList.toggle('on', on);
}
const waiting = (el, doc) => {
  const ds = el && el.dataset ? Object.values(el.dataset).join(' ') : '';
  if (ds && ds.split(' ').some(v => WAITS.test(v))) return true;
  return !!(doc.querySelector && doc.querySelector('.k-dialog,[role="alertdialog"],dialog[open]'));
};
// p: what the tap's handler returned. Only a promise that is still running after BUSY_MS shows anything.
export function trackBusy(el, p, doc, win) {
  doc = doc || document; win = win || window;
  if (!p || typeof p.then !== 'function') return;
  let shown = false;
  const t = win.setTimeout(() => {
    if (waiting(el, doc)) return;
    shown = true; active++;
    if (el && el.isConnected !== false && !el.hasAttribute('aria-busy')) { el.setAttribute('aria-busy', 'true'); el.setAttribute('data-tap-busy', '1'); }
    if (el && el.isConnected !== false) el.classList.add('is-busy');
    setBar(doc, true);
  }, BUSY_MS);
  const done = () => {
    win.clearTimeout(t); if (!shown) return;
    active = Math.max(0, active - 1);
    if (el) { el.classList.remove('is-busy'); if (el.hasAttribute('data-tap-busy')) { el.removeAttribute('aria-busy'); el.removeAttribute('data-tap-busy'); } }
    if (!active) setBar(doc, false);
  };
  p.then(done, err => { done(); console.error('tap', err); }); // a failing tap still shows in the console, as before
}
