// v4.5.0 (owner): Discover.
// 1. Posts from public accounts: when a public account shares a win, run, workout or photo with its crew, a copy goes to
//    discover/<uid>_<post id> for 30 days, readable by everyone signed in (rules check the account is public and the post
//    is a crew post). A private account never appears; going private removes your copies.
// 2. People you may know: friends of your friends, from the friend lists public accounts show on their card (pals),
//    ranked by how many friends you share. A side-scrolling row, with Add on each.
// 3. Reports: the 3rd report hides a post (rules enforce it) until the owner reviews it.
import {esc} from './core/format.js';
import {pic} from './core/photo.js';
import {sayHTML} from './feed.js';
import {icon} from './icons.js';

export const KINDS = ['win', 'run', 'workout', 'photo'];
export const DAYS = 30, LIMIT = 40, MAX_SUGGEST = 15, PALS_MAX = 150;
export const discoverId = (uid, id) => uid + '_' + id;
export const UID_RE = /^[A-Za-z0-9]{6,40}$/;
// The friend ids a public card lists for suggestions: only friends whose own card is public too (a private person is never
// named on someone else's card).
export const palsOf = (friends, pubs) => (friends || []).filter(f => UID_RE.test(f) && pubs && pubs[f] && pubs[f].private === false).slice(0, PALS_MAX);

// The Discover copy of a post, or null when it should not be shared. Only these kinds, by name: a story, a meal or any
// kind added later never goes (security review: a photo story must not get a 30-day public copy). A run card's picture
// is a route map, so its copy keeps the words and leaves the map out.
export function mirrorDoc(ev, o) {
  if (!ev || !o || o.private === true || (ev.aud || 'crew') !== 'crew' || ev.hide === true) return null;
  const kind = ev.kind === 'gym' ? 'workout' : ev.kind;
  if (!KINDS.includes(kind)) return null;
  const d = {by: o.uid, name: String(o.name || '').slice(0, 40), kind, text: String(ev.text || '').slice(0, 120), at: o.now, exp: o.exp, hide: false};
  if (ev.photo && !/^run-/.test(String(o.id || ''))) d.photo = ev.photo;
  if (typeof o.city === 'string' && o.city.trim()) d.city = o.city.trim().slice(0, 40); // v5.0.2 (owner): the city, never the area
  if (Number.isInteger(ev.nf) && ev.nf > 0) d.nf = ev.nf; // a re-made copy (after an edit) keeps the post's report count; the rules check it
  return d.name ? d : null;
}

// What a viewer may see: not hidden (unless it is your own, then it shows as "being reviewed"), not expired, not from
// someone you blocked or who blocked you (denied: their card can't be read), not one you hid. Posts you reported are
// taken out before (the post never says who reported it). Newest first.
export function visible(list, o) {
  const now = o.now || Date.now(), blocked = new Set(o.blocked || []), hid = new Set(o.hidden || []);
  const ms = v => (v && typeof v.toMillis === 'function' ? v.toMillis() : +v || 0);
  return (list || []).filter(p => p && p.by && !(o.denied && o.denied.has && o.denied.has(p.by)) && (p.hide !== true || p.by === o.me) && !blocked.has(p.by) && !hid.has(p.id)
    && (!p.exp || ms(p.exp) > now))
    .sort((a, b) => ms(b.at) - ms(a.at));
}

// Friends of friends, ranked by mutual friends, then by name. pubs: uid -> public card (with pals when public).
export function suggest(me, friends, pubs, o = {}) {
  const mine = new Set(friends || []), skip = new Set([me, ...(o.blocked || []), ...(o.pending || []), ...(o.dismissed || [])]);
  const count = new Map();
  for (const f of mine) {
    const p = pubs && pubs[f]; if (!p || !Array.isArray(p.pals)) continue;
    for (const x of p.pals.slice(0, PALS_MAX)) {
      if (typeof x !== 'string' || !UID_RE.test(x) || mine.has(x) || skip.has(x)) continue;
      if (!count.has(x)) count.set(x, []); count.get(x).push(f);
    }
  }
  return [...count.entries()].map(([uid, via]) => ({uid, via}))
    .sort((a, b) => b.via.length - a.via.length || String(a.uid).localeCompare(String(b.uid))).slice(0, o.max || MAX_SUGGEST);
}
export function mutualText(via, pubs) {
  const n = via.length, first = (pubs[via[0]] && String(pubs[via[0]].name || '').split(' ')[0]) || '';
  if (n === 1) return first ? 'Friends with ' + first : '1 mutual friend';
  return first ? first + ' and ' + (n - 1) + ' more' : n + ' mutual friends';
}

