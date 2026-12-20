// KinnFit 4.0 P6 progress logic (F6): ranges, trend series, summaries, personal records, streak passes. Pure functions: no DOM, no network, no app state.
// The screens in p6.js give these the day data the app already holds (food, weights, sessions, activities), so nothing new is stored.
import {addDays, short, MON} from './core/format.js';

export const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']];
export const METRICS = [['weight', 'Weight'], ['kcal', 'Calories'], ['protein', 'Protein'], ['workouts', 'Workouts'], ['runs', 'Runs']];
export const RUN_KINDS = ['run', 'Run', 'Running'];
export const dayKeys = (today, n) => Array.from({length: n}, (_, i) => addDays(today, i - n + 1));
const round1 = n => Math.round(n * 10) / 10;
const sum = a => a.reduce((x, y) => x + y, 0);
const avg = a => a.length ? sum(a) / a.length : null;

// ---------------- streak passes ----------------
// One pass is earned for every 7 logged days in a row, at most 2 are held, and one is used on its own when a day is missed. Derived from the day logs, so it
// needs no extra storage and cannot be edited by hand. `logged` is a Set of day keys with a log. `start` is the first day to look at (the history the app holds).
export const PASS_EVERY = 7, PASS_MAX = 2;
export function streakInfo(logged, today, start) {
  let streak = 0, run = 0, passes = 0, best = 0, earned = 0; const used = [];
  const from = start || addDays(today, -729); // v5.3.2: two years, so a streak over 180 days is not cut at 180
  for (let k = from; k < today; k = addDays(k, 1)) {
    if (logged.has(k)) {
      streak++; run++; best = Math.max(best, streak);
      if (run >= PASS_EVERY) { run = 0; earned++; passes = Math.min(PASS_MAX, passes + 1); }
    } else if (streak > 0) {
      if (passes > 0) { passes--; used.push(k); } else { streak = 0; run = 0; }
    }
  }
  // Today is not a miss yet: logging it extends the streak, not logging it leaves the streak as it stands.
  if (logged.has(today)) {
    streak++; run++; best = Math.max(best, streak);
    if (run >= PASS_EVERY) { run = 0; earned++; passes = Math.min(PASS_MAX, passes + 1); }
  }
  const lastUsed = used.length ? used[used.length - 1] : '';
  return {streak, passes, best, used, lastUsed, earned, nextIn: passes >= PASS_MAX ? null : PASS_EVERY - run, atRisk: streak > 0 && !logged.has(today) && passes === 0};
}
// Phase D4 (spec 50): a streak milestone (7, 14, 21 … days) reached today and not yet celebrated. seen = the last milestone shown.
export function streakMilestone(info, loggedToday, seen) {
  if (!loggedToday || !info || info.streak < PASS_EVERY || info.streak % PASS_EVERY) return null;
  if ((+seen || 0) >= info.streak) return null;
  return { n: info.streak, best: Math.max(info.best || 0, info.streak), isBest: info.streak >= (info.best || 0) };
}
// The Home note: a pass was used yesterday or the day before and has not been dismissed yet.
export function passNotice(info, today, dismissed) {
  if (!info.lastUsed || info.lastUsed < addDays(today, -2)) return null;
  if (dismissed && dismissed >= info.lastUsed) return null;
  const left = info.passes;
  return {day: info.lastUsed, streak: info.streak, text: `A streak pass kept your ${info.streak}-day streak going on ${short(info.lastUsed)}. ${left ? left + (left === 1 ? ' pass' : ' passes') + ' left.' : 'Log today to start earning another.'}`};
}

// ---------------- series ----------------
// Each point is {k, v} with v null when nothing was logged that day. Longer ranges are bucketed by week so a chart never has more than about 53 points.
export function weightSeries(weights, keys) { return keys.map(k => ({k, v: weights[k] != null ? +weights[k] : null})); }
export function sevenDayAvg(weights, k) { const v = []; for (let i = 0; i < 7; i++) { const w = weights[addDays(k, -i)]; if (w != null) v.push(+w); } return v.length ? avg(v) : null; }
export function weightAvgSeries(weights, keys) { return keys.map(k => ({k, v: sevenDayAvg(weights, k)})); }
export function totalsSeries(keys, totalsOf, field, hasFood) { return keys.map(k => hasFood(k) ? {k, v: Math.round(totalsOf(k)[field])} : {k, v: null}); }
export function workoutSeries(keys, sessions, acts) {
  return keys.map(k => { const s = sessions.find(x => x.date === k && x.sets.length); const n = (s ? 1 : 0) + acts.filter(a => a.date === k).length; return {k, v: n}; });
}
export const isRun = a => RUN_KINDS.includes(a.kind) || (a._raw && RUN_KINDS.includes(a._raw.kind));
export function runSeries(keys, acts) {
  return keys.map(k => ({k, v: Math.round(sum(acts.filter(a => a.date === k && isRun(a)).map(a => (a._raw && a._raw.dist) || 0)) / 100) / 10}));
}
export function bucketWeeks(pts, mode) {
  const out = [];
  for (let i = 0; i < pts.length; i += 7) {
    const chunk = pts.slice(i, i + 7), vals = chunk.map(p => p.v).filter(v => v != null);
    const v = !vals.length ? (mode === 'sum' ? 0 : null) : mode === 'sum' ? round1(sum(vals)) : round1(avg(vals));
    out.push({k: chunk[chunk.length - 1].k, from: chunk[0].k, v});
  }
  return out;
}
export const bucketFor = (metric, n) => n <= 30 ? null : (metric === 'workouts' || metric === 'runs') ? 'sum' : 'avg';
export const real = pts => pts.filter(p => p.v != null);
// Fewer than 4 real points: draw stat cards instead of a chart.
export const fewPoints = pts => real(pts).length < 4;

