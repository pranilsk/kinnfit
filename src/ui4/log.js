// KinnFit 4.0 P3: pure helpers for logging (food, water, sleep, weight, workouts, runs). No DOM, no network, no app state.
// The controllers (p3.js, p3w.js, p3r.js) pass data in; the unit tests (tests/unit/p3.test.js) call these directly.

// ---------------- limits (one place, so a product decision is a one-line change) ----------------
// Weight jump check (open PRD question, F3-12): ask for a confirmation when the new weigh-in differs from the last one by this much.
// Either limit trips the check. CONFIGURABLE: change WEIGHT_JUMP, nothing else.
export const WEIGHT_JUMP = { kg: 3, pct: 5 };
export const ROUTINE_LIMIT = 30;          // US-018: routines you can keep (the old cap silently dropped the oldest at 12, LC-22)
export const WATER_MAX = 20;              // US-016
export const SLEEP_MAX = 14;              // US-016: 0 to 14 hours
export const FOOD_BACK_DAYS = 30;         // F3: edit up to 30 days back
export const MIN_ACT = 5, MAX_ACT = 600;  // US-023: minutes
export const SHORT_RUN_M = 60;            // US-025: under 60 m is "too short"
export const SHORT_RUN_SEC = 15;
export const ROUTE_PRIVACY = [200, 300, 500, 1000]; // metres hidden at each end of a shared route (F5-07)
export const ROUTE_DEFAULT = 300;

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const r1 = n => Math.round(n * 10) / 10;

// ---------------- dates ----------------
// Can this day still be edited? Today and the 30 days before it; tomorrow and later are "planned" and also allowed (F3-02 planned days).
export function foodDayState(day, today, addDays) {
  if (day > today) return day <= addDays(today, 7) ? 'planned' : 'blocked';
  if (day === today) return 'today';
  return day >= addDays(today, -FOOD_BACK_DAYS) ? 'past' : 'locked';
}

// ---------------- weight ----------------
export function weightJump(prev, next, cfg) {
  const c = cfg || WEIGHT_JUMP;
  if (!(prev > 0) || !(next > 0)) return { big: false, diff: 0, pct: 0 };
  const diff = r1(next - prev), pct = Math.abs(diff) / prev * 100;
  return { big: Math.abs(diff) >= c.kg || pct >= c.pct, diff, pct: r1(pct) };
}
// Trend: the average of the last 7 days that have a weigh-in, against the 7 days before. Needs 2 points in each window.
export function weightTrend(map, today, addDays) {
  const win = (from, to) => { const v = []; for (let i = from; i <= to; i++) { const w = map[addDays(today, -i)]; if (w != null) v.push(w); } return v; };
  const a = win(0, 6), b = win(7, 13);
  const avg = l => l.reduce((s, x) => s + x, 0) / l.length;
  if (a.length < 2) return { now: a.length ? r1(avg(a)) : null, delta: null };
  return { now: r1(avg(a)), delta: b.length >= 2 ? r1(avg(a) - avg(b)) : null };
}
export function weightProblem(v) {
  if (!(v >= 30 && v <= 300)) return 'Enter your weight in kg between 30 and 300, for example 72.4.';
  return '';
}

// ---------------- sleep and water ----------------
export function sleepHours(bed, wake) {
  // "23:15" -> "06:40" is 7.42 h. Crossing midnight is normal.
  const m = s => { const t = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return t ? (+t[1]) * 60 + (+t[2]) : null; };
  const b = m(bed), w = m(wake); if (b == null || w == null) return null;
  let d = w - b; if (d <= 0) d += 24 * 60;
  return r1(d / 60);
}
export function sleepProblem(h) {
  if (!(h >= 0)) return 'Enter the hours you slept, like 7.5.';
  if (h > SLEEP_MAX) return 'Sleep can be 0 to ' + SLEEP_MAX + ' hours.';
  return '';
}

