// KinnFit 4.0 P6 alerts logic (F11): kinds and groups, the inbox buckets, mute per type and per person, quiet hours, and reminders that skip when you have logged.
// Pure functions. shouldPush() is also the reference for the push Worker (docs/worker-alerts-patch.md): same inputs, same answer.

// A group is one switch in Settings. `legacy` maps it to the push kinds the Worker already knows (pushOff), so a group switch works on today's Worker.
export const GROUPS = [
  {id: 'crew', label: 'Crew', help: 'Cheers, comments, nudges, shout-outs, friend requests', legacy: ['cmt', 'req']},
  {id: 'people', label: 'New people', help: 'Someone new joins KinnFit. Once a day at most', legacy: []},
  {id: 'chats', label: 'Chats', help: 'Messages and groups', legacy: ['msg']},
  {id: 'plans', label: 'Plans and events', help: 'Plan changes, event invites and changes', legacy: ['hud']},
  {id: 'partner', label: 'Partner', help: 'Link requests and changes', legacy: []},
  {id: 'chal', label: 'Challenges', help: 'Invites, results and new community challenges', legacy: []},
  {id: 'rem', label: 'Reminders', help: 'Gentle nudges to log food or move', legacy: ['rem']},
  {id: 'safety', label: 'Safety updates', help: 'Updates on reports you sent', legacy: []}
];
const GROUP_OF = {joined: 'people', hmsg: 'plans', reaction: 'crew', comment: 'crew', shoutout: 'crew', nudge: 'crew', accepted: 'crew', msg: 'chats', group_invite: 'chats', plan: 'plans', plan_new: 'plans', plan_change: 'plans', plan_cancel: 'plans',
  hudinvite: 'plans', kcinvite: 'plans', partner: 'partner', partnered: 'partner', partner_end: 'partner', report: 'safety', report_update: 'safety', rem: 'rem'};
export function groupOf(kind) {
  const k = String(kind || ''); if (GROUP_OF[k]) return GROUP_OF[k];
  if (k.startsWith('club_')) return 'plans'; if (k.startsWith('chal_')) return 'chal'; if (k.startsWith('report')) return 'safety';
  return 'crew';
}
export const groupLabel = id => (GROUPS.find(g => g.id === id) || {label: id}).label;
// The pushOff list the Worker already understands, built from the group switches that are off.
export function legacyOff(offGroups) { const out = new Set(); (offGroups || []).forEach(id => { const g = GROUPS.find(x => x.id === id); if (g) g.legacy.forEach(k => out.add(k)); }); return [...out]; }

