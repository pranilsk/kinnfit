// KinnFit 4.0 P3: Food diary, search, portions, copy, custom dishes, water, sleep and weight (F3-02 to F3-12).
// LC-03 / LC-04: every add, edit and remove uses f.day, the day on screen, never today().
// Clicks arrive as data-act="k3" data-k3="f.<name>" through p3.js; forms as data-k3form="<name>".
import {ringHTML} from '../ui6/lap.js';
import * as K from './kit.js';
import * as PG from './core/pages.js';
import * as L from './log.js';
import {icon} from './icons.js';
import {esc, today, addDays, fmt, r1, num, MON} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {X, S, U, online, dayShort, dayLbl, syncChip, syncInfo, lsGet, lsSet, reduceMotion, DOW} from './core/ctx.js';

let f = null; // {page, day, slot, q, tab, sheet, cf (custom draft), err}
export const isOpen = () => !!f;
const A = () => X.A;
const GOAL_WATER = 8;
const r2 = n => Math.round(n * 100) / 100;

// ---------------- data helpers ----------------
const allFoods = () => A().foods().concat((S().custom || []).filter(c => !c.hidden));
const foodOf = id => A().foodOf(id);
const entriesOf = k => (S().food || {})[k] || [];
const totals = k => L.totalsOf(entriesOf(k), foodOf);
const T = () => { try { return S().profile ? A().targets() : null; } catch (e) { return null; } };
function recentIds() {
  const cnt = {}; for (let i = 0; i < 14; i++) entriesOf(addDays(today(), -i)).forEach(e => { cnt[e.food] = (cnt[e.food] || 0) + 1; });
  return Object.keys(cnt).filter(id => foodOf(id)).sort((a, b) => cnt[b] - cnt[a]).slice(0, 30);
}
function lastQty(id) { for (let i = 0; i < 30; i++) { const e = entriesOf(addDays(today(), -i)).filter(x => x.food === id).pop(); if (e) return e.qty; } return 1; }
const dayState = k => L.foodDayState(k, today(), addDays);
const editable = k => ['today', 'past', 'planned'].includes(dayState(k));
const slotNow = () => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snack' : 'Dinner'; };

function addEntries(k, es) {
  S().food[k] = entriesOf(k).concat(es);
  A().dayWrite(k, { food: A().fb.arrAdd(...es) });
  checkDayComplete(k);
}
function removeEntries(k, es) {
  const ids = new Set(es.map(e => e.id));
  const orig = entriesOf(k).filter(e => ids.has(e.id));
  S().food[k] = entriesOf(k).filter(e => !ids.has(e.id));
  if (!S().food[k].length) delete S().food[k];
  if (orig.length) A().dayWrite(k, { food: A().fb.arrDel(...orig) });
}
function checkDayComplete(k) {
  const t = T(); if (!t || k !== today()) return;
  if (!L.dayComplete(entriesOf(k), totals(k), t)) return;
  const key = 'kinn-daydone-' + U().uid + '-' + k; if (lsGet(key)) return; lsSet(key, '1');
  setTimeout(() => { A().toast('Day complete. You logged your meals and landed in your range.'); if (!reduceMotion()) { try { A().confetti(); } catch (e) { /* decorative */ } } }, 600);
}

// v4.4.0 (audit client 8): a page left open on "today" moves to the new day after midnight, so food logged after midnight
// goes to the right day. A day you picked yourself stays.
export function rollDay(now) {
  if (!f) return false; const t = now || today();
  if (f.opened && f.opened !== t && f.day === f.opened) {
    // An open sheet belongs to yesterday's entries: close it rather than save or edit into the wrong day.
    f.day = t; f.opened = t; f.sheet = null; f.sd = null; f.err = ''; return true;
  }
  if (!f.opened) f.opened = t;
  return false;
}

// ---------------- entry points ----------------
export function open(area, opts) {
  const o = opts || {}, base = { day: today(), opened: today(), slot: slotNow(), q: '', tab: 'all', sheet: null, cf: null, err: '' };
  f = Object.assign(base, { page: area }, o);
  A().armBack();
  draw();
  if (area === 'search') focusSearch();
}
// v4.2.7: the search box gets the keyboard at once. iPhone opens the keyboard only when focus happens in the same tap,
// so this runs right after drawing (no timer), on phones too.
function focusSearch() { const i = document.getElementById('k3q'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) { i.focus(); } } }
export function close() { f = null; PG.close(); }
export function back() {
  if (!f) return false;
  if (f.sheet) { f.sheet = null; draw(); return true; }
  if (f.page === 'search') { f.page = 'diary'; f.q = ''; draw(); return true; }
  if (f.page === 'meal') { leaveMeal(); return true; }
  close(); return true;
}
export function draw() {
  if (!f) return;
  rollDay();
  let pg = '', sh = null;
  switch (f.page) { case 'diary': pg = diaryPage(); break; case 'search': pg = searchPage(); break; case 'meal': pg = mealPage(); break; case 'water': pg = waterPage(); break; case 'sleep': pg = sleepPage(); break; case 'weight': pg = weightPage(); break; }
  if (f.sheet) sh = sheetHTML(f.sheet);
  PG.show(pg, sh, { esc: back });
}
export function refreshSync() { if (f) PG.patch('k3sync-w', syncChip()); }

