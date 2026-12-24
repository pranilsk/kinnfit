// KinnFit "The Lap" (owner, 20 Dec 2026; mock-up in docs/design/lap): the open ring that closes, as small pieces other screens use,
// and the app's bigger movements (the logo landing on the first page, a banner opening into its page, the streak celebration).
// Everything here is decoration: it never saves anything, and every movement is skipped when the phone asks for less motion.
import {icon} from '../ui4/icons.js';
import {esc} from '../ui4/core/format.js';
import {reduced} from '../ui4/motion.js';

const OPEN = 310, FULL = 360, EASE = 'cubic-bezier(.6,0,.2,1)';
export const clamp01 = p => Math.max(0, Math.min(1, +p || 0));
// How much of the circle is drawn: an unfinished ring keeps its gap (310 of 360), a finished one closes.
export const arc = p => { p = clamp01(p); return p >= 1 ? FULL : Math.round(p * OPEN * 10) / 10; };

// A ring with something inside it. o = {w: line width, tone: 'sage' | 'chalk' | 'flame', in: html, cls, label}. A label makes it a picture for screen readers.
export function ringHTML(size, p, o = {}) {
  const w = o.w || 4, r = (size - w) / 2, c = size / 2, a = arc(p), shut = a >= FULL;
  const circle = (cls, dash) => `<circle class="${cls}" cx="${c}" cy="${c}" r="${r}" pathLength="360" stroke-width="${w}" style="stroke-dasharray:${dash} 720"/>`;
  return `<span class="lap-ring lap-ring--${o.tone || 'chalk'}${shut ? ' is-shut' : ''}${o.cls ? ' ' + o.cls : ''}" style="--s:${size}px"${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ''}><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false">${circle('lap-ring-bg', shut ? FULL : OPEN)}${circle('lap-ring-v' + (a ? '' : ' is-zero'), a)}</svg>${o.in != null ? `<span class="lap-ring-in">${o.in}</span>` : ''}</span>`;
}
// Move a ring that is already on the screen (a running timer).
export function setRing(el, p) { const v = el && el.querySelector('.lap-ring-v'); if (!v) return; const a = arc(p); v.style.strokeDasharray = a + ' 720'; v.classList.toggle('is-zero', !a); }
// The picture of a state page: an open ring with an icon (nothing yet, waiting), closed when the thing is done. dot: a dot runs round it while we wait.
export const stateRing = (ic, o = {}) => `<span class="lap-state${o.dot ? ' is-waiting' : ''}" aria-hidden="true">${ringHTML(o.size || 112, o.done ? 1 : 0, {w: 4, in: icon(ic, o.ic || 32)})}${o.dot ? '<i class="lap-dot"></i>' : ''}</span>`;
// The big ring in the corner of the login pages. It fills a little with every finished field and closes with the last one.
export const cornerHTML = p => `<span class="lap-corner" aria-hidden="true"><svg width="340" height="340" viewBox="0 0 340 340" focusable="false"><circle class="lap-corner-bg" cx="170" cy="170" r="168" pathLength="360"/><circle class="lap-corner-v" cx="170" cy="170" r="168" pathLength="360" style="stroke-dasharray:${arc(p)} 720"/></svg></span>`;
// The ring on a Join button: open until you are in.
export const joinRing = done => `<svg class="lap-join${done ? ' is-in' : ''}" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8" pathLength="100"/><path d="M6.5 10.2l2.4 2.4 4.6-4.9" pathLength="20"/></svg>`;

// ---- the corner ring follows what you type ----
// A field counts once it holds something that could be right (an email with an @ and a dot, a password of 8 or more).
export function fieldDone(f) {
  if (f.type === 'checkbox') return !!f.checked;
  const v = String(f.value || '').trim();
  if (f.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  if (f.autocomplete === 'new-password') return v.length >= 8;
  return v.length > 0;
}
export function formProgress(fields) { const l = [...fields]; return l.length ? l.filter(fieldDone).length / l.length : 0; }
export function syncCorner(root) {
  const v = root && root.querySelector && root.querySelector('.lap-corner-v'); if (!v) return;
  const a = arc(formProgress(root.querySelectorAll('form input'))) + ' 720';
  if (v.style.strokeDasharray !== a) v.style.strokeDasharray = a;
}

// ---- the opening: the logo flies to its place on the first page while the dark fades ----
// Returns false when there is nowhere to land (or less motion is asked for); the caller then fades the opening out as before.
export function landSplash(sp) {
  try {
    const from = sp.querySelector('.kf-splash-mark'), word = sp.querySelector('.kf-splash-word');
    const wel = document.querySelector('.kf-welcome .kf-mark'), lock = document.querySelector('#app .kf-lockup .kf-mark, #app .k-lockup .kf-mark'), to = wel || lock;
    if (!from || !to || reduced() || typeof from.animate !== 'function') return false;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!a.width || !b.width || b.top < 0 || b.bottom > innerHeight) return false;
    const opt = {duration: 320, easing: EASE, fill: 'forwards'}, fly = (el, f, t) => el.animate([{transform: 'none'}, {transform: `translate(${t.left - f.left}px,${t.top - f.top}px) scale(${t.width / f.width})`}], opt);
    from.style.animation = 'none'; from.style.transformOrigin = '0 0'; from.style.transform = 'none'; fly(from, a, b);
    const w2 = !wel && to.parentElement.querySelector('.kf-word');
    if (word) { word.style.animation = 'none'; word.style.opacity = 1; word.style.clipPath = 'none'; word.style.transformOrigin = '0 0';
      if (w2) fly(word, word.getBoundingClientRect(), w2.getBoundingClientRect()); else word.animate([{opacity: 1}, {opacity: 0}], {duration: 160, fill: 'forwards'}); }
    const hide = [to, w2].filter(Boolean); hide.forEach(e => { e.style.visibility = 'hidden'; });
    sp.animate([{backgroundColor: '#08080A'}, {backgroundColor: 'rgba(8,8,10,0)'}], opt);
    sp.style.pointerEvents = 'none';
    setTimeout(() => { hide.forEach(e => { e.style.visibility = ''; }); sp.remove(); }, 330);
    return true;
  } catch (e) { return false; }
}