// ---------------- food ----------------
export const SLOTS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
// Custom dish checks (US-015 AC3 plus F3-06 sanity): returns {field: message}. Empty object = fine.
export function foodProblems(f) {
  const e = {};
  const name = String(f.name || '').trim(), serving = String(f.serving || '').trim();
  if (!name) e.name = 'Give the dish a name.';
  if (!serving) e.serving = 'Say what one portion is, like 1 bowl.';
  const kcal = +f.kcal, p = +f.p || 0, c = +f.c || 0, fa = +f.f || 0;
  if (!(kcal >= 1 && kcal <= 4999)) e.kcal = 'Calories must be between 1 and 4,999.';
  for (const [k, v, n] of [['p', p, 'Protein'], ['c', c, 'Carbs'], ['f', fa, 'Fat']]) if (!(v >= 0 && v <= 999)) e[k] = n + ' must be 0 to 999 g.';
  if (!e.kcal && !e.p && !e.c && !e.f) {
    // Macros can't add up to more energy than the calories you typed (a little slack for rounding on packets).
    const macro = p * 4 + c * 4 + fa * 9;
    if (macro > kcal * 1.15 + 10) e.macros = 'Protein, carbs and fat add up to about ' + Math.round(macro) + ' kcal, more than the ' + Math.round(kcal) + ' kcal you entered. Check the numbers.';
  }
  return e;
}
export const gramsOf = serving => { const m = /(\d+(?:\.\d+)?)\s*g\b/i.exec(String(serving || '')); return m ? +m[1] : null; };
export function portion(food, qty) { return { kcal: food.kcal * qty, p: food.p * qty, c: food.c * qty, f: food.f * qty }; }
export function totalsOf(entries, foodOf) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  (entries || []).forEach(e => { const f = foodOf(e.food); if (!f) return; t.kcal += f.kcal * e.qty; t.p += f.p * e.qty; t.c += f.c * e.qty; t.f += f.f * e.qty; });
  return t;
}
// Search tabs (F3-03): All, Recent, Favourites, Mine. `ctx` = {recent: [ids], favs: [ids], mine: [foods]}.
export function searchFoods(all, q, tab, ctx) {
  const s = String(q || '').trim().toLowerCase();
  let list = all;
  if (tab === 'recent') list = (ctx.recent || []).map(id => all.find(f => f.id === id)).filter(Boolean);
  else if (tab === 'favs') list = (ctx.favs || []).map(id => all.find(f => f.id === id)).filter(Boolean);
  else if (tab === 'mine') list = (ctx.mine || []).filter(f => !f.hidden);
  if (s) list = list.filter(f => f.name.toLowerCase().includes(s));
  return list;
}
// Copy entries to another day. Fresh ids, same food, qty and slot (or all moved to `slot`).
export function copyEntries(entries, day, now, slot) {
  return (entries || []).map((e, i) => ({ id: day + '-' + now + '-' + i, slot: slot || e.slot, food: e.food, qty: e.qty }));
}
// The day-complete moment (F3-11): three meals logged and calories inside or near the range. Shown once per day.
export function dayComplete(entries, totals, T) {
  if (!T) return false;
  const slots = new Set((entries || []).map(e => e.slot));
  return slots.size >= 3 && totals.kcal >= T.kLo * 0.85 && totals.kcal <= T.kHi * 1.15;
}
export function macroShare(t) {
  const e = t.p * 4 + t.c * 4 + t.f * 9; if (!e) return { p: 0, c: 0, f: 0 };
  return { p: Math.round(t.p * 4 / e * 100), c: Math.round(t.c * 4 / e * 100), f: Math.round(t.f * 9 / e * 100) };
}

// ---------------- offline queue ----------------
// Firestore keeps unsynced writes itself; the app shows the count it reports plus any local-only logs.
export function syncState(online, pending) {
  if (pending > 0) return { kind: online ? 'saving' : 'queued', n: pending, text: online ? 'Saving ' + pending + (pending === 1 ? ' log' : ' logs') : pending + (pending === 1 ? ' log' : ' logs') + ' waiting to sync' };
  return online ? { kind: 'ok', n: 0, text: 'All saved' } : { kind: 'offline', n: 0, text: 'Offline. New logs are saved on this phone' };
}