// ---------------- diary (F3-02; v5.0 Monochrome, Figma 5.7) ----------------
// Week strip, a ring card (protein, with calories, carbs and fat beside it), a search box, then flat meal sections.
export function weekStrip(k, t) {
  const d = new Date(k + 'T12:00:00'), back = (d.getDay() + 6) % 7, mon = addDays(k, -back);
  return `<div class="kf-fweek" role="group" aria-label="Pick a day">${Array.from({ length: 7 }, (_, i) => { const day = addDays(mon, i), off = i - back, dt = new Date(day + 'T12:00:00');
    return `<button type="button" class="kf-fday kf-press${off === 0 ? ' is-on' : ''}" ${off === 0 ? 'aria-current="date" disabled' : day > t ? 'disabled aria-disabled="true"' /* v5.3.2: no logging food for days that haven't happened */ : K.act('f.day', { v: off })} aria-label="${esc(dayShort(day))}${day === t ? ', today' : ''}"><small>${'MTWTFSS'[i]}</small><b class="num">${dt.getDate()}</b></button>`; }).join('')}</div>`;
}
export function ringPct(v, goal) { return goal > 0 ? Math.max(0, Math.min(1, v / goal)) : 0; }
const hero = k => {
  const d = totals(k), t = T(), done = t && L.dayComplete(entriesOf(k), d, t);
  const pct = t && t.p ? ringPct(d.p, t.p) : t ? ringPct(d.kcal, t.kHi) : 0;
  const head = t && t.p ? `${fmt(Math.round(d.p))} of ${fmt(t.p)} g protein` : `${fmt(d.kcal)} kcal`;
  const row = (l, v) => `<span class="kf-fring-row"><span>${l}</span><b class="num">${v}</b></span>`;
  return `<button type="button" class="kf-fring kf-press" ${K.act('f.nut')} aria-label="${esc(head)}. Nutrition breakdown">
    <span aria-hidden="true">${ringHTML(108, pct, { w: 6, tone: 'sage', in: t && t.p ? `<b>${fmt(Math.round(d.p))}</b><small>of ${fmt(t.p)} g</small>` : `<b>${fmt(d.kcal)}</b><small>kcal</small>` })}</span>
    <span class="kf-fring-txt"><b>${t && t.p ? 'Protein' : 'Calories'}</b>${row('Calories', fmt(d.kcal) + (t ? ' / ' + fmt(t.kHi) : ''))}${row('Carbs', r1(d.c) + ' g')}${row('Fat', r1(d.f) + ' g')}${done ? `<span class="kf-fring-done">${icon('check', 14)} Day complete</span>` : ''}</span></button>`;
};
function entryRow(e, k, locked) {
  const fd = foodOf(e.food); if (!fd) return '';
  const meta = `${e.qty} × ${fd.serving} · ${r1(fd.p * e.qty)} g protein`;
  return `<button type="button" class="kcr-row kf-press k3-entry" data-key="f:${esc(e.id)}" ${locked ? 'disabled' : K.act('f.edit', { id: e.id })} aria-label="${esc(fd.name + ', ' + meta + ', ' + fmt(fd.kcal * e.qty) + ' kcal')}${locked ? '' : '. Edit or remove'}"><span class="kcr-pt"><b>${esc(fd.name)}</b><small>${esc(meta)}</small></span></button>`;
}
function mealCard(slot, k) {
  const es = entriesOf(k).filter(e => e.slot === slot), locked = !editable(k);
  const kc = es.reduce((a, e) => a + (foodOf(e.food) ? foodOf(e.food).kcal * e.qty : 0), 0);
  const prev = entriesOf(addDays(k, -1)).filter(e => e.slot === slot && foodOf(e.food));
  // v5.8.0 (owner): each meal is a full-width glass card: its total on the left, a round + on the right.
  const pr = es.reduce((a, e) => a + (foodOf(e.food) ? foodOf(e.food).p * e.qty : 0), 0);
  const sum = es.length ? `${fmt(kc)} kcal · ${r1(pr)} g protein` : locked ? 'Nothing logged' : 'Nothing added yet';
  return `<section class="kf-meal" aria-labelledby="k3h-${slot}"><div class="kf-meal-head"><span class="kf-meal-ttl"><h2 id="k3h-${slot}">${slot}</h2><small>${sum}</small></span>${locked ? '' : `<button type="button" class="kf-meal-plus kf-press" ${K.act('f.add', { slot })} aria-label="Add food to ${slot}">${icon('plus', 20)}</button>`}</div>
    ${es.length ? `<div class="kcr-list">${es.map(e => entryRow(e, k, locked)).join('')}</div>` : !locked && prev.length ? `<div class="kf-meal-add">${K.btn('Same as ' + dayLbl(addDays(k, -1)).toLowerCase(), 'f.sameprev', { cls: 'kf-btn-text', d: { slot }, icon: 'copy' })}</div>` : ''}</section>`;
}
function diaryPage() {
  const k = f.day, st = dayState(k), t = today();
  const state = st === 'today' ? '' : st === 'past' ? K.banner('', 'clock', `Editing <b>${esc(dayShort(k))}</b>. Changes are saved to that day, not today.`, K.small('Back to today', 'f.today'))
    : st === 'planned' ? K.banner('', 'calendar', `Planning <b>${esc(dayShort(k))}</b>. Meals you add here are saved to that day.`, K.small('Back to today', 'f.today'))
    : K.banner('warn', 'lock', `${esc(dayShort(k))} is more than ${L.FOOD_BACK_DAYS} days ago, so it is view only.`, K.small('Back to today', 'f.today'));
  const off = online() ? '' : K.banner('warn', 'wifi-off', 'You are offline. Logs are saved on this phone and sync when you are back online.');
  const search = editable(k) ? `<button type="button" class="kf-searchbtn kf-press" ${K.act('f.find', { slot: slotNow() })}>${icon('search', 18)}<span>Search food</span></button>` : '';
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${off}${weekStrip(k, t)}${state}${hero(k)}${search}
    ${SLOTS_ORDER().map(s => mealCard(s, k)).join('')}
    ${editable(k) ? `<div class="kf-meal-foot"><button type="button" class="kf-btn-text kf-press" ${K.act('f.copy')}>${icon('copy', 18)}<span>Copy a meal or day</span></button></div>` : ''}
    <p class="k-help k3-note">Calories and macros are approximate. Check packets for exact values.</p>`;
  return K.page('Food', body, { back: 'close', backIcon: 'close', backLabel: 'Close food', right: K.iconBtn('calendar', 'Pick a date', 'f.cal') });
}
const SLOTS_ORDER = () => L.SLOTS;

// ---------------- a whole meal at once (v5.8.0, owner) ----------------
// Add breakfast opens four dish boxes, one under another, like sets in a workout. Each box searches the food list; a picked
// dish shows its amount with − and +. Add another dish makes a new box. One button saves them all.
export const MEAL_BOXES = 4, MEAL_MAX = 10;
export const dishRow = () => ({ q: '', food: '', qty: 1 });
export const pickedDishes = rows => (rows || []).filter(r => r.food);
export const nextBox = (rows, from) => { const n = rows.length; for (let j = 1; j <= n; j++) { const i = (from + j) % n; if (!rows[i].food) return i; } return -1; };
function openMeal(slot) { f.slot = slot; f.page = 'meal'; f.q = ''; f.meal = { rows: Array.from({ length: MEAL_BOXES }, dishRow), at: 0, err: '' }; draw(); focusDish(); }
function focusDish() { const i = f && f.meal ? document.getElementById('k3m-' + f.meal.at) : null; if (i) { try { i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'nearest' }); } catch (e) { i.focus(); } } }
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('focusin', e => { const id = (e.target && e.target.id) || ''; if (!f || f.page !== 'meal' || f.sheet || id.indexOf('k3m-') !== 0) return; const i = +id.slice(4); if (f.meal.at !== i) { f.meal.at = i; draw(); } });
function setDish(i, id) {
  const m = f.meal, r = m && m.rows[i], fd = foodOf(id); if (!r || !fd) return;
  r.food = id; r.q = ''; r.qty = lastQty(id) || 1; m.err = ''; m.at = nextBox(m.rows, i); draw(); focusDish();
  A().announce(fd.name + ' added to the list');
}
function dishHits(i) {
  const m = f.meal, r = m.rows[i], q = r.q.trim();
  const list = q ? L.searchFoods(allFoods(), q, 'all', {}).slice(0, 6) : recentIds().map(foodOf).filter(Boolean).slice(0, 4);
  if (!list.length) return q ? `<p class="k-help kf-dish-none">No match for “${esc(q.length > 24 ? q.slice(0, 22) + '…' : q)}”.</p>${K.small('Add it yourself', 'f.custom', { icon: 'plus', d: { name: q } })}` : '<p class="k-help kf-dish-none">Type a dish, for example roti, dal or idli.</p>';
  return `${q ? '' : '<p class="k-help kf-dish-none">Recent</p>'}${list.map(fd => `<button type="button" class="kf-dish-hit kf-press" ${K.act('f.mpick', { i, id: fd.id })} aria-label="${esc('Pick ' + fd.name + ', ' + fd.serving + ', ' + fmt(fd.kcal) + ' kilocalories')}"><span><b>${esc(fd.name)}</b><small>${esc(fd.serving)} · ${r1(fd.p)} g protein</small></span><em class="num">${fmt(fd.kcal)} kcal</em></button>`).join('')}`;
}
function dishBox(r, i) {
  const m = f.meal, fd = r.food ? foodOf(r.food) : null;
  if (fd) return `<div class="kf-dish is-set" data-key="d:${i}"><span class="kf-dish-n" aria-hidden="true">${i + 1}</span><span class="kf-dish-txt"><b>${esc(fd.name)}</b><small>${esc(fd.serving)} · ${fmt(fd.kcal * r.qty)} kcal</small></span>
    <span class="kf-dish-q" role="group" aria-label="Servings of ${esc(fd.name)}"><button type="button" class="kf-press" ${K.act('f.mqty', { i, v: -0.5 })} aria-label="Less"${r.qty <= 0.5 ? ' disabled' : ''}>${icon('minus', 16)}</button><b class="num" aria-live="polite">${r.qty}</b><button type="button" class="kf-press" ${K.act('f.mqty', { i, v: 0.5 })} aria-label="More">${icon('plus', 16)}</button></span>
    <button type="button" class="kf-dish-x kf-press" ${K.act('f.mclear', { i })} aria-label="Remove ${esc(fd.name)}">${icon('close', 16)}</button></div>`;
  return `<div class="kf-dish${m.at === i ? ' is-on' : ''}" data-key="d:${i}"><div class="kf-dish-in"><span class="kf-dish-n" aria-hidden="true">${i + 1}</span><label class="k-sr" for="k3m-${i}">Dish ${i + 1}</label><input class="k-input" id="k3m-${i}" type="search" inputmode="search" placeholder="Search a dish" value="${esc(r.q)}" autocomplete="off" enterkeyhint="search"></div>
    ${m.at === i ? `<div class="kf-dish-hits" id="k3mr-${i}" role="region" aria-label="Matches for dish ${i + 1}">${dishHits(i)}</div>` : ''}</div>`;
}
function mealPage() {
  const m = f.meal, l = pickedDishes(m.rows), kc = l.reduce((a, r) => a + foodOf(r.food).kcal * r.qty, 0), p = l.reduce((a, r) => a + foodOf(r.food).p * r.qty, 0), slot = f.slot.toLowerCase();
  const body = `<div class="kf-dishes">${m.rows.map(dishBox).join('')}</div>${m.rows.length < MEAL_MAX ? `<button type="button" class="kf-dish-more kf-press" ${K.act('f.mmore')}>${icon('plus', 18)}<span>Add another dish</span></button>` : ''}`;
  const foot = `${m.err ? K.err(m.err) : ''}${l.length ? `<p class="kf-dish-sum" role="status"><span>${fmt(kc)} kcal</span><span>${r1(p)} g protein</span></p>` : ''}${K.btn(l.length ? `Add ${l.length} ${l.length === 1 ? 'dish' : 'dishes'} to ${slot}` : 'Pick a dish to add', 'f.msave', { dis: !l.length })}`;
  return K.page(f.slot, body, { back: 'back', foot, right: `<span id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</span>` });
}
function saveMeal() {
  const m = f.meal, k = f.day; if (!m) return; const l = pickedDishes(m.rows); if (!l.length) return;
  if (!editable(k)) { m.err = 'That day can’t be changed.'; draw(); return; }
  const left = m.rows.findIndex(r => !r.food && r.q.trim());
  if (left >= 0) { m.at = left; m.err = `Pick a match for “${m.rows[left].q.trim().slice(0, 24)}”, or clear that box.`; draw(); focusDish(); return; }
  const now = Date.now(), slot = f.slot, es = l.map((r, i) => ({ id: k + '-' + now + '-' + i, slot, food: r.food, qty: r.qty }));
  addEntries(k, es); f.meal = null; f.page = 'diary'; draw();
  A().toastAction(`Added ${es.length} ${es.length === 1 ? 'dish' : 'dishes'} to ${slot.toLowerCase()}, ${dayShort(k)}.`, 'Undo', () => { removeEntries(k, es); if (f) draw(); }, 5000);
}
async function leaveMeal() {
  const n = pickedDishes(f.meal && f.meal.rows).length;
  if (n && !(await confirmDialog({ title: `Leave without adding ${n === 1 ? 'this dish' : 'these dishes'}?`, body: `You picked ${n} ${n === 1 ? 'dish' : 'dishes'} for ${f.slot.toLowerCase()}. Nothing is saved yet.`, confirmLabel: 'Leave', cancelLabel: 'Keep adding', danger: true }))) return;
  if (!f) return; f.meal = null; f.page = 'diary'; draw();
}

// ---------------- search (F3-03) ----------------
function resultsHTML() {
  const q = f.q.trim();
  // v4.2.7: All shows nothing until you type, so a long list doesn't fill the screen first (and nothing is searched). Recent, Favourites and Mine still list.
  if (f.tab === 'all' && !q) return `<p class="k-help k3-typehint">Type a food, for example roti, dal or idli.</p><div class="k3-row2">${K.small('Add your own dish', 'f.custom')}${K.small('Quick add calories', 'f.quick')}</div>`;
  const ctx = { recent: recentIds(), favs: S().favFoods || [], mine: S().custom || [] };
  const list = L.searchFoods(allFoods(), f.q, f.tab, ctx).slice(0, 40);
  if (!list.length) {
    if (f.tab === 'recent' && !q) return K.empty('clock', 'Nothing recent yet', 'Foods you log show up here so you can add them again in one tap.');
    if (f.tab === 'favs' && !q) return K.empty('star', 'No favourites yet', 'Open any food and tap the star to keep it here.');
    if (f.tab === 'mine' && !q) return K.empty('food', 'No dishes of your own yet', 'Add a dish with its calories and it will live here.', K.btn('Add your own dish', 'f.custom', { cls: 'k-btn--primary' }));
    return `<div class="k-empty k3-empty" role="status"><span class="k-empty-ic" aria-hidden="true">${icon('search', 32)}</span><h2>No match${q ? ' for “' + esc(q.length > 24 ? q.slice(0, 22) + '…' : q) + '”' : ''}</h2><p>You can add it yourself or log just the calories.</p>
      <div class="k-stack">${f.tab !== 'all' && q ? K.btn('Search all foods', 'f.tab', { cls: 'k-btn--ghost', d: { v: 'all' } }) : ''}${K.btn('Add it yourself', 'f.custom', { cls: 'k-btn--primary', d: { name: q } })}${K.btn('Quick add calories', 'f.quick', { cls: 'k-btn--ghost' })}</div></div>`;
  }
  const fav = new Set(S().favFoods || []);
  const rows = list.map(fd => `<div class="k-row k3-entry" data-key="s:${esc(fd.id)}"><button type="button" class="k3-entry-main" ${K.act('f.pick', { id: fd.id })} aria-label="${esc(fd.name + ', ' + fd.serving + ', ' + fmt(fd.kcal) + ' kilocalories. Choose portion')}"><span class="k-row-main">${fav.has(fd.id) ? icon('star', 14) + ' ' : ''}${esc(fd.name)}<small>${esc(fd.serving)} · ${fmt(fd.kcal)} kcal · ${r1(fd.p)} g protein</small></span></button>${f.tab === 'mine' ? K.iconBtn('edit', 'Edit ' + fd.name, 'f.cedit', { id: fd.id }) + K.iconBtn('trash', 'Delete ' + fd.name, 'f.cdel', { id: fd.id }) : `<span class="k3-plus" aria-hidden="true">${icon('plus', 20)}</span>`}</div>`).join('');
  return `<div class="k-list">${rows}</div><div class="k3-row2">${K.small('Not listed? Add your own', 'f.custom', { d: { name: q } })}${K.small('Quick add calories', 'f.quick')}</div>`;
}
function searchPage() {
  // v5.0 Monochrome (Figma 5.8): one search field with Cancel, list chips, flat rows with a round +.
  const body = `<div class="kf-searchfield kf-fsearch">${icon('search', 18)}<label class="k-sr" for="k3q">Search food</label><input class="k-input" id="k3q" type="search" inputmode="search" placeholder="Search food" value="${esc(f.q)}" autocomplete="off" enterkeyhint="search"><button type="button" class="kf-fcancel" ${K.act('f.qclear')}>Cancel</button></div>
    <div class="kf-ftabs">${K.tabs([['all', 'All'], ['recent', 'Recent'], ['favs', 'Favourites'], ['mine', 'My foods']], f.tab, 'f.tab', 'Food lists')}</div>
    <div id="k3res" role="region" aria-label="Results" aria-live="polite">${resultsHTML()}</div>`;
  return K.page('Add to ' + f.slot.toLowerCase(), body, { back: 'back', right: `<span id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</span>` });
}
export function onInput(e) {
  if (!f) return false;
  const t = e.target;
  if (t.id.indexOf('k3m-') === 0 && f.meal) { const i = +t.id.slice(4), r = f.meal.rows[i]; if (r) { r.q = t.value; f.meal.at = i; if (f.meal.err) { f.meal.err = ''; draw(); } PG.patch('k3mr-' + i, dishHits(i)); } return true; }
  if (t.id === 'k3q') { f.q = t.value; PG.patch('k3res', resultsHTML()); return true; }
  if (t.id === 'k3qty' && f.sheet && f.sheet.type === 'portion') { const v = num(t.value); if (v > 0) { f.sheet.qty = v; PG.patch('k3prev', previewHTML(f.sheet)); updateAddLabel(); } return true; }
  return false;
}
export function onChange(e) {
  if (!f) return false;
  const t = e.target;
  if (t.id === 'k3unit' && f.sheet && f.sheet.type === 'portion') {
    const sh = f.sheet, fd = foodOf(sh.food), g = L.gramsOf(fd.serving);
    if (t.value === 'g' && g) { sh.qty = Math.max(10, Math.round(sh.qty * g / 10) * 10); sh.unit = 'g'; } else { sh.qty = r2(Math.max(0.5, (sh.unit === 'g' && g) ? sh.qty / g : sh.qty)); sh.unit = 'serving'; }
    draw(); return true;
  }
  if (t.id === 'k3cal-month') return false;
  return false;
}

// ---------------- sheets ----------------
function sheetHTML(s) {
  switch (s.type) {
    case 'portion': return portionSheet(s);
    case 'custom': return customSheet(s);
    case 'quick': return quickSheet(s);
    case 'cal': return calSheet(s);
    case 'copy': return copySheet(s);
    case 'nut': return nutSheet();
    case 'sync': return syncSheet();
    case 'wclear': return '';
  }
  return '';
}
const portionQty = s => { if (s.unit === 'g') { const g = L.gramsOf(foodOf(s.food).serving) || 100; return s.qty / g; } return s.qty; };
function previewHTML(s) {
  const fd = foodOf(s.food), p = L.portion(fd, portionQty(s));
  return `<dl class="k3-prev"><div><dt>Calories</dt><dd>${fmt(p.kcal)}</dd></div><div><dt>Protein</dt><dd>${r1(p.p)} g</dd></div><div><dt>Carbs</dt><dd>${r1(p.c)} g</dd></div><div><dt>Fat</dt><dd>${r1(p.f)} g</dd></div></dl>`;
}
function addLabel(s) { return s.edit ? 'Save changes' : `Add to ${s.slot}`; }
function updateAddLabel() { const b = document.getElementById('k3commit'); if (b && f.sheet) b.textContent = addLabel(f.sheet); }
function portionSheet(s) {
  const fd = foodOf(s.food); if (!fd) return K.sheet('Food', '<p class="k-help">That food is not available any more.</p>');
  const g = L.gramsOf(fd.serving), fav = (S().favFoods || []).includes(fd.id);
  const step = s.unit === 'g' ? 10 : 0.5, shown = s.unit === 'g' ? Math.round(s.qty) : r2(s.qty);
  // v5.0 Monochrome (Figma 5.8): food name and Add on top, a big − amount + row, four numbers, meal chips.
  const inner = `<form data-k3form="f.portion" id="k3pform" class="k-stack kf-portion" novalidate>
    <p class="kf-portion-meta"><span>${esc(fd.serving)} · ${fmt(fd.kcal)} kcal · ${esc(dayShort(f.day))}</span><button type="button" class="k-iconbtn kf-portion-fav" ${K.act('f.fav', { id: fd.id })} aria-pressed="${fav}" aria-label="${fav ? 'Remove from favourites' : 'Add to favourites'}">${icon('star', 20)}</button></p>
    <div class="kf-water-row kf-portion-q"><button type="button" class="kf-wbtn kf-press k3-step" ${K.act('f.qty', { v: -step })} aria-label="Less">${icon('minus', 22)}</button>
      <span class="kf-portion-v"><label class="k-sr" for="k3qty">Amount</label><input class="kf-portion-in num" id="k3qty" inputmode="decimal" value="${shown}" aria-describedby="k3unit-l">
      <label class="k-sr" for="k3unit" id="k3unit-l">Unit</label><select class="kf-portion-unit" id="k3unit"${g ? '' : ' disabled'}><option value="serving"${s.unit === 'g' ? '' : ' selected'}>× ${esc(fd.serving)}</option>${g ? `<option value="g"${s.unit === 'g' ? ' selected' : ''}>grams</option>` : ''}</select></span>
      <button type="button" class="kf-wbtn kf-press k3-step" ${K.act('f.qty', { v: step })} aria-label="More">${icon('plus', 22)}</button></div>
    <div id="k3prev" aria-live="polite">${previewHTML(s)}</div>
    <div role="group" aria-label="Meal"><div class="k-chips kch-chips">${L.SLOTS.map(x => K.chip(x, 'f.slot', s.slot === x, { v: x })).join('')}</div></div>
    ${err2(s.err)}
    <button class="k-sr" id="k3commit" type="submit" tabindex="-1">${esc(addLabel(s))}</button>
    ${s.edit ? `<button type="button" class="kf-btn-text kf-press kf-portion-rm" ${K.act('f.rmsheet')}>${icon('trash', 18)}<span>Remove from ${esc(dayLbl(f.day).toLowerCase())}</span></button>` : ''}</form>`;
  return K.sheet(fd.name, inner, { sub: s.edit ? 'Change the amount or move it to another meal.' : '', right: `<button type="submit" form="k3pform" class="kf-nppost kf-press" aria-label="${esc(addLabel(s))}">${s.edit ? 'Save' : 'Add'}</button>` });
}
const err2 = m => m ? K.err(m) : '';
const offBanner = () => online() ? '' : K.banner('warn', 'wifi-off', 'You are offline. Logs are saved on this phone and sync when you are back online.');
function customSheet(s) {
  const d = s.draft || {}, e = s.errs || {};
  const fld = (id, label, key, o) => K.field('k3c-' + id, label, Object.assign({ name: id, value: d[key] == null ? '' : d[key], err: e[key] }, o));
  const inner = `<form data-k3form="f.custom" class="k-stack" novalidate>
    ${fld('name', 'Dish name', 'name', { max: 60 })}${fld('serving', 'One portion is', 'serving', { max: 30, ph: '1 bowl' })}
    ${fld('kcal', 'Calories (kcal)', 'kcal', { inputmode: 'decimal', help: 'From the packet or recipe, 1 to 4,999.' })}
    <div class="k3-grid3">${fld('p', 'Protein (g)', 'p', { inputmode: 'decimal' })}${fld('c', 'Carbs (g)', 'c', { inputmode: 'decimal' })}${fld('f', 'Fat (g)', 'f', { inputmode: 'decimal' })}</div>
    ${e.macros ? K.err(e.macros, 'k3c-macros') : ''}
    <button class="k-btn k-btn--primary" type="submit">${s.edit ? 'Save changes' : 'Save and add'}</button></form>`;
  return K.sheet(s.edit ? 'Edit your dish' : 'Add your own dish', inner, { sub: s.edit ? 'Meals you already logged keep the old values.' : 'For something not in the list.' });
}
function quickSheet(s) {
  const inner = `<form data-k3form="f.quick" class="k-stack" novalidate>
    ${K.field('k3qk', 'Calories (kcal)', { name: 'kcal', inputmode: 'decimal', value: s.kcal || '', err: s.err, help: 'Just the energy. Protein, carbs and fat are left at 0.' })}
    <div role="group" aria-label="Meal"><span class="k-label">Meal</span><div class="k-chips">${L.SLOTS.map(x => K.chip(x, 'f.qslot', s.slot === x, { v: x })).join('')}</div></div>
    <button class="k-btn k-btn--primary" type="submit">Add to ${esc(s.slot)}</button></form>`;
  return K.sheet(`Quick add, ${dayShort(f.day)}`, inner);
}
function syncSheet() {
  const s = syncInfo();
  const msg = s.kind === 'ok' ? 'Everything you logged is saved to your account.'
    : s.kind === 'saving' ? 'Your latest logs are being sent. This usually takes a moment.'
    : s.kind === 'queued' ? `${s.n} ${s.n === 1 ? 'log is' : 'logs are'} saved on this phone and will upload by themselves when you are back online. Keep KinnFit installed and open it again once you have a connection.`
    : 'You are offline. Anything you log is saved on this phone and uploads when you are back online.';
  return K.sheet('Sync', `<div class="k-stack"><div class="k3-syncbig is-${s.kind}">${icon(s.kind === 'ok' ? 'check' : s.kind === 'saving' ? 'refresh' : 'wifi-off', 28)}<b>${esc(s.text)}</b></div><p class="k-help">${esc(msg)}</p>${K.btn('Close', 'sheetclose', { cls: 'k-btn--ghost' })}</div>`);
}

// ---------------- calendar ----------------
function calSheet(s) {
  const first = new Date(s.y, s.m, 1), days = new Date(s.y, s.m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, t = today();
  const key = d => s.y + '-' + String(s.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const lo = addDays(t, -L.FOOD_BACK_DAYS), tm = new Date(t + 'T00:00'), lm = new Date(lo + 'T00:00');
  const minM = lm.getFullYear() * 12 + lm.getMonth(), maxM = tm.getFullYear() * 12 + tm.getMonth() + (addDays(t, 7).slice(0, 7) !== t.slice(0, 7) ? 1 : 0), curM = s.y * 12 + s.m;
  let cells = ''; for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const k = key(d), st = L.foodDayState(k, t, addDays), ok = st !== 'locked' && st !== 'blocked', n = entriesOf(k).length;
    cells += `<button type="button" class="k3-cal-d${k === f.day ? ' is-sel' : ''}${k === t ? ' is-today' : ''}${n ? ' has' : ''}" ${ok ? K.act('f.calpick', { day: k }) : 'disabled'} aria-label="${esc(dayShort(k))}${k === t ? ', today' : ''}${n ? ', ' + n + (n === 1 ? ' item' : ' items') + ' logged' : ''}${ok ? '' : ', not available'}"${k === f.day ? ' aria-current="date"' : ''}>${d}${n ? '<i aria-hidden="true"></i>' : ''}</button>`;
  }
  const inner = `<div class="k3-calnav">${K.iconBtn('back', 'Previous month', 'f.calnav', { v: -1 }).replace('<button', curM <= minM ? '<button disabled' : '<button')}<b aria-live="polite">${MON[s.m]} ${s.y}</b>${K.iconBtn('chevron', 'Next month', 'f.calnav', { v: 1 }).replace('<button', curM >= maxM ? '<button disabled' : '<button')}</div>
    <div class="k3-cal" role="group" aria-label="${MON[s.m]} ${s.y}">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span class="k3-cal-h" aria-hidden="true">${x}</span>`).join('')}${cells}</div>
    <p class="k-help">You can edit up to ${L.FOOD_BACK_DAYS} days back. A dot means something is logged.</p>`;
  return K.sheet('Pick a day', inner);
}

