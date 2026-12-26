// KinnFit 4.0 P3: Gym workouts (F4). Hub with routines and quick tools, template preview, live workout, rest timer, add/custom exercise,
// exercise detail, warm-up, interval timer, finish check, summary with a share card (ui6/share.js), routine builder,
// resume after the app closes, history and past-workout edit.
// Nothing here posts on its own (LC-07): a post only happens when the person opens the share card and taps Post.
// The active workout is saved to localStorage after every change, so closing the app or the day changing loses nothing.
import * as K from './kit.js';
import * as PG from './core/pages.js';
import * as L from './log.js';
import * as SH from '../ui6/share.js'; // v5.1.0: the share card
import {icon} from './icons.js';
import {esc, today, addDays, fmt, r1, num, short} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {X, S, U, online, dayShort, dayLbl, syncChip, lsGet, lsSet, lsDel, uk, reduceMotion, time12} from './core/ctx.js';

const A = () => X.A;
let w = null;          // the active workout (also in localStorage)
let g = null;          // screen state {page, sheet, ...}
let tick = null;       // 1 s interval for the timer bar and rest countdown
let iv = null;         // interval timer state
const KEY = () => uk('kinn-wk');
const r2 = n => Math.round(n * 100) / 100;
export const isOpen = () => !!g;
// v4.4.0 (audit client 14): a workout in progress holds the update back.
// A workout left untouched for 8 hours (abandoned) does not hold updates back forever.
// D-21: idle is measured from the last change (lastAt), not the start; a workout untouched for 8 hours is over.
const IDLE = 8 * 3600e3, lastOf = v => Number(v.lastAt) || Number(v.startedAt) || 0;
export const isLive = (now = Date.now()) => !!(w && w.startedAt && now - (Number(w.lastAt) || Number(w.startedAt) || 0) < 8 * 3600e3);
export const active = () => w;

// ---------------- storage ----------------
function save() { if (w) { w.lastAt = Date.now(); try { lsSet(KEY(), JSON.stringify(w)); } catch (e) { /* quota */ } } }
export function restore() {
  if (!U()) return null;
  try { const v = JSON.parse(lsGet(KEY()) || 'null'); w = v && v.rows && v.startedAt ? v : null; } catch (e) { w = null; }
  if (w && Date.now() - lastOf(w) >= IDLE) { w = null; lsDel(KEY()); } // D-21
  return w;
}
export function forget() { w = null; g = null; stopTick(); }
const clearActive = () => { w = null; lsDel(KEY()); stopTick(); };

// ---------------- helpers ----------------
const EX = () => A().exercises();
const exOf = id => A().exOf(id);
const lastSets = id => { const h = A().exHistory(id).filter(x => !w || x.date !== w.day || w.past); return h.length ? h[h.length - 1] : null; };
const setTxt = (ex, s) => A().setText(ex, s);
function lastTime(id) {
  const ex = exOf(id), h = A().exHistory(id).filter(x => !w || x.date < w.day); if (!ex || !h.length) return '';
  const l = h[h.length - 1]; return 'Last time ' + short(l.date) + ': ' + l.sets.map(s => setTxt(ex, s)).join(', ');
}
function newRows(id, n) {
  const ex = exOf(id), h = A().exHistory(id).filter(x => !w || x.date < w.day), last = h.length ? h[h.length - 1].sets : null, nx = last ? A().nextFor(ex) : null;
  const count = n || Math.min(5, Math.max(3, last ? last.length : 3));
  return Array.from({ length: count }, (_, i) => {
    const ref = last ? last[Math.min(i, last.length - 1)] : null;
    return { id: 's' + Date.now() + '-' + i + Math.random().toString(36).slice(2, 5), ex: id, w: nx ? nx.w : (ref ? ref.w : null), r: nx ? nx.r : (ref ? ref.r : ex.lo), done: false };
  });
}
const sessionDay = () => w.day;
function dayWriteSets(add, rm) {
  const k = sessionDay(), fb = A().fb;
  if (add && add.length) { let s = S().sessions.find(z => z.date === k); if (!s) { s = { date: k, sets: [] }; S().sessions.push(s); S().sessions.sort((a, b) => a.date < b.date ? -1 : 1); } s.sets = s.sets.concat(add); A().dayWrite(k, { sets: fb.arrAdd(...add) }); }
  if (rm && rm.length) { const s = S().sessions.find(z => z.date === k); const ids = new Set(rm.map(x => x.id)); if (s) s.sets = s.sets.filter(x => !ids.has(x.id)); A().dayWrite(k, { sets: fb.arrDel(...rm) }); }
}
const setOf = r => ({ id: r.id, ex: r.ex, w: r.w || 0, r: r.r });
const doneRows = () => w.rows.filter(r => r.done);
const elapsed = () => L.elapsedSec(w, Date.now());

// ---------------- timers ----------------
function startTick() { stopTick(); tick = setInterval(onTick, 1000); }
function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
function onTick() {
  if (g && g.page === 'live' && !w.past) PG.setText('k3wt', L.mmss(elapsed()));
  if (w && w.restEnd) {
    const left = Math.ceil((w.restEnd - Date.now()) / 1000);
    if (left <= 0) { w.restEnd = 0; w.restDone = Date.now(); save(); restDone(); }
    else { PG.patch('k3rest', restPill()); const t = document.getElementById('k3rs'); if (t) t.textContent = L.mmss(left); }
  }
  if (w && w.restDone && Date.now() - w.restDone > 6000) { w.restDone = 0; PG.patch('k3rest', restPill()); }
  if (iv) ivTick();
}
function beep() {
  if (lsGet('kinn-rest-sound') === '0') return;
  try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C(), o = c.createOscillator(), gn = c.createGain(); o.frequency.value = 880; gn.gain.value = 0.08; o.connect(gn); gn.connect(c.destination); o.start(); setTimeout(() => { o.stop(); c.close(); }, 260); } catch (e) { /* no audio */ }
}
function buzz() { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* unsupported */ } }
function restDone() { buzz(); beep(); A().announce('Rest done. Next set.'); PG.patch('k3rest', restPill()); if (g && g.sheet && g.sheet.type === 'rest') draw(); }
function startRest(sec) { const s = sec != null ? sec : (S().restSec == null ? 90 : S().restSec); if (!s || w.past) return; w.restEnd = Date.now() + s * 1000; w.restTotal = s; w.restDone = 0; save(); PG.patch('k3rest', restPill()); }
function restLeft() { return w && w.restEnd ? Math.max(0, Math.ceil((w.restEnd - Date.now()) / 1000)) : 0; }
function restPill() {
  if (!w || w.past) return '';
  if (w.restEnd) return `<button type="button" class="k3-restpill" ${K.act('w.rest')} aria-label="Rest timer, ${restLeft()} seconds left. Open">${icon('timer', 20)}<span>Rest</span><b id="k3rs" class="num">${L.mmss(restLeft())}</b></button>`;
  if (w.restDone) return `<div class="k3-restpill is-done" role="status">${icon('check', 20)}<span>Rest done. Next set.</span></div>`;
  return '';
}

// ---------------- entry points ----------------
export function open() {
  g = g || { page: 'hub', sheet: null };
  if (!g.page || g.page === 'summary' && !g.sum) g.page = 'hub';
  A().armBack(); if (w && !tick) startTick(); draw();
}
export function openLive() { if (!w) { open(); return; } g = { page: 'live', sheet: null }; A().armBack(); startTick(); draw(); }
export function close() { if (iv) stopIv(); /* SP-G3: the interval timer and its screen-awake lock end with the page */ g = null; PG.close(); if (!w) stopTick(); }
export function back() {
  if (!g) return false;
  if (g.sheet) { if (g.sheet.type === 'ivrun' && iv) { stopIv(); } g.sheet = null; draw(); return true; }
  if (g.page === 'live') { g.page = 'hub'; draw(); A().toast('Your workout is still running. Tap Finish to end it.'); return true; }
  if (g.page === 'summary') { close(); return true; }
  if (g.page === 'builder') { leaveBuilder(); return true; }
  if (g.page === 'detail') { g.page = 'history'; draw(); return true; }
  if (g.page === 'history') { g.page = 'hub'; draw(); return true; }
  close(); return true;
}
export function closeSheet() { if (g && g.sheet) { if (g.sheet.type === 'ivrun') stopIv(); g.sheet = null; draw(); } }
export function draw() {
  if (!g) return;
  let pg = '', sh = null;
  switch (g.page) { case 'hub': pg = hubPage(); break; case 'live': pg = w ? livePage() : hubPage(); break; case 'summary': pg = summaryPage(); break; case 'builder': pg = builderPage(); break; case 'history': pg = historyPage(); break; case 'detail': pg = detailPage(); break; }
  if (g.sheet) sh = sheetHTML(g.sheet);
  PG.show(pg, sh, { esc: back });
}
export function refreshSync() { if (g) PG.patch('k3sync-w', syncChip()); }

