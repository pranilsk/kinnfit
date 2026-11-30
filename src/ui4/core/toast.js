// KinnFit 4.0 core: toast (snackbar) markup. app.js owns the timer and the single #toast slot.
// Info toasts last 4 s; toasts with an action (Undo) last 8 s. The element is inside #toast, which is a polite live region.
import {esc} from './format.js';
export const TOAST_MS = 4000;
export const TOAST_ACTION_MS = 8000;
export function toastHTML(msg){
  return `<div class="k-toast" role="status">${esc(msg)}</div>`;
}
export function toastActionHTML(msg,label,act){
  return `<div class="k-toast" role="status"><span>${esc(msg)}</span><button type="button" data-act="${esc(act||'undo')}">${esc(label)}</button></div>`;
}