// ---------------- copy (F3-05) ----------------
function copySheet(s) {
  const k = f.day, src = s.src, es = entriesOf(src).filter(e => foodOf(e.food) && (s.mode === 'day' || e.slot === s.from));
  const kc = es.reduce((a, e) => a + foodOf(e.food).kcal * e.qty, 0);
  const days = [1, 2, 3, 4, 5, 6, 7].map(i => addDays(k, -i));
  const none = !es.length;
  const inner = `<div class="k-stack">
    ${K.seg([['day', 'A whole day'], ['meal', 'One meal']], s.mode, 'f.cmode', 'What to copy')}
    <div role="group" aria-label="Copy from"><span class="k-label">Copy from</span><div class="k-chips">${days.map(d => { const c = entriesOf(d).filter(e => foodOf(e.food)).length; /* v5.3.2: count only what can be copied */ return K.chip(dayLbl(d) + (c ? ' (' + c + ')' : ''), 'f.csrc', src === d, { day: d }); }).join('')}</div></div>
    ${s.mode === 'meal' ? `<div role="group" aria-label="Which meal"><span class="k-label">Which meal</span><div class="k-chips">${L.SLOTS.map(x => K.chip(x, 'f.cfrom', s.from === x, { v: x })).join('')}</div></div>
      <div role="group" aria-label="Put it in"><span class="k-label">Put it in</span><div class="k-chips">${L.SLOTS.map(x => K.chip(x, 'f.cto', s.to === x, { v: x })).join('')}</div></div>` : ''}
    ${none ? `<p class="k-help" role="status">Nothing logged on ${esc(dayShort(src))}${s.mode === 'meal' ? ' for ' + s.from.toLowerCase() : ''}.</p>` : `<p class="k-help" role="status">${es.length} ${es.length === 1 ? 'item' : 'items'} · ${fmt(kc)} kcal will be added to ${esc(dayShort(k))}.</p>`}
    <button type="button" class="k-btn k-btn--primary" ${K.act('f.crun')}${none ? ' disabled' : ''}>Copy to ${esc(dayLbl(k).toLowerCase() === 'today' ? 'today' : dayShort(k))}</button></div>`;
  return K.sheet('Copy meals', inner);
}