// ---------------- preferences ----------------
export const DEFAULTS = {off: [], mutedP: {}, quiet: {on: true, from: '22:00', to: '07:00'}, pause: 0, remN: 2, remT: ['13:30', '19:00']};
const okTime = t => typeof t === 'string' && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t);
// Before P6 the switches were the five push kinds in pushOff. A group counts as off when every kind it covers was off there.
export const fromLegacy = pushOff => GROUPS.filter(g => g.legacy.length && g.legacy.every(k => (pushOff || []).includes(k))).map(g => g.id);
export function normPrefs(a, legacy) {
  const p = a && typeof a === 'object' ? Object.assign({}, a) : (legacy && Array.isArray(legacy.pushOff) ? {off: fromLegacy(legacy.pushOff)} : {});
  const quiet = p.quiet && typeof p.quiet === 'object' ? p.quiet : {};
  const mutedP = {}; Object.keys(p.mutedP && typeof p.mutedP === 'object' ? p.mutedP : {}).slice(0, 50).forEach(u => { const v = p.mutedP[u]; if (v === 0 || (typeof v === 'number' && v > 0)) mutedP[u] = v; });
  const remT = Array.isArray(p.remT) && p.remT.length === 2 && p.remT.every(okTime) ? p.remT : DEFAULTS.remT.slice();
  return {
    off: (Array.isArray(p.off) ? p.off : []).filter(id => GROUPS.some(g => g.id === id)),
    mutedP, quiet: {on: quiet.on !== false, from: okTime(quiet.from) ? quiet.from : DEFAULTS.quiet.from, to: okTime(quiet.to) ? quiet.to : DEFAULTS.quiet.to},
    pause: typeof p.pause === 'number' && p.pause > 0 ? p.pause : 0, remN: [0, 1, 2].includes(p.remN) ? p.remN : (legacy && legacy.remN === 1 ? 1 : 2), remT
  };
}
export const mutedNow = (prefs, uid, nowMs) => { const v = prefs.mutedP[uid]; return v === 0 || (typeof v === 'number' && v > nowMs); };
export function pruneMutes(prefs, nowMs) { const m = {}; Object.keys(prefs.mutedP).forEach(u => { if (prefs.mutedP[u] === 0 || prefs.mutedP[u] > nowMs) m[u] = prefs.mutedP[u]; }); return Object.assign({}, prefs, {mutedP: m}); }
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
// Quiet hours cross midnight (22:00 to 07:00). `d` is a Date in the person's own time zone.
export function inQuietMin(quiet, now) {
  if (!quiet || quiet.on === false) return false;
  const a = mins(quiet.from), b = mins(quiet.to);
  if (a === b) return false; return a < b ? now >= a && now < b : now >= a || now < b;
}
export const inQuiet = (quiet, d) => inQuietMin(quiet, d.getHours() * 60 + d.getMinutes());
// Should a phone notification go out? kind = a notice kind or a push kind; from = the sender's uid; nowMs and tzMin (minutes east of UTC) are the recipient's.
export function shouldPush(o) {
  const p = o.prefs, g = groupOf(o.kind);
  if (p.pause && p.pause > o.nowMs) return {push: false, why: 'paused'};
  if (p.off.includes(g)) return {push: false, why: 'group'};
  if (o.chat && (o.chats || []).includes(o.chat)) return {push: false, why: 'chat'};
  if (o.from && mutedNow(p, o.from, o.nowMs)) return {push: false, why: 'person'};
  const localMin = (((Math.floor(o.nowMs / 60000) + (o.tzMin || 0)) % 1440) + 1440) % 1440; // the recipient's clock: UTC plus their offset
  if (inQuietMin(p.quiet, localMin)) return {push: false, why: 'quiet'};
  return {push: true, why: ''};
}
// What the app sends the Worker on /sub and /status (small, no names). The inbox is unaffected by any of it.
// v4.2.10: people you blocked go to the push server as permanent mutes (0), ahead of ordinary mutes, so a blocked person never reaches your
// phone (Club chat, group chat, comments...). The server keeps at most MAX_PUSH_MUTES (worker/kinnfit-push/filter.mjs MAX_MUTES).
export const MAX_PUSH_MUTES = 150;
// v6.1.0 (BUG-057): the newest 40 muted chats go along, so a muted chat stops ringing the phone (the server keeps MAX_CHATS).
export const MAX_PUSH_CHATS = 40;
export function pushPayload(prefs, nowMs, blocked, chats) {
  const p = pruneMutes(prefs, nowMs || Date.now()), mute = {};
  for (const u of (Array.isArray(blocked) ? blocked : []).slice(0, MAX_PUSH_MUTES)) if (typeof u === 'string' && u) mute[u] = 0;
  for (const [u, v] of Object.entries(p.mutedP || {})) { if (Object.keys(mute).length >= MAX_PUSH_MUTES) break; if (!(u in mute)) mute[u] = v; }
  const out = {off: p.off, mute, quiet: p.quiet.on ? {from: p.quiet.from, to: p.quiet.to} : null, pause: p.pause || 0};
  const cm = (Array.isArray(chats) ? chats : []).filter(c => typeof c === 'string' && c).slice(-MAX_PUSH_CHATS); if (cm.length) out.chats = cm;
  return out;
}