// ---------------- one-sentence summaries ----------------
const fmtN = n => Math.round(n).toLocaleString('en-IN');
export function summarize(metric, pts, n, o) {
  const pr = real(pts), wk = !!bucketFor(metric, n), dw = (pr.length === 1 ? (wk ? 'week' : 'day') : wk ? 'weeks' : 'days'), span = n === 365 ? 'the last year' : 'the last ' + n + ' days', ex = o || {};
  if (!pr.length) return {weight: 'No weigh-ins in ' + span + '.', kcal: 'No food logged in ' + span + '.', protein: 'No food logged in ' + span + '.', workouts: 'No workouts in ' + span + '.', runs: 'No runs in ' + span + '.'}[metric];
  if (metric === 'weight') {
    const first = pr[0].v, last = pr[pr.length - 1].v, d = round1(last - first);
    return `${round1(last)} kg now` + (pr.length < 2 ? '.' : d === 0 ? `, the same as at the start of ${span}.` : `, ${d < 0 ? 'down' : 'up'} ${Math.abs(d)} kg over ${span}.`);
  }
  if (metric === 'kcal') {
    const a = avg(pr.map(p => p.v)), t = ex.T;
    return `You averaged ${fmtN(a)} kcal on ${pr.length} logged ${dw}` + (t ? `; ${ex.inRange} of them in your ${fmtN(t.kLo)} to ${fmtN(t.kHi)} range.` : '.');
  }
  if (metric === 'protein') {
    const a = avg(pr.map(p => p.v));
    return `You averaged ${fmtN(a)} g of protein on ${pr.length} logged ${dw}` + (ex.T ? `, against about ${ex.T.p} g a day.` : '.');
  }
  if (metric === 'workouts') {
    const tot = sum(pts.map(p => p.v || 0)), perWeek = n >= 7 ? round1(tot / (n / 7)) : tot;
    return `${tot} ${tot === 1 ? 'workout' : 'workouts'} in ${span}, about ${perWeek} a week.`;
  }
  const km = round1(sum(pts.map(p => p.v || 0))), runs = ex.runs != null ? ex.runs : pr.length;
  return `${runs} ${runs === 1 ? 'run' : 'runs'}, ${km} km in ${span}.`;
}
export function statCards(metric, pts, o) {
  const pr = real(pts), ex = o || {}, wk = !!ex.weekly; // v6.1.0 (BUG-054): on long ranges each point is a week, and the words say so
  if (metric === 'weight') return [[pr.length ? round1(pr[pr.length - 1].v) + ' kg' : '–', 'Latest'], [pr.length > 1 ? round1(pr[pr.length - 1].v - pr[0].v) + ' kg' : '–', 'Change'], [String(pr.length), wk ? 'Weeks weighed' : 'Weigh-ins']];
  if (metric === 'kcal') return [[pr.length ? fmtN(avg(pr.map(p => p.v))) : '–', 'Average kcal'], [String(pr.length), wk ? 'Weeks logged' : 'Days logged'], [ex.T ? String(ex.inRange || 0) : '–', wk ? 'Weeks in range' : 'Days in range']];
  if (metric === 'protein') return [[pr.length ? fmtN(avg(pr.map(p => p.v))) + ' g' : '–', 'Average'], [String(pr.length), wk ? 'Weeks logged' : 'Days logged'], [ex.T ? ex.T.p + ' g' : '–', 'Aim']];
  if (metric === 'workouts') return [[String(sum(pts.map(p => p.v || 0))), 'Workouts'], [String(pts.filter(p => p.v > 0).length), wk ? 'Weeks moved' : 'Days moved'], [String(Math.max(0, ...pts.map(p => p.v || 0))), wk ? 'Best week' : 'Best day']];
  return [[String(ex.runs || 0), 'Runs'], [round1(sum(pts.map(p => p.v || 0))) + ' km', 'Distance'], [String(Math.max(0, ...pts.map(p => p.v || 0))) + ' km', wk ? 'Longest week' : 'Longest day']];
}
export function inRangeDays(pts, T) { return T ? real(pts).filter(p => p.v >= T.kLo && p.v <= T.kHi).length : 0; }
// "Show as table": [label, value text] rows, newest first, empty days left out.
export function tableRows(metric, pts, weekly) {
  const unit = {weight: ' kg', kcal: ' kcal', protein: ' g', workouts: '', runs: ' km'}[metric];
  return pts.filter(p => p.v != null && (p.v !== 0 || metric === 'weight')).slice().reverse().map(p => [weekly ? 'Week to ' + short(p.k) : short(p.k), (metric === 'kcal' || metric === 'protein' ? fmtN(p.v) : String(p.v)) + unit]);
}

