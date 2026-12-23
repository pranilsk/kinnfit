// v6.2.0 (owner, 23 Dec 2026): "While a story is open, swiping also scrolls the Kin feed or the profile behind it."
// body.noscroll (overflow:hidden) does not stop a phone: a swipe on the story still reached the page (iPhone scrolls the
// body anyway, and a full-screen page such as a profile scrolls by itself). While a viewer is open the page is pinned in place
// (html.kf-locked, body fixed at its scroll position), and touch moves and the mouse wheel outside a part that scrolls on
// purpose are stopped. Closing puts every scroll position back exactly.
// lockScroll(doc, win, keep) returns unlock(). keep = CSS selector of parts inside the viewer allowed to scroll (the reply box).
export function lockScroll(doc, win, keep) {
  const html = doc.documentElement, body = doc.body, y = win.scrollY || 0;
  const pages = Array.from(doc.querySelectorAll('.k-page')).map(p => [p, p.scrollTop]);
  html.classList.add('kf-locked'); body.style.top = -y + 'px';
  const stop = e => { const t = e.target; if (keep && t && t.closest && t.closest(keep)) return; if (e.cancelable !== false) e.preventDefault(); };
  const opt = { passive: false };
  doc.addEventListener('touchmove', stop, opt); doc.addEventListener('wheel', stop, opt);
  let done = false;
  return function unlock() {
    if (done) return; done = true;
    doc.removeEventListener('touchmove', stop, opt); doc.removeEventListener('wheel', stop, opt);
    html.classList.remove('kf-locked'); body.style.top = '';
    win.scrollTo(0, y); pages.forEach(([p, t]) => { p.scrollTop = t; });
  };
}