// ---------------- the inbox ----------------
export const isUnread = (n, seenAt) => n.rd === false || (n.rd !== true && (n.at || 0) > (seenAt || 0));
// Alerts from a blocked or muted person do not count as new and do not show a number on the bell.
export function counts(list, o) {
  return list.filter(n => !(o.blocked || []).includes(n.from) && !mutedNow(o.prefs, n.from, o.nowMs) && isUnread(n, o.seenAt)).length;
}
// "Asha and 3 others reacted to your win": reactions on the same post collapse into one row.
export function collapse(list) {
  const out = [], idx = {};
  for (const n of list) {
    if (n.kind !== 'reaction' || !n.ref) { out.push(n); continue; }
    if (idx[n.ref] == null) { idx[n.ref] = out.length; out.push(Object.assign({}, n, {others: [], all: [n]})); }
    else { const g = out[idx[n.ref]]; g.others.push(n.from); g.all.push(n); if ((n.at || 0) > (g.at || 0)) { g.at = n.at; } }
  }
  return out;
}
const isWin = n => !!(n.ref && String(n.ref).startsWith('win-'));
const PLAN_VERB = { plan_new: 'made a plan', plan_change: 'changed a plan', plan_cancel: 'cancelled a plan' };
// The words after the sender's name. Club notices (club_*) and anything unknown already carry a phrase in n.text.
export function phrase(n) {
  const k = n.kind;
  if (k === 'reaction') { const more = (n.others || []).length; return (more ? `and ${more} ${more === 1 ? 'other' : 'others'} reacted` : 'reacted') + (n.emoji ? ' ' + n.emoji : '') + ` to your ${isWin(n) ? 'win' : 'post'}`; }
  if (k === 'comment') return `commented: “${String(n.text || '').slice(0, 80)}”`;
  if (k === 'shoutout') return 'gave you a shout-out';
  if (k === 'nudge') return 'nudged you';
  if (k === 'accepted') return 'accepted your friend request';
  if (k === 'plan') return 'is in for your plan';
  if (k === 'partner') return 'wants to link as your partner';
  if (k === 'partnered') return 'is now your partner on KinnFit';
  if (k === 'partner_end') return 'ended partner sharing';
  if (k === 'hudinvite') return 'invited you to an event';
  if (k === 'kcinvite') return `invited you to join ${String(n.text || 'a club').slice(0, 80)}`;
  // v5.0.5: these carry only a name in n.text, so the row needs the verb (it read "Alice Run squad").
  if (k === 'group_invite') return n.text ? `invited you to join ${String(n.text).slice(0, 80)}` : 'invited you to a group';
  if (PLAN_VERB[k]) return PLAN_VERB[k] + (n.text ? `: ${String(n.text).slice(0, 80)}` : '');
  if (k === 'report' || k === 'report_update') return n.text || 'There is an update on your report';
  return n.text || '';
}
export const needsYouKinds = ['hudinvite', 'kcinvite', 'chal_invite', 'partner', 'group_invite'];
export function isNeeds(n) { return needsYouKinds.includes(n.kind) && n.rd !== true; }
// Splits notices into New (unread) and Earlier (read). Needs-you items come from live data (requests, invites), so they are listed by the screen, not here.
export function buckets(list, o) {
  const seen = o.seenAt || 0, rows = list.filter(n => !(o.blocked || []).includes(n.from));
  const fresh = [], earlier = [];
  collapse(rows).forEach(n => { const unread = n.all ? n.all.some(x => isUnread(x, seen)) : isUnread(n, seen); (unread ? fresh : earlier).push(n); });
  return {fresh, earlier};
}
// v2 Inbox sections (spec 25/25b): "For you" is about you and your crew; "Updates" are Club, plan and report changes.
// Newest first. Requests and invites come from live data, so the screen lists them above these.
const UPDATE_GROUPS = ['plans', 'safety'];
export function sections(list, o) {
  const seen = o.seenAt || 0, rows = collapse((list || []).filter(n => !(o.blocked || []).includes(n.from))).sort((a, b) => (b.at || 0) - (a.at || 0));
  const forYou = [], updates = []; let unread = 0;
  rows.forEach(n => { if (n.all ? n.all.some(x => isUnread(x, seen)) : isUnread(n, seen)) unread++; (UPDATE_GROUPS.includes(groupOf(n.kind)) ? updates : forYou).push(n); });
  return {forYou, updates, unread};
}
export const kindLabel = k => ({reaction: 'reactions', comment: 'comments', shoutout: 'shout-outs', nudge: 'nudges', accepted: 'friend accepts'}[k] || groupLabel(groupOf(k)).toLowerCase());

// ---------------- reminders that skip when you have already logged ----------------
// Local to the device (the free plan has no scheduled jobs): checked when the app opens, comes back to the front, and once a minute while it is open.
export const REMINDER_WINDOW_MIN = 180;
// v4.2.10: how many reminders a day the push server may send. None (remN 0), the Reminders group off, or a break = 0. (The app used to send
// S.remN||2, and S.remN only holds 1 or 2, so None still meant 2 a day.)
export function remLimit(p, away) { if (!p || away || p.remN === 0 || p.off.includes('rem')) return 0; return p.remN === 1 ? 1 : 2; }
export function missingFor(day) { if (!day.food) return 'food'; if (!day.moved) return 'move'; return null; } // day = {food: entries today, moved: bool}
export function dueReminder(o) {
  const p = o.prefs, d = o.now; if (!p || p.remN === 0 || p.off.includes('rem')) return null;
  if (p.pause && p.pause > d.getTime()) return null; if (inQuiet(p.quiet, d)) return null;
  const times = p.remT.slice(2 - p.remN), nowMin = d.getHours() * 60 + d.getMinutes();
  for (let i = times.length - 1; i >= 0; i--) {
    const t = mins(times[i]); if (nowMin < t || nowMin > t + REMINDER_WINDOW_MIN) continue;
    const id = o.today + '|' + times[i]; if ((o.shown || []).includes(id)) return null;
    const need = missingFor(o.day); if (!need) return null;
    return {id, need, text: need === 'food' ? 'Haven’t logged any food yet today?' : 'No movement logged yet today. A short walk counts.', action: need === 'food' ? 'food' : 'activity'};
  }
  return null;
}