// ---------------- home banner ----------------
export function banner() {
  if (!w) return '';
  const n = doneRows().length;
  return `<div class="k-banner k-banner--ok" role="status">${icon('dumbbell', 20)}<span class="k-banner-main"><span><b>Workout in progress</b>, ${esc(w.name)} · ${n} ${n === 1 ? 'set' : 'sets'}${w.past ? '' : ' · ' + L.mmss(elapsed())}</span><span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" ${K.act('w.resume')}>Resume</button></span></span></div>`;
}

// ---------------- hub (F4-01) ----------------
const tplList = () => S().templates || [];
function lastDoneOf(t) {
  const meta = S().wmeta || {}; let best = '';
  Object.keys(meta).forEach(d => { (meta[d] || []).forEach(m => { if ((m.t === t.id || m.name === t.name) && d > best) best = d; }); });
  return best;
}
function lastSession() { return S().sessions.filter(s => s.sets.length).pop(); }
function hubPage() {
  const tpl = tplList(), last = lastSession(), full = tpl.length >= L.ROUTINE_LIMIT;
  const resume = w ? `<section class="k-block k-block--lav k3-resume" aria-label="Workout in progress"><b>Workout in progress</b><span>${esc(w.name)} · ${doneRows().length} sets done${w.past ? '' : ' · ' + L.mmss(elapsed())}</span><span class="k-help k3-ink">Tap Finish to end it. Going back never stops it.</span>${K.btn('Resume workout', 'w.resume', { cls: 'k-btn--ink' })}</section>` : '';
  // v5.0 Monochrome (Figma 5.5): × Workout +, "Your templates" rows with a Start pill, then "Or" rows with a chevron.
  const well = ic => `<span class="kf-well" aria-hidden="true">${icon(ic, 20)}</span>`;
  const rows = tpl.map(t => { const d = lastDoneOf(t), n = (t.ex || []).length;
    return `<div class="kcr-row kf-wtpl"><button type="button" class="kf-wtpl-open kf-press" ${K.act('w.preview', { id: t.id })}>${well('dumbbell')}<span class="kcr-pt"><b>${esc(t.name)}</b><small>${n} ${n === 1 ? 'exercise' : 'exercises'} · ${d ? 'last ' + esc(dayLbl(d)) : 'not done yet'}</small></span></button><button type="button" class="kf-pill kf-pill--soft kf-press" ${K.act('w.starttpl', { id: t.id })} aria-label="Start ${esc(t.name)}">Start</button></div>`; }).join('');
  const orRow = (ic, t, sub, k) => `<button type="button" class="kcr-row kf-press" ${K.act(k)}>${well(ic)}<span class="kcr-pt"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button>`;
  const rest = S().restSec == null ? 90 : S().restSec;
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${online() ? '' : K.banner('warn', 'wifi-off', 'You are offline. Your workout is saved on this phone and syncs later.')}${resume}
    <section class="kf-wsec"><div class="kcr-sechead"><h2>Your templates</h2>${tpl.length ? `<span class="kf-meal-kc">${tpl.length} of ${L.ROUTINE_LIMIT}</span>` : ''}</div>
      ${tpl.length ? `<div class="kcr-list">${rows}</div>` : `<p class="k-help kf-wempty">Save your routine, like Push day, and start it in one tap. Tap + to make one.</p>`}
      ${full ? K.banner('warn', 'info', `You can keep ${L.ROUTINE_LIMIT} routines. Delete one to add another.`) : ''}</section>
    <section class="kf-wsec"><div class="kcr-sechead"><h2>Or</h2></div><div class="kcr-list">
      ${w ? '' : orRow('plus', 'Start empty workout', '', 'w.startempty')}
      ${!w && last ? orRow('refresh', 'Repeat last', esc(short(last.date)) + ' · ' + new Set(last.sets.map(x => x.ex)).size + ' exercises', 'w.repeat') : ''}
      ${orRow('fire', 'Warm-up · 5 min', 'Moves for the muscles you train', 'w.warm')}
      ${orRow('timer', 'Interval timer', 'Work and rest rounds', 'w.interval')}
      ${orRow('clock', 'Rest timer', rest ? L.mmss(rest) + ' after each set' : 'Off', 'w.restset')}
      ${orRow('calendar', 'Log a past workout', 'Add one you forgot, on its own date', 'w.past')}
      ${orRow('list', 'History', 'Past sessions and progress', 'w.history')}</div></section>`;
  return K.page('Workout', body, { back: 'close', backIcon: 'close', backLabel: 'Close workouts', right: full ? '' : K.iconBtn('plus', 'New routine', 'w.newtpl') });
}

// ---------------- live workout (F4-02) ----------------
function exCard(id) {
  const ex = exOf(id); if (!ex) return '';
  const rows = w.rows.filter(r => r.ex === id), lt = lastTime(id), unitW = ex.kind === 'bw' ? 'kg (extra)' : 'kg', unitR = ex.unit === 'sec' ? 'sec' : 'reps';
  const rowHTML = rows.map((r, i) => `<div class="k3-set${r.done ? ' is-done' : ''}" data-row="${esc(r.id)}">
      <span class="k3-setn" aria-hidden="true">${i + 1}</span>
      <label class="k-sr" for="w-${r.id}">Set ${i + 1} weight in kg</label><input class="k-input k3-in" id="w-${r.id}" data-k3in="w" data-id="${esc(r.id)}" inputmode="decimal" value="${r.w == null || r.w === 0 && ex.kind !== 'bw' ? '' : r.w}" placeholder="${unitW}"${r.done ? ' readonly' : ''}>
      <label class="k-sr" for="r-${r.id}">Set ${i + 1} ${unitR}</label><input class="k-input k3-in" id="r-${r.id}" data-k3in="r" data-id="${esc(r.id)}" inputmode="numeric" value="${r.r == null ? '' : r.r}" placeholder="${unitR}"${r.done ? ' readonly' : ''}>
      <button type="button" class="k3-tick${r.done ? ' is-on' : ''}" ${K.act('w.tick', { id: r.id })} aria-pressed="${!!r.done}" aria-label="Set ${i + 1}${r.done ? ' done. Tap to undo' : ': mark done'}">${icon('check', 22)}</button>
      ${K.iconBtn('trash', 'Delete set ' + (i + 1), 'w.delset', { id: r.id }, 'k3-setdel')}
      ${r.pr ? `<span class="k-tag k-tag--volt k3-pr">${icon('trophy', 14)} New best</span>` : ''}${r.err ? `<span class="k-error k3-seterr" role="alert">${icon('alert', 16)}<span>${esc(r.err)}</span></span>` : ''}</div>`).join('');
  return `<section class="k-card k3-ex" aria-labelledby="k3e-${id}"><div class="k3-exh"><button type="button" class="k3-exname" ${K.act('w.exinfo', { id })}><h2 class="k-h2" id="k3e-${id}">${esc(ex.name)}</h2><small class="k-help">${esc(ex.group)} · ${esc(A().EQUIP[ex.kind] || '')}</small></button>${K.iconBtn('trash', 'Remove ' + ex.name + ' from this workout', 'w.delex', { id })}</div>
    ${lt ? `<p class="k-help k3-last">${esc(lt)}</p>` : '<p class="k-help k3-last">First time. Add what you lift.</p>'}
    <div class="k3-sethead" aria-hidden="true"><span>Set</span><span>${unitW}</span><span>${unitR}</span><span></span></div>${rowHTML}
    ${K.small('Add set', 'w.addset', { d: { id }, icon: 'plus' })}</section>`;
}
function livePage() {
  const exs = [...new Set(w.rows.map(r => r.ex))], n = doneRows().length;
  // v5.0 Monochrome (Figma 5.6): time and sets in one quiet line under the title; Finish sits top right.
  const bar = `<p class="kf-wlive" role="group" aria-label="Workout"><span><span class="k-sr">${w.past ? 'Date' : 'Time'} </span><b id="k3wt" class="num">${w.past ? esc(dayShort(w.day)) : L.mmss(elapsed())}</b></span> · <span>Sets <b class="num" id="k3ws">${n}</b></span></p>`;
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${online() ? '' : K.banner('warn', 'wifi-off', 'You are offline. Every set is saved on this phone.')}${bar}
    ${exs.length ? exs.map(exCard).join('') : K.empty('dumbbell', 'Add your first exercise', 'Pick an exercise, then tick each set as you finish it.')}
    <div class="k-stack">${K.btn('Add exercise', 'w.addex', { cls: 'k-btn--ghost', icon: 'plus' })}${K.btn('Discard workout', 'w.discard', { cls: 'k-btn--ghost k3-danger' })}</div>
    <div class="k3-restslot" id="k3rest" aria-live="polite">${restPill()}</div>`;
  return K.page(w.name, body, { back: 'back', backLabel: 'Back. Workout keeps running', right: `<button type="button" class="kf-nppost kf-press" ${K.act('w.finish')}>Finish</button>` });
}
export function onInput(e) {
  const t = e.target; if (!g || !w || !t.dataset || !t.dataset.k3in) return false;
  const r = w.rows.find(x => x.id === t.dataset.id); if (!r) return true;
  const v = t.value.trim() === '' ? null : num(t.value);
  if (t.dataset.k3in === 'w') r.w = v; else r.r = v;
  if (r.err) { r.err = ''; const el = t.closest('.k3-set'), er = el && el.querySelector('.k3-seterr'); if (er) er.remove(); }
  save(); return true;
}
function tickSet(id) {
  const r = w.rows.find(x => x.id === id); if (!r) return;
  const ex = exOf(r.ex);
  if (r.done) { r.done = false; r.pr = false; dayWriteSets(null, [setOf(r)]); save(); draw(); updateSets(); return; }
  const p = L.setProblem(ex, r.w || 0, r.r || 0);
  if (p) { r.err = p; save(); draw(); const el = document.getElementById((p.startsWith('Add the weight') ? 'w-' : 'r-') + r.id); if (el) el.focus(); return; }
  r.err = ''; r.w = r.w || 0; r.done = true;
  // A new best: beats every session before this one (estimated 1-rep max, or reps for bodyweight). Nothing is posted.
  const hist = A().exHistory(r.ex).filter(h => h.date < w.day), bwm = (ex.kind === 'bw' || ex.unit === 'sec') && !r.w;
  const prev = Math.max(0, ...hist.filter(h => h.bw === bwm).map(h => h.best)), score = bwm ? r.r : L.e1rm(r.w, r.r);
  r.pr = prev > 0 && score > prev + 0.01;
  if (r.pr) { A().announce('New best on ' + ex.name); if (!reduceMotion()) { try { A().confetti(); } catch (e) { /* decorative */ } } }
  if (!w.first) { w.first = true; try { A().countArea(20); } catch (e) { /* optional */ } }
  dayWriteSets([setOf(r)], null); save(); startRest(); draw(); updateSets();
}
const updateSets = () => PG.setText('k3ws', String(doneRows().length));