// ---- a banner grows into the page it opens ----
let from = null; // the banner last tapped: {r: where it was, at: when}
export function noteBanner(target) {
  from = null;
  const b = target && target.closest && target.closest('[data-kc="kcopen"],[data-kc="clopen"]'), img = b && b.querySelector('.lap-auto,img');
  if (!img || reduced()) return;
  const r = img.getBoundingClientRect(); if (r.width < 120 || r.bottom < 0 || r.top > innerHeight) return;
  from = {r, at: Date.now()};
}
export function growBanner(hero) {
  const f = from; if (!f || !hero || typeof hero.animate !== 'function') return false;
  const pg = hero.closest('.k-page'); if (pg) pg.style.animation = 'none'; // the banner is the movement; the page itself stays put
  from = null; if (Date.now() - f.at > 900) return false; // the page took too long: don't move things under the reader
  const t = hero.getBoundingClientRect(); if (!t.width) return false;
  hero.style.transformOrigin = '0 0';
  hero.animate([{transform: `translate(${f.r.left - t.left}px,${f.r.top - t.top}px) scale(${f.r.width / t.width},${f.r.height / t.height})`}, {transform: 'none'}], {duration: 340, easing: EASE});
  return true;
}

// ---- the streak celebration ----
export const BIG_DAYS = [7, 30, 100, 365];
// Which celebration is due: the streak is exactly on a big day, you logged today, and it has not played today.
export const bigDay = (streak, loggedToday, seenDay, day) => loggedToday && BIG_DAYS.includes(+streak) && seenDay !== day ? +streak : 0;
export function partyHTML(n) {
  const rings = [0, 1, 2, 3, 4].map(i => `<circle cx="350" cy="350" r="${170 + i * 42}" pathLength="100" transform="rotate(-70 350 350)" style="animation-delay:${i * 90}ms"/>`).join('');
  return `<div class="lap-party" role="dialog" aria-modal="true" aria-labelledby="lapn"><svg class="lap-party-rings" width="700" height="700" viewBox="0 0 700 700" aria-hidden="true" focusable="false">${rings}</svg>
    <div class="lap-party-mid" id="lapn">${icon('fire', 48)}<b class="lap-party-n">${n}</b><span>days in a row</span></div>
    <div class="lap-party-act"><button type="button" class="k-btn k-btn--primary" data-lap="share">Share</button><button type="button" class="k-btn lap-party-x" data-lap="close">Keep going</button></div></div>`;
}
let closeNow = null;
// SP-G4: the phone's Back closes the celebration, like Esc and Keep going.
export function closeParty() { if (!closeNow) return false; closeNow(); return true; }
export function party(n, onShare) {
  if (document.querySelector('.lap-party')) return false;
  const back = document.activeElement, box = document.createElement('div'); box.id = 'lapparty'; box.innerHTML = partyHTML(n); document.body.appendChild(box);
  const app = document.getElementById('app'), bar = document.querySelector('.k-tabbar'); [app, bar].forEach(e => e && (e.inert = true));
  const close = () => { closeNow = null; document.removeEventListener('keydown', key, true); [app, bar].forEach(e => e && (e.inert = false)); box.remove(); try { back && back.focus && back.focus(); } catch (e) { /* gone */ } };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true); closeNow = close;
  box.addEventListener('click', e => { const share = e.target.closest('[data-lap="share"]'); e.stopPropagation(); close(); if (share && onShare) onShare(); }); // a tap anywhere closes it
  try { box.querySelector('[data-lap="close"]').focus({preventScroll: true}); } catch (e) { /* fine */ }
  return true;
}

// A cheer sends one ring out of the icon. Only on your tap, never while scrolling past cheered posts.
export function cheerPulse(target) {
  const b = target && target.closest && target.closest('.kf-cheer,[data-kc="kcclap"]'); if (!b || b.getAttribute('aria-pressed') === 'true' || b.disabled || b.getAttribute('aria-disabled') === 'true' || reduced()) return false;
  const ic = b.querySelector('svg'); if (!ic || typeof ic.animate !== 'function') return false;
  const r = ic.getBoundingClientRect(), s = document.createElement('span'); s.className = 'lap-pulse'; s.setAttribute('aria-hidden', 'true');
  s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px'; document.body.appendChild(s);
  const done = () => s.remove(); setTimeout(done, 600);
  s.animate([{transform: 'translate(-50%,-50%) scale(.5)', opacity: .9}, {transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0}], {duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'}).onfinish = done;
  return true;
}

// One set of listeners for the whole app.
let on = false;
export function install() {
  if (on || typeof document === 'undefined') return; on = true;
  document.addEventListener('click', e => { noteBanner(e.target); cheerPulse(e.target); }, true);
  const typed = e => { const r = e.target && e.target.closest && e.target.closest('.k-auth'); if (r) syncCorner(r); };
  document.addEventListener('input', typed); document.addEventListener('change', typed);
}
