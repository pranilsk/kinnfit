// v4.2.5: keep the text box sitting on the phone keyboard, with the chat or comments scrollable above it.
// iPhone does not shrink the page when the keyboard opens: it scrolls the whole screen up to show the text box, which left an
// empty area at the top and a strip of the page under the box. This follows the part of the screen you can see
// (window.visualViewport) and gives CSS its size: html.kb-open, --vvh (visible height), --vvt (how far iOS scrolled it) and
// --kbh (keyboard height). Android already shrinks the page (interactive-widget=resizes-content), so it reports no keyboard here.

// Pure: what the keyboard covers, from the page height and the visible part of the screen.
export function kbFrom(innerH, vv) {
  if (!vv || !(innerH > 0)) return { open: false, h: 0, top: 0, kb: 0 };
  // Zoomed in (pinch): the visible part is small for another reason, so it is not a keyboard.
  if (Math.abs((vv.scale || 1) - 1) > 0.01) return { open: false, h: 0, top: 0, kb: 0 };
  const h = Math.round(vv.height), top = Math.max(0, Math.round(vv.offsetTop || 0)), kb = Math.max(0, Math.round(innerH - h - top));
  // Open or not depends only on how much is hidden, not on how far iOS scrolled: it often scrolls the whole way, so the
  // part under the visible area (kb) is 0 while the keyboard is up.
  return { open: innerH - h > 80, h, top, kb };
}

export function applyKb(root, s) {
  root.classList.toggle('kb-open', s.open);
  if (s.open) { root.style.setProperty('--vvh', s.h + 'px'); root.style.setProperty('--vvt', s.top + 'px'); root.style.setProperty('--kbh', s.kb + 'px'); }
  else ['--vvh', '--vvt', '--kbh'].forEach(p => root.style.removeProperty(p));
}

export function watchKeyboard(win) {
  const vv = win && win.visualViewport; if (!vv) return () => {};
  const root = win.document.documentElement; let raf = 0;
  const run = () => { raf = 0; applyKb(root, kbFrom(win.innerHeight, vv)); };
  const on = () => { if (!raf) raf = win.requestAnimationFrame(run); };
  vv.addEventListener('resize', on); vv.addEventListener('scroll', on); run();
  return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); };
}