// ---------------- nutrition breakdown (F3-10) ----------------
function nutSheet() {
  const k = f.day, d = totals(k), t = T(), sh = L.macroShare(d);
  const row = (n, v, goal, u) => `<div class="k3-nutrow"><span>${n}</span><b>${r1(v)}${u}</b>${goal ? `<small>of ${fmt(goal)}${u}</small>` : ''}${goal ? K.bar(v / goal * 100, n) : ''}</div>`;
  const byMeal = L.SLOTS.map(s => { const kc = entriesOf(k).filter(e => e.slot === s).reduce((a, e) => a + (foodOf(e.food) ? foodOf(e.food).kcal * e.qty : 0), 0); return [s, kc]; });
  const top = entriesOf(k).map(e => ({ n: foodOf(e.food) && foodOf(e.food).name, kc: foodOf(e.food) ? foodOf(e.food).kcal * e.qty : 0 })).filter(x => x.n).sort((a, b) => b.kc - a.kc).slice(0, 3);
  const inner = `<div class="k-stack">${row('Calories', d.kcal, t && t.kcal, ' kcal')}${row('Protein', d.p, t && t.p, ' g')}${row('Carbs', d.c, t && t.c, ' g')}${row('Fat', d.f, t && t.f, ' g')}
    ${d.kcal ? `<p class="k-help">Where your calories come from: protein ${sh.p}%, carbs ${sh.c}%, fat ${sh.f}%.</p>` : '<p class="k-help">Log a meal to see the split.</p>'}
    <div class="k-list">${byMeal.map(m => `<div class="k-row k-row--static"><span class="k-row-main">${m[0]}</span><span class="k-row-val">${fmt(m[1])} kcal</span></div>`).join('')}</div>
    ${top.length ? `<span class="k-label">Biggest items</span><div class="k-list">${top.map(x => `<div class="k-row k-row--static"><span class="k-row-main">${esc(x.n)}</span><span class="k-row-val">${fmt(x.kc)} kcal</span></div>`).join('')}</div>` : ''}
    <p class="k-help">Values are approximate and come from typical servings.</p></div>`;
  return K.sheet('Nutrition, ' + dayShort(k), inner);
}

