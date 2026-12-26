// KinnFit 4.0 P3 core: one full-screen page plus one bottom sheet on top of it, mounted in #k3layer.
// The logging screens (food, workouts, runs) draw into this host. It owns focus (move in, return on close), inert background,
// Esc, and the scroll position of the page across redraws, so a controller can just call show(pageHTML, sheetHTML) again.
import { morph } from './morph.js';
let host = null, pageEl = null, sheetEl = null, cfg = {};
let pageOpener = null, sheetOpener = null, hadSheet = false, hadPage = false;

function ensure() {
  if (host && host.isConnected) return;
  host = document.getElementById('k3layer');
  if (!host) { host = document.createElement('div'); host.id = 'k3layer'; document.body.appendChild(host); }
  host.innerHTML = '<div id="k3page"></div><div id="k3sheet"></div>';
  pageEl = host.firstChild; sheetEl = host.lastChild;
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !hadPage) return;
    const L = document.getElementById('layer'); if (L && L.classList.contains('over-k3')) return; // a post sheet on top closes first
    if (cfg.esc && cfg.esc()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
// A key for a control that survives a redraw: its data-k3 name plus its data-id/slot/i values.
function keyOf(el) {
  if (!el || !el.dataset) return null;
  if (el.id) return '#' + CSS.escape(el.id);
  if (!el.dataset.k3) return null;
  let s = '[data-k3="' + el.dataset.k3 + '"]';
  ['id', 'slot', 'i', 'v', 'day'].forEach(k => { if (el.dataset[k] != null) s += '[data-' + k + '="' + String(el.dataset[k]).replace(/"/g, '') + '"]'; });
  return s;
}
const refind = (root, key) => { try { return key ? root.querySelector(key) : null; } catch (e) { return null; } };
const focusEl = el => { try { el.focus({ preventScroll: true }); } catch (e) { /* element gone */ } };
function inertBack(on) {
  ['app', 'layer', 'chatlayer'].forEach(id => { const n = document.getElementById(id); if (n && !(id === 'layer' && n.classList.contains('over-k3'))) n.inert = on; });
  const tb = document.querySelector('.k-tabbar'); if (tb) tb.inert = on;
}

// show(pageHTML | null, sheetHTML | null, config). config.esc() runs on Esc and returns true when it handled it.
export function show(page, sheet, c) {
  ensure(); if (c) cfg = c;
  const scroll = pageEl.firstElementChild ? pageEl.firstElementChild.scrollTop : 0;
  const active = document.activeElement, activeKey = active && pageEl.contains(active) ? keyOf(active) : null;
  const ssTop = sheetEl.firstElementChild ? (sheetEl.querySelector('.k-sheet') || {}).scrollTop || 0 : 0;
  if (page == null) { close(); return; }
  const first = !hadPage;
  if (first) pageOpener = document.activeElement;
  // Speed 1.1: the first open builds the page; every later redraw changes only what differs (the same inputs, rows and
  // photos stay), so typing, scroll and focus are kept and nothing flashes.
  if (first) pageEl.innerHTML = page; else morph(pageEl, page);
  hadPage = true;
  const pg = pageEl.firstElementChild;
  // Speed 1.8: lock the background only on the first open (doing it on every redraw forced a whole-app style check).
  if (first) { document.body.classList.add('noscroll'); inertBack(true); }
  if (!first && pg) pg.style.animation = 'none'; // a redraw must not replay the fade-in
  if (first) { const h = pg.querySelector('h1'); if (h) requestAnimationFrame(() => { const a = document.activeElement; if (h.isConnected && (!a || a === document.body || a === pageOpener)) focusEl(h); }); }
  else if (pg) pg.scrollTop = scroll;
  const opening = !!sheet && !hadSheet;
  if (opening) sheetOpener = active && active !== document.body ? active : null;
  const sheetKey = opening ? keyOf(sheetOpener) : null;
  if (opening) cfg._sheetKey = sheetKey;
  if (!sheet && hadSheet) ghostOut(sheetEl); // D-48 (MF-6): a closing sheet fades out (150 ms) instead of vanishing
  if (opening || !sheet) sheetEl.innerHTML = sheet || ''; else morph(sheetEl, sheet);
  if (sheet && !opening) sheetEl.querySelectorAll('.k-scrim,.k-sheet').forEach(n => { n.style.animation = 'none'; });
  pageEl.inert = !!sheet;
  if (sheet) {
    const sh = sheetEl.querySelector('.k-sheet');
    if (opening) { const h = sheetEl.querySelector('h2'); if (h) focusEl(h); }
    else if (sh) sh.scrollTop = ssTop;
    // typing in a sheet field redraws the sheet; keep the caret where it was
    if (!opening && active && sheetEl.contains(active) === false && active.id) { const again = sheetEl.querySelector('#' + CSS.escape(active.id)); if (again && cfg.keepFocus !== false && document.activeElement === document.body) focusEl(again); }
  } else if (hadSheet) {
    // Sheet closed: focus returns to the control that opened it (found again after the redraw), else the page heading.
    const back = refind(pageEl, cfg._sheetKey) || (sheetOpener && sheetOpener.isConnected ? sheetOpener : null) || pageEl.querySelector('h1');
    if (back) focusEl(back);
  } else if (activeKey) {
    const again = refind(pageEl, activeKey); if (again && document.activeElement === document.body) focusEl(again);
  }
  hadSheet = !!sheet;
}
// D-48 (MF-6): the closed sheet is kept for 150 ms in an inert, unclickable copy and faded out (the same way the old sheets do in app.js
// fadeOut). Its ids are removed so nothing finds it; focus has already moved on, so screen readers are not kept waiting.
export function ghostOut(host) {
  try {
    const n = host && host.firstElementChild; if (!n || typeof n.animate !== 'function' || document.hidden) return false;
    n.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); n.removeAttribute('id');
    const g = document.createElement('div'); g.className = 'kf-ghost'; g.style.zIndex = '92'; g.setAttribute('aria-hidden', 'true'); g.inert = true; g.appendChild(n); document.body.appendChild(g);
    const done = () => { try { g.remove(); } catch (e) { /* gone already */ } }; setTimeout(done, 400);
    const an = n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    if (an && an.finished) an.finished.then(done, done);
    return true;
  } catch (e) { return false; }
}
export function close() {
  if (!host) return;
  pageEl.innerHTML = ''; sheetEl.innerHTML = ''; pageEl.inert = false; host.inert = false; const L = document.getElementById('layer'); if (L) L.classList.remove('over-k3');
  const was = hadPage; hadPage = false; hadSheet = false; cfg = {};
  document.body.classList.remove('noscroll'); inertBack(false);
  const o = pageOpener; pageOpener = null; sheetOpener = null;
  if (was && closeHook) { try { closeHook(); } catch (e) { /* the redraw reports its own errors */ } }
  if (was && o && o.isConnected && o.focus) focusEl(o); else if (was) { const m = document.getElementById('app'); if (m) focusEl(m); }
}
export const isOpen = () => hadPage;
// Speed 1.7: the main screen is not redrawn while a full-screen page covers it; the app redraws it once when the page closes.
let closeHook = null;
export const onClose = fn => { closeHook = fn; };
export const hasSheet = () => hadSheet;
// Set text of one region without redrawing the page (search results, timers); returns false when the region is gone.
export function patch(id, html) { const el = document.getElementById(id); if (!el) return false; el.innerHTML = html; return true; }
export function setText(id, text) { const el = document.getElementById(id); if (!el) return false; if (el.textContent !== text) el.textContent = text; return true; }
