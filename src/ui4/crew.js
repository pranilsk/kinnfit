// KinnFit 4.0 P4 (Crew and Chats): the rules of the road as plain functions. No DOM, no Firestore, so every one of them is unit-tested
// (tests/unit/p4.test.js). The Firestore rules enforce the same limits on the server; these functions give the screens the same answer
// up front (inline errors, disabled buttons), so people see the message before a write is refused.
export const DAY = 864e5;
export const REQ_DAYS = 30;          // friend requests expire after 30 days (rules: friends create)
export const GINV_DAYS = 14;         // a group invite can be accepted for 14 days (rules: ginvites age)
export const GROUP_MAX = 30;         // people in a group
export const GINV_MAX = 20;          // pending invites per group
export const PLAN_PAST_MIN = 15;     // a plan can start at most 15 minutes ago
export const PLAN_MAX_DAYS = 90;     // and at most 90 days ahead
export const REQ_PER_DAY = 20;       // requests one person can send in a day (client check)
export const INV_EXPIRY = [[1, '24 hours'], [7, '7 days'], [30, '30 days']];
export const INV_USES = [[1, 'Once'], [5, 'Up to 5 people'], [25, 'Up to 25 people']];
export const REMINDERS = [[0, 'No reminder'], [15, '15 minutes before'], [60, '1 hour before'], [1440, '1 day before']];
export const REACTIONS = ['👍', '❤️', '😂', '🔥', '👏'];

// ---------- friend requests ----------
export const reqAt = r => (r && typeof r.at === 'number') ? r.at : 0;
export const reqExpired = (r, now) => { const a = reqAt(r); return !!a && now - a > REQ_DAYS * DAY; };
export const reqDaysLeft = (r, now) => Math.max(0, Math.ceil((reqAt(r) + REQ_DAYS * DAY - now) / DAY));
// What the sender sees. A declined request keeps looking "sent" (decline is silent); only age ends it.
export const reqOutState = (r, now) => reqExpired(r, now) ? 'expired' : 'sent';
// What the receiver sees: expired and declined requests are hidden.
export const reqInVisible = (r, now) => !reqExpired(r, now) && r.declined !== true;
export function dayCount(list, now) { const d = new Date(now); d.setHours(0, 0, 0, 0); const t = d.getTime(); return (list || []).filter(x => x >= t).length; }
export const canSendMore = (sentTimes, now) => dayCount(sentTimes, now) < REQ_PER_DAY;

// ---------- invite links ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// 24 URL-safe characters from 24 random bytes (144 bits of entropy). `bytes` comes from crypto.getRandomValues in the app.
export function inviteToken(bytes) { let s = ''; for (let i = 0; i < 24; i++) s += B64[bytes[i] & 63]; return s; }
export const okToken = t => typeof t === 'string' && /^[A-Za-z0-9_-]{16,40}$/.test(t);
export const inviteUrl = (origin, path, tok) => origin + path + '?inv=' + tok;
export function parseInviteParams(search) {
  let p; try { p = new URLSearchParams(search || ''); } catch (e) { return {}; }
  const inv = p.get('inv'), add = p.get('add');
  return { inv: okToken(inv) ? inv : null, add: add && /^[A-Za-z0-9]{6,12}$/.test(add) ? add.toUpperCase() : null };
}
// inv = the invites/{token} document as the app reads it (times in ms). blocked = my block list.
// 'live' | 'off' | 'expired' | 'used' | 'blocked' | 'own' | 'missing'
export function inviteState(inv, now, blocked, myUid) {
  if (!inv || !inv.by) return 'missing';
  if (myUid && inv.by === myUid) return 'own';
  if ((blocked || []).includes(inv.by)) return 'blocked';
  if (inv.on !== true) return 'off';
  if (!(inv.exp > now)) return 'expired';
  if (!((inv.uses || 0) < (inv.max || 1))) return 'used';
  return 'live';
}
// For my own list: a link I made, the same states without the visitor-only ones.
export function myInviteState(inv, now) { const s = inviteState(inv, now, [], null); return s === 'missing' ? 'off' : s; }
export function expiresIn(exp, now) {
  const ms = exp - now; if (ms <= 0) return 'expired';
  const h = Math.round(ms / 36e5); if (h < 1) return 'under an hour'; if (h < 48) return h + (h === 1 ? ' hour' : ' hours');
  const d = Math.round(ms / DAY); return d + ' days';
}