// ---------------- water (F3-08) ----------------
const waterOf = k => Number((S().water || {})[k]) || 0;
function waterPage() {
  const k = f.day, n = waterOf(k), max = L.WATER_MAX, done = n >= GOAL_WATER;
  // The Lap: the glasses fill a big ring that closes at the goal; − and + sit under it, then Today | Yesterday.
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${offBanner()}
    <section class="kf-water" aria-label="Water">
      ${ringHTML(232, n / GOAL_WATER, { w: 12, tone: 'sage', cls: 'kf-water-ring', in: `<p class="kf-water-num" aria-live="polite"><b class="num">${n}</b><small>${done ? 'Goal reached' : 'of ' + GOAL_WATER + ' glasses'}</small></p>` })}
      <p class="k-help kf-water-ml">250 ml each</p>
      <div class="kf-water-row"><button type="button" class="kf-wbtn kf-press" ${K.act('f.water', { v: -1 })} aria-label="Remove a glass"${n <= 0 ? ' disabled' : ''}>${icon('minus', 24)}</button>
        <button type="button" class="kf-wbtn kf-press" ${K.act('f.water', { v: 1 })} aria-label="Add a glass"${n >= max ? ' disabled' : ''}>${icon('plus', 24)}</button></div>
      ${n >= max ? `<p class="k-help">That is the most you can log in a day (${max}).</p>` : ''}</section>
    ${K.seg([[today(), 'Today'], [addDays(today(), -1), 'Yesterday']], k, 'f.wday', 'Which day')}`;
  return K.page('Water', body, { back: 'close', backLabel: 'Close water' });
}
function waterStep(d) {
  const k = f.day, cur = waterOf(k);
  if ((d < 0 && cur <= 0) || (d > 0 && cur >= L.WATER_MAX)) return;
  S().water = S().water || {}; S().water[k] = cur + d;
  A().dayWrite(k, { water: A().fb.inc(d) });
  draw();
  if (d > 0 && cur + d === GOAL_WATER) A().announce('Goal reached. ' + GOAL_WATER + ' glasses.');
  A().toastAction(`Water: ${cur + d} of ${GOAL_WATER} glasses.`, 'Undo', () => { S().water[k] = waterOf(k) - d; A().dayWrite(k, { water: A().fb.inc(-d) }); if (f) draw(); }, 5000);
}

// ---------------- sleep (F3-09) ----------------
// v5.2.2: a new night starts with the bed and wake times of the last night logged (or 23:00 and 07:00), so Save works in one tap.
function lastSleepTimes(k) { for (let i = 1; i <= 14; i++) { const x = ((S().sleepd || {})[addDays(k, -i)]) || {}; if (x.bed && x.wake) return { bed: x.bed, wake: x.wake }; } return null; }
// The Lap: the night as a ring that closes at 8 hours. The hours come from the box, or from the two times.
export function sleepHours(d) {
  const typed = parseFloat(String(d.hours || '').replace(',', '.')); if (typed > 0) return Math.min(24, typed);
  return d.bed && d.wake ? L.sleepHours(d.bed, d.wake) || 0 : 0;
}
const hm = h => { const t = Math.round(h * 60), mm = t % 60; return Math.floor(t / 60) + 'h' + (mm ? ' ' + mm : ''); };
const sleepRing = d => { const h = sleepHours(d); return `<div class="lap-center">${ringHTML(188, h / 8, { w: 10, tone: 'sage', cls: 'lap-sleep', in: `<b>${h ? hm(h) : '0h'}</b><small>of 8 hours</small>` })}</div>`; };
function sleepPage() {
  const k = f.day, h = (S().sleep || {})[k], det = ((S().sleepd || {})[k]) || {}, last = h == null ? lastSleepTimes(k) : null, d = f.sd || (f.sd = { bed: det.bed || (last ? last.bed : '23:00'), wake: det.wake || (last ? last.wake : '07:00'), hours: h != null ? String(h) : '', q: det.q || 0 });
  if (!d.pre) d.pre = { bed: det.bed ? '' : d.bed, wake: det.wake ? '' : d.wake }; // the times we filled in, not the person
  const has = h != null;
  const nights = [[today(), 'Last night'], [addDays(today(), -1), 'Night before']];
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>
    ${offBanner()}${K.seg(nights, k, 'f.sday', 'Which night')}
    ${sleepRing(d)}
    <form data-k3form="f.sleep" class="k-stack" novalidate>
      <div class="k3-grid2">${K.field('k3sb', 'Bed time', { type: 'time', name: 'bed', value: d.bed })}${K.field('k3sw', 'Wake time', { type: 'time', name: 'wake', value: d.wake })}</div>
      ${K.field('k3sh', 'Hours slept', { name: 'hours', inputmode: 'decimal', value: d.hours, err: f.err, help: 'Fill the times and we work it out, or type the hours. 0 to ' + L.SLEEP_MAX + '.' })}
      <fieldset class="k3-fs"><legend class="k-label">How did you sleep?</legend><div class="k-chips">${[[1, 'Poor'], [2, 'Fair'], [3, 'OK'], [4, 'Good'], [5, 'Great']].map(q => `<button type="button" class="k-chip" ${K.act('f.sq', { v: q[0] })} aria-pressed="${d.q === q[0]}">${q[1]}</button>`).join('')}</div></fieldset>
      <button class="k-btn k-btn--primary" type="submit">${has ? 'Update sleep' : 'Save sleep'}</button>
      ${has ? K.btn('Clear this night', 'f.sclear', { cls: 'k-btn--ghost' }) : ''}</form>`;
  return K.page('Sleep', body, { back: 'close', backLabel: 'Close sleep' });
}
function saveSleep(form) {
  const k = f.day, v = n => (form.elements[n] ? form.elements[n].value.trim() : '');
  const bed = v('bed'), wake = v('wake'); let hours = v('hours');
  f.sd = Object.assign(f.sd || {}, { bed, wake, hours });
  let h = hours === '' ? (bed && wake ? L.sleepHours(bed, wake) : NaN) : num(hours);
  if (bed && wake && hours === '') h = L.sleepHours(bed, wake);
  // v6.1.0 (BUG-059): hours typed and the times left as we filled them in: save the hours only, not times they never gave.
  const pre = f.sd.pre || {}, guess = hours !== '' && !!pre.bed && bed === pre.bed && wake === pre.wake && r1(L.sleepHours(bed, wake)) !== r1(h);
  const p = L.sleepProblem(h); if (p) { f.err = p; draw(); const i = document.getElementById('k3sh'); if (i) i.focus(); return; }
  f.err = '';
  const q = f.sd.q || 0, old = (S().sleep || {})[k], oldD = ((S().sleepd || {})[k]);
  S().sleep = S().sleep || {}; S().sleep[k] = r1(h);
  const det = {}; if (bed && !guess) det.bed = bed; if (wake && !guess) det.wake = wake; if (q) det.q = q;
  S().sleepd = S().sleepd || {}; if (Object.keys(det).length) S().sleepd[k] = det; else delete S().sleepd[k];
  A().dayWrite(k, { sleep: r1(h), sleepd: Object.keys(det).length ? det : A().fb.delField() });
  f.sd = null; draw();
  A().toastAction(`Saved ${r1(h)} hours of sleep.`, 'Undo', () => restoreSleep(k, old, oldD), 5000);
}
function restoreSleep(k, old, oldD) {
  if (old == null) { delete S().sleep[k]; delete (S().sleepd || {})[k]; A().dayWrite(k, { sleep: A().fb.delField(), sleepd: A().fb.delField() }); }
  else { S().sleep[k] = old; S().sleepd = S().sleepd || {}; if (oldD) S().sleepd[k] = oldD; else delete S().sleepd[k]; /* BUG-067 */ A().dayWrite(k, { sleep: old, sleepd: oldD || A().fb.delField() }); }
  f && (f.sd = null); if (f) draw();
}
function clearSleep() {
  const k = f.day, old = (S().sleep || {})[k], oldD = (S().sleepd || {})[k]; if (old == null) return;
  delete S().sleep[k]; if (S().sleepd) delete S().sleepd[k];
  A().dayWrite(k, { sleep: A().fb.delField(), sleepd: A().fb.delField() }); f.sd = null; draw();
  A().toastAction('Sleep entry removed.', 'Undo', () => restoreSleep(k, old, oldD), 8000);
}