// ---------- markup ----------
// v5.0.2 (owner): People you may know is a row of small cards you swipe left and right: photo, name, why, Add; × hides one.
function personCardHTML(uid, name, sub, o) {
  return `<li class="kf-scard"><button type="button" class="kf-psugg-x" data-act="k2" data-k2="suggx" data-uid="${esc(uid)}" aria-label="Don’t suggest ${esc(name)}">${icon('close', 16)}</button>
    <button type="button" class="kf-scard-open kf-press" data-act="kc" data-kc="person" data-uid="${esc(uid)}" aria-label="${esc(name)}’s profile">${o.face(uid, name)}<b>${esc(name)}</b><small>${esc(sub)}</small></button>
    <button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="sendreq" data-uid="${esc(uid)}" data-name="${esc(name)}"${o.online ? '' : ' disabled'} aria-label="Add ${esc(name)}">Add</button></li>`;
}
const cardRow = (cls, title, items) => `<section class="kf-psugg ${cls}" aria-label="${title}"><div class="kcr-sechead"><h2>${title}</h2></div><ul class="kf-scards" role="list">${items}</ul></section>`;
// One row (owner): friends of friends first, then public accounts (o.people). × hides a person for good.
// v5.0.3 (owner): at most 6 people a session, a new mix each time the app opens (o.seed); friends of friends first.
export const SUGGEST_MAX = 6;
export function shuffled(list, seed) {
  const out = [...(list || [])]; let x = (seed >>> 0) || 1; const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
export function suggestRowHTML(all, o) {
  const max = o.max || SUGGEST_MAX;
  let list = shuffled(all, o.seed).slice(0, max);
  let more = (o.people || []).filter(p => !list.some(s => s.uid === p.uid)).slice(0, Math.max(0, max - list.length));
  // o.session ({ids: []}) holds who this session has shown. Once 6 were shown, no one new comes in: × does not refill
  // the row, and when all 6 are gone the row goes away until the app opens again.
  if (o.session) {
    let cand = shuffled(all, o.seed).map(s => s.uid).concat((o.people || []).map(p => p.uid));
    // v5.2.1: someone saved earlier today who is not in this session's list (the list is mixed anew each time the app
    // opens) is swapped for someone who is, instead of leaving the row empty all day. People you added, asked or hid with
    // × (o.gone) still count towards the day's 6, so × does not bring someone new.
    if (o.gone) { const have = new Set(cand); o.session.ids = o.session.ids.filter(u => have.has(u) || o.gone.has(u)); }
    const ids = o.session.ids, prev = o.session.prev || [];
    // Yesterday's people (session.prev) come last, so each day brings different accounts when there are enough.
    cand = cand.filter(u => !prev.includes(u)).concat(cand.filter(u => prev.includes(u)));
    cand.forEach(u => { if (ids.length < max && !ids.includes(u)) ids.push(u); });
    list = all.filter(s => ids.includes(s.uid)); more = (o.people || []).filter(p => ids.includes(p.uid) && !list.some(s => s.uid === p.uid));
  }
  if (!list.length && !more.length) return '';
  return cardRow('', 'People you may know', list.map(s => { const p = o.cards[s.uid] || {}; return personCardHTML(s.uid, p.name || 'KinnFit member', mutualText(s.via, o.pubs), o); }).join('')
    + more.map(p => personCardHTML(p.uid, p.name, p.sub || p.city || 'On KinnFit', o)).join(''));
}
// v5.0.2 (owner): new people see random profiles to add. Only public accounts that posted to Discover (they chose to be
// seen), never a private account. Not you, friends, people you asked or who asked you, blocked or dismissed. A new order
// each visit (seed), at most 8.
export function randomPeople(list, o = {}) {
  const skip = new Set([o.me].concat(o.friends || [], o.pending || [], o.blocked || [], o.dismissed || [])), seen = new Map();
  (list || []).forEach(p => { if (p && p.by && p.name && p.hide !== true && !skip.has(p.by) && !seen.has(p.by)) seen.set(p.by, {uid: p.by, name: p.name, city: p.city || ''}); });
  let x = (o.seed >>> 0) || 1; const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [...seen.values()];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, o.max || 8);
}
// v5.0.5 (owner): most accounts are private, so friends of friends and public posters alone left this row empty. People who share
// a community or a group chat with you come next: both of you already see each other's name there. Most places shared first.
// clubs: [{name, members: [{id, name}]}], groups: [{name, members: [uid], names: {uid: name}}].
export function sharedPeople(clubs, groups, o = {}) {
  const skip = new Set([o.me].concat(o.friends || [], o.pending || [], o.blocked || [], o.dismissed || [])), got = new Map();
  const add = (uid, name, place) => { if (typeof uid !== 'string' || !uid || !name || skip.has(uid)) return; const p = got.get(uid); if (p) p.n++; else got.set(uid, {uid, name: String(name), sub: place ? 'In ' + place : 'In your group', n: 1}); };
  (clubs || []).forEach(c => (c.members || []).forEach(m => add(m.id, m.name, c.name)));
  (groups || []).forEach(g => (g.members || []).forEach(u => add(u, (g.names || {})[u], g.name)));
  return [...got.values()].sort((a, b) => b.n - a.n).slice(0, o.max || MAX_SUGGEST);
}
export function peopleRowHTML(list, o) {
  if (!list.length) return '';
  return cardRow('kf-people', 'Say hi to people on KinnFit', list.map(p => personCardHTML(p.uid, p.name, p.city || 'On KinnFit', o)).join(''));
}
const KIND_IC = {win: 'trophy', run: 'run', workout: 'dumbbell', photo: 'camera'};
export function postHTML(p, o) {
  const mine = p.by === o.me, review = p.hide === true;
  // v5.0.2 (owner): no Add on the post and no "Public" label. Tapping the photo or the name opens the profile, where you add them.
  const photo = p.photo ? `<img class="k-postphoto" src="${pic(p.photo)}" alt="Photo shared by ${esc(p.name)}" loading="lazy" decoding="async" width="600" height="600" draggable="false">` : '';
  const say = !p.photo && p.text && String(p.text).length <= 140; // The Lap: words alone stand on the writer's colour
  return `<article class="k-post kf-post k-dpost" aria-label="${esc(mine ? 'Your' : p.name + '’s')} post">
    <header class="k-posthead"><button type="button" class="k-facebtn" data-act="kc" data-kc="person" data-uid="${esc(p.by)}" aria-label="${esc(p.name)}’s profile">${o.face(p.by, p.name)}</button>
      <span class="k-postwho"><button type="button" class="k-dname" data-act="kc" data-kc="person" data-uid="${esc(p.by)}"><b>${esc(mine ? 'You' : p.name)}</b></button><span class="k-postmeta">${p.city ? icon('pin', 12) + esc(p.city) + ' · ' : ''}${esc(o.when(p.at))}</span></span>
      <button type="button" class="k-iconbtn" data-act="k2" data-k2="dmenu" data-id="${esc(p.id)}" aria-label="More options for this post" aria-haspopup="dialog">${icon('more', 24)}</button></header>
    ${review ? `<p class="k-banner k-banner--warn k-dreview">${icon('flag', 18)}<span>Hidden while it’s being reviewed. Only you can see it.</span></p>` : ''}
    ${photo || (say ? sayHTML(p.by, p.name, p.text) : '')}${o.cheer ? o.cheer(p) : ''}${!say && p.text && !/^Shared a moment\b/.test(p.text) ? `<p class="k-posttext"><span class="k-postic" aria-hidden="true">${icon(KIND_IC[p.kind] || 'trophy', 18)}</span><span>${esc(p.text)}</span></p>` : ''}
    </article>`;
}
export function discoverHTML(o) {
  const sug = suggestRowHTML(o.suggest, o);
  let posts;
  if (o.offline && !o.list.length) posts = `<section class="k-card k-quiet"><h2>Needs internet</h2><p>Connect to see Discover.</p></section>`;
  else if (o.loading && !o.list.length) posts = '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  else if (o.err && !o.list.length) posts = `<section class="k-banner k-banner--error" role="alert">${icon('alert', 20)}<span class="k-banner-main"><b>Couldn’t load Discover.</b><span>Try again.</span></span><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="dretry">Try again</button></section>`;
  else if (!o.list.length) posts = `<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('users', 32)}</span><h2>Nothing here yet</h2><p>Wins, runs and workouts that public accounts share with their crew show here.</p></section>`;
  else posts = `<div class="k-feed">${o.list.map(p => postHTML(p, o)).join('')}</div>`;
  return `${sug}<div class="kcr-sechead k-dtitle"><h2>From public accounts</h2></div>${o.private ? `<p class="k-help">${icon('lock', 14)} Your account is private, so your posts don’t show here.</p>` : ''}${posts}`;
}