// ---------- plans (SEC-08): the same limits as the rules ----------
// p = {title, place, when (ms)}. Returns an error string for the screen, or '' when the plan is fine.
export function planError(p, now) {
  const title = String(p.title == null ? '' : p.title).trim(), place = String(p.place == null ? '' : p.place).trim();
  if (!title) return 'Add what the plan is.';
  if (title.length > 40) return 'Keep the title to 40 characters.';
  if (place.length > 60) return 'Keep the place to 60 characters.';
  if (!(p.when > 0) || isNaN(p.when)) return 'Pick a day and time.';
  if (p.when < now - PLAN_PAST_MIN * 60000) return 'Pick a time from now on.';
  if (p.when > now + PLAN_MAX_DAYS * DAY) return 'Plans can be up to 90 days ahead.';
  return '';
}
// Join a date input (YYYY-MM-DD) and a time input (HH:MM) as local time. NaN when either is missing or malformed.
export function whenOf(day, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || !/^\d{2}:\d{2}$/.test(time || '')) return NaN;
  const d = new Date(day + 'T' + time); return d.getTime();
}
const pad = n => String(n).padStart(2, '0');
export const dayInput = ms => { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const timeInput = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

// ---------- calendar file (the reminder that works without a server) ----------
export const icsEscape = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsTime = ms => { const d = new Date(ms); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; };
// RFC 5545 asks for lines of at most 75 octets; continuation lines start with a space.
function fold(line) { const out = []; let rest = line; while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74); } out.push(rest); return out.join('\r\n'); }
// plan = {id, title, place, when}; minutes = reminder (0 = none); durMin default 60
export function icsText(plan, o) {
  o = o || {}; const mins = o.reminder || 0, dur = o.durMin || 60, now = o.now || Date.now();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KinnFit//Plans//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + String(plan.id || 'plan').replace(/[^A-Za-z0-9-]/g, '') + '@kinnfit.com', 'DTSTAMP:' + icsTime(now), 'DTSTART:' + icsTime(plan.when), 'DTEND:' + icsTime(plan.when + dur * 60000),
    'SUMMARY:' + icsEscape(plan.title)];
  if (plan.place) lines.push('LOCATION:' + icsEscape(plan.place));
  lines.push('DESCRIPTION:' + icsEscape('Plan from KinnFit. Meet at a public place.'));
  if (mins > 0) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(plan.title), 'TRIGGER:-PT' + mins + 'M', 'END:VALARM');
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
export const icsName = plan => (String(plan.title || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'plan') + '.ics';
// In-app reminder: plans I'm going to that start inside their reminder window and haven't been dismissed. choices[id] = minutes (default 60).
export function dueReminders(plans, now, uid, choices, dismissed) {
  return (plans || []).filter(p => (p.going || []).includes(uid) && p.when > now && !(dismissed || {})[p.id]
    && (p.when - now) <= (((choices || {})[p.id] != null ? choices[p.id] : 60) * 60000) && ((choices || {})[p.id] !== 0)).sort((a, b) => a.when - b.when);
}
// Coming up (F8-12): Today / This week / Later
export function bucketOf(when, now) {
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime();
  if (when < t0 + DAY) return 'Today'; if (when < t0 + 7 * DAY) return 'This week'; return 'Later';
}
export function bucketPlans(items, now) {
  const out = { Today: [], 'This week': [], Later: [] };
  (items || []).filter(p => p.when > now - 3600e3).sort((a, b) => a.when - b.when).forEach(p => out[bucketOf(p.when, now)].push(p));
  return out;
}

// ---------- groups ----------
export const isAdmin = (c, uid) => !!c && (c.admins || []).includes(uid);
// v6.3.0 (C3, owner): nobody removes the group's creator, and only the creator removes an admin (any admin may, once the creator has left).
export const canRemove = (c, me, uid) => !!c && uid !== me && uid !== c.createdBy && isAdmin(c, me)
  && (!isAdmin(c, uid) || me === c.createdBy || !(c.members || []).includes(c.createdBy));
export const isMember = (c, uid) => !!c && (c.members || []).includes(uid);
export const groupRoom = c => Math.max(0, GROUP_MAX - (c.members || []).length - (c.invited || []).length);
export const canInviteMore = c => (c.invited || []).length < GINV_MAX && groupRoom(c) > 0;
// Leaving: the last admin must hand over first (the rules refuse it too).
export function leaveCheck(c, uid) {
  const others = (c.members || []).filter(m => m !== uid);
  if (!others.length) return { ok: true, last: true };
  if (isAdmin(c, uid) && (c.admins || []).filter(a => a !== uid).length === 0) return { ok: false, needsAdmin: true, choices: others };
  return { ok: true };
}
export const ginvAge = (g, now) => now - (g.at || 0);
export const ginvState = (g, now, blocked) => !g ? 'missing' : (blocked || []).includes(g.by) ? 'blocked' : ginvAge(g, now) > GINV_DAYS * DAY ? 'expired' : 'live';

// ---------- chats ----------
// kind: 'friends' (1-to-1) | 'groups'; the Clubs filter lists Club chats separately.
// v6.1.0 (BUG-053): a chat someone opened but never wrote in is not listed (it showed up empty for both people).
export const emptyDM = c => c.type === 'dm' && !c.lastText && c.lastBy === '';
export function chatsFor(filter, chats, blocked) {
  return (chats || []).filter(c => !emptyDM(c)).filter(c => !(c.type === 'dm' && (c.members || []).some(m => (blocked || []).includes(m))))
    .filter(c => filter === 'friends' ? c.type === 'dm' : filter === 'groups' ? c.type === 'group' : filter === 'clubs' ? false : true);
}
export function searchChats(list, q, titleOf) { q = String(q || '').trim().toLowerCase(); return q ? list.filter(c => String(titleOf(c)).toLowerCase().includes(q)) : list; }
export const unreadOf = (c, uid, seen, muted) => !!(c.lastAt && c.lastBy && c.lastBy !== uid && c.lastAt > seen && !(muted || []).includes(c.id));
// The state of a message I wrote: 'failed' | 'queued' (offline) | 'sending' | 'sent'. pendingIds holds ids whose write has not been confirmed.
export function msgState(id, out, pending, online) {
  const o = (out || []).find(x => x.id === id);
  if (o && o.failed) return 'failed';
  if (o || (pending || {})[id]) return online ? 'sending' : 'queued';
  return 'sent';
}
export const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
export const replyPreview = m => m ? (m.photo && !m.text ? 'Photo' : clip(m.text, 100)) : '';
export function dmState(c, uid, friendIds, blocked) {
  if (!c || c.type !== 'dm') return 'ok';
  const other = (c.members || []).find(m => m !== uid);
  if ((blocked || []).includes(other)) return 'blocked';
  if (!(friendIds || []).includes(other)) return 'unfriended';
  return 'ok';
}
// Messages from someone I blocked collapse in groups (US-038 AC3).
export const collapsedMsg = (m, uid, blocked) => m.from !== uid && (blocked || []).includes(m.from);
export function hiddenKey(chat) { return 'kinn-hid-' + chat; }

// ---------- birthdays ----------
// pubs[uid].bday is "MM-DD" (only when the friend shares it). Returns [{id, md, days}] sorted, today first; never the year.
export function birthdaysSoon(friendIds, pubs, todayKey, days) {
  const [y, m, d] = todayKey.split('-').map(Number); const base = Date.UTC(y, m - 1, d);
  const out = [];
  (friendIds || []).forEach(id => {
    const md = pubs && pubs[id] && pubs[id].bday; if (!md || !/^\d\d-\d\d$/.test(md)) return;
    const [bm, bd] = md.split('-').map(Number);
    for (const yy of [y, y + 1]) {
      let t = Date.UTC(yy, bm - 1, bd); if (bm === 2 && bd === 29 && new Date(t).getUTCMonth() !== 1) t = Date.UTC(yy, 1, 28);
      const n = Math.round((t - base) / DAY); if (n >= 0) { if (n <= days) out.push({ id, md, days: n }); break; }
    }
  });
  return out.sort((a, b) => a.days - b.days);
}

// Club · Crew (Figma 58). rows = friendRows() ({id, p}), on = p => true when they moved today, todayKey = 'YYYY-MM-DD'.
// quiet = the friend quiet longest, 3 to 30 days since they last moved (same window as the Kin hero nudge), with the weekday
// they last moved when that was in the last week ("Wed"), otherwise the date ("12 Nov").
export function crewView(rows, on, todayKey) {
  const t = Date.parse(todayKey + 'T12:00:00');
  const last = p => { const l = p && p.lastActive; return l ? Date.parse(String(l).slice(0, 10) + 'T12:00:00') : NaN; };
  const active = rows.filter(x => on(x.p));
  let quiet = null; const quietWeek = [];
  rows.forEach(x => {
    const at = last(x.p); if (isNaN(at)) return;
    const d = Math.round((t - at) / DAY); if (d < 3 || d > 30) return;
    if (d >= 7) quietWeek.push({ id: x.id, name: (x.p && x.p.name) || 'A friend', days: d });
    if (!quiet || d > quiet.days) quiet = { id: x.id, name: (x.p && x.p.name) || 'A friend', days: d, at };
  });
  if (quiet) {
    const dt = new Date(quiet.at);
    quiet.lastDay = quiet.days < 7 ? dt.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }) : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    delete quiet.at;
  }
  quietWeek.sort((a, b) => b.days - a.days);
  return { active, quiet, quietWeek, total: rows.length };
}

export const tsMs = v => typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : 0;
export function todayLine(ev, now) {
  if (!ev) return '';
  const at = tsMs(ev.at); if (!at || new Date(at).toDateString() !== new Date(now).toDateString()) return '';
  const w = ev.win || {}, verb = { run: 'Ran', walk: 'Walked', cycle: 'Cycled', swim: 'Swam' }[w.type];
  const what = verb && w.dist != null ? verb + ' ' + w.dist + (w.type === 'swim' ? ' m' : ' km') : verb ? verb : w.type === 'gym' ? 'Strength workout' : w.title ? String(w.title).slice(0, 40) : '';
  if (!what) return '';
  return what + ' · ' + new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}
export const mutualN = (pub, friends) => !pub || pub.private !== false || !Array.isArray(pub.pals) ? 0 : pub.pals.filter(f => (friends || []).includes(f)).length;