// ---------------- personal records ----------------
const e1rm = (w, r) => r <= 1 ? w : w * (1 + r / 30);
// sessions: [{date, sets:[{ex, w, r}]}]. Returns the best set per exercise (heaviest estimated one-rep max; for bodyweight sets the most reps), newest records first.
export function gymPRs(sessions, nameOf, max) {
  const best = {};
  for (const s of sessions) for (const x of s.sets || []) {
    if (!x || !x.ex || !(x.r > 0)) continue;
    const bw = !(x.w > 0), score = bw ? x.r : e1rm(x.w, x.r), cur = best[x.ex];
    if (!cur || score > cur.score || (score === cur.score && s.date > cur.date)) best[x.ex] = {ex: x.ex, name: nameOf(x.ex), w: x.w || 0, r: x.r, date: s.date, score, bw};
  }
  return Object.values(best).filter(p => p.name).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.score - a.score).slice(0, max || 6);
}
// acts: [{date, kind, _raw:{dist (m), dur (s)}}]. Longest run, and the fastest average pace over a run of at least 1 km.
export function runPRs(acts) {
  let longest = null, fastest = null;
  for (const a of acts) {
    const raw = a._raw || {}; if (!isRun(a) || !(raw.dist >= 1000)) continue;
    if (!longest || raw.dist > longest.m) longest = {m: raw.dist, date: a.date};
    if (raw.dur > 0) { const pace = raw.dur / (raw.dist / 1000); if (!fastest || pace < fastest.pace) fastest = {pace, m: raw.dist, date: a.date}; }
  }
  return {longest, fastest};
}
export function paceText(secPerKm) { const s = Math.round(secPerKm); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' /km'; }
export function monthLabel(k) { const [y, m] = k.split('-').map(Number); return MON[m - 1] + ' ' + y; }

// ---------------- levels and XP (v2 E4, spec 51) ----------------
// XP comes only from what you logged: 10 for each day you logged, 20 for each workout or activity, 50 for every full 7 days in a row.
// The phone only has the last 180 days, so the app keeps the best total it has seen (users/{me}.xp, owner-only) and levels never go down.
export const XP_DAY = 10, XP_WORKOUT = 20, XP_WEEK = 50;
export function xpFrom(o) {
  let xp = 0, run = 0;
  for (const k of o.keys) {
    if (o.logged(k)) { xp += XP_DAY; run++; if (run % 7 === 0) xp += XP_WEEK; } else run = 0;
    xp += (o.workoutsOn(k) || 0) * XP_WORKOUT;
  }
  return xp;
}
export const LEVELS = [[0, 'Starter'], [100, 'Moving'], [300, 'Regular'], [600, 'Committed'], [1000, 'Steady'], [1500, 'Unstoppable'], [2200, 'Strong'],
  [3000, 'Fierce'], [4000, 'Relentless'], [5500, 'Trailblazer'], [7500, 'Inspiring'], [10000, 'Legend']];
export function levelOf(xp) {
  const x = Math.max(0, xp || 0); let i = 0; while (i + 1 < LEVELS.length && x >= LEVELS[i + 1][0]) i++;
  let n = i + 1, at = LEVELS[i][0], name = LEVELS[i][1];
  if (i === LEVELS.length - 1) { const extra = Math.floor((x - at) / 5000); n += extra; at += extra * 5000; }
  const last = i === LEVELS.length - 1, nextAt = last ? at + 5000 : LEVELS[i + 1][0], nextName = last ? name : LEVELS[i + 1][1];
  return { n, name, at, nextAt, nextName, xp: x, pct: (x - at) / (nextAt - at) };
}
export const bestXp = (stored, now) => Math.max(+stored || 0, now || 0);
// The level to announce, or 0: only a level above the one already seen, and never level 1.
export const levelUpTo = (xp, seen) => { const n = levelOf(xp).n; return n > 1 && n > (+seen || 0) ? n : 0; };
