// KinnFit 4.0 P3 controller: logging (food, water, sleep, weight, workouts, runs, activities). app.js calls init(api) once; the modules never
// reach into app.js internals. The centre Log sheet routes here (data-act="k3" data-k3="log" data-q="food|gym|run|weight|water|sleep|win").
// Screens live in #k3layer (core/pages.js): p3f.js food+health, p3w.js workouts, p3r.js runs and activities.
import * as F from './p3f.js';
import * as W from './p3w.js';
import * as R from './p3r.js';
// v4.4.0: is a run or workout going? (the update waits for it)
export const liveNow = () => { try { return R.isLive() || W.isLive(); } catch (e) { return false; } };
import * as PG from './core/pages.js';
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {X, S, U, online, syncInfo} from './core/ctx.js';

let A = null;
export function init(api) {
  A = api; X.A = api;
  document.addEventListener('input', input);
  document.addEventListener('change', change);
  ['pointerdown', 'pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { R.onPointer(e); }));
  document.addEventListener('submit', e => { const k = e.target.closest && e.target.closest('[data-k3form]'); if (k) submit(k.dataset.k3form, k, e); });
}
const open = () => F.isOpen() ? 'f' : W.isOpen() ? 'w' : R.isOpen() ? 'r' : '';
function closeOthers(keep) { if (keep !== 'f' && F.isOpen()) F.close(); if (keep !== 'w' && W.isOpen()) W.close(); if (keep !== 'r' && R.isOpen()) R.close(); }
const closeLogSheet = () => { try { A.view.sheet = null; A.renderLayer(); } catch (e) { /* closed already */ } };

// What the centre Log sheet shows: workout/run tiles say "Back to your ..." while one is in progress; the win tile needs internet.
export const logState = () => ({ workout: !!W.active(), run: !!R.active(), online: online() });

export function click(name, b, e) {
  const d = b.dataset;
  if (name === 'log') return route(d.q);
  if (name === 'back' || name === 'close') { back(); return; }
  if (name === 'sheetclose') { F.isOpen() ? F.back() : W.isOpen() ? W.closeSheet() : R.isOpen() ? R.closeSheet() : 0; return; }
  if (name === 'sync') { const m = open(); if (m === 'f') F.click('sync', b); else if (m === 'w') W.click('w.sync', b); else if (m === 'r') R.click('r.sync', b); return; }
  if (name.indexOf('f.') === 0) { F.click(name.slice(2), b); return; }
  if (name.indexOf('w.') === 0) { closeOthers('w'); W.click(name, b); return; }
  if (name.indexOf('r.') === 0) { closeOthers('r'); R.click(name, b); return; }
}
function route(q) {
  closeLogSheet();
  switch (q) {
    case 'food': closeOthers('f'); F.open('diary'); return; // v5.0.2 (owner): Create > Food opens the Food day (meals, totals, search); Add breakfast etc. go to search
    case 'water': case 'sleep': case 'weight': closeOthers('f'); F.open(q); return;
    case 'gym': closeOthers('w'); if (W.active()) W.openLive(); else W.open(); return;
    case 'run': closeOthers('r'); R.open(); return;
    case 'activity': closeOthers('r'); R.open({ page: 'manual' }); return;
    case 'win': if (!online()) { A.toast('Needs internet to share a win.'); return; } A.openCompose(); return;
  }
}
// Entry points for old buttons that still exist in the older Track screens (they keep working, in the new screens)
export const openFood = () => { closeOthers('f'); F.open('diary'); };
export const openGym = () => { closeOthers('w'); if (W.active()) W.openLive(); else W.open(); };
export const openRun = () => { closeOthers('r'); R.open(); };
export const openActivity = () => { closeOthers('r'); R.open({ page: 'manual' }); };

export function back() {
  if (F.isOpen()) return F.back();
  if (W.isOpen()) return W.back();
  if (R.isOpen()) return R.back();
  return false;
}
function input(e) { if (!open()) return; if (F.onInput(e)) return; if (W.onInput(e)) return; if (W.onSheetInput(e)) return; R.onInput(e); }
function change(e) { if (!open()) return; F.onChange(e); const t = e.target; if (F.isOpen() && t.id === 'k3wd' && t.value) F.click('wday', { dataset: { v: t.value } }); }
function submit(name, form, e) {
  e.preventDefault();
  if (name.indexOf('f.') === 0) F.submit(name, form); else if (name.indexOf('w.') === 0) W.submit(name, form); else if (name.indexOf('r.') === 0) R.submit(name, form);
}

// ---------------- offline queue and banners ----------------
export function onPending() { F.refreshSync(); W.refreshSync(); R.refreshSync(); }
// SP-T5: a connection change redraws the open page; whatever you were typing (and where) is put back.
export function keepTyped(draw) {
  const d = typeof document !== 'undefined' ? document : null, a = d && d.activeElement;
  const vals = d ? [...d.querySelectorAll('#k3page input[id], #k3page textarea[id], #k3sheet input[id], #k3sheet textarea[id]') /* v6.2.2 (recheck): sheets too (amount, weight, past workout) */].filter(e => e.type !== 'checkbox' && e.type !== 'radio' && e.type !== 'file').map(e => [e.id, e.value]) : [];
  const focusId = a && a.id && vals.some(v => v[0] === a.id) ? a.id : '';
  draw();
  if (!d) return;
  vals.forEach(([id, v]) => { const e = d.getElementById(id); if (e && e.value !== v) e.value = v; });
  if (focusId) { const e = d.getElementById(focusId); if (e && d.activeElement !== e) try { e.focus({ preventScroll: true }); } catch (x) { /* gone */ } }
}
export function onNet() { if (F.isOpen()) keepTyped(F.draw); else if (W.isOpen()) keepTyped(W.draw); else if (R.isOpen()) keepTyped(R.draw); }
// A line on Home when logs are waiting to sync (also shows the count), plus the workout and run resume banners.
export function banners() {
  const s = syncInfo(), q = s.n > 0 ? `<div class="k-banner" role="status">${icon(online() ? 'refresh' : 'wifi-off', 20)}<span class="k-banner-main"><span><b>${esc(s.text)}</b>${online() ? '' : '. They are saved on this phone and upload by themselves when you are back online.'}</span></span></div>` : '';
  return W.banner() + R.banner() + q;
}
export function restore() { W.restore(); R.restore(); }
export function reset() { F.close(); W.forget(); R.close(); PG.close(); }
export const isOpen = () => !!open();