// ---------------- workouts ----------------
export const e1rm = (w, r) => w * (1 + Math.min(r, 12) / 30);
export const setVolume = sets => sets.reduce((s, x) => s + (x.w || 0) * (x.r || 0), 0);
export function routineRoom(templates) { return Math.max(0, ROUTINE_LIMIT - (templates || []).length); }
export function addRoutine(templates, t, editId) {
  // Never drops anything (LC-22). Returns {ok, list, msg}.
  const list = (templates || []).slice();
  // v6.2.0 (BUG-093): a name another routine already has is refused (it used to replace that routine without a word)
  const i = editId ? list.findIndex(x => x.id === editId) : -1;
  const dup = list.findIndex((x, j) => j !== i && x.name.toLowerCase() === t.name.toLowerCase());
  if (dup >= 0) return { ok: false, list, field: 'name', msg: 'You already have a routine called “' + list[dup].name + '”. Pick another name, or edit that one.' };
  if (i >= 0) { list[i] = t; return { ok: true, list }; }
  if (list.length >= ROUTINE_LIMIT) return { ok: false, list, msg: 'You can keep ' + ROUTINE_LIMIT + ' routines. Delete one to add another.' };
  list.push(t); return { ok: true, list };
}
// Summary of an active workout. `hist(id)` returns [{date,best,bw,sets}] of earlier sessions for the exercise (before this one).
// A PR is a set whose estimated 1RM (or reps, for bodyweight) beats everything before, once there was something to beat.
export function workoutSummary(sets, exOf, hist) {
  const ids = [...new Set(sets.map(s => s.ex))], prs = [];
  ids.forEach(id => {
    const ex = exOf(id); if (!ex) return;
    const mine = sets.filter(s => s.ex === id), past = hist(id) || [];
    const bw = (ex.kind === 'bw' || ex.unit === 'sec') && mine.every(x => !x.w);
    const prev = Math.max(0, ...past.filter(h => h.bw === bw).map(h => h.best));
    const best = Math.max(...mine.map(x => bw ? x.r : e1rm(x.w, x.r)));
    if (prev > 0 && best > prev + 0.01) prs.push({ ex: id, name: ex.name, best: r1(best), prev: r1(prev) });
  });
  return { sets: sets.length, exercises: ids.length, volume: Math.round(setVolume(sets)), prs };
}
export function elapsedSec(w, now) { return Math.max(0, Math.round(((w.endedAt || now) - w.startedAt - (w.pausedMs || 0)) / 1000)); }
export function unticked(w) { return (w.rows || []).filter(r => !r.done).length; }
export function mmss(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; const p = n => String(n).padStart(2, '0'); return h ? h + ':' + p(m) + ':' + p(s) : m + ':' + p(s); }
// Interval timer plan: work/rest/rounds -> list of {phase, sec}
export function intervalPlan(work, rest, rounds) {
  const out = [{ phase: 'get ready', sec: 5 }];
  for (let i = 1; i <= rounds; i++) { out.push({ phase: 'work', sec: work, round: i }); if (i < rounds && rest > 0) out.push({ phase: 'rest', sec: rest, round: i }); }
  return out;
}
// Phase D4 (spec 69): interval presets. Tabata = 20 s work / 10 s rest x 8; EMOM = a 60 s round x 10, no rest.
export const INTERVAL_PRESETS = [['tabata', 'Tabata', 20, 10, 8], ['emom', 'EMOM', 60, 0, 10]];
export function presetOf(v) {
  const p = INTERVAL_PRESETS.find(x => +v.work === x[2] && +v.rest === x[3] && +v.rounds === x[4]);
  return p ? p[0] : 'custom';
}
export function presetValues(key) {
  const p = INTERVAL_PRESETS.find(x => x[0] === key);
  return p ? { work: p[2], rest: p[3], rounds: p[4] } : null;
}
export function intervalProblem(work, rest, rounds) {
  if (!(work >= 5 && work <= 900)) return 'Work time must be 5 to 900 seconds.';
  if (!(rest >= 0 && rest <= 900)) return 'Rest time must be 0 to 900 seconds.';
  if (!(rounds >= 1 && rounds <= 50)) return 'Rounds must be 1 to 50.';
  return '';
}
// Weights: a weighted set can't be 0 kg (US-019 AC2)
export function setProblem(ex, w, r) {
  if (!(r >= 1 && r <= 999)) return 'Add the reps you did.';
  if (ex && ex.kind !== 'bw' && ex.unit !== 'sec' && !(w > 0)) return 'Add the weight you lifted.';
  if (w < 0 || w > 999) return 'Weight can be 0 to 999 kg.';
  return '';
}

