// KinnFit Discover city feed (v2 E6, spec 62): pure functions only, so they can be tested without a browser or a database.
// A post is shown in Discover only when its author switches "Public in {city}" on for that post. The Discover copy holds the
// first name, the city (never the area), the post's words and the time: no photo, no numbers, no place. It expires after 30 days.
// Stored at city/{cityKey}/posts/{uid}_{postId}; the rules check the same shape (src/firestore.rules).
import {AREAS} from './areas.js';

export const CITY_DAYS = 30;
export const MAX_LIST = 30;
const DAY = 864e5;
// Your city comes from your home area (Settings > Your area). No home area: no Discover.
export const cityOf = homeArea => { const a = AREAS.find(x => x[0] === homeArea); return a ? a[1] : ''; };
export const cityKey = city => String(city || '').toLowerCase().normalize('NFKD').replace(/[^a-z]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
export const postId = (uid, id) => uid + '_' + id;
export const pathOf = (city, uid, id) => `city/${cityKey(city)}/posts/${postId(uid, id)}`;
// Only posts shared with your crew can also go to Discover (not Close friends or Only me).
export const canPublic = (aud, city) => !!city && (aud || 'crew') === 'crew';
// The Discover copy of a post. at and exp are filled in by the caller (server time for at).
export function cityPost(o) {
  const text = String(o.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  return { by: o.uid, name: String(o.name || '').trim().split(/\s+/)[0].slice(0, 20), city: String(o.city).slice(0, 60), text, exp: new Date(o.now + CITY_DAYS * DAY) };
}
const ms = v => (v && typeof v.toMillis === 'function' ? v.toMillis() : v instanceof Date ? v.getTime() : v && typeof v.seconds === 'number' ? v.seconds * 1000 : +v || 0);
// What Discover shows: not expired, not from people you blocked or who are taking a break, not hidden by you; newest first.
export function visible(list, o) {
  const hide = new Set(o.hidden || []), bl = new Set(o.blocked || []);
  return (list || []).filter(p => p && ms(p.exp) > o.now && !bl.has(p.by) && !(o.away && o.away(p.by)) && !hide.has(p.id)).sort((a, b) => ms(b.at) - ms(a.at));
}
// My own Discover copies whose time is up (the app deletes them on start).
export const expired = (mine, now) => (mine || []).filter(x => x && +x.exp <= now);
export const daysLeft = (p, now) => Math.max(0, Math.ceil((ms(p.exp) - now) / DAY));
