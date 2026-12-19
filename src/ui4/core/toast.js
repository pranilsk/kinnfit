// KinnFit 4.0 core: toast (snackbar) markup. app.js owns the timer and the single #toast slot.
// Info toasts last 4 s. v5.8.1 (owner): Undo lasts 2 s everywhere, and a touch anywhere closes any toast at once (dismissOnTouch). The element is inside #toast, which is a polite live region.
import {esc} from './format.js';
export const TOAST_MS = 4000;
export const TOAST_ACTION_MS = 2000;
export const TOAST_FOCUS_MS = 5000; // keyboard and screen-reader users who reach the button get a little longer
// Does this touch close the toast? Everything does, except its own button (Undo still has to work).
export const closesToast = t => !(t && t.closest && t.closest('#toast button'));
export function dismissOnTouch(doc, isOpen, close) { doc.addEventListener('pointerdown', e => { if (isOpen() && closesToast(e.target)) close(); }, true); }
export function toastHTML(msg){
  return `<div class="k-toast" role="status">${esc(msg)}</div>`;
}
export function toastActionHTML(msg,label,act){
  return `<div class="k-toast" role="status"><span>${esc(msg)}</span><button type="button" data-act="${esc(act||'undo')}">${esc(label)}</button></div>`;
}
