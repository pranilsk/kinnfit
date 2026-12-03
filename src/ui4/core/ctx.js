// KinnFit 4.0 P3 core: the one handle the logging modules share (the api that app.js passes in), plus tiny formatters.
// The modules never reach into app.js internals; everything they need arrives through X.A (see P3.init in app.js).
import {today, addDays, MON} from './format.js';
import {esc} from './format.js';
import {icon} from '../icons.js';
import * as L from '../log.js';

export const X = { A: null };
export const S = () => X.A.getS();
export const U = () => X.A.getU();
export const online = () => X.A.online();
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const reduceMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export function dayShort(k) { const d = new Date(k + 'T00:00'); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
export function dayLbl(k) { const t = today(); return k === t ? 'Today' : k === addDays(t, -1) ? 'Yesterday' : k === addDays(t, 1) ? 'Tomorrow' : dayShort(k); }
export const time12 = ms => { try { return new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
// Local storage helpers that never throw (private mode, quota)
export const lsGet = k => { try { return X.A.ls.get(k); } catch (e) { return null; } };
export const lsSet = (k, v) => { try { X.A.ls.set(k, v); } catch (e) { /* full or blocked: the log is still in memory and Firestore */ } };
export const lsDel = k => { try { X.A.ls.del(k); } catch (e) { /* ignore */ } };
export const uk = name => name + '-' + (U() ? U().uid : '');

// The sync state chip (offline queue). `pending` is Firestore's own count of writes not yet confirmed by the server.
export function syncInfo() { return L.syncState(online(), X.A.pending ? X.A.pending() : 0); }
export function syncChip() {
  const s = syncInfo(), ic = s.kind === 'ok' ? 'check' : s.kind === 'offline' || s.kind === 'queued' ? 'wifi-off' : 'refresh';
  return `<button type="button" class="k3-sync is-${s.kind}" id="k3sync" data-act="k3" data-k3="sync" aria-label="${esc(s.text)}. Details">${icon(ic, 16)}<span>${esc(s.text)}</span></button>`;
}
