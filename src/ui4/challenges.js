// KinnFit 4.0 P6 challenge logic (F6): the metrics the data supports, building and checking a challenge, daily totals, the leaderboard, who can be invited.
// Pure functions. The rules in firestore.rules (challenges, scores, chalslots) enforce the same limits on the server.
import {addDays} from './core/format.js';

export const MAX_ACTIVE = 3, MAX_PEOPLE = 20, DURATIONS = [7, 14, 30];
const DAYMS = 864e5;
// Steps are not offered: the app has no step counter. perDay matches the rules (chalDay) so a total can never be refused for being too big.
// scale: scores are stored in metres for distance; the target is typed in km.
export const METRICS = {
  workouts: {id: 'workouts', label: 'Workouts', unit: 'workouts', one: 'workout', perDay: 10, scale: 1, min: 1, max: 60, sample: 12, help: 'A gym session or a logged activity counts as one.'},
  minutes: {id: 'minutes', label: 'Active minutes', unit: 'min', one: 'min', perDay: 1440, scale: 1, min: 10, max: 20000, sample: 600, help: 'Gym sets (about 3 minutes each) plus logged activities and runs.'},
  distance: {id: 'distance', label: 'Distance', unit: 'km', one: 'km', perDay: 200000, scale: 1000, min: 1, max: 2000, sample: 50, help: 'Runs, walks and rides you track or log with a distance.'},
  days: {id: 'days', label: 'Logging days', unit: 'days', one: 'day', perDay: 1, scale: 1, min: 1, max: 31, sample: 5, help: 'A day counts when you log food, weight, a workout or an activity.'}
};
export const METRIC_LIST = ['workouts', 'minutes', 'distance', 'days'].map(k => METRICS[k]);
export const metricOf = ch => METRICS[ch && ch.metric] || METRICS.workouts;

export const localMidnight = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
export function buildChallenge(f, today) {
  const days = DURATIONS.includes(f.days) ? f.days : 7, start = today, end = addDays(today, days - 1);
  return {title: String(f.title || '').trim(), metric: f.metric, target: Math.round(+f.target), start, end, startAt: localMidnight(start), endAt: localMidnight(addDays(end, 1)) - 1};
}
// Returns {ok, errs:{title,metric,target}} with the words shown under each field.
export function checkForm(f, hasBad) {
  const errs = {}, t = String(f.title || '').trim(), m = METRICS[f.metric], n = Math.round(+f.target);
  if (!t) errs.title = 'Give your challenge a name.'; else if (t.length > 40) errs.title = 'Keep the name to 40 letters.'; else if (hasBad && hasBad(t)) errs.title = 'That has words that aren’t allowed on KinnFit. Please reword it.';
  if (!m) errs.metric = 'Pick what counts.';
  if (m) {
    const cap = f.metric === 'days' ? Math.min(m.max, DURATIONS.includes(f.days) ? f.days : 7) : m.max;
    if (!(+f.target > 0) || n < m.min || n > cap) errs.target = `Enter a target between ${m.min} and ${cap} ${m.unit}.`;
  }
  return {ok: !Object.keys(errs).length, errs};
}

// ---------------- state of a challenge ----------------
export function phase(ch, nowMs) { if (ch.ended === true) return 'ended'; if (nowMs > ch.endAt) return 'ended'; if (nowMs < ch.startAt) return 'upcoming'; return 'active'; }
export const isLive = (ch, nowMs) => phase(ch, nowMs) !== 'ended';
export function daysLeft(ch, today) { const a = today > ch.end ? 0 : Math.round((localMidnight(ch.end) - localMidnight(today < ch.start ? ch.start : today)) / DAYMS) + 1; return a; }
export const durationDays = ch => Math.round((localMidnight(ch.end) - localMidnight(ch.start)) / DAYMS) + 1;
export const active = (list, me, nowMs) => list.filter(c => (c.members || []).includes(me) && isLive(c, nowMs));
export const hasFreeSlot = (list, me, nowMs) => active(list, me, nowMs).length < MAX_ACTIVE;
// chalslots/{me} holds three slots a, b, c (the rules' mirror of MAX_ACTIVE). mine = challenges I am a member of, by id. Returns the key to claim, or '' when all three are busy.
// A slot whose challenge is not among mine means I left it or it is gone, so the rules treat it as free too.
export function slotToClaim(slots, mineById, nowMs) {
  const s = slots || {};
  for (const k of ['a', 'b', 'c']) { const id = s[k] || ''; if (!id) return k; const c = mineById[id]; if (!c || !isLive(c, nowMs)) return k; }
  return '';
}
export const invitesFor = (list, me, nowMs) => list.filter(c => (c.invited || []).includes(me) && !(c.members || []).includes(me) && isLive(c, nowMs));

