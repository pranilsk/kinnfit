// KinnFit 4.0 P5 logic for Clubs (F9): pure functions only, so they can be tested without a browser or a database.
// A new-shape Club (v 2) is two documents: huddles/{id} (public summary) and huddles/{id}/private/detail (exact spot, note, who is going).
// An old-shape Club (no v) is one document with going and names inside; it is only read here until it expires (60 days at most).
import {nearestArea} from './areas.js';
import {cut} from './core/format.js';
export const DAY = 864e5, MIN = 60000;
export const MAX_HOST = 3;                // upcoming events one host can hold (rules: hostslots)
export const MIN_AHEAD = 30;              // an event starts at least 30 minutes ahead
export const MAX_DAYS = 60;               // and at most 60 days ahead
export const CHAT_AFTER_H = 24;           // the chat closes 24 hours after the event ends
export const KEEP_DAYS = 90;              // Past in Mine
export const AFTER_DAYS = 7;              // the after-event check is offered for a week
export const UNDO_MS = 8000;
export const MAX_CELLS = 9;
export const DISTANCES = [2, 5, 10, 20, 50];
export const WHENS = [['today', 'Today'], ['week', 'This week'], ['all', 'Any time']];
// kind: [id, label, icon, colour block]
export const KINDS = [['run', 'Run', 'run', 'volt'], ['walk', 'Walk', 'map-pin', 'sky'], ['gym', 'Gym', 'dumbbell', 'lav'], ['yoga', 'Yoga', 'heart', 'peach'], ['cycle', 'Cycle', 'refresh', 'sky'],
  ['sport', 'Sport', 'trophy', 'volt'], ['hike', 'Hike', 'target', 'peach'], ['dance', 'Dance', 'star', 'lav'], ['other', 'Other', 'fire', 'peach']];