// ---------------- activities and runs ----------------
export const ACT_KINDS = ['Walk', 'Run', 'Cycle', 'Swim', 'Hike', 'Yoga', 'Sport', 'Dance', 'Class', 'Other'];
const MET = { Walk: 3.5, Run: 9, Cycle: 7, Swim: 7, Hike: 6, Yoga: 2.8, Sport: 7, Dance: 5, Class: 5.5, Other: 4.5 };
export const INTENSITY = [['light', 'Light', 0.8], ['moderate', 'Moderate', 1], ['hard', 'Hard', 1.25]];
export function estKcal(kind, intensity, min, kg) {
  const m = (MET[kind] || 4.5) * ((INTENSITY.find(x => x[0] === intensity) || INTENSITY[1])[2]);
  return Math.round(m * (kg > 0 && kg < 400 ? kg : 70) * (min / 60));
}
export function actProblem(min, startMs, nowMs) {
  if (!(min >= MIN_ACT && min <= MAX_ACT)) return 'Duration must be ' + MIN_ACT + ' to ' + MAX_ACT + ' minutes.';
  if (startMs && startMs > nowMs + 60000) return 'The start time can’t be in the future.';
  return '';
}
export function haversine(a, b) {
  const R = 6371000, t = Math.PI / 180, dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t, la1 = a.lat * t, la2 = b.lat * t;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}