// ---------------- start / repeat / finish ----------------
function newWorkout(name, exIds, o) {
  const opts = o || {};
  w = { id: 'w' + Date.now(), name: name || 'Workout', tplId: opts.tplId || '', startedAt: opts.startedAt || Date.now(), pausedMs: 0, day: opts.day || today(), past: !!opts.past, ex: exIds.slice(), rows: [], restEnd: 0, share: false };
  exIds.forEach(id => { if (exOf(id)) w.rows = w.rows.concat(newRows(id)); });
  save(); g = { page: 'live', sheet: null }; startTick(); draw();
  A().toast(opts.past ? 'Adding a workout for ' + dayShort(w.day) + '.' : 'Started ' + w.name + '. Let’s go.');
}
function startTpl(id) {
  if (w) { A().toast('Finish or discard your current workout first.'); return; }
  const t = tplList().find(x => x.id === id); if (!t) return;
  const ids = (t.ex || []).filter(exOf); if (!ids.length) { A().toast('That routine has no exercises yet.'); return; }
  newWorkout(t.name, ids, { tplId: t.id });
}
function repeatLast() {
  const l = lastSession(); if (!l) return;
  const ids = [...new Set(l.sets.map(x => x.ex))].filter(exOf);
  const meta = (S().wmeta || {})[l.date]; newWorkout(meta && meta[0] ? meta[0].name : 'Workout ' + short(l.date), ids);
}
async function finish() {
  if (!w) return;
  const n = doneRows().length, un = L.unticked(w);
  if (!n) {
    const ok = await confirmDialog({ title: 'End without saving?', body: 'You have not ticked any sets, so nothing will be saved.', confirmLabel: 'End workout', cancelLabel: 'Keep going', danger: true });
    if (ok) { clearActive(); g = { page: 'hub', sheet: null }; draw(); } return;
  }
  if (un) {
    const ok = await confirmDialog({ title: `${un} ${un === 1 ? 'set is' : 'sets are'} not ticked`, body: `Finish anyway? Unticked sets are not saved. You have ${n} ticked ${n === 1 ? 'set' : 'sets'}.`, confirmLabel: 'Finish anyway', cancelLabel: 'Keep going' });
    if (!ok) return;
  }
  const keep = doneRows(); w.rows = keep; w.endedAt = w.past ? w.startedAt : Date.now();
  const sets = keep.map(setOf);
  const sum = L.workoutSummary(sets, exOf, id => A().exHistory(id).filter(h => h.date < w.day));
  const meta = { id: w.id, name: w.name.slice(0, 30), s: w.startedAt, e: w.endedAt, n: sets.length, v: sum.volume }; if (w.tplId) meta.t = w.tplId;
  // v5.3.0 (audit F12): the summary compares with the last time you did this workout.
  // v5.3.1: a routine is matched by its id, so renaming it (or another workout with the same name) does not pick the wrong one.
  let prev = null; try { const wm = S().wmeta || {}, nmL = w.name.toLowerCase(), tid = w.tplId || '', same = m => tid && m.t ? m.t === tid : String(m.name || '').toLowerCase() === nmL; Object.keys(wm).filter(d => d < w.day).sort().reverse().some(d => (prev = (wm[d] || []).filter(same).pop() || null)); } catch (e) { prev = null; }
  const day = w.day; S().wmeta = S().wmeta || {}; S().wmeta[day] = (S().wmeta[day] || []).concat([meta]);
  A().dayWrite(day, { wk: A().fb.arrAdd(meta) });
  g = { page: 'summary', sheet: null, sum, w: Object.assign({}, w), meta, prev };
  const past = !!w.past; clearActive(); draw(); // clearActive empties w, so read it first
  if (!past) setTimeout(() => { try { A().confetti && A().confetti(); } catch (e) { /* no confetti */ } }, 80); // a moment to enjoy (opacity-free canvas, skipped under reduced motion)
}
async function discard() {
  const n = doneRows().length;
  const ok = await confirmDialog({ title: 'Discard this workout?', body: n ? `The ${n} ${n === 1 ? 'set' : 'sets'} you ticked will be deleted.` : 'You have not ticked any sets, so nothing is lost.', confirmLabel: 'Discard workout', cancelLabel: 'Keep going', danger: true });
  if (!ok) return;
  const rm = doneRows().map(setOf); if (rm.length) dayWriteSets(null, rm);
  clearActive(); g = { page: 'hub', sheet: null }; draw(); A().toast('Workout discarded.');
}

