// KinnFit 4.0 P6 couples logic (F10): the six sharing categories, what a shared day may hold, what to clear when a category goes off, the couple streak.
// Pure functions. Each partner writes only their own share/{uid}; the rules (catsOk, daysCatsOk) refuse a shared day with a category that is off or paused.
import {addDays} from './core/format.js';

// key = the switch name stored in share/{uid}.cats. docKeys = the fields of a shared day that belong to it.
export const CATS = [
  {key: 'food', label: 'Food and calories', help: 'What you eat and your calorie range', docKeys: ['food']},
  {key: 'water', label: 'Water', help: 'Glasses a day', docKeys: ['water']},
  {key: 'sleep', label: 'Sleep', help: 'Hours a night', docKeys: ['sleep']},
  {key: 'workouts', label: 'Workouts', help: 'Gym sets, no routes', docKeys: ['sets']},
  {key: 'acts', label: 'Activities', help: 'Walks, runs and classes: type and minutes only, never the route', docKeys: ['acts']},
  {key: 'weight', label: 'Weight', help: 'Your daily weigh-in, shown as a 7-day average', docKeys: ['weight']}
];
export const CAT_KEYS = CATS.map(c => c.key);
export const catLabel = k => (CATS.find(c => c.key === k) || {label: k}).label;
export const NEVER = 'Never shared: messages, routes or location, your settings or block list.';

// The six switches as plain booleans. A missing key follows the v3.13.1 defaults (food, water, sleep, workouts and activities on; weight off).
export function normCats(c) { const o = {}; CAT_KEYS.forEach(k => { o[k] = c && typeof c[k] === 'boolean' ? c[k] : k !== 'weight'; }); return o; }
export const noCats = () => { const o = {}; CAT_KEYS.forEach(k => { o[k] = false; }); return o; };
export const onKeys = c => CAT_KEYS.filter(k => c && c[k] === true);
export const sharesAny = (c, paused) => !paused && onKeys(c).length > 0;
export function previewText(name, c) { const l = onKeys(c).map(catLabel); return l.length ? `${name} will see: ${l.join(', ')}.` : 'Pick at least one thing to share.'; }
export function youShareText(name, c) { const l = onKeys(c).map(catLabel); return l.length ? `${name} will share: ${l.join(', ')}.` : `${name} isn’t sharing anything yet.`; }

// src = {food: [..], water: n, sleep: n|undefined, sets: [..], acts: [{kind, min}], weight: n|undefined}. Returns only what the switches allow.
export function shareDayDoc(src, cats, paused) {
  if (paused) return {};
  const c = normCats(cats), d = {};
  if (c.food) d.food = (src.food || []).slice(0, 80);
  if (c.water) d.water = Number(src.water) || 0;
  if (c.sleep && src.sleep != null) d.sleep = Number(src.sleep) || 0;
  if (c.workouts) d.sets = (src.sets || []).slice(0, 200);
  if (c.acts) d.acts = (src.acts || []).slice(0, 30).map(a => ({kind: a.kind, min: a.min}));
  if (c.weight && src.weight != null) d.weight = src.weight;
  return d;
}
// The fields to remove from the shared days already written, when switches go off or sharing is paused.
export function purgeKeys(before, after, paused) {
  const b = normCats(before), a = normCats(after), keys = [];
  CATS.forEach(c => { if (b[c.key] && (!a[c.key] || paused)) keys.push(...c.docKeys); });
  return keys;
}
export const allDocKeys = () => CATS.flatMap(c => c.docKeys);

// ---------------- the couple page ----------------
export function linkState(o) { // {partner, partnerOut, partnerReq}
  if (o.partner) return 'linked'; if (o.partnerReq) return 'incoming'; if (o.partnerOut) return 'pending'; return 'none';
}
// Does a shared day doc hold anything real? (An empty food list or 0 glasses is "nothing".)
export function dayHasContent(d) {
  if (!d) return false;
  return !!((d.food && d.food.length) || d.water > 0 || d.sleep != null || (d.sets && d.sets.length) || (d.acts && d.acts.length) || d.weight != null);
}
// Days both of you logged (v6.4.0, the same forgiving rule as your own streak): the number of days you both logged, counted back from
// today, that ends only at 3 days in a row when you did not both log. Today counts once both have logged; an open today is not a miss.
// With full = true it returns {n, from}: from is the oldest day counted, so a screen holding only 30 days can say "or more".
export function coupleStreak(mine, theirs, today, full) {
  const both = k => mine.has(k) && theirs.has(k);
  let n = both(today) ? 1 : 0, gap = 0, from = n ? today : '';
  for (let i = 1; i <= 730 && gap < 3; i++) { const k = addDays(today, -i); if (both(k)) { n++; gap = 0; from = k; } else gap++; }
  return full ? {n, from} : n;
}
export function bothDays(mine, theirs, today, n) { const out = []; for (let i = n - 1; i >= 0; i--) { const k = addDays(today, -i); out.push({k, a: mine.has(k), b: theirs.has(k)}); } return out; }
// "Not shared" chips: the categories the partner has off (or all of them while paused).
export function notShared(theirCats, paused) { const c = normCats(theirCats); return CATS.filter(x => paused || !c[x.key]).map(x => x.label); }
export function pausedOrEmpty(theirDoc) { return !theirDoc || theirDoc.paused === true || !onKeys(normCats(theirDoc.cats)).length; }
