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

// v5.3.1 (iPhone chat): with a full-screen page or sheet open (chat, comments), iOS also scrolls the document behind it to
// show the text box. That scroll is not in visualViewport.offsetTop, and while the keyboard is up iOS moves fixed layers
// with it, so the chat rose ~80 px: header gone, a gap between the box and the keyboard. The document behind a full-screen
// layer has nothing to show, so it is put back where it was before the keyboard opened. Pages without a layer keep iOS's scroll.
export const LAYER = '.k-page, .k-sheet, .kf-sheet, .sheet-back, .k-cmtback, .k-dialog, .k-sv, #chatlayer > *'; // every overlay that holds a text box
export function holdDoc(win, open, lastY) {
  if (!open) return win.scrollY;
  if (win.scrollY !== lastY && win.document.querySelector(LAYER)) win.scrollTo(win.scrollX || 0, lastY);
  return lastY;
}

export function watchKeyboard(win) {
  const vv = win && win.visualViewport; if (!vv) return () => {};
  const root = win.document.documentElement; let raf = 0, lastY = win.scrollY || 0;
  const run = () => { raf = 0; const s = kbFrom(win.innerHeight, vv); lastY = holdDoc(win, s.open, lastY); applyKb(root, kbFrom(win.innerHeight, vv)); };
  const on = () => { if (!raf) raf = win.requestAnimationFrame(run); };
  vv.addEventListener('resize', on); vv.addEventListener('scroll', on); win.addEventListener('scroll', on, { passive: true }); run();
  return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on); win.removeEventListener('scroll', on); };
}