// ---------------- summary (F4-06) ----------------
function summaryPage() {
  const s = g.sum, wk = g.w, dur = L.elapsedSec(wk, wk.endedAt), tpl = tplList().some(t => t.name.toLowerCase() === wk.name.toLowerCase());
  const stat = (n, l) => `<div class="k3-stat"><b class="num">${n}</b><small>${l}</small></div>`;
  const prs = s.prs.length ? `<section class="k-card" aria-label="New bests"><h2 class="k-h2">${icon('trophy', 20)} New bests</h2>${s.prs.map(p => `<p><b>${esc(p.name)}</b>: ${p.best} (was ${p.prev})</p>`).join('')}<p class="k-help">Estimated one-rep max. Bodyweight moves count reps.</p></section>` : '';
  const share = wk.past ? '' : K.btn('Share', 'w.share', { icon: 'share' }); // v5.1.0: opens the share card; nothing is posted until Post is tapped
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div><section class="k-block k-block--hero k3-sumhero"><span class="k-help k3-ondark">${wk.past ? 'Logged for ' + esc(dayShort(wk.day)) : 'Workout saved'}</span><h2 class="k3-sumname">${esc(wk.name)}</h2>
    <div class="k3-stats">${stat(wk.past ? '--' : L.mmss(dur), 'Time')}${stat(s.exercises, 'Exercises')}${stat(s.sets, 'Sets')}${stat(fmt(s.volume), 'Volume (kg)')}</div></section>
    ${prs}${moreHTML(s, wk, g.prev)}
    <div class="k-stack">${share}${tpl ? '' : K.btn('Save as routine', 'w.savetpl', { cls: 'k-btn--ghost', icon: 'plus' })}${K.btn('Done', 'w.done', { cls: share ? 'k-btn--ghost' : 'k-btn--primary' })}</div>`;
  return K.page('Workout summary', body, { back: 'close', backLabel: 'Close summary' });
}
// v5.3.0 (audit F12): how this compares with last time, and the streak it keeps going.
function moreHTML(s, wk, prev) {
  const bits = [];
  if (prev && +prev.v > 0 && s.volume > 0) { const d = s.volume - +prev.v; bits.push(d > 0 ? `<b>+${fmt(d)} kg</b> more volume than last time` : d < 0 ? `${fmt(-d)} kg less volume than last time` : 'Same volume as last time'); }
  else if (prev && +prev.n > 0) { const d = s.sets - +prev.n; bits.push(d > 0 ? `<b>${d} more ${d === 1 ? 'set' : 'sets'}</b> than last time` : d < 0 ? `${-d} fewer ${d === -1 ? 'set' : 'sets'} than last time` : 'Same number of sets as last time'); }
  else if (!wk.past) bits.push('Your first time logging this workout');
  let streak = 0; try { streak = +(A().activity && A().activity().streak) || 0; } catch (e) { streak = 0; }
  if (!wk.past && streak > 1) bits.push(`${icon('fire', 16)} <b>${streak}-day streak</b>`);
  return bits.length ? `<section class="k-card k3-sumvs" aria-label="How it went">${bits.map(b => `<p>${b}</p>`).join('')}</section>` : '';
}
function openShare() {
  const s = g.sum, wk = g.w, sec = L.elapsedSec(wk, wk.endedAt);
  SH.open(weight => SH.workoutModel(wk, s, sec, weight), () => { if (g) draw(); }, { weight: s.volume > 0, at: wk.endedAt });
  g.sheet = { type: 'share' }; draw();
}
function saveAsRoutine() {
  const wk = g.w, ids = [...new Set(wk.rows.map(r => r.ex))];
  const res = L.addRoutine(tplList(), { id: 't' + Date.now(), name: wk.name.slice(0, 30), ex: ids });
  if (!res.ok) { A().toast(res.msg); return; }
  S().templates = res.list; A().saveUser({ templates: res.list }); draw(); A().toast('Saved “' + wk.name + '” as a routine.');
}

// ---------------- sheets ----------------
function sheetHTML(s) {
  switch (s.type) {
    case 'share': return SH.sheetHTML();
    case 'preview': return previewSheet(s);
    case 'addex': return addExSheet(s);
    case 'newex': return newExSheet(s);
    case 'exinfo': return exInfoSheet(s);
    case 'rest': return restSheet();
    case 'restset': return restSetSheet();
    case 'warm': return warmSheet(s);
    case 'interval': return intervalSheet(s);
    case 'ivrun': return ivRunSheet();
    case 'past': return pastSheet(s);
    case 'editset': return editSetSheet(s);
    case 'sync': return K.sheet('Sync', `<div class="k-stack"><p>${esc(syncChip().replace(/<[^>]+>/g, ''))}</p>${K.btn('Close', 'sheetclose', { cls: 'k-btn--ghost' })}</div>`);
  }
  return '';
}
function previewSheet(s) {
  const t = tplList().find(x => x.id === s.id); if (!t) return K.sheet('Routine', '<p class="k-help">That routine is gone.</p>');
  const items = (t.ex || []).map(id => { const ex = exOf(id); if (!ex) return ''; const h = A().exHistory(id), l = h.length ? h[h.length - 1] : null;
    return `<div class="k-row k-row--static"><span class="k-row-main">${esc(ex.name)}<small>${esc(ex.group)}${l ? ' · last ' + l.sets.map(x => setTxt(ex, x)).join(', ') : ' · not done yet'}</small></span></div>`; }).join('');
  return K.sheet(t.name, `<div class="k-stack"><div class="k-list">${items || '<div class="k-row k-row--static">No exercises yet</div>'}</div>
    ${K.btn(w ? 'Finish your current workout first' : 'Start workout', 'w.starttpl', { d: { id: t.id }, dis: !!w })}
    <div class="k3-row2">${K.btn('Edit', 'w.edittpl', { cls: 'k-btn--ghost k-btn--small', d: { id: t.id } })}${K.btn('Delete', 'w.deltpl', { cls: 'k-btn--ghost k-btn--small k3-danger', d: { id: t.id } })}</div></div>`);
}
function addExSheet(s) {
  const q = (s.q || '').trim().toLowerCase(), have = new Set(s.mode === 'builder' ? (g.bd ? g.bd.ex : []) : w.rows.map(r => r.ex));
  const list = EX().filter(e => (!s.group || e.group === s.group) && (!q || e.name.toLowerCase().includes(q))).slice(0, 60);
  const inner = `<div class="k-stack"><div class="k-field"><label class="k-label" for="k3exq">Search exercises</label><input class="k-input" id="k3exq" type="search" value="${esc(s.q || '')}" placeholder="Curl, squat, plank" autocomplete="off"></div>
    <div class="k-chips" role="group" aria-label="Muscle group">${K.chip('All', 'w.exgroup', !s.group, { v: '' })}${A().EX_GROUPS.map(x => K.chip(x, 'w.exgroup', s.group === x, { v: x })).join('')}</div>
    <div class="k-list" id="k3exres">${exResults(list, have, s)}</div>
    ${K.btn('Can’t find it? Create your own', 'w.newex', { cls: 'k-btn--ghost', d: { name: s.q || '' } })}</div>`;
  return K.sheet('Add an exercise', inner);
}
function exResults(list, have, s) {
  if (!list.length) return `<div class="k-row k-row--static"><span class="k-row-main">No exercise called “${esc(s.q || '')}”<small>You can create it below.</small></span></div>`;
  return list.map(e => `<button type="button" class="k-row is-link" ${K.act('w.pickex', { id: e.id })}><span class="k-row-main">${esc(e.name)}<small>${esc(e.group)} · ${esc(A().EQUIP[e.kind] || '')}</small></span><span class="k-row-end">${have.has(e.id) ? icon('check', 20) : icon('plus', 20)}</span></button>`).join('');
}
function newExSheet(s) {
  const inner = `<form data-k3form="w.newex" class="k-stack" novalidate>${K.field('k3nx', 'Name', { name: 'name', max: 40, value: s.name || '', err: s.err })}
    <div class="k-field"><label class="k-label" for="k3ng">Muscle group</label><select class="k-input" id="k3ng" name="group">${A().EX_GROUPS.map(x => `<option>${x}</option>`).join('')}</select></div>
    <div class="k-field"><label class="k-label" for="k3nk">Equipment</label><select class="k-input" id="k3nk" name="kind">${Object.keys(A().EQUIP).map(x => `<option value="${x}">${esc(A().EQUIP[x])}</option>`).join('')}</select></div>
    <div class="k-field"><label class="k-label" for="k3nu">Counted in</label><select class="k-input" id="k3nu" name="unit"><option value="reps">Reps</option><option value="sec">Seconds</option></select></div>
    <button class="k-btn k-btn--primary" type="submit">Create and add</button></form>`;
  return K.sheet('Create an exercise', inner);
}
function exInfoSheet(s) {
  const ex = exOf(s.id); if (!ex) return K.sheet('Exercise', '<p class="k-help">Not found.</p>');
  const h = A().exHistory(s.id), best = h.length ? Math.max(...h.map(x => x.best)) : 0, vol = h.reduce((a, x) => a + L.setVolume(x.sets), 0), pinned = (S().gym || A().DEFAULT_GYM).includes(ex.id);
  const stat = (n, l) => `<div class="k3-stat"><b class="num">${n}</b><small>${l}</small></div>`;
  let viz;
  if (h.length >= 4) {
    const pts = h.slice(-10), hi = Math.max(...pts.map(p => p.best)), lo = Math.min(...pts.map(p => p.best)), sp = Math.max(1, hi - lo);
    viz = `<svg class="k3-spark" viewBox="0 0 312 70" role="img" aria-label="Best set per session, last ${pts.length} sessions, from ${r1(pts[0].best)} to ${r1(pts[pts.length - 1].best)}"><polyline fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts.map((p, i) => (6 + i / Math.max(1, pts.length - 1) * 300).toFixed(1) + ',' + (62 - (p.best - lo) / sp * 52).toFixed(1)).join(' ')}"/></svg>`;
  } else viz = `<div class="k3-stats">${stat(h.length, 'Sessions')}${stat(best ? r1(best) : '--', 'Best (est. 1RM)')}${stat(fmt(vol), 'Volume (kg)')}</div><p class="k-help">A chart appears after 4 sessions.</p>`;
  const recent = h.slice(-4).reverse().map(x => `<div class="k-row k-row--static"><span class="k-row-main">${esc(dayLbl(x.date))}<small>${x.sets.map(z => esc(setTxt(ex, z))).join(', ')}</small></span></div>`).join('');
  return K.sheet(ex.name, `<div class="k-stack"><p class="k-help">${esc(ex.group)} · ${esc(A().EQUIP[ex.kind] || '')}</p>${viz}${recent ? `<div class="k-list">${recent}</div>` : '<p class="k-help">No sessions yet.</p>'}
    ${pinned ? K.btn('Remove from my list', 'w.unpin', { cls: 'k-btn--ghost', d: { id: ex.id } }) : ''}</div>`);
}
function restSheet() {
  const left = restLeft(), tot = w && w.restTotal || 90, pct = left ? (1 - left / tot) * 100 : 100;
  const ring = reduceMotion() ? '' : `<div class="k3-ring" style="--p:${Math.round(pct)}"></div>`;
  return K.sheet('Rest timer', `<div class="k-stack k3-center">${ring}<p class="k3-bignum"><b id="k3rs" class="num">${left ? L.mmss(left) : '0:00'}</b></p>
    <p role="status" class="k3-restmsg">${left ? 'Rest, then your next set.' : 'Rest done. Next set.'}</p>
    <div class="k3-row3">${K.btn('−15', 'w.restadd', { cls: 'k-btn--ghost', d: { v: -15 }, label: '15 seconds less' })}${K.btn('+15', 'w.restadd', { cls: 'k-btn--ghost', d: { v: 15 }, label: '15 seconds more' })}${K.btn('Skip', 'w.restskip', { cls: 'k-btn--primary' })}</div>
    <p class="k-help">${icon('alert', 14)} Keep KinnFit open to hear the timer. A web app can’t ring while it is in the background.</p></div>`);
}
function restSetSheet() {
  const cur = S().restSec == null ? 90 : S().restSec, sound = lsGet('kinn-rest-sound') !== '0';
  return K.sheet('Rest timer', `<div class="k-stack"><div class="k-chips" role="group" aria-label="Rest length">${[0, 45, 60, 90, 120, 180].map(x => K.chip(x ? L.mmss(x) : 'Off', 'w.restlen', cur === x, { v: x })).join('')}</div>
    <div class="k-list">${K.swRow(sound, 'w.restsound', 'Sound at the end', 'Vibration is always on when the phone supports it')}</div>
    <p class="k-help">The timer starts when you tick a set.</p>${K.btn('Done', 'sheetclose')}</div>`);
}
const WARM = { Chest: ['Arm circles', 'Band pull-aparts', 'Light push-ups'], Back: ['Cat-cow', 'Scapular pull-ups', 'Light rows'], Shoulders: ['Arm circles', 'Shoulder dislocates', 'Light lateral raises'], Legs: ['Bodyweight squats', 'Leg swings', 'Walking lunges'], Arms: ['Wrist circles', 'Light curls', 'Light pushdowns'], Core: ['Dead bug', 'Plank hold', 'Bird dog'], 'Full body': ['Jumping jacks', 'Hip circles', 'Inchworms'] };
function warmSheet(s) {
  const sel = s.groups || (s.groups = []);
  const moves = sel.length ? [...new Set(sel.flatMap(x => WARM[x] || []))] : ['Easy walk or cycle, 3 minutes', 'Arm circles', 'Hip circles', 'Bodyweight squats'];
  return K.sheet('Warm-up', `<div class="k-stack"><div class="k-chips" role="group" aria-label="What are you training?">${A().EX_GROUPS.map(x => K.chip(x, 'w.warmgroup', sel.includes(x), { v: x })).join('')}</div>
    <ul class="k-checklist k3-warm">${moves.map((m, i) => `<li><label class="k-check"><input type="checkbox"><span>${esc(m)}${/minutes|hold/i.test(m) ? '' : ' · 10 to 15 reps'}</span></label></li>`).join('')}</ul>
    <p class="k-help">Warm-up sets with a light weight count too. Tick them off, then start.</p>${K.btn('Done', 'sheetclose')}</div>`);
}
function intervalSheet(s) {
  const v = s.v || (s.v = { work: 30, rest: 15, rounds: 8 });
  const cur = s.custom ? 'custom' : L.presetOf(v);
  const presets = `<div class="k-chips" role="group" aria-label="Presets">${L.INTERVAL_PRESETS.map(p => K.chip(p[1], 'w.ivpreset', cur === p[0], { p: p[0] })).join('')}${K.chip('Custom', 'w.ivpreset', cur === 'custom', { p: 'custom' })}</div>`;
  return K.sheet('Interval timer', `${presets}<form data-k3form="w.interval" class="k-stack" novalidate><div class="k3-grid3">${K.field('k3iw', 'Work (sec)', { name: 'work', inputmode: 'numeric', value: v.work })}${K.field('k3ir', 'Rest (sec)', { name: 'rest', inputmode: 'numeric', value: v.rest })}${K.field('k3in', 'Rounds', { name: 'rounds', inputmode: 'numeric', value: v.rounds })}</div>
    ${s.err ? K.err(s.err) : ''}<button class="k-btn k-btn--primary" type="submit">${icon('play', 20)}Start</button></form>`);
}
function ivRunSheet() {
  if (!iv) return K.sheet('Interval timer', '<p class="k-help">Finished.</p>');
  const p = iv.plan[iv.i], left = Math.max(0, Math.ceil((iv.end - Date.now()) / 1000)), tot = iv.plan.filter(x => x.phase === 'work').length;
  return K.sheet('Interval timer', `<div class="k-stack k3-center"><p class="k3-phase is-${p.phase.replace(' ', '')}" id="k3ivp" role="status">${p.phase === 'work' ? 'Work' : p.phase === 'rest' ? 'Rest' : 'Get ready'}${p.round ? ` · round ${p.round} of ${tot}` : ''}</p>
    <p class="k3-bignum"><b id="k3ivt" class="num">${L.mmss(left)}</b></p><div class="k3-row2">${K.btn(iv.paused ? 'Resume' : 'Pause', 'w.ivpause', { cls: 'k-btn--ghost' })}${K.btn('Stop', 'w.ivstop', { cls: 'k-btn--primary' })}</div></div>`);
}
function startIv(v) {
  const p = L.intervalProblem(v.work, v.rest, v.rounds); if (p) { g.sheet.err = p; draw(); return; }
  stopIv(); iv = { plan: L.intervalPlan(v.work, v.rest, v.rounds), i: 0, end: Date.now() + 5000, paused: false }; g.sheet = { type: 'ivrun' }; ivWakeOn(); startTick(); draw();
}
let ivWake = null;
async function ivWakeOn() { try { if (navigator.wakeLock && !ivWake) { ivWake = await navigator.wakeLock.request('screen'); ivWake.addEventListener('release', () => { ivWake = null; }); } } catch (e) { ivWake = null; } }
function ivWakeOff() { try { if (ivWake) ivWake.release(); } catch (e) { /* already released */ } ivWake = null; }
function stopIv() { iv = null; ivWakeOff(); if (!w) stopTick(); }
function ivTick() {
  if (iv.paused) return;
  const left = Math.ceil((iv.end - Date.now()) / 1000);
  if (left <= 0) {
    iv.i++; if (iv.i >= iv.plan.length) { buzz(); beep(); A().announce('Intervals finished.'); iv = null; ivWakeOff(); if (g && g.sheet) { g.sheet = null; draw(); } A().toast('Intervals finished. Nicely done.'); if (!w) stopTick(); return; }
    iv.end = Date.now() + iv.plan[iv.i].sec * 1000; buzz(); beep(); if (g && g.sheet && g.sheet.type === 'ivrun') draw(); return;
  }
  PG.setText('k3ivt', L.mmss(left));
}
function pastSheet(s) {
  const d = s.day || addDays(today(), -1), t = s.time || '18:00';
  return K.sheet('Log a past workout', `<form data-k3form="w.past" class="k-stack" novalidate>${K.field('k3pd', 'Date', { type: 'date', name: 'day', value: d, min: addDays(today(), -365), maxv: today() })}${K.field('k3pt', 'Start time', { type: 'time', name: 'time', value: t })}
    ${s.err ? K.err(s.err) : ''}<p class="k-help">No timers run. The sets are saved on the date you pick, not today.</p><button class="k-btn k-btn--primary" type="submit">Continue</button></form>`);
}