// ---------------- daily totals ----------------
// day = {sets: number of sets, acts: [{min, dist (m)}], logged: bool}. Returns the day's number in stored units, never above the daily cap the rules allow.
export function dayValue(metric, day) {
  const m = METRICS[metric]; if (!m) return 0; const acts = day.acts || [];
  let v = 0;
  if (metric === 'workouts') v = (day.sets > 0 ? 1 : 0) + acts.length;
  else if (metric === 'minutes') v = (day.sets || 0) * 3 + acts.reduce((a, x) => a + (+x.min || 0), 0);
  else if (metric === 'distance') v = acts.reduce((a, x) => a + (+x.dist || 0), 0);
  else v = day.logged ? 1 : 0;
  return Math.max(0, Math.min(m.perDay, Math.round(v)));
}
// The member's score for a challenge: one number per day from the start to today (at most 31), and the total.
export function scoreFor(ch, today, dayOf) {
  const last = today > ch.end ? ch.end : today; if (last < ch.start) return {d: [0], total: 0};
  const d = []; for (let k = ch.start; k <= last && d.length < 31; k = addDays(k, 1)) d.push(dayValue(ch.metric, dayOf(k)));
  return {d, total: d.reduce((a, b) => a + b, 0)};
}
export const sameScore = (a, b) => !!a && !!b && a.total === b.total && a.d.length === b.d.length && a.d.every((v, i) => v === b.d[i]);

// ---------------- leaderboard ----------------
export const targetStored = ch => ch.target * metricOf(ch).scale;
export function valueText(metric, stored) {
  const m = METRICS[metric] || METRICS.workouts; const v = m.scale === 1000 ? Math.round(stored / 100) / 10 : Math.round(stored);
  return v + ' ' + (v === 1 && m.scale === 1 ? m.one : m.unit);
}
// scores: [{uid, name, total}]. Ties share a rank; the same total sorts by name so the order is stable.
export function leaderboard(ch, scores, members) {
  const byUid = {}; scores.forEach(s => { byUid[s.uid || s.id] = s; });
  const rows = (members || []).map(u => { const s = byUid[u]; return {uid: u, name: (s && s.name) || '', total: s ? +s.total || 0 : 0, has: !!s}; });
  rows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  let rank = 0, prev = null;
  rows.forEach((r, i) => { if (r.total !== prev) { rank = i + 1; prev = r.total; } r.rank = rank; r.pct = Math.min(100, Math.round(r.total / Math.max(1, targetStored(ch)) * 100)); r.done = r.total >= targetStored(ch); });
  return rows;
}

// ---------------- who can be invited ----------------
// Friends not already in or invited, not blocked either way (this phone knows only the people I blocked; the rules check the other direction), with room left.
export function inviteChoices(ch, friends, blocked) {
  const taken = new Set([...(ch.members || []), ...(ch.invited || []), ...(ch.nope || [])]); // nope = removed by the creator (P7)
  return friends.filter(f => !taken.has(f) && !(blocked || []).includes(f));
}
export function inviteBlock(ch, nowMs) {
  if (!isLive(ch, nowMs)) return 'This challenge has ended.';
  if ((ch.members || []).length + (ch.invited || []).length >= MAX_PEOPLE) return 'This challenge is full (20 people).';
  return '';
}
export function noticeText(kind, ch, me) {
  if (kind === 'chal_invite') return `invited you to the challenge “${ch.title}”`;
  if (kind === 'chal_accept') return `joined the challenge “${ch.title}”`;
  return `ended the challenge “${ch.title}”`;
}
