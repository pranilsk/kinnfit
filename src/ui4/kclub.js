// KinnFit persistent clubs (v2 E5, spec 27-40, docs/adr/0002-persistent-clubs.md): pure functions only, so they can be tested
// without a browser or a database. The screens are in ui4/p8.js. Events stay in huddles/{id} (ui4/clubs.js); a club lists its
// upcoming events in its own "evs" field, so the event rules do not change.
import {KINDS, cellOf, round2, round5, first, payWords} from './clubs.js';

export const MODES = [['open', 'Anyone', 'People join straight away.'], ['ask', 'Approval', 'You approve each request.'], ['invite', 'Invite only', 'Only friends you invite can join.']];
export const MAX_EVS = 10;
// Each person can own up to 3 clubs: the id is {uid}_1, _2 or _3 (the rules check this).
export const freeId = (uid, used) => ['1', '2', '3'].map(s => uid + '_' + s).find(id => !(used || []).includes(id)) || '';

const BAD_NAME = /(kinnfit|kinn ?team|(^|[^a-z])(official|admin|moderator|support)s?([^a-z]|$))/i; // v5.7.0: whole words only (Badminton is fine)
// v5.0.2 (owner): a refused name says why and gives examples, using the community's own area when it has one.
export function nameExamples(areaName) {
  const a = String(areaName || '').split(',')[0].replace(/^near /i, '').trim().slice(0, 20) || 'Koramangala';
  return '“' + a + ' Morning Runners” or “' + a + ' Weekend Cyclists”';
}
export function nameHelp(kind, name, areaName) {
  const ex = nameExamples(areaName);
  if (kind === 'length') return 'Use 3 to 40 characters. A good name says what you do and where, like ' + ex + '.';
  if (kind === 'official') { const m = String(name || '').match(BAD_NAME), w = m ? (m[3] || m[1] || '').trim() : '';
    return (w ? 'Names can’t use “' + w + '”. ' : '') + 'Words like KinnFit, official, admin, moderator and support are kept for KinnFit, so no community looks like it’s run by us. Try ' + ex + '.'; }
  return 'That name has a word we don’t allow on KinnFit. Keep it friendly and say what you do, like ' + ex + '.';
}
export function checkForm(f) {
  const e = {}, name = String(f.name || '').trim(), about = String(f.about || '').trim();
  if (name.length < 3 || name.length > 40) e.name = nameHelp('length', name, f.areaName);
  else if (/[\/]|^__.*__$|^\.+$/.test(name)) e.name = 'Names can’t use “/”. ' + 'Try ' + nameExamples(f.areaName) + '.';
  else if (f.nameTaken && nameKey(f.nameTaken) === nameKey(name)) e.name = TAKEN + ' For example ' + nameExamples(f.areaName) + '.';
  else if (BAD_NAME.test(name) || /^ *kinn *$/i.test(name)) e.name = nameHelp('official', name, f.areaName);
  if (!KINDS.some(k => k[0] === f.kind)) e.kind = 'Pick an activity.';
  if (about.length > 200) e.about = 'Keep it to 200 characters.';
  else if (hasMoney(about) || payWords(about)) e.about = MONEY_MSG; // v5.7.0 (C10, S6): the About is public; no money asks
  if (!MODES.some(m => m[0] === f.mode)) e.mode = 'Pick who can join.';
  if (!f.areaName || !Number.isFinite(f.lat) || !Number.isFinite(f.lng)) e.area = 'Pick an area or use your location.';
  const place = String(f.place || '').trim();
  if (!place || place.length > 80) e.place = 'Say where you meet, like a park gate. Up to 80 characters.';
  return e;
}
// The three documents written together: public summary, private meeting point, the owner's membership.
export function build(f, o) {
  const lat = round2(f.lat), lng = round2(f.lng);
  return {
    pub: { by: o.me, byName: first(o.name), name: String(f.name).trim().slice(0, 40), kind: f.kind, about: String(f.about || '').trim().slice(0, 200),
      area: String(f.areaName).slice(0, 60), lat, lng, cell: cellOf(lat, lng), mode: f.mode, n: 1, status: 'on',
      rules: String(f.rules == null ? DEFAULT_RULES : f.rules).trim().slice(0, RULES_MAX), ...NEW_SETTINGS,
      ...(typeof f.cover === 'string' && f.cover.slice(0, 11) === 'data:image/' && f.cover.length <= 90000 ? { cover: f.cover } : {}) }, // v5.0.2
    det: { place: String(f.place).trim().slice(0, 80), plat: round5(f.lat), plng: round5(f.lng) },
    mem: { name: first(o.name), role: 'owner' }
  };
}
// Where you stand with a club. s = {member, ask, invite, nope} as read for you.
export function joinState(c, uid, s) {
  if (c.by === uid) return 'owner';
  if (s.member) return 'member';
  if (s.nope) return 'removed';
  if (c.status === 'off') return 'closed'; // v6.3.0 (TS3): closed by KinnFit; no new members
  if (c.n >= 200 && (c.mode === 'open' || (s.ask && s.ask.ok) || s.invite)) return 'full'; // v4.6.0: the rules cap a community at 200
  if (c.mode === 'ask') return s.ask ? (s.ask.ok ? 'approved' : 'asked') : 'ask';
  if (c.mode === 'invite') return s.invite ? 'invited' : 'invite-only';
  return 'join';
}
export const ACTION = {
  full: { label: 'This community is full (200 members)', key: '', off: true },
  closed: { label: 'This community is closed', key: '', off: true },
  join: { label: 'Join community', key: 'kcjoin' }, approved: { label: 'You’re approved. Join now', key: 'kcjoin' }, invited: { label: 'Accept invite', key: 'kcjoin' },
  ask: { label: 'Request to join', key: 'kcask' }, asked: { label: 'Request sent', key: 'kcunask', ghost: true },
  'invite-only': { label: 'Invite only', key: '', off: true }, removed: { label: 'You can’t join this community', key: '', off: true }
};
// The club's event list: upcoming ones soonest first, and past ones (most recent first) for the owner dashboard.
const ms = w => (w && typeof w.toMillis === 'function' ? w.toMillis() : w instanceof Date ? w.getTime() : +w || 0);
// D-28: an event stays "coming" until it ends (the list keeps no length, so an hour after the start); off(id) true = cancelled,
// left out of both lists (a host who is not an admin cannot take it off the community's list).
const EV_LEN = 60 * 60e3;
export const upcoming = (c, now, off) => (c.evs || []).filter(e => ms(e.when) + EV_LEN > now && !(off && off(e.id))).sort((a, b) => ms(a.when) - ms(b.when));
export const pastEvs = (c, now, off) => (c.evs || []).filter(e => ms(e.when) + EV_LEN <= now && !(off && off(e.id))).sort((a, b) => ms(b.when) - ms(a.when));
// One entry on the club list: the rules accept only these three fields, with the time as a date.
export const evOf = ev => ({ id: String(ev.id).slice(0, 60), title: String(ev.title || '').slice(0, 60), when: new Date(ms(ev.when)) });
// Adding an event keeps at most 10: every upcoming one first, then the most recent past ones.
export function addEvent(evs, ev, now) {
  const all = (evs || []).filter(e => e.id !== ev.id).concat([ev]), up = upcoming({ evs: all }, now).slice(0, MAX_EVS);
  return up.concat(pastEvs({ evs: all }, now).slice(0, MAX_EVS - up.length)).sort((a, b) => ms(a.when) - ms(b.when));
}
// v5.0.5: an event on the list was edited (ev) or cancelled (ev null). Returns the new list, or null when there is nothing to change.
export function changeEvent(evs, id, ev) {
  const old = (evs || []).find(e => e.id === String(id)); if (!old) return null;
  if (!ev) return evs.filter(e => e.id !== old.id);
  const next = evOf(Object.assign({}, ev, { id: old.id })); if (next.title === old.title && ms(next.when) === ms(old.when)) return null;
  return evs.map(e => e.id === old.id ? next : e).sort((a, b) => ms(a.when) - ms(b.when));
}
// Owner dashboard (spec 37). members: [{at}], past: [{going, checked}] for the club's past events the owner hosted.
export function dashStats(o) {
  o = Object.assign({}, o, { past: (o.past || []).filter(p => !p.off) }); // D-28: a cancelled event was not held
  const week = o.now - 7 * 864e5, used = o.past.filter(p => (p.checked || []).length);
  const going = used.reduce((a, p) => a + (p.going || []).length, 0), came = used.reduce((a, p) => a + (p.checked || []).filter(u => (p.going || []).includes(u)).length, 0);
  return {
    members: o.members.length, newWeek: o.members.filter(m => ms(m.at) > week).length, held: o.past.length, asks: o.asks,
    showRate: going ? Math.round(came / going * 100) : null,
    avgGoing: o.past.length ? Math.round(o.past.reduce((a, p) => a + (p.going || []).length, 0) / o.past.length) : null
  };
}
// The writes for each action, as batch operations (f = the fb helpers: now, inc). The rules check these exact shapes.
const P = cid => 'clubs/' + cid;
// v5.0.2 (owner): community names are unique. kcnames/{nameKey} holds a name (firestore.rules kKey does the same sum).
export const nameKey = n => String(n || '').trim().toLowerCase().replace(/\s+/g, '-');
export const NAMES = 'kcnames';
// w: the name's words, so search finds “Namma Cyclists” from “cyclists” too (the rules check w is exactly these words).
export const nameWords = n => String(n || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
export const nameOp = (cid, name, uid) => ({ op: 'set', path: NAMES + '/' + nameKey(name), data: { cid, by: uid, name: String(name).trim().slice(0, 40), w: nameWords(name) } });
// Search: matches from the name index (start of the name, or a whole word), then nearby ones whose name contains the text.
export function searchMerge(q, idx, near) {
  const t = String(q || '').trim().toLowerCase(), seen = new Set(), out = [];
  if (t.length < 2) return [];
  for (const r of (idx || [])) if (r && r.cid && !seen.has(r.cid)) { seen.add(r.cid); out.push(r.cid); }
  for (const c of (near || [])) if (c && !seen.has(c.id) && String(c.name || '').toLowerCase().includes(t)) { seen.add(c.id); out.push(c.id); }
  return out.slice(0, 20);
}
export const TAKEN = 'Another community already has this name. Add your area or what you do to make it yours.';
export const createOps = (cid, b, uid, f) => [nameOp(cid, b.pub.name, uid), { op: 'set', path: P(cid), data: Object.assign({}, b.pub, { at: f.now() }) },
  { op: 'set', path: P(cid) + '/private/detail', data: b.det }, { op: 'set', path: P(cid) + '/members/' + uid, data: Object.assign({}, b.mem, { at: f.now(), kg: f.now() }) }];
// kg is the club generation (the club's "at", as read): a member document left from an older club in the same slot does not count.
// An approved request or an invite is cleared in the same write.
export const joinOps = (cid, uid, name, f, o) => [{ op: 'set', path: P(cid) + '/members/' + uid, data: { name: first(name), role: 'member', at: f.now(), kg: o.kg } }, { op: 'update', path: P(cid), data: { n: f.inc(1) } }]
  .concat(o.ask ? [{ op: 'delete', path: P(cid) + '/asks/' + uid }] : [], o.invite ? [{ op: 'delete', path: P(cid) + '/invites/' + uid }] : []);
export const staleMember = (m, c) => !!m && (!c || !m.kg || ms(m.kg) !== ms(c.at));
export const leaveOps = (cid, uid, f) => [{ op: 'delete', path: P(cid) + '/members/' + uid }, { op: 'update', path: P(cid), data: { n: f.inc(-1) } }];
// The owner removes someone: they leave, and a "nope" note stops them joining again.
// D-04: a person's live events in one community (on, theirs, not more than 6 hours past the start). Leaving is blocked while
// there are any; removing someone cancels them (the owner may set status off with cx/cxm/cxat only).
export const liveHosted = (list, cid, uid, now) => (list || []).filter(h => h && h.kc === cid && h.by === uid && h.status === 'on' && ms(h.when) > now - 6 * 3600e3);
export const hostOffOps = (list, f) => (list || []).map(h => ({ op: 'update', path: 'huddles/' + h.id, data: { status: 'off', cx: 'other', cxm: 'The host left the community.', cxat: f.now() } }));
export const removeOps = (cid, uid, f) => leaveOps(cid, uid, f).concat([{ op: 'set', path: P(cid) + '/nope/' + uid, data: { at: f.now() } }]);
// Deleting a club clears everything under it first. Member documents must go too: the owner can reuse the id for a new club.
export const SUBS = ['messages', 'posts', 'last', 'asks', 'invites', 'nope', 'members'];
export const kindLabel = k => (KINDS.find(x => x[0] === k) || KINDS[KINDS.length - 1])[1];
export const ms_ = ms;

// ===== v4.6.0: Communities (docs/adr/0007-communities.md) =====
// v5.7.0 (owner): invite by link or by a short join code. Codes skip 0/O and 1/I so they read aloud cleanly.
export const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
export function makeCode(rand) { const r = rand || Math.random; let s = ''; for (let i = 0; i < 6; i++) s += CODE_ABC[Math.floor(r() * CODE_ABC.length) % CODE_ABC.length]; return s; }
export const codeOf = q => { const t = String(q || '').trim().toUpperCase().replace(/[\s-]/g, ''); return CODE_RE.test(t) ? t : ''; };
export const inviteLink = (origin, id) => String(origin || 'https://kinnfit.com') + '/?go=club:' + encodeURIComponent(id);
export const MAX_MEMBERS = 200, RULES_MAX = 600, POST_MAX = 1000, FEED_PAGE = 20, WAIT_MS = 30000;
export const ROLE_LABEL = { owner: 'Owner', admin: 'Admin', mentor: 'Mentor' };
export const roleLabel = r => ROLE_LABEL[r] || '';
// v6.3.0 (W7): the role shown beside a name on a message or post. It is saved when written; once this phone has read the
// sender's member document now (cur: their role, or '' when they are no longer a member), that wins. The owner stays Owner.
export const shownRole = (stamped, from, c, cur) => (c && from === c.by) ? (stamped || 'owner') : cur === undefined ? (stamped || '') : (cur === 'member' ? '' : cur);
export const isMod = r => r === 'owner' || r === 'admin';
// Who may post in the feed, and who may write in the chat.
export const WHO = [['all', 'Everyone'], ['mentors', 'Mentors and admins'], ['admins', 'Admins only']];
export const whoLabel = w => (WHO.find(x => x[0] === w) || WHO[0])[1];
export const may = (who, role) => who === 'all' || isMod(role) || (who === 'mentors' && role === 'mentor');
// A club made before 4.6.0 has none of these fields: everyone posts, photos and links are fine, no slow mode.
export const settingsOf = c => ({ post: c.post || 'all', talk: c.talk || 'all', host: c.host || 'admins', /* v5.6.1: who may add events */ photos: c.photos !== false, links: c.links !== false, slow: c.slow === true, rules: String(c.rules || '') });
export const DEFAULT_RULES = 'Be kind. No comments about anyone’s body.\nNo selling, no asking for money, no phone numbers.\nMeet in public places.\nOnly share photos you took. Say so if a photo was made or changed with AI.';
export const NEW_SETTINGS = { post: 'all', talk: 'all', photos: true, links: false, slow: false };
export const POST_KINDS = [['post', 'Post', 'chat'], ['win', 'Achievement', 'trophy'], ['plan', 'Plan', 'calendar'], ['news', 'Announcement', 'bell']];
export const postKind = k => POST_KINDS.find(x => x[0] === k) || POST_KINDS[0];
export const hasLink = t => /(https?:\/\/|www\.|wa\.me|t\.me\/|chat\.whatsapp)/i.test(String(t || ''));
// An Indian mobile number, however it is spaced. Communities exist so nobody has to hand out theirs.
// v5.7.0 (phase 3, C10): asking for money is the common scam in fitness groups ("pay ₹500 on GPay to join").
// Narrow on purpose so normal chat ("the entry gate", "costs nothing") still goes through; event notes use payWords.
const MONEY_RE = /(₹\s*\d|\brs\.?\s*\d|\binr\s*\d|\bupi\b|\bg ?pay\b|\bphone ?pe\b|\bpaytm\b|\bpaypal\b|[a-z0-9._-]{2,}@(ok(axis|hdfcbank|icici|sbi)|ybl|ibl|axl|apl|upi|paytm)\b|\bpay\s+(me|us|here|now|first|in advance)\b|\b(send|transfer)\s+(the\s+|me\s+)?(money|amount|payment|cash)\b|\badvance\s+(payment|fees?)\b|\b(registration|joining|entry|membership)\s+fees?\b)/i;
export const hasMoney = t => MONEY_RE.test(String(t || ''));
export const MONEY_MSG = 'Please don’t ask for money or UPI here. Communities and events on KinnFit are free.';
// QA swarm D-47 (CE GAP-3): number words become digits and spaces, dots, dashes, brackets and slashes between digits are dropped
// before the check, so "98765.43210", "(987) 654-3210" and "nine eight seven ..." are caught too.
const NUM_W = {zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9};
export const hasPhone = t => {
  const s = String(t || '').toLowerCase().replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine)\b/g, w => NUM_W[w]).replace(/(\d)[\s().\/_-]+(?=[\d(])/g, '$1').replace(/\((\d)/g, '$1');
  return /(^|[^\d])(?:\+?91|0)?[6-9]\d{9}(?!\d)/.test(s);
};
// What stops this text being posted ('' = fine). o = {links, badWords(t), badMsg}.
export function textProblem(text, o) {
  if (o.badWords && o.badWords(text)) return o.badMsg;
  if (hasPhone(text)) return 'Please don’t share phone numbers here. Members can message each other in KinnFit.';
  if (hasMoney(text)) return MONEY_MSG; // v5.7.0 (C10)
  if (!o.links && hasLink(text)) return 'Links are turned off in this community.';
  return '';
}
// The whole write for one post: the post and the speed stamp (the rules want both together).
export function postOps(cid, pid, o, f) {
  const d = { from: o.uid, name: o.mem.name, role: o.mem.role, kind: o.kind, text: String(o.text || '').trim().slice(0, POST_MAX), at: f.now() };
  if (o.photo) d.photo = o.photo;
  return [{ op: 'set', path: P(cid) + '/posts/' + pid, data: d }, { op: 'set', path: P(cid) + '/last/' + o.uid, data: { p: f.now() }, merge: true }];
}
// A chat message: with the sender's name and role, and the speed stamp when slow mode is on.
export function msgOps(cid, mid, o, f) {
  const d = { from: o.uid, text: o.text, at: f.now() };
  if (o.mem) Object.assign(d, { name: o.mem.name, role: o.mem.role });
  return [{ op: 'set', path: P(cid) + '/messages/' + mid, data: d }].concat(o.slow ? [{ op: 'set', path: P(cid) + '/last/' + o.uid, data: { m: f.now() }, merge: true }] : []);
}
// Posts to show, newest first: not from people I blocked, not ones I reported; one hidden after reports only to its author and the admins.
export function feedOf(posts, o) {
  const seen = new Set(), bl = new Set(o.blocked || []);
  return (posts || []).filter(p => p && !seen.has(p.id) && seen.add(p.id) && !bl.has(p.from) && !(o.flagged && o.flagged.has(P(o.cid) + '/posts/' + p.id)) && (p.hide !== true || p.from === o.me || o.mod))
    .sort((a, b) => ms(b.at) - ms(a.at));
}
// Communities around me: scope 'area' keeps the ones within 5 km, 'city' everything loaded; kind keeps one activity.
export const filterNear = (list, o) => (list || []).filter(c => (o.scope !== 'area' || c.km <= 5) && (!o.kind || c.kind === o.kind));
export const kindsIn = list => KINDS.filter(k => (list || []).some(c => c.kind === k[0])).map(k => [k[0], k[1]]);