// ---------------- builder (F4-?) ----------------
function builderPage() {
  const b = g.bd || (g.bd = { id: '', name: '', ex: [], err: '' });
  const items = b.ex.map((id, i) => { const ex = exOf(id); if (!ex) return ''; return `<div class="k-row k3-entry"><span class="k-row-main">${esc(ex.name)}<small>${esc(ex.group)}</small></span>${K.iconBtn('chevron', 'Move down', 'w.bdmove', { i, v: 1 }, 'k3-rot90')}${K.iconBtn('back', 'Move up', 'w.bdmove', { i, v: -1 }, 'k3-rot90')}${K.iconBtn('trash', 'Remove ' + ex.name, 'w.bdrm', { i })}</div>`; }).join('');
  const body = `<form data-k3form="w.tpl" class="k-stack" novalidate>${K.field('k3tn', 'Routine name', { name: 'name', max: 30, value: b.name, ph: 'Push day', err: b.nameErr })}
    <span class="k-label">Exercises</span>${items ? `<div class="k-list">${items}</div>` : '<p class="k-help">Add at least one exercise.</p>'}
    ${b.err ? K.err(b.err) : ''}${K.btn('Add exercise', 'w.bdadd', { cls: 'k-btn--ghost', icon: 'plus' })}<button class="k-btn k-btn--primary" type="submit">Save routine</button></form>`;
  return K.page(b.id ? 'Edit routine' : 'New routine', body, { back: 'back' });
}
// v6.2.0 (BUG-094): Back asks before throwing away a routine that was started or changed
const bdSnap = (name, ex) => JSON.stringify({ name: String(name || '').trim(), ex: ex || [] });
async function leaveBuilder() {
  const b = g && g.bd; if (!b) return;
  const i = document.getElementById('k3tn'); if (i) b.name = i.value;
  if (bdSnap(b.name, b.ex) !== (b.orig || bdSnap('', [])) && !(await confirmDialog({ title: 'Leave without saving?', body: 'This routine is not saved yet.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', danger: true }))) return;
  if (!g) return; g.page = 'hub'; g.bd = null; draw();
}
function saveTpl(form) {
  const b = g.bd; b.name = form.elements.name.value.trim().slice(0, 30);
  b.nameErr = b.name ? '' : 'Give it a name, like Push day.'; b.err = b.ex.length ? '' : 'Add at least one exercise.';
  if (b.nameErr || b.err) { draw(); return; }
  const res = L.addRoutine(tplList(), { id: b.id || 't' + Date.now(), name: b.name, ex: b.ex.slice() }, b.id || null);
  if (!res.ok) { if (res.field === 'name') b.nameErr = res.msg; else b.err = res.msg; draw(); return; }
  S().templates = res.list; A().saveUser({ templates: res.list }); g.bd = null; g.page = 'hub'; draw(); A().toast('Saved “' + b.name + '”. Start it from Workout.');
}
function deleteTpl(id) {
  const list = tplList(), i = list.findIndex(t => t.id === id); if (i < 0) return;
  const t = list[i]; S().templates = list.filter(x => x.id !== id); A().saveUser({ templates: S().templates }); g.sheet = null; draw();
  A().toastAction(`Deleted “${t.name}”.`, 'Undo', () => { const l = tplList().slice(); l.splice(Math.min(i, l.length), 0, t); S().templates = l; A().saveUser({ templates: l }); if (g) draw(); }, 8000);
}

