// KinnFit persistent clubs (v2 E5, spec 27-40, docs/adr/0002-persistent-clubs.md): pure functions only, so they can be tested
// without a browser or a database. The screens are in ui4/p8.js. Events stay in huddles/{id} (ui4/clubs.js); a club lists its
// upcoming events in its own "evs" field, so the event rules do not change.
import {KINDS, cellOf, round2, round5, first} from './clubs.js';

export const MODES = [['open', 'Anyone', 'People join straight away.'], ['ask', 'Approval', 'You approve each request.'], ['invite', 'Invite only', 'Only friends you invite can join.']];
export const MAX_EVS = 10;
// Each person can own up to 3 clubs: the id is {uid}_1, _2 or _3 (the rules check this).
export const freeId = (uid, used) => ['1', '2', '3'].map(s => uid + '_' + s).find(id => !(used || []).includes(id)) || '';

const BAD_NAME = /(kinnfit|kinn ?team|official|admin|moderator|support)/i;
export function checkForm(f) {
  const e = {}, name = String(f.name || '').trim(), about = String(f.about || '').trim();
  if (name.length < 3 || name.length > 40) e.name = 'Use 3 to 40 characters.';
  else if (BAD_NAME.test(name) || /^ *kinn *$/i.test(name)) e.name = 'That name can’t be used. Clubs can’t look official.';
  if (!KINDS.some(k => k[0] === f.kind)) e.kind = 'Pick an activity.';
  if (about.length > 200) e.about = 'Keep it to 200 characters.';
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
      area: String(f.areaName).slice(0, 60), lat, lng, cell: cellOf(lat, lng), mode: f.mode, n: 1, status: 'on' },
    det: { place: String(f.place).trim().slice(0, 80), plat: round5(f.lat), plng: round5(f.lng) },
    mem: { name: first(o.name), role: 'owner' }
  };
}
// Where you stand with a club. s = {member, ask, invite, nope} as read for you.
export function joinState(c, uid, s) {
  if (c.by === uid) return 'owner';
  if (s.member) return 'member';
  if (s.nope) return 'removed';
  if (c.mode === 'ask') return s.ask ? (s.ask.ok ? 'approved' : 'asked') : 'ask';
  if (c.mode === 'invite') return s.invite ? 'invited' : 'invite-only';
  return 'join';
}
export const ACTION = {
  join: { label: 'Join club', key: 'kcjoin' }, approved: { label: 'You’re approved. Join now', key: 'kcjoin' }, invited: { label: 'Accept invite', key: 'kcjoin' },
  ask: { label: 'Request to join', key: 'kcask' }, asked: { label: 'Request sent', key: 'kcunask', ghost: true },
  'invite-only': { label: 'Invite only', key: '', off: true }, removed: { label: 'You can’t join this club', key: '', off: true }
};
// The club's event list: upcoming ones soonest first, and past ones (most recent first) for the owner dashboard.
const ms = w => (w && typeof w.toMillis === 'function' ? w.toMillis() : w instanceof Date ? w.getTime() : +w || 0);
export const upcoming = (c, now) => (c.evs || []).filter(e => ms(e.when) > now).sort((a, b) => ms(a.when) - ms(b.when));
export const pastEvs = (c, now) => (c.evs || []).filter(e => ms(e.when) <= now).sort((a, b) => ms(b.when) - ms(a.when));
// One entry on the club list: the rules accept only these three fields, with the time as a date.
export const evOf = ev => ({ id: String(ev.id).slice(0, 60), title: String(ev.title || '').slice(0, 60), when: new Date(ms(ev.when)) });
// Adding an event keeps at most 10: every upcoming one first, then the most recent past ones.
export function addEvent(evs, ev, now) {
  const all = (evs || []).filter(e => e.id !== ev.id).concat([ev]), up = upcoming({ evs: all }, now).slice(0, MAX_EVS);
  return up.concat(pastEvs({ evs: all }, now).slice(0, MAX_EVS - up.length)).sort((a, b) => ms(a.when) - ms(b.when));
}
// Owner dashboard (spec 37). members: [{at}], past: [{going, checked}] for the club's past events the owner hosted.
export function dashStats(o) {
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
export const createOps = (cid, b, uid, f) => [{ op: 'set', path: P(cid), data: Object.assign({}, b.pub, { at: f.now() }) },
  { op: 'set', path: P(cid) + '/private/detail', data: b.det }, { op: 'set', path: P(cid) + '/members/' + uid, data: Object.assign({}, b.mem, { at: f.now(), kg: f.now() }) }];
// kg is the club generation (the club's "at", as read): a member document left from an older club in the same slot does not count.
// An approved request or an invite is cleared in the same write.
export const joinOps = (cid, uid, name, f, o) => [{ op: 'set', path: P(cid) + '/members/' + uid, data: { name: first(name), role: 'member', at: f.now(), kg: o.kg } }, { op: 'update', path: P(cid), data: { n: f.inc(1) } }]
  .concat(o.ask ? [{ op: 'delete', path: P(cid) + '/asks/' + uid }] : [], o.invite ? [{ op: 'delete', path: P(cid) + '/invites/' + uid }] : []);
export const staleMember = (m, c) => !!m && (!c || !m.kg || ms(m.kg) !== ms(c.at));
export const leaveOps = (cid, uid, f) => [{ op: 'delete', path: P(cid) + '/members/' + uid }, { op: 'update', path: P(cid), data: { n: f.inc(-1) } }];
// The owner removes someone: they leave, and a "nope" note stops them joining again.
export const removeOps = (cid, uid, f) => leaveOps(cid, uid, f).concat([{ op: 'set', path: P(cid) + '/nope/' + uid, data: { at: f.now() } }]);
// Deleting a club clears everything under it first. Member documents must go too: the owner can reuse the id for a new club.
export const SUBS = ['messages', 'asks', 'invites', 'nope', 'members'];
export const kindLabel = k => (KINDS.find(x => x[0] === k) || KINDS[KINDS.length - 1])[1];
export const ms_ = ms;