export const kindOf = k => KINDS.find(x => x[0] === k) || KINDS[KINDS.length - 1];
// Pace groups (v2 E2, spec 30/39): min/km, runs and walks only, at most 4 per Club. Same list as firestore.rules (PACES).
export const PACES = ['4:30', '5:00', '5:30', '6:00', '6:30', '7:00', '7:30', '8:00', '9:00', '10:00', '11:00', '12:00'];
export const MAX_PACES = 4;
export const hasPaces = kind => kind === 'run' || kind === 'walk';
const paceMin = p => { const [m, s] = String(p).split(':'); return +m * 60 + +s; };
const cleanPaces = l => PACES.filter(p => (l || []).includes(p)).slice(0, MAX_PACES);
export function togglePace(list, p) { const l = cleanPaces(list); return l.includes(p) ? l.filter(x => x !== p) : l.length >= MAX_PACES ? l : cleanPaces(l.concat(p)); }
export const paceOf = (det, uid) => (det && (det.going || []).includes(uid) && det.pace && det.pace[uid]) || '';
export const paceCounts = (h, det) => (h.paces || []).map(p => [p, ((det && det.going) || []).filter(u => paceOf(det, u) === p).length]);
export const DURS = [[30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours'], [180, '3 hours']];
export const CAUSES = [['weather', 'Weather'], ['people', 'Not enough people'], ['personal', 'Something came up'], ['other', 'Other']];
export const causeLabel = c => (CAUSES.find(x => x[0] === c) || ['', ''])[1];
export const HOW = [['great', 'It was great'], ['ok', 'It was OK'], ['bad', 'Not good'], ['skip', 'I didn’t go']];

// ---------------- places and distance ----------------
export const cellOf = (lat, lng) => String(Math.floor(lat * 4)) + '_' + String(Math.floor(lng * 4));
export function cellsAround(lat, lng) { const a = Math.floor(lat * 4), b = Math.floor(lng * 4), out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push((a + i) + '_' + (b + j)); return out; }
export const round2 = x => Math.round(x * 100) / 100;
export const round5 = x => Math.round(x * 1e5) / 1e5;
const T = x => x * Math.PI / 180;
export function kmBetween(a, b, c, d) { const R = 6371, dl = T(c - a), dn = T(d - b), h = Math.sin(dl / 2) ** 2 + Math.cos(T(a)) * Math.cos(T(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
// "about 3 km": rounded on purpose, so two searches from nearby spots cannot pin a Club down.
export function kmAbout(k) { if (!(k >= 0)) return ''; if (k < 1) return 'under 1 km'; if (k < 20) return 'about ' + Math.round(k) + ' km'; return 'about ' + (Math.round(k / 5) * 5) + ' km'; }
export const mapsUrl = (lat, lng, label) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat + ',' + lng) + (label ? '' : '');
export const meters = (a, b, c, d) => kmBetween(a, b, c, d) * 1000;

// ---------------- reading a Club (either shape) ----------------
export const shape = h => (h && h.v === 2 ? 2 : 1);
export const countOf = h => !h ? 0 : shape(h) === 2 ? (h.n || 0) : (h.going || []).length;
export const waitOf = h => (h && h.wn) || 0;
export const capOf = h => (h && h.cap) || 2;
export const spotsLeft = h => Math.max(0, capOf(h) - countOf(h));
export const isFull = h => countOf(h) >= capOf(h);
// D-27: after a cap rise, the waiting people who now fit (in waiting order).
export const toPromote = (h, det) => { if (!det) return []; const free = capOf(h) - (det.going || []).length; return free > 0 ? (det.waitlist || []).slice(0, free) : []; };
export const endsAt = h => (h.when || 0) + (h.dur || 60) * MIN;
// Check-in (v2 E1, spec 41). The host keeps "checked" on the private detail; the rules allow it from an hour before the start
// to three hours after the end, only for people going. People removed later may stay on the stored list, so it is read as checked ∩ going.
export const checkinOpen = (h, now) => shape(h) === 2 && h.status === 'on' && now > (h.when || 0) - 60 * MIN && now < endsAt(h) + 180 * MIN;
export const checkedOf = det => { const g = (det && det.going) || []; return ((det && det.checked) || []).filter(u => g.includes(u)); };
export function toggleChecked(det, uid) {
  const l = checkedOf(det); if (!((det && det.going) || []).includes(uid)) return l;
  return l.includes(uid) ? l.filter(u => u !== uid) : l.concat(uid);
}
export const first = n => String(n || '').trim().split(/\s+/)[0].slice(0, 20) || 'Host';
export const hostFirst = h => first(h && h.byName);
export const areaOf = h => shape(h) === 2 ? (h.area || 'Nearby') : 'Nearby'; // old Clubs never show their exact place in lists
export const cancelledAt = h => (h && h.cxat) || 0;
// Only people tied to a Club see an old-shape Club's exact place: the host and the people going.
export const oldGoing = h => (shape(h) === 1 ? (h.going || []) : []);

// ctx = {me, now, mine: [ids I am going to or host], asked: [ids], wait: [ids], nope: [ids]}
// A state is one of: host, in, removed, waitlisted, asked, cancelled, ended, started, full, ask, open.
export function stateOf(h, ctx) {
  const now = ctx.now || Date.now(), mine = (ctx.mine || []).includes(h.id) || oldGoing(h).includes(ctx.me), host = h.by === ctx.me;
  if (h.status === 'off') return 'cancelled';
  if (endsAt(h) < now) return 'ended';
  if (host) return 'host';
  if (mine) return 'in';
  if ((ctx.nope || []).includes(h.id)) return 'removed';
  if ((ctx.wait || []).includes(h.id)) return 'waitlisted';
  if ((ctx.asked || []).includes(h.id)) return 'asked';
  if ((h.when || 0) <= now) return 'started';
  if (isFull(h)) return 'full';
  return h.mode === 'ask' ? 'ask' : 'open';
}
// What the action button says and whether it is on, for each state.
export function actionFor(state, h) {
  const t = { open: ['I’m in', true], ask: ['Ask to join', true], asked: ['Cancel request', true], waitlisted: ['Leave the waiting list', true], in: ['', false], host: ['', false],
    full: h && h.mode === 'open' ? ['Join the waiting list', true] : ['Full right now', false], started: ['Already started', false], cancelled: ['Cancelled', false], ended: ['Ended', false], removed: ['You can’t join this event', false] };
  const r = t[state] || ['', false]; return { label: r[0], on: r[1] };
}
export const STATE_NOTE = {
  full: 'Full right now. You’ll see it here if a spot opens.', started: 'This event has already started, so joining is closed.', cancelled: 'The host cancelled this event.',
  ended: 'This event has ended.', removed: 'You can’t join this event.', asked: '', waitlisted: ''
};

// ---------------- Discover ----------------
// rows: Club summaries with .km. f = {kinds: [], when, maxKm}. ctx adds blocked [] and away(uid) -> bool.
export function filterClubs(rows, f, ctx) {
  const now = ctx.now || Date.now(), endDay = new Date(now); endDay.setHours(23, 59, 59, 999); const week = now + 7 * DAY;
  return (rows || []).filter(h => h.status !== 'off' && endsAt(h) > now && h.by !== ctx.me && !(ctx.blocked || []).includes(h.by) && !(ctx.away && ctx.away(h.by)))
    .filter(h => !(f.kinds && f.kinds.length) || f.kinds.includes(h.kind))
    .filter(h => !(f.maxKm > 0) || h.km == null || h.km <= f.maxKm + 0.0001)
    .filter(h => f.when === 'today' ? h.when <= endDay.getTime() : f.when === 'week' ? h.when <= week : true)
    .sort((a, b) => a.when - b.when || (a.km || 0) - (b.km || 0));
}
// My Clubs buckets. clubs: every Club document I know about. Past = ended or cancelled in the last 90 days.
export function myBuckets(clubs, ctx) {
  const now = ctx.now || Date.now(), out = { going: [], hosting: [], requested: [], past: [] };
  (clubs || []).forEach(h => {
    const s = stateOf(h, ctx), host = h.by === ctx.me;
    if (s === 'ended' || s === 'cancelled') { if (now - Math.max(endsAt(h), cancelledAt(h)) <= KEEP_DAYS * DAY && (host || (ctx.mine || []).includes(h.id) || oldGoing(h).includes(ctx.me))) out.past.push(h); return; }
    if (s === 'host') out.hosting.push(h); else if (s === 'in' || s === 'started') { if ((ctx.mine || []).includes(h.id) || oldGoing(h).includes(ctx.me)) out.going.push(h); }
    else if (s === 'asked' || s === 'waitlisted') out.requested.push(h);
  });
  ['going', 'hosting', 'requested'].forEach(k => out[k].sort((a, b) => a.when - b.when)); out.past.sort((a, b) => b.when - a.when);
  return out;
}
export const afterDue = (h, now, answered) => !answered && h.status !== 'off' && endsAt(h) < now && now - endsAt(h) < AFTER_DAYS * DAY;

// ---------------- hosting: checking the form ----------------
const PAY_RE = /(₹|\brs\.?\s*\d|\binr\b|\bfees?\b|\bpay(s|ing|ment|ments|ed)?\b|\bpaid\b|\bupi\b|\bcash\b|\bprice\b|\bcharge[sd]?\b|\btickets?\b|\bcost[s]?\b|\bpaytm\b|\bgpay\b|\bphonepe\b|\bvenmo\b|\bpaypal\b|\bdonat\w*|\bentry\b)/i;
export const payWords = t => PAY_RE.test(String(t || ''));
export const PAY_MSG = 'Events are free. Don’t ask for payments.';
export const NAME_MSG = 'That name isn’t allowed. Please pick another.';
// f = {title, kind, dur, areaName, lat, lng, place, when (ms), mode, cap, note, publicOk, nearMe}
// o = {now, bad(text) -> bool, minGoing: people already going (edit), editing: bool, lockedPin: bool}
export function validateHost(f, o) {
  const e = {}, now = o.now || Date.now(), title = String(f.title || '').trim(), place = String(f.place || '').trim(), note = String(f.note || '').trim();
  if (!title) e.title = 'Give your event a name, like “Sunday 5k”.';
  else if (title.length > 60) e.title = 'Keep the name to 60 characters.';
  else if (payWords(title)) e.title = PAY_MSG;
  else if (o.bad && o.bad(title)) e.title = NAME_MSG;
  if (!KINDS.some(k => k[0] === f.kind)) e.kind = 'Pick what you will do.';
  if (!(f.dur >= 15 && f.dur <= 600)) e.dur = 'Pick how long it lasts.';
  if (!(f.when > 0)) e.when = 'Pick a day and time.';
  else if (!o.editing && f.when < now + MIN_AHEAD * MIN) e.when = 'Pick a start at least 30 minutes from now.';
  else if (o.editing && f.when < now + 25 * MIN) e.when = 'Pick a start at least 30 minutes from now.';
  else if (f.when > now + MAX_DAYS * DAY) e.when = 'Events can be up to 60 days ahead.';
  if (!f.areaName) e.area = 'Pick the area people will see.';
  if (!(Number.isFinite(f.lat) && Number.isFinite(f.lng))) e.pin = 'Set the meeting point on the map or pick an area.';
  if (!place) e.place = 'Say where exactly to meet, like “Cubbon Park, main gate”.';
  else if (place.length > 80) e.place = 'Keep it to 80 characters.';
  else if (payWords(place)) e.place = PAY_MSG;
  else if (o.bad && o.bad(place)) e.place = 'That has words that aren’t allowed on KinnFit. Please reword it.';
  if (f.nearMe && !f.publicOk && !o.editing) e.publicOk = 'Confirm this is a public place, not a home.';
  if (!(f.cap >= 2 && f.cap <= 50)) e.cap = 'Max people must be between 2 and 50.';
  else if (o.minGoing && f.cap < o.minGoing) e.cap = o.minGoing + ' people are already in, so max people can’t be lower than that.';
  if (note.length > 200) e.note = 'Keep the note to 200 characters.';
  else if (note && payWords(note)) e.note = PAY_MSG;
  else if (note && o.bad && o.bad(note)) e.note = 'That has words that aren’t allowed on KinnFit. Please reword it.';
  if (o.lockedPin && f.pinMoved) e.pin = 'The meeting point can’t change once people have joined. Cancel and create a new event instead.';
  return e;
}
export const stepOfError = e => (e.title || e.kind || e.dur) ? 1 : (e.when || e.area || e.pin || e.place || e.publicOk) ? 2 : 3;
// What non-members will see: "Near Cubbon Park, Bengaluru".
export const previewChip = f => f.areaName ? 'People see: ' + f.areaName : 'People see an approximate area';
// The two documents of a new Club.
export function buildPub(f, o) {
  const lat = round2(f.lat), lng = round2(f.lng);
  return { v: 2, by: o.me, byName: first(o.name), title: String(f.title).trim().slice(0, 60), kind: f.kind, when: new Date(f.when), dur: f.dur, area: f.areaName, lat, lng, cell: cellOf(lat, lng),
    mode: f.mode === 'ask' ? 'ask' : 'open', cap: f.cap, n: 1, wn: 0, status: 'on', edited: false, ...(hasPaces(f.kind) && cleanPaces(f.paces).length ? { paces: cleanPaces(f.paces) } : {}),
    ...(typeof f.cover === 'string' && f.cover.slice(0, 11) === 'data:image/' && f.cover.length <= 90000 ? { cover: f.cover } : {}), // v5.0.2: cover photo
    ...(typeof f.kc === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(f.kc) ? { kc: f.kc, mo: f.mo !== false } : {}) }; // v5.6.1: its community, members-only by default
}
export function buildDet(f, o) {
  return { by: o.me, place: String(f.place).trim().slice(0, 80), plat: round5(f.lat), plng: round5(f.lng), note: String(f.note || '').trim().slice(0, 200), going: [o.me], names: { [o.me]: first(o.name) }, nope: [], waitlist: [], wnames: {} };
}
// The form a host edits, from the two documents.
export function formOf(h, det) {
  return { title: h.title, kind: h.kind, dur: h.dur, areaName: h.area, lat: det ? det.plat : h.lat, lng: det ? det.plng : h.lng, place: det ? det.place : '', when: h.when, mode: h.mode, cap: h.cap, note: det ? det.note : '' };
}
// Edit: what to write for the summary and the detail, and who must be told (time change). Never moves the spot when others have joined.
export function planEdit(h, det, f, now) {
  const goingN = (det.going || []).length, moved = round5(f.lat) !== det.plat || round5(f.lng) !== det.plng || String(f.place).trim() !== det.place || f.areaName !== h.area;
  if (goingN > 1 && moved) return { error: 'The meeting point can’t change once people have joined. Cancel and create a new event instead.' };
  const pub = {}, dt = {}; const changes = [];
  const set = (k, v, old) => { if (v !== old) { pub[k] = v; changes.push(k); } };
  set('title', String(f.title).trim().slice(0, 60), h.title); set('kind', f.kind, h.kind); set('dur', f.dur, h.dur); set('mode', f.mode, h.mode); set('cap', f.cap, h.cap);
  const timeChanged = Math.abs(f.when - h.when) >= MIN;
  if (timeChanged) pub.when = new Date(f.when);
  if (moved) { pub.area = f.areaName; pub.lat = round2(f.lat); pub.lng = round2(f.lng); pub.cell = cellOf(pub.lat, pub.lng); dt.place = String(f.place).trim().slice(0, 80); dt.plat = round5(f.lat); dt.plng = round5(f.lng); }
  if (String(f.note || '').trim() !== det.note) dt.note = String(f.note || '').trim().slice(0, 200);
  const any = Object.keys(pub).length || Object.keys(dt).length;
  if (any) pub.edited = true;
  return { pub, det: dt, timeChanged, any: !!any, notify: (det.going || []).filter(u => u !== h.by), count: Math.max(0, goingN - 1) };
}

// ---------------- membership changes (all return what to write to the private detail) ----------------
const without = (l, x) => (l || []).filter(v => v !== x);
export function planLeave(det, me) {
  const going = without(det.going, me), names = Object.assign({}, det.names); delete names[me];
  const wl = (det.waitlist || []).slice(), wn = Object.assign({}, det.wnames);
  const head = wl[0];
  if (head && !(det.nope || []).includes(head)) { // the first in line takes the spot
    const nm = (det.wnames || {})[head] || 'Member'; delete wn[head];
    return { going: going.concat([head]), names: Object.assign(names, { [head]: nm }), waitlist: wl.slice(1), wnames: wn, promoted: head };
  }
  return { going, names, waitlist: wl, wnames: wn, promoted: null };
}
export function planApprove(det, uid, name) { return { going: (det.going || []).concat([uid]), names: Object.assign({}, det.names, { [uid]: first(name) }) }; }
export function planRemove(det, uid) { const names = Object.assign({}, det.names); delete names[uid]; return { going: without(det.going, uid), names, nope: (det.nope || []).concat([uid]) }; }
// Raising the cap (or room freed) lets the first people in line in: returns the people to move, in order.
export function planFill(det, cap) { const room = Math.max(0, cap - (det.going || []).length); return (det.waitlist || []).filter(u => !(det.nope || []).includes(u)).slice(0, room); }
export function planPromote(det, uids) {
  const names = Object.assign({}, det.names), wn = Object.assign({}, det.wnames);
  uids.forEach(u => { names[u] = wn[u] || 'Member'; delete wn[u]; });
  return { going: (det.going || []).concat(uids), names, waitlist: (det.waitlist || []).filter(u => !uids.includes(u)), wnames: wn };
}
export const waitPos = (det, uid) => { const i = ((det && det.waitlist) || []).indexOf(uid); return i < 0 ? 0 : i + 1; };

// ---------------- notices ----------------
const clock = ms => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const NOTE = {
  cancel: (h, cause, msg) => cut('cancelled ' + h.title + (causeLabel(cause) ? ' (' + causeLabel(cause).toLowerCase() + ')' : '') + (msg ? ': ' + msg : ''), 140),
  time: (h, when) => cut('changed the time of ' + h.title + ' to ' + clock(when) + '. Still going?', 140),
  removed: h => cut('removed you from ' + h.title, 140),
  declined: h => cut('didn’t accept your request for ' + h.title, 140),
  letin: h => cut('let you in to ' + h.title, 140),
  promo: h => cut('left ' + h.title + ', so a spot opened and you’re in', 140)
};
export const noteId = (kind, hid, me) => kind + '_' + String(hid).slice(0, 24) + '_' + me;

// ---------------- the Club chat and the after-Club check ----------------
export function chatState(h, now) {
  if (h.status === 'off') return 'cancelled';
  if (shape(h) === 2 && now > endsAt(h) + CHAT_AFTER_H * 3600e3) return 'closed';
  return 'open';
}
export const CHAT_CLOSED = 'This chat closed 24 hours after the event.';
export function feedback(how, host, rep) { return { how, host: how === 'skip' ? 'na' : host, rep: !!rep }; }
// A calendar file for the Club (reuses the plan file maker in crew.js, passed in so this stays dependency-free).
export function calEvent(h, det) { return { id: h.id, title: h.title, place: det ? det.place : areaOf(h), when: h.when, durMin: h.dur }; }

// ---------------- host limit (mirror of the rules, so the app can say no before trying) ----------------
export const slotKeys = ['a', 'b', 'c'];
// slots = hostslots/{me} document (or null); byId = known Club summaries. Returns the key to claim, or '' when all three hold live Clubs.
export function slotToClaim(slots, byId, now) {
  const s = slots || {};
  for (const k of slotKeys) {
    const id = s[k] || ''; if (!id) return k;
    const h = byId[id]; if (h === null) return k; // known to be gone
    if (h && (h.status === 'off' || (h.when || 0) < now)) return k;
    if (h === undefined) continue; // unknown: assume live until checked
  }
  return '';
}
export const liveSlotIds = (slots, byId, now) => slotKeys.map(k => (slots || {})[k]).filter(id => id && byId[id] !== null && byId[id] && byId[id].status !== 'off' && (byId[id].when || 0) >= now);
// Where the area text for a pin comes from: the nearest listed area.
export function areaFor(lat, lng) { const r = nearestArea(lat, lng); return r ? 'Near ' + r.area[0] + ', ' + r.area[1] : ''; }

// v4.2 (Figma 27): each kind's 3D icon and its tile tint in the Club list. Unknown kinds fall back to "other".
export const KIND_ART = { run: ['run', 'mint'], walk: ['walk', 'butter'], gym: ['dumbbell', 'rose'], yoga: ['yoga', 'lavender'], cycle: ['bike', 'sky'],
  sport: ['trophy', 'mint'], hike: ['tree', 'mint'], dance: ['sparkles', 'lavender'], other: ['fire', 'peach'] };
export const kindArt = k => KIND_ART[k] || KIND_ART.other;
// The next distance up for "Widen to 5 km" (Figma 64); null when already at the widest.
export const widerKm = km => DISTANCES.find(d => d > km) || null;
// Short day and time for a tag: "Sun 6 am", "Sat 5:45 am".
export function shortWhen(ms) {
  const d = new Date(ms); if (isNaN(d)) return '';
  const h = d.getHours(), m = d.getMinutes(), ap = h < 12 ? 'am' : 'pm', h12 = h % 12 || 12;
  return d.toLocaleDateString('en-IN', { weekday: 'short' }) + ' ' + h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap;
}