// ---------------- history (F4-08 to F4-10) ----------------
function sessions() { return S().sessions.filter(s => s.sets.length).slice().sort((a, b) => a.date < b.date ? 1 : -1); }
// v5.0 Monochrome (Figma 8.3): this month as a Monday-first calendar with a dot on workout days, then each day's workout as a row.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthGrid(todayKey, days) {
  const [y, m] = todayKey.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, m, 0).getDate();
  const key = d => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const cells = Array.from({ length: lead }, () => '<span class="kf-cal-gap" aria-hidden="true"></span>').concat(Array.from({ length: n }, (_, i) => { const k = key(i + 1), has = days.has(k), now = k === todayKey;
    return has ? `<button type="button" class="kf-cal-day has kf-press${now ? ' is-today' : ''}" ${K.act('w.hday', { day: k })} aria-label="${esc(dayShort(k))}, workout"><b class="num">${i + 1}</b><i aria-hidden="true"></i></button>` : `<span class="kf-cal-day${now ? ' is-today' : ''}"><b class="num">${i + 1}</b></span>`; }));
  return `<div class="kf-cal"><h2 class="kf-cal-month">${MONTHS[m - 1]}</h2><div class="kf-cal-grid" role="group" aria-label="${MONTHS[m - 1]}">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="kf-cal-dow" aria-hidden="true">${d}</span>`).join('')}${cells.join('')}</div></div>`;
}
export const histDate = (k, t) => k === t ? 'Today, ' + dayShort(k) : dayLbl(k) === dayShort(k) ? dayShort(k) : dayLbl(k) + ', ' + dayShort(k);
function historyPage() {
  const list = sessions().slice(0, 60), t = today();
  const rows = list.map(s => { const exs = new Set(s.sets.map(x => x.ex)).size, meta = ((S().wmeta || {})[s.date] || [])[0];
    return `<h3 class="kf-hday">${esc(histDate(s.date, t))}</h3><div class="kcr-list"><button type="button" class="kcr-row kf-press" ${K.act('w.hday', { day: s.date })}><span class="kf-well" aria-hidden="true">${icon('dumbbell', 20)}</span><span class="kcr-pt"><b>${esc(meta ? meta.name : 'Workout')}</b><small>${s.sets.length} sets · ${exs} ${exs === 1 ? 'exercise' : 'exercises'} · ${fmt(L.setVolume(s.sets))} kg</small></span><span class="kcr-chev" aria-hidden="true">${icon('chevron', 20)}</span></button></div>`; }).join('');
  return K.page('History', list.length ? monthGrid(t, new Set(list.map(x => x.date))) + rows : K.empty('dumbbell', 'Your workouts will show here', 'Finish a workout and it appears in this list.', K.btn('Start a workout', 'w.startempty')), { back: 'back' });
}
function detailPage() {
  const s = S().sessions.find(x => x.date === g.day); const k = g.day;
  if (!s || !s.sets.length) return K.page(dayShort(k), K.empty('dumbbell', 'Nothing here', 'This day has no sets.', K.btn('Back to history', 'back')), { back: 'back' });
  const byEx = []; s.sets.forEach(x => { let e = byEx.find(y => y.id === x.ex); if (!e) { e = { id: x.ex, sets: [] }; byEx.push(e); } e.sets.push(x); });
  const body = byEx.map(e => { const ex = exOf(e.id); if (!ex) return ''; return `<section class="k-card"><h2 class="k-h2">${esc(ex.name)}</h2><div class="k-list">${e.sets.map((x, i) => `<div class="k-row k3-entry"><button type="button" class="k3-entry-main" ${K.act('w.editset', { id: x.id })} aria-label="Edit set ${i + 1}, ${esc(setTxt(ex, x))}"><span class="k-row-main">Set ${i + 1}<small>${esc(setTxt(ex, x))}</small></span></button>${K.iconBtn('trash', 'Delete set ' + (i + 1), 'w.rmset', { id: x.id })}</div>`).join('')}</div></section>`; }).join('');
  return K.page(dayLbl(k) === dayShort(k) ? dayShort(k) : dayLbl(k) + ', ' + dayShort(k), `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${body}<p class="k-help">Edits are saved to ${esc(dayShort(k))}.</p>`, { back: 'back' });
}
function editSetSheet(s) {
  const sess = S().sessions.find(x => x.date === g.day), x = sess && sess.sets.find(y => y.id === s.id); if (!x) return K.sheet('Set', '<p class="k-help">Not found.</p>');
  const ex = exOf(x.ex);
  return K.sheet('Edit set', `<form data-k3form="w.editset" class="k-stack" novalidate><p class="k-help">${esc(ex ? ex.name : '')}</p><div class="k3-grid2">${K.field('k3ew', 'Weight (kg)', { name: 'w', inputmode: 'decimal', value: x.w || '' })}${K.field('k3er', ex && ex.unit === 'sec' ? 'Seconds' : 'Reps', { name: 'r', inputmode: 'numeric', value: x.r })}</div>${s.err ? K.err(s.err) : ''}<button class="k-btn k-btn--primary" type="submit">Save changes</button></form>`);
}
function rmPastSet(id) {
  const k = g.day, s = S().sessions.find(x => x.date === k), x = s && s.sets.find(y => y.id === id); if (!x) return;
  s.sets = s.sets.filter(y => y.id !== id); A().dayWrite(k, { sets: A().fb.arrDel(x) }); draw();
  A().toastAction('Set deleted.', 'Undo', () => { let t = S().sessions.find(z => z.date === k); if (!t) { t = { date: k, sets: [] }; S().sessions.push(t); } t.sets.push(x); A().dayWrite(k, { sets: A().fb.arrAdd(x) }); if (g) draw(); }, 8000);
}
function saveEditSet(form) {
  const k = g.day, s = S().sessions.find(x => x.date === k), old = s && s.sets.find(y => y.id === g.sheet.id); if (!old) return;
  const wt = String(form.elements.w.value).trim(), ex = exOf(old.ex), wv = wt === '' ? 0 : num(wt), rv = num(form.elements.r.value);
  if (Number.isNaN(wv) || Number.isNaN(rv)) { g.sheet.err = Number.isNaN(wv) ? 'Type the weight as a number, like 20 or 22.5.' : 'Type the reps as a number, like 8.'; draw(); return; }
  const p = L.setProblem(ex, wv, rv); if (p) { g.sheet.err = p; draw(); return; }
  const nw = Object.assign({}, old, { w: wv, r: rv }); s.sets = s.sets.map(y => y.id === old.id ? nw : y);
  A().dayEdit(k, 'sets', old, nw); // v6.2.0 (BUG-077): one batch
  g.sheet = null; draw(); A().toast('Set updated.');
}

// ---------------- router ----------------
export function click(name, b) {
  const d = b.dataset;
  if (name === 'w.resume') { if (w) openLive(); return; }
  if (!g) { if (name.indexOf('w.') === 0) open(); if (!g) return; }
  const sh = g.sheet;
  switch (name) {
    case 'w.startempty': if (w) { A().toast('Finish or discard your current workout first.'); return; } newWorkout('Workout', []); return;
    case 'w.repeat': repeatLast(); return;
    case 'w.starttpl': g.sheet = null; startTpl(d.id); return;
    case 'w.preview': g.sheet = { type: 'preview', id: d.id }; draw(); return;
    case 'w.newtpl': if (tplList().length >= L.ROUTINE_LIMIT) { A().toast('You can keep ' + L.ROUTINE_LIMIT + ' routines. Delete one to add another.'); return; } g.bd = { id: '', name: '', ex: [], orig: bdSnap('', []) }; g.page = 'builder'; g.sheet = null; draw(); return;
    case 'w.edittpl': { const t = tplList().find(x => x.id === d.id); if (!t) return; const ex = (t.ex || []).filter(exOf); g.bd = { id: t.id, name: t.name, ex, orig: bdSnap(t.name, ex) }; g.page = 'builder'; g.sheet = null; draw(); return; }
    case 'w.deltpl': deleteTpl(d.id); return;
    case 'w.bdadd': { const i = document.getElementById('k3tn'); if (i && g.bd) g.bd.name = i.value; g.sheet = { type: 'addex', mode: 'builder', q: '', group: '' }; draw(); return; }
    case 'w.bdrm': g.bd.name = (document.getElementById('k3tn') || {}).value || g.bd.name; g.bd.ex.splice(+d.i, 1); draw(); return;
    case 'w.bdmove': { const i = +d.i, j = i + (+d.v); if (j < 0 || j >= g.bd.ex.length) return; g.bd.name = (document.getElementById('k3tn') || {}).value || g.bd.name; const t = g.bd.ex[i]; g.bd.ex[i] = g.bd.ex[j]; g.bd.ex[j] = t; draw(); return; }
    case 'w.warm': g.sheet = { type: 'warm', groups: [] }; draw(); return;
    case 'w.warmgroup': if (sh) { sh.groups = sh.groups.includes(d.v) ? sh.groups.filter(x => x !== d.v) : sh.groups.concat([d.v]); draw(); } return;
    case 'w.interval': g.sheet = { type: 'interval', v: { work: 30, rest: 15, rounds: 8 } }; draw(); return;
    case 'w.ivpause': if (iv) { if (iv.paused) { iv.end = Date.now() + iv.left * 1000; iv.paused = false; } else { iv.left = Math.max(0, Math.ceil((iv.end - Date.now()) / 1000)); iv.paused = true; } draw(); } return;
    case 'w.ivstop': stopIv(); g.sheet = null; draw(); return;
    case 'w.ivpreset': { const v = L.presetValues(b.dataset.p); if (v && g.sheet && g.sheet.type === 'interval') { g.sheet.v = v; g.sheet.err = ''; g.sheet.custom = false; draw(); } else if (g.sheet && g.sheet.type === 'interval') { g.sheet.custom = true; const tv = id => { const e = document.getElementById(id); return e ? e.value : ''; }; g.sheet.v = { work: tv('k3iw'), rest: tv('k3ir'), rounds: tv('k3in') }; /* v6.2.2 (SP-G8): Custom keeps the numbers you typed */ draw(); const el = document.getElementById('k3iw'); if (el) el.focus(); } return; }
    case 'w.restset': g.sheet = { type: 'restset' }; draw(); return;
    case 'w.restlen': S().restSec = +d.v; A().saveUser({ restSec: S().restSec }); draw(); return;
    case 'w.restsound': lsSet('kinn-rest-sound', lsGet('kinn-rest-sound') === '0' ? '1' : '0'); draw(); return;
    case 'w.past': g.sheet = { type: 'past', day: addDays(today(), -1), time: '18:00' }; draw(); return;
    case 'w.sync': g.sheet = { type: 'sync' }; draw(); return;
    case 'w.history': g.page = 'history'; g.sheet = null; draw(); return;
    case 'w.hday': g.day = d.day; g.page = 'detail'; draw(); return;
    case 'w.editset': g.sheet = { type: 'editset', id: d.id }; draw(); return;
    case 'w.rmset': rmPastSet(d.id); return;
    case 'w.addex': g.sheet = { type: 'addex', mode: 'live', q: '', group: '' }; draw(); return;
    case 'w.exgroup': if (sh) { sh.group = d.v; draw(); } return;
    case 'w.pickex': {
      if (sh && sh.mode === 'builder') { if (!g.bd.ex.includes(d.id)) g.bd.ex.push(d.id); g.bd.name = g.bd.name; g.sheet = null; draw(); return; }
      if (w && !w.rows.some(r => r.ex === d.id)) { w.ex.push(d.id); w.rows = w.rows.concat(newRows(d.id)); save(); }
      g.sheet = null; draw(); return; }
    case 'w.newex': g.sheet = { type: 'newex', name: d.name || '' }; draw(); return;
    case 'w.exinfo': g.sheet = { type: 'exinfo', id: d.id, fromLive: true }; draw(); return;
    case 'w.unpin': S().gym = (S().gym || A().DEFAULT_GYM.slice()).filter(x => x !== d.id); A().saveUser({ gym: S().gym }); g.sheet = null; draw(); A().toastAction('Removed from your list. Your history is kept.', 'Undo', () => { S().gym = (S().gym || []).concat([d.id]); A().saveUser({ gym: S().gym }); }, 8000); return;
    case 'w.addset': { const ex = exOf(d.id), mine = w.rows.filter(r => r.ex === d.id), last = mine[mine.length - 1]; w.rows.splice(w.rows.indexOf(last) + 1, 0, { id: 's' + Date.now() + Math.random().toString(36).slice(2, 5), ex: d.id, w: last ? last.w : null, r: last ? last.r : ex.lo, done: false }); save(); draw(); return; }
    case 'w.delset': { const i = w.rows.findIndex(r => r.id === d.id); if (i < 0) return; const row = w.rows[i]; if (row.done) dayWriteSets(null, [setOf(row)]); w.rows.splice(i, 1); save(); draw(); updateSets();
      A().toastAction('Set deleted.', 'Undo', () => { if (!w) return; w.rows.splice(Math.min(i, w.rows.length), 0, row); if (row.done) dayWriteSets([setOf(row)], null); save(); if (g) { draw(); updateSets(); } }, 8000); return; }
    case 'w.delex': { const rows = w.rows.filter(r => r.ex === d.id), idx = w.rows.findIndex(r => r.ex === d.id); const done = rows.filter(r => r.done).map(setOf); if (done.length) dayWriteSets(null, done);
      w.rows = w.rows.filter(r => r.ex !== d.id); save(); draw(); updateSets();
      A().toastAction('Exercise removed.', 'Undo', () => { if (!w) return; w.rows.splice(Math.min(idx, w.rows.length), 0, ...rows); if (done.length) dayWriteSets(done, null); save(); if (g) { draw(); updateSets(); } }, 8000); return; }
    case 'w.tick': tickSet(d.id); return;
    case 'w.rest': g.sheet = { type: 'rest' }; draw(); return;
    case 'w.restadd': if (w && w.restEnd) { w.restEnd += (+d.v) * 1000; if (w.restEnd < Date.now() + 1000) w.restEnd = Date.now() + 1000; w.restTotal = Math.max(w.restTotal || 0, restLeft()); save(); draw(); } return;
    case 'w.restskip': if (w) { w.restEnd = 0; w.restDone = 0; save(); } g.sheet = null; draw(); return;
    case 'w.finish': finish(); return;
    case 'w.discard': discard(); return;
    case 'w.share': openShare(); return;
    case 'w.savetpl': saveAsRoutine(); return;
    case 'w.done': g = null; PG.close(); return;
  }
}
export function onChange() { return false; }
export function onSheetInput(e) {
  const t = e.target; if (!g || !g.sheet) return false;
  if (t.id === 'k3exq' && g.sheet.type === 'addex') { g.sheet.q = t.value; const q = t.value.trim().toLowerCase(), have = new Set(g.sheet.mode === 'builder' ? (g.bd ? g.bd.ex : []) : w.rows.map(r => r.ex)); PG.patch('k3exres', exResults(EX().filter(x => (!g.sheet.group || x.group === g.sheet.group) && (!q || x.name.toLowerCase().includes(q))).slice(0, 60), have, g.sheet)); return true; }
  return false;
}
export function submit(name, form) {
  if (!g) return;
  if (name === 'w.tpl') return saveTpl(form);
  if (name === 'w.editset') return saveEditSet(form);
  if (name === 'w.past') {
    const day = form.elements.day.value, tm = form.elements.time.value;
    g.sheet.day = day; g.sheet.time = tm; // SP-G8: a message never throws away what you typed
    if (!day || day > today() || day < addDays(today(), -365)) { g.sheet.err = 'Pick a date in the last year.'; draw(); return; }
    const [hh, mm] = (tm || '18:00').split(':').map(Number), st = new Date(day + 'T00:00'); st.setHours(hh || 0, mm || 0, 0, 0);
    if (st.getTime() > Date.now()) { g.sheet.err = 'That time is still to come. Pick an earlier time.'; draw(); return; } // SP-G9
    if (w) { A().toast('Finish or discard your current workout first.'); return; }
    g.sheet = null; newWorkout('Workout', [], { past: true, day, startedAt: st.getTime() }); return;
  }
  if (name === 'w.interval') { const v = { work: num(form.elements.work.value), rest: num(form.elements.rest.value), rounds: num(form.elements.rounds.value) }; g.sheet.v = v; startIv(v); return; }
  if (name === 'w.newex') {
    const nm = form.elements.name.value.trim().slice(0, 40); if (!nm) { g.sheet.err = 'Give the exercise a name.'; draw(); return; }
    if (A().hasBadWords(nm)) { g.sheet.err = A().BAD_MSG; draw(); return; }
    const kind = form.elements.kind.value, unit = form.elements.unit.value === 'sec' ? 'sec' : 'reps';
    const ex = { id: 'x' + Date.now().toString(36), name: nm, group: A().EX_GROUPS.includes(form.elements.group.value) ? form.elements.group.value : 'Full body', kind, lo: unit === 'sec' ? 30 : 8, hi: unit === 'sec' ? 60 : 12, inc: 2.5, unit };
    S().customEx = (S().customEx || []).concat([ex]); A().saveUser({ customEx: A().fb.arrAdd(ex) });
    const mode = g.sheet.mode; g.sheet = null;
    if (g.page === 'builder') { g.bd.ex.push(ex.id); } else if (w) { w.ex.push(ex.id); w.rows = w.rows.concat(newRows(ex.id)); save(); }
    draw(); A().toast(nm + ' added.'); return;
  }
}
