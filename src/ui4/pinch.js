// v6.4.2 (owner, 25 Dec 2026): pinch to zoom on post and story photos. The page itself still never zooms (ADR 0003):
// two fingers on a photo lift a copy of it above the page, it follows the fingers (zoom and move), and on release it
// springs back into place. The photo in the post or story is never changed, so layout never shifts.

// Photos that can be pinched. Story photos sit under the tap zones, so a pinch anywhere on the story body counts.
export const PINCH_PHOTOS = '.k-postphoto,.kf-win-photo,.k-sv-photo,.k4-img,[data-pinch] img';
export const MIN_SCALE = 1, MAX_SCALE = 4;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});

// The pinch transform for two finger positions now, given where they started. Pure maths, so it is unit-tested.
// Returns the scale (kept between 1x and 4x) and how far the photo moves so the point between the fingers stays under them.
export function pinchTransform(start, now, rect) {
  const d0 = dist(start[0], start[1]) || 1;
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, dist(now[0], now[1]) / d0));
  const m0 = mid(start[0], start[1]), m1 = mid(now[0], now[1]);
  // The origin is the photo's top-left; the pinch point keeps its place on the photo while it scales.
  const ox = m0.x - rect.left, oy = m0.y - rect.top;
  return {scale, x: m1.x - m0.x - ox * (scale - 1), y: m1.y - m0.y - oy * (scale - 1)};
}

// Which photo a touch belongs to, or null.
export function photoFor(target) {
  if (!target || !target.closest) return null;
  const img = target.closest(PINCH_PHOTOS);
  if (img && img.tagName === 'IMG') return img;
  const sv = target.closest('.k-sv-body');
  return sv ? sv.querySelector('.k-sv-photo') : null;
}

const pts = tl => [0, 1].map(i => ({x: tl[i].clientX, y: tl[i].clientY}));

export function wirePinch(doc) {
  let g = null, quietUntil = 0;
  const reduce = () => { try { return doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const end = () => {
    if (!g) return;
    const {clone, img} = g; g = null; quietUntil = Date.now() + 400;
    let over = false; // D-45 (MF-3): runs once (transitionend and the 400 ms timer both call it), and never un-hides a photo a newer pinch is using
    const done = () => { if (over) return; over = true; clone.remove(); if (!g || g.img !== img) img.style.visibility = ''; };
    if (reduce()) return done();
    clone.style.transition = 'transform 220ms cubic-bezier(.2,.8,.2,1)';
    clone.style.transform = 'translate(0px,0px) scale(1)';
    clone.addEventListener('transitionend', done, {once: true});
    setTimeout(done, 400); // never leave a copy behind if transitionend does not fire
  };
  doc.addEventListener('touchstart', e => {
    if (g || e.touches.length !== 2) return;
    const img = photoFor(e.target);
    if (!img || !img.complete || !img.naturalWidth) return;
    const r = img.getBoundingClientRect(), cs = doc.defaultView.getComputedStyle(img);
    const clone = img.cloneNode(false);
    clone.removeAttribute('loading'); clone.removeAttribute('id'); clone.setAttribute('aria-hidden', 'true'); clone.alt = '';
    clone.className = 'k-pinchcopy';
    Object.assign(clone.style, {left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', objectFit: cs.objectFit, borderRadius: cs.borderRadius});
    doc.body.appendChild(clone); img.style.visibility = 'hidden';
    g = {img, clone, rect: r, start: pts(e.touches)};
    e.preventDefault();
  }, {passive: false});
  doc.addEventListener('touchmove', e => {
    if (!g) return;
    e.preventDefault();
    if (e.touches.length < 2) return;
    const t = pinchTransform(g.start, pts(e.touches), g.rect);
    g.clone.style.transform = `translate(${t.x}px,${t.y}px) scale(${t.scale})`;
  }, {passive: false});
  doc.addEventListener('touchend', e => { if (g && e.touches.length < 2) end(); });
  doc.addEventListener('touchcancel', end);
  // Lifting the fingers must not also count as a tap (next story, open post).
  doc.addEventListener('click', e => { if (Date.now() < quietUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
}