// ---------------- weight (F3-12) ----------------
const weights = () => S().weights || {};
function prevWeight(k) { for (let i = 1; i <= 90; i++) { const d = addDays(k, -i); if (weights()[d] != null) return { kg: weights()[d], day: d }; } return null; }
function sparkline() {
  const pts = []; for (let i = 29; i >= 0; i--) { const k = addDays(today(), -i), w = weights()[k]; if (w != null) pts.push({ i: 29 - i, w }); }
  if (pts.length < 2) return '';
  const lo = Math.min(...pts.map(p => p.w)), hi = Math.max(...pts.map(p => p.w)), span = Math.max(0.5, hi - lo);
  const xy = pts.map(p => (p.i / 29 * 300 + 6).toFixed(1) + ',' + (54 - (p.w - lo) / span * 46).toFixed(1)).join(' ');
  return `<svg class="k3-spark" viewBox="0 0 312 60" role="img" aria-label="Weight over the last 30 days, from ${r1(pts[0].w)} to ${r1(pts[pts.length - 1].w)} kilograms"><polyline points="${xy}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function weightPage() {
  const k = f.day, cur = weights()[k], tr = L.weightTrend(weights(), today(), addDays), note = (S().wnote || {})[k] || '';
  const recent = Object.keys(weights()).sort().reverse().slice(0, 7);
  const trend = tr.now == null ? '' : `<section class="k-card k3-trend" aria-label="Trend"><span class="k-help">7-day average</span><b class="k3-trend-n">${tr.now} kg</b>${tr.delta == null ? '<span class="k-help">Weigh in on a few more days to see a trend.</span>' : `<span class="k-help">${tr.delta === 0 ? 'No change' : (tr.delta > 0 ? 'Up ' : 'Down ') + Math.abs(tr.delta) + ' kg'} from the week before</span>`}${sparkline()}</section>`;
  const body = `<div id="k3sync-w" class="k3-syncw" role="status">${syncChip()}</div>${offBanner()}${trend}
    <form data-k3form="f.weight" class="k-stack" novalidate>
      ${K.field('k3wd', 'Date', { type: 'date', name: 'day', value: k, min: addDays(today(), -L.FOOD_BACK_DAYS), maxv: today() })}
      ${K.field('k3wv', 'Weight (kg)', { name: 'kg', inputmode: 'decimal', value: f.wv != null ? f.wv : (cur != null ? cur : (prevWeight(k) ? r1(prevWeight(k).kg) : '')), ph: 'For example 72.4', err: f.err })}
      ${K.field('k3wn', 'Private note (optional)', { name: 'note', max: 200, value: f.wn != null ? f.wn : note, help: 'Only you see this. It is never shared with your partner or crew.' })}
      <button class="k-btn k-btn--primary" type="submit">${cur != null ? 'Update weight' : 'Save weight'}</button></form>
    ${recent.length ? `<span class="k-label">Recent weigh-ins</span><div class="k-list">${recent.map(d => `<div class="k-row k-row--static"><span class="k-row-main">${esc(dayLbl(d))}${dayLbl(d) === dayShort(d) ? '' : `<small>${esc(dayShort(d))}</small>`}</span><span class="k-row-val">${r1(weights()[d])} kg</span></div>`).join('')}</div>` : K.empty('scale', 'No weigh-ins yet', 'Add today’s weight to start your trend.')}`;
  return K.page('Weight', body, { back: 'close', backLabel: 'Close weight' });
}
// v6.2.0 (BUG-078): one save at a time; Enter twice on a big change opened two "Is this right?" questions.
let weightBusy = false;
async function saveWeight(form) { if (weightBusy) return; weightBusy = true; try { await saveWeightNow(form); } finally { weightBusy = false; } }
async function saveWeightNow(form) {
  const kg = num(form.elements.kg.value), day = form.elements.day.value || today(), note = form.elements.note.value.trim().slice(0, 200);
  f.wv = form.elements.kg.value; f.wn = form.elements.note.value; f.day = day;
  const p = L.weightProblem(kg);
  if (p) { f.err = p; draw(); document.getElementById('k3wv').focus(); return; }
  if (day > today() || day < addDays(today(), -L.FOOD_BACK_DAYS)) { f.err = 'Pick a date from the last ' + L.FOOD_BACK_DAYS + ' days.'; draw(); return; }
  f.err = '';
  // An entry for this day that you already confirmed is the reference when you correct it; otherwise the last weigh-in before this day.
  const prev = weights()[day] != null ? { kg: weights()[day], day } : prevWeight(day), j = prev ? L.weightJump(prev.kg, kg) : { big: false };
  if (j.big) {
    const ok = await confirmDialog({ title: `Save ${r1(kg)} kg?`, body: `That is ${Math.abs(j.diff)} kg ${j.diff > 0 ? 'more' : 'less'} than your last weigh-in (${r1(prev.kg)} kg on ${dayShort(prev.day)}). Save it only if it is right.`, confirmLabel: 'Yes, save it', cancelLabel: 'Check again' });
    if (!ok) { draw(); const i = document.getElementById('k3wv'); if (i) i.focus(); return; }
  }
  const old = weights()[day], oldNote = (S().wnote || {})[day];
  S().weights[day] = r1(kg); S().wnote = S().wnote || {}; if (note) S().wnote[day] = note; else delete S().wnote[day];
  const data = { weight: r1(kg), wnote: note || A().fb.delField() };
  A().dayWrite(day, data);
  if (day === today() && S().profile) { S().profile.weight = r1(kg); A().saveUser({ profile: { weight: r1(kg) } }); }
  f.wv = null; f.wn = null; f.day = day; draw();
  A().toastAction(`Saved ${r1(kg)} kg for ${dayLbl(day).toLowerCase()}.`, 'Undo', () => {
    if (old == null) { delete S().weights[day]; A().dayWrite(day, { weight: A().fb.delField(), wnote: A().fb.delField() }); }
    else { S().weights[day] = old; A().dayWrite(day, { weight: old, wnote: oldNote || A().fb.delField() }); }
    if (oldNote) S().wnote[day] = oldNote; else if (S().wnote) delete S().wnote[day];
    if (f) draw();
  }, 5000);
}

// ---------------- actions ----------------
function openPortion(foodId, edit) {
  const fd = foodOf(foodId); if (!fd) return;
  const sh = { type: 'portion', food: foodId, qty: 1, unit: 'serving', slot: f.slot, edit: null, err: '' };
  if (edit) { sh.qty = edit.qty; sh.slot = edit.slot; sh.edit = edit.id; } else sh.qty = lastQty(foodId) || 1;
  f.sheet = sh; draw();
}
function commitPortion(form) {
  const sh = f.sheet; if (!sh) return;
  const raw = num(document.getElementById('k3qty').value); if (raw > 0) sh.qty = raw;
  const q = r2(portionQty(sh));
  if (!(q > 0 && q <= 50)) { sh.err = 'Choose an amount above 0, up to 50 servings.'; draw(); return; }
  const k = f.day, fd = foodOf(sh.food);
  if (!editable(k)) { sh.err = 'That day can’t be changed.'; draw(); return; }
  if (sh.edit) {
    const old = entriesOf(k).find(e => e.id === sh.edit); if (!old) { f.sheet = null; draw(); return; }
    const nw = Object.assign({}, old, { qty: q, slot: sh.slot });
    S().food[k] = entriesOf(k).map(e => e.id === old.id ? nw : e);
    A().dayEdit(k, 'food', old, nw); // v6.2.0 (BUG-077): one batch
    f.sheet = null; draw();
    A().toastAction(`Updated ${fd.name.toLowerCase()}.`, 'Undo', () => { S().food[k] = entriesOf(k).map(e => e.id === old.id ? old : e); A().dayEdit(k, 'food', nw, old); if (f) draw(); }, 5000);
    return;
  }
  const e = { id: k + '-' + Date.now(), slot: sh.slot, food: sh.food, qty: q };
  addEntries(k, [e]);
  f.slot = sh.slot; f.sheet = null; f.page = 'diary'; f.q = ''; draw();
  A().toastAction(`Added ${fd.name.toLowerCase()} to ${sh.slot.toLowerCase()}, ${dayShort(k)}: ${fmt(fd.kcal * q)} kcal.`, 'Undo', () => { removeEntries(k, [e]); if (f) draw(); }, 5000);
}
function removeOne(id) {
  const k = f.day, e = entriesOf(k).find(x => x.id === id); if (!e) return;
  if (!editable(k)) return;
  const fd = foodOf(e.food); removeEntries(k, [e]); f.sheet = null; draw();
  A().toastAction(`Removed ${fd ? fd.name.toLowerCase() : 'it'} from ${dayShort(k)}.`, 'Undo', () => { addEntries(k, [e]); if (f) draw(); }, 8000);
}
const NAN_MSG = 'Type a number, like 12 or 12.5.'; // num() gives NaN for junk like 12abc; never save it as 0
function saveCustom(form) {
  const sh = f.sheet; if (!sh) return;
  const v = n => form.elements[n].value.trim();
  const d = { name: v('name'), serving: v('serving'), kcal: v('kcal'), p: v('p'), c: v('c'), f: v('f') };
  const mac = x => (x === '' ? 0 : num(x));
  const nd = { name: d.name, serving: d.serving, kcal: num(d.kcal), p: mac(d.p), c: mac(d.c), f: mac(d.f) };
  const bad = {}; ['p', 'c', 'f'].forEach(m => { if (Number.isNaN(nd[m])) { bad[m] = NAN_MSG; nd[m] = 0; } });
  const errs = Object.assign(L.foodProblems(nd), bad); sh.draft = d; sh.errs = errs;
  if (Object.keys(errs).length) { draw(); const first = Object.keys(errs)[0], map = { name: 'name', serving: 'serving', kcal: 'kcal', p: 'p', c: 'c', f: 'f', macros: 'p' }; const el = document.getElementById('k3c-' + map[first]); if (el) el.focus(); return; }
  if (A().hasBadWords(nd.name)) { sh.errs = { name: A().BAD_MSG }; draw(); return; }
  const fd = { id: 'c' + Date.now(), name: nd.name.slice(0, 60), serving: nd.serving.slice(0, 30), kcal: nd.kcal, p: nd.p, c: nd.c, f: nd.f };
  const ed = sh.edit ? S().custom.find(x => x.id === sh.edit) : null;
  S().custom.push(fd);
  if (ed) { const hid = Object.assign({}, ed, { hidden: true }); S().custom = S().custom.map(x => x === ed ? hid : x); A().saveUser({ custom: S().custom }); /* SP-T4: one write, so a closed app cannot lose the dish */ f.sheet = null; draw(); A().toast('Updated ' + fd.name + '.'); return; }
  A().saveUser({ custom: A().fb.arrAdd(fd) });
  if (f.page === 'meal' && f.meal) { f.sheet = null; setDish(f.meal.at < 0 ? 0 : f.meal.at, fd.id); return; }
  openPortion(fd.id);
}
function deleteDish(id) {
  const fd = (S().custom || []).find(x => x.id === id); if (!fd) return;
  const hid = Object.assign({}, fd, { hidden: true });
  S().custom = S().custom.map(x => x === fd ? hid : x); A().saveUser({ custom: S().custom }); /* SP-T4: one write */
  PG.patch('k3res', resultsHTML());
  A().toastAction(`Removed ${fd.name} from search. Past logs keep it.`, 'Undo', () => { S().custom = S().custom.map(x => x === hid ? fd : x); A().saveUser({ custom: S().custom }); if (f) PG.patch('k3res', resultsHTML()); }, 8000);
}
function quickAdd(form) {
  const sh = f.sheet; if (!sh) return;
  const kcal = num(form.elements.kcal.value); sh.kcal = form.elements.kcal.value;
  if (!(kcal >= 1 && kcal <= 4999)) { sh.err = 'Calories must be between 1 and 4,999.'; draw(); const i = document.getElementById('k3qk'); if (i) i.focus(); return; }
  const id = 'q' + Math.round(kcal); let fd = (S().custom || []).find(x => x.id === id);
  if (!fd) { fd = { id, name: 'Quick add ' + Math.round(kcal) + ' kcal', serving: '1 serving', kcal: Math.round(kcal), p: 0, c: 0, f: 0, hidden: true }; S().custom.push(fd); A().saveUser({ custom: A().fb.arrAdd(fd) }); }
  const k = f.day, e = { id: k + '-' + Date.now(), slot: sh.slot, food: id, qty: 1 };
  addEntries(k, [e]); f.sheet = null; f.page = 'diary'; draw();
  A().toastAction(`Added ${Math.round(kcal)} kcal to ${sh.slot.toLowerCase()}, ${dayShort(k)}.`, 'Undo', () => { removeEntries(k, [e]); if (f) draw(); }, 5000);
}
function runCopy() {
  const s = f.sheet, k = f.day; if (!s || s.type !== 'copy') return;
  const src = entriesOf(s.src).filter(e => foodOf(e.food) && (s.mode === 'day' || e.slot === s.from));
  if (!src.length) return;
  const es = L.copyEntries(src, k, Date.now(), s.mode === 'meal' ? s.to : null);
  addEntries(k, es); f.sheet = null; draw();
  A().toastAction(`Copied ${es.length} ${es.length === 1 ? 'item' : 'items'} to ${dayShort(k)}.`, 'Undo', () => { removeEntries(k, es); if (f) draw(); }, 8000);
}
function samePrev(slot) {
  const k = f.day, prev = entriesOf(addDays(k, -1)).filter(e => e.slot === slot && foodOf(e.food)); if (!prev.length) return;
  const es = L.copyEntries(prev, k, Date.now(), slot); addEntries(k, es); draw();
  A().toastAction(`Copied ${es.length} ${es.length === 1 ? 'item' : 'items'} from ${dayLbl(addDays(k, -1)).toLowerCase()}.`, 'Undo', () => { removeEntries(k, es); if (f) draw(); }, 8000);
}
function setDay(k) { if (!k) return; f.day = k; f.sd = null; f.wv = null; f.wn = null; f.err = ''; f.sheet = null; draw(); }

// ---------------- router ----------------
export function click(name, b) {
  if (!f) return;
  if (rollDay()) draw(); // first tap after midnight: the page moves to the new day before anything is added
  const d = b.dataset, sh = f.sheet;
  switch (name) {
    case 'day': setDay(addDays(f.day, +d.v)); return;
    case 'today': setDay(today()); return;
    case 'cal': { const dt = new Date(f.day + 'T00:00'); f.sheet = { type: 'cal', y: dt.getFullYear(), m: dt.getMonth() }; draw(); return; }
    case 'calnav': if (sh) { const dt = new Date(sh.y, sh.m + (+d.v), 1); sh.y = dt.getFullYear(); sh.m = dt.getMonth(); draw(); } return;
    case 'calpick': setDay(d.day); return;
    case 'add': openMeal(d.slot); return;
    case 'mpick': setDish(+d.i, d.id); return;
    case 'mqty': { const r = f.meal && f.meal.rows[+d.i]; if (r && r.food) { r.qty = r2(Math.max(0.5, Math.min(50, r.qty + (+d.v)))); draw(); } return; }
    case 'mclear': { const m = f.meal; if (m && m.rows[+d.i]) { m.rows[+d.i] = dishRow(); m.at = +d.i; m.err = ''; draw(); focusDish(); } return; }
    case 'mmore': { const m = f.meal; if (m && m.rows.length < MEAL_MAX) { m.rows.push(dishRow()); m.at = m.rows.length - 1; draw(); focusDish(); } return; }
    case 'msave': saveMeal(); return;
    case 'find': f.slot = d.slot; f.page = 'search'; f.q = ''; f.tab = 'all'; draw(); focusSearch(); return;
    case 'tab': f.tab = d.v; draw(); return;
    case 'qclear': { const i = document.getElementById('k3q'); if (f.q || (i && i.value)) { f.q = ''; if (i) { i.value = ''; i.focus(); } PG.patch('k3res', resultsHTML()); } else back(); return; }
    case 'pick': openPortion(d.id); return;
    case 'edit': { const e = entriesOf(f.day).find(x => x.id === d.id); if (e) { f.slot = e.slot; openPortion(e.food, e); } return; }
    case 'rm': removeOne(d.id); return;
    case 'rmsheet': if (sh && sh.edit) removeOne(sh.edit); return;
    case 'qty': if (sh && sh.type === 'portion') { const cur = num(document.getElementById('k3qty').value) || sh.qty, min = sh.unit === 'g' ? 10 : 0.5; sh.qty = r2(Math.max(min, Math.min(sh.unit === 'g' ? 5000 : 50, cur + (+d.v)))); draw(); } return;
    case 'slot': if (sh && sh.type === 'portion') { const raw = num(document.getElementById('k3qty').value); if (raw > 0) sh.qty = raw; sh.slot = d.v; draw(); } return;
    case 'fav': { const id = d.id, was = (S().favFoods || []).includes(id); S().favFoods = S().favFoods || [];
      if (!was && S().favFoods.length >= 16) { A().toast('You can keep up to 16 favourites.'); return; }
      S().favFoods = was ? S().favFoods.filter(x => x !== id) : S().favFoods.concat([id]); A().saveUser({ favFoods: was ? A().fb.arrDel(id) : A().fb.arrAdd(id) });
      const raw = sh && sh.type === 'portion' ? num(document.getElementById('k3qty').value) : 0; if (raw > 0) sh.qty = raw; draw(); A().announce(was ? 'Removed from favourites' : 'Added to favourites'); return; }
    case 'custom': f.sheet = { type: 'custom', draft: { name: d.name || '', serving: '', kcal: '', p: '', c: '', f: '' }, errs: {}, edit: null }; draw(); return;
    case 'cedit': { const fd = (S().custom || []).find(x => x.id === d.id); if (fd) { f.sheet = { type: 'custom', draft: { name: fd.name, serving: fd.serving, kcal: fd.kcal, p: fd.p, c: fd.c, f: fd.f }, errs: {}, edit: fd.id }; draw(); } return; }
    case 'cdel': deleteDish(d.id); return;
    case 'quick': f.sheet = { type: 'quick', slot: f.slot, kcal: '', err: '' }; draw(); return;
    case 'qslot': if (sh) { const i = document.getElementById('k3qk'); if (i) sh.kcal = i.value; sh.slot = d.v; draw(); } return;
    case 'copy': { const src = addDays(f.day, -1); f.sheet = { type: 'copy', mode: 'day', src, from: f.slot, to: f.slot }; draw(); return; }
    case 'cmode': if (sh) { sh.mode = d.v; draw(); } return;
    case 'csrc': if (sh) { sh.src = d.day; draw(); } return;
    case 'cfrom': if (sh) { sh.from = d.v; sh.to = d.v; draw(); } return;
    case 'cto': if (sh) { sh.to = d.v; draw(); } return;
    case 'crun': runCopy(); return;
    case 'sameprev': samePrev(d.slot); return;
    case 'nut': f.sheet = { type: 'nut' }; draw(); return;
    case 'sync': f.sheet = { type: 'sync' }; draw(); return;
    case 'water': waterStep(+d.v); return;
    case 'wday': setDay(d.v); return;
    case 'sday': setDay(d.v); return;
    case 'sq': { const form = document.querySelector('[data-k3form="f.sleep"]'); if (form) f.sd = Object.assign(f.sd || {}, { bed: form.elements.bed.value, wake: form.elements.wake.value, hours: form.elements.hours.value }); f.sd = f.sd || {}; f.sd.q = f.sd.q === +d.v ? 0 : +d.v; draw(); return; }
    case 'sclear': clearSleep(); return;
  }
}
export function submit(name, form) {
  if (f && rollDay()) { A().toast('It’s a new day. Your food page moved to today.'); draw(); return; }
  if (!f) return;
  if (name === 'f.portion') commitPortion(form);
  else if (name === 'f.custom') saveCustom(form);
  else if (name === 'f.quick') quickAdd(form);
  else if (name === 'f.sleep') saveSleep(form);
  else if (name === 'f.weight') saveWeight(form);
}