export function routeLength(pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += haversine(pts[i - 1], pts[i]); return d; }
// TS-14: drop the first and last `m` metres (measured along the path). Too short to hide anything -> nothing to share.
export function trimRoute(pts, m) {
  if (!pts || pts.length < 2) return [];
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + haversine(pts[i - 1], pts[i]));
  const total = cum[cum.length - 1];
  if (total < 2 * m + 50) return [];
  return pts.filter((_, i) => cum[i] >= m && total - cum[i] >= m);
}
// Flat whole-number form for Firestore (no nested arrays): [lat1e5, lng1e5, lat1e5, lng1e5, ...]
export const flatRoute = pts => { const o = []; (pts || []).forEach(p => { o.push(Math.round(p.lat * 1e5), Math.round(p.lng * 1e5)); }); return o; };
export function unflatRoute(a) {
  if (!Array.isArray(a) || !a.length) return [];
  if (Array.isArray(a[0])) return a.map(p => ({ lat: p[0], lng: p[1] }));   // routes saved by older versions
  const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push({ lat: a[i] / 1e5, lng: a[i + 1] / 1e5 }); return o;
}
// v6.2.0 (owner): a small outline of a route for the History list (at most OUTLINE_MAX points, kept in the day log). Points that
// add almost nothing to the shape are dropped (Ramer-Douglas-Peucker, the tolerance grows until it fits); the first and last stay.
export const OUTLINE_MAX = 40;
export function outline(pts, max = OUTLINE_MAX) {
  const P = (pts || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng)); if (P.length <= 2) return P.length === 2 ? P.slice() : [];
  const lat0 = P[0].lat * Math.PI / 180, xy = P.map(p => [p.lng * 111320 * Math.cos(lat0), p.lat * 110540]);
  const far = (a, b, i) => { const [x1, y1] = xy[a], [x2, y2] = xy[b], [x, y] = xy[i], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    if (!L) return Math.hypot(x - x1, y - y1); const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)); return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };
  const keep = eps => { const k = new Uint8Array(P.length); k[0] = k[P.length - 1] = 1; const st = [[0, P.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const d = far(a, b, i); if (d > md) { md = d; m = i; } } if (m > 0) { k[m] = 1; st.push([a, m], [m, b]); } }
    return P.filter((_, i) => k[i]); };
  let eps = 3, out = keep(eps); while (out.length > max && eps < 1e6) { eps *= 1.6; out = keep(eps); }
  return out;
}
// Per-km splits in seconds from timed points (p.t in ms). Last partial km is included with its own distance.
export function splits(pts) {
  const out = []; if (!pts || pts.length < 2) return out;
  let d = 0, nextKm = 1000, tKm = pts[0].t;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].g) { tKm += pts[i].t - pts[i - 1].t; continue; } // D-20: the hop across a pause: no distance, no time
    const seg = haversine(pts[i - 1], pts[i]), d0 = d; d += seg;
    while (d >= nextKm) {
      const f = seg ? (nextKm - d0) / seg : 1, t = pts[i - 1].t + f * (pts[i].t - pts[i - 1].t);
      out.push({ km: out.length + 1, sec: Math.round((t - tKm) / 1000), m: 1000 }); tKm = t; nextKm += 1000;
    }
  }
  const rest = d - (nextKm - 1000);
  if (rest >= 100) out.push({ km: out.length + 1, sec: Math.round((pts[pts.length - 1].t - tKm) / 1000), m: Math.round(rest), partial: true });
  return out;
}
export const paceStr = (sec, m) => { if (!m || !sec) return '--'; const s = Math.round(sec / (m / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const kmStr = m => { m = m || 0; return m < 950 ? Math.round(m) + ' m' : (m / 1000).toFixed(2) + ' km'; };
// Path -> SVG polyline points string for a viewBox of w x h. Used for the shared map copy and as the offline map.
export function routePath(pts, w, h, pad) {
  if (!pts || pts.length < 2) return '';
  let loLa = 90, hiLa = -90, loLn = 180, hiLn = -180;
  pts.forEach(p => { loLa = Math.min(loLa, p.lat); hiLa = Math.max(hiLa, p.lat); loLn = Math.min(loLn, p.lng); hiLn = Math.max(hiLn, p.lng); });
  const cos = Math.cos((loLa + hiLa) / 2 * Math.PI / 180) || 1;
  const spanX = Math.max(1e-6, (hiLn - loLn) * cos), spanY = Math.max(1e-6, hiLa - loLa);
  const sc = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY), ox = (w - spanX * sc) / 2, oy = (h - spanY * sc) / 2;
  return pts.map(p => (ox + (p.lng - loLn) * cos * sc).toFixed(1) + ',' + (oy + (hiLa - p.lat) * sc).toFixed(1)).join(' ');
}
// Which GPS fixes count? (same filter as the old tracker: accuracy 40 m, jitter, impossible jumps)
export const SPEEDCAP = { run: 9, walk: 6, cycle: 22 };
export function acceptFix(last, p, kind) {
  if (p.acc > 40) return { ok: false, why: 'noisy' };
  if (!last) return { ok: true, d: 0 };
  const d = haversine(last, p), dt = Math.max(0.5, (p.t - last.t) / 1000);
  if (d < Math.max(5, p.acc * 0.5)) return { ok: false, why: 'jitter' };
  if (d / dt > (SPEEDCAP[kind] || 9)) return { ok: false, why: 'jump' };
  return { ok: true, d };
}
