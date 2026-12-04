// KinnFit v2 motion (docs/ui-spec/01-foundations section 9): tap = Soft squish, app = Soft spring. No animation library:
// CSS for the everyday motion, WAAPI for the win burst, View Transitions for tab and screen changes where supported.
// Everything checks prefers-reduced-motion, and only transform and opacity are animated.
import { i3d } from './art.js';

export const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

// Run a DOM change (tab or screen switch) inside a View Transition: cross-fade + 12 px slide. Instant where unsupported.
export function withTransition(change) {
  if (reduced() || typeof document === 'undefined' || typeof document.startViewTransition !== 'function') { change(); return null; }
  try { return document.startViewTransition(change); } catch (e) { change(); return null; }
}

// Number the children of a list so .kf-enter staggers them 45 ms apart (capped at 8 so long lists don't wait).
export function stagger(listEl) {
  if (!listEl) return;
  [...listEl.children].forEach((c, i) => { c.classList.add('kf-enter'); c.style.setProperty('--i', String(Math.min(i, 8))); });
}

// A short buzz for success taps on Android (iOS has no web haptics).
export function haptic() { try { const ua = navigator.userActivation; if (navigator.vibrate && !reduced() && (!ua || ua.isActive)) navigator.vibrate(10); } catch (e) { /* not supported */ } }

// Kinni hops when tapped.
export function kinniHop(el) {
  if (!el || reduced()) return;
  el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
  el.addEventListener('animationend', () => el.classList.remove('hop'), { once: true });
}

// Win: 6-8 small 3D icons fly 60-120 px out of `anchor` and fade over 700 ms. Once per event. Reduced motion: nothing.
export const BURST_ICONS = ['fire', 'sparkles', 'medal', 'star', 'trophy', 'clap', 'muscle', 'sparkles'];
export function winBurst(anchor, o = {}) {
  if (!anchor || reduced() || typeof anchor.animate !== 'function') return 0;
  const n = Math.max(6, Math.min(8, o.count || 8));
  const box = document.createElement('span');
  box.className = 'kf-burst'; box.setAttribute('aria-hidden', 'true');
  anchor.appendChild(box);
  let left = n;
  for (let i = 0; i < n; i++) {
    box.insertAdjacentHTML('beforeend', i3d((o.icons || BURST_ICONS)[i % BURST_ICONS.length], 24));
    const img = box.lastElementChild; img.loading = 'eager';
    const ang = (Math.PI * 2 * i) / n + (Math.random() - .5) * .5, dist = 60 + Math.random() * 60;
    const x = Math.cos(ang) * dist, y = Math.sin(ang) * dist;
    const a = img.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${x * .6}px),calc(-50% + ${y * .6}px)) scale(1)`, opacity: 1, offset: .35 },
      { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.9)`, opacity: 0 },
    ], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)', delay: i * 15, fill: 'forwards' });
    a.onfinish = () => { if (--left === 0) box.remove(); };
  }
  return n;
}

// One delegated listener: tapping a .kf-kinni-tap makes Kinni hop. Safe to call more than once.
let installed = false;
export function installMotion(root = document) {
  if (installed || !root) return;
  installed = true;
  root.addEventListener('click', e => { const k = e.target.closest && e.target.closest('.kf-kinni-tap'); if (k) kinniHop(k); });
}
