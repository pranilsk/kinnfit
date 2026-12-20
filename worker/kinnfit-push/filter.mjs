// Pure alert-preference logic for the kinnfit-push Worker (no Cloudflare APIs, no imports), so node can test it offline.
// Mirrors src/ui4/alerts.js (groupOf, inQuietMin, shouldPush); filter.test.mjs checks the two agree.

export const GROUP_IDS = ['crew', 'people', 'chats', 'plans', 'partner', 'chal', 'rem', 'safety'];
export const MAX_ALERTS_BYTES = 8192;   // the app sends well under 3 KB (50 mutes at most)
export const MAX_CHATS = 40;    // v6.1.0: muted chats (ids up to 60 characters)
export const MAX_MUTES = 150;   // v4.2.10: was 50; the app now also sends everyone you blocked (src/ui4/alerts.js MAX_PUSH_MUTES)
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const HHMM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// Push kinds the Worker sends (msg, cmt, req, acc, hud, hjoin, hok, hask, hmsg, rem) and the notice kinds the app writes
// to the inbox (reaction, club_*, chal_* ...) all map to the group that is one switch in Settings.
const GROUP_OF = {
  joined: 'people', kcinvite: 'plans',
  msg: 'chats', group_invite: 'chats', hmsg: 'plans',
  cmt: 'crew', req: 'crew', acc: 'crew', reaction: 'crew', comment: 'crew', shoutout: 'crew', nudge: 'crew', accepted: 'crew',
  hud: 'plans', hjoin: 'plans', hok: 'plans', hask: 'plans', plan: 'plans', plan_new: 'plans', plan_change: 'plans', plan_cancel: 'plans', hudinvite: 'plans',
  partner: 'partner', partnered: 'partner', partner_end: 'partner',
  report: 'safety', report_update: 'safety',
  rem: 'rem'
};
export function groupOfKind(kind) {
  const k = String(kind || '');
  if (GROUP_OF[k]) return GROUP_OF[k];
  if (k.startsWith('club_')) return 'plans';
  if (k.startsWith('chal_')) return 'chal';
  if (k.startsWith('report')) return 'safety';
  return 'crew';
}

// ---- validation: turn whatever the app sent into a small, safe record (or null) ----
export function alertsTooBig(input) {
  try { return JSON.stringify(input).length > MAX_ALERTS_BYTES; } catch (e) { return true; }
}
export function sanitizeAlerts(input, nowMs) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const off = [...new Set((Array.isArray(input.off) ? input.off : []).filter((g) => GROUP_IDS.includes(g)))];
  const mute = {};
  if (input.mute && typeof input.mute === 'object' && !Array.isArray(input.mute)) {
    for (const u of Object.keys(input.mute).slice(0, 200)) {
      if (Object.keys(mute).length >= MAX_MUTES) break;
      const v = input.mute[u];
      if (!ID.test(u)) continue;
      if (v === 0 || (typeof v === 'number' && Number.isFinite(v) && v > nowMs && v < 8.64e15)) mute[u] = v;   // 0 = always; expired entries are dropped
    }
  }
  const q = input.quiet;
  const quiet = q && typeof q === 'object' && HHMM.test(q.from) && HHMM.test(q.to) ? { from: q.from, to: q.to } : null;
  const pause = typeof input.pause === 'number' && Number.isFinite(input.pause) && input.pause > nowMs && input.pause < nowMs + 400 * 86400e3 ? Math.round(input.pause) : 0;
  // v6.1.0 (BUG-057): chats the person muted. Only stored when there are any.
  const chats = [...new Set((Array.isArray(input.chats) ? input.chats : []).filter((c) => typeof c === 'string' && ID.test(c)))].slice(0, MAX_CHATS);
  return chats.length ? { off, mute, quiet, pause, chats } : { off, mute, quiet, pause };
}
// Minutes east of UTC, as the app sends on /status (same clamp as the reminders table).
export const clampTz = (v) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(-720, Math.min(840, v)) : null; };

// ---- the decision ----
const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
export function inQuietMin(quiet, localMin) {
  if (!quiet || !HHMM.test(quiet.from) || !HHMM.test(quiet.to)) return false;
  const a = mins(quiet.from), b = mins(quiet.to);
  if (a === b) return false;
  return a < b ? localMin >= a && localMin < b : localMin >= a || localMin < b;   // from > to crosses midnight
}
export function localMinute(nowMs, tzMin) { return (((Math.floor(nowMs / 60000) + (tzMin || 0)) % 1440) + 1440) % 1440; }
const DEFAULT_TZ = 330;   // India, same default the reminder code already uses when it does not know the zone

// o = { alerts (stored record or null), legacyOff (old pushOff list), kind, from (sender uid or ''), chat? (chat id), nowMs, tzMin? }
// Returns { push: boolean, why }. No alerts record and an empty legacy list means: send (this is how cached 3.x apps behave).
export function shouldPush(o) {
  const a = o.alerts && typeof o.alerts === 'object' ? o.alerts : null;
  if (Array.isArray(o.legacyOff) && o.legacyOff.includes(o.kind)) return { push: false, why: 'legacy' };   // old pushOff list (msg, cmt, req, hud, rem)
  if (!a) return { push: true, why: '' };
  if (a.pause && a.pause > o.nowMs) return { push: false, why: 'paused' };
  if (Array.isArray(a.off) && a.off.includes(groupOfKind(o.kind))) return { push: false, why: 'group' };
  if (o.chat && Array.isArray(a.chats) && a.chats.includes(o.chat)) return { push: false, why: 'chat' };
  const m = o.from && a.mute && typeof a.mute === 'object' ? a.mute[o.from] : undefined;
  if (m === 0 || (typeof m === 'number' && m > o.nowMs)) return { push: false, why: 'person' };
  const tz = Number.isFinite(o.tzMin) ? o.tzMin : Number.isFinite(a.tz) ? a.tz : DEFAULT_TZ;
  if (inQuietMin(a.quiet, localMinute(o.nowMs, tz))) return { push: false, why: 'quiet' };
  return { push: true, why: '' };
}
