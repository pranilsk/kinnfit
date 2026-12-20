// KinnFit v5.1.0 · New people: who joined in the last 14 days, so others can add them (docs/adr/0009-new-people-and-pushes.md).
// newcomers/{uid} = {name, at}, written once by the person's own app when they finish their profile with "Tell people I joined" on.
// It holds a first name only. Everyone can be listed, private accounts too: adding them still needs their yes.
// Shown in the Inbox; the push Worker sends one phone notification a day at most.
import {X} from './core.js';
import {esc} from '../ui4/core/format.js';
import {keepGet, keepPut} from '../ui4/core/keep.js'; // v6.1.0: not read again on every opening

const A = () => X.A, S = () => A().getS(), U = () => A().getU(), SO = () => A().getSocial();
export const DAYS = 14, MAX = 5, READ = 12, TTL = 1800000;
const DAY = 864e5;

// Pure (tested): who to show. cards[uid] is their public card; null means it can't be read (they blocked me, or it is gone).
export function pick(rows, o) {
  const skip = new Set([o.me].concat(o.friends || [], o.pending || [], o.blocked || [], o.dismissed || []));
  return (rows || []).filter(r => r && r.id && !skip.has(r.id) && r.at > o.now - DAYS * DAY && o.cards[r.id] && o.cards[r.id].away !== true)
    .sort((a, b) => b.at - a.at).slice(0, MAX).map(r => ({ uid: r.id, name: String(o.cards[r.id].name || r.name || 'New member'), at: r.at }));
}
export const joinedText = (at, now) => { const d = Math.floor((now - at) / DAY); return d < 1 ? 'Joined today' : d === 1 ? 'Joined yesterday' : `Joined ${d} days ago`; };

const shareCards = c => Object.keys(c || {}).forEach(id => { if (c[id] && !SO().pubs[id]) SO().pubs[id] = c[id]; }); // their photo shows too
const st = { uid: '', at: 0, loading: false, rows: [], cards: {} };
const seenKey = () => 'kinn-newp-seen-' + U().uid;
export function load() {
  const u = U(); if (!u) return; if (st.uid !== u.uid) Object.assign(st, { uid: u.uid, at: 0, rows: [], cards: {}, loading: false });
  if (st.loading || !A().online() || Date.now() - st.at < TTL) return; st.loading = true;
  (async () => {
    try {
      const k = await keepGet(u.uid, 'newp', TTL); if (k && st.uid === u.uid) { Object.assign(st, { rows: k.v.rows, cards: k.v.cards, at: k.at, loading: false }); shareCards(st.cards); if (list().length) A().render(); return; }
      const rows = await A().fb.list('newcomers', { orderBy: ['at', 'desc'], limit: READ });
      const cards = {}; await Promise.all(rows.filter(r => r.id !== u.uid).map(async r => {
        if (r.at && r.at < Date.now() - (DAYS + 1) * DAY) { A().fb.del('newcomers/' + r.id).catch(() => {}); return; } // past its time: anyone's app clears it
        cards[r.id] = await A().fb.get('public/' + r.id).catch(() => null); if (cards[r.id] && !SO().pubs[r.id]) SO().pubs[r.id] = cards[r.id]; })); // their photo shows too
      if (st.uid !== u.uid) return; st.rows = rows; st.cards = cards; keepPut(u.uid, 'newp', { rows, cards });
    } catch (e) { /* tried again after the wait */ }
    if (st.uid !== u.uid) return; st.at = Date.now(); st.loading = false; if (list().length) A().render();
  })();
}
function list() {
  const so = SO(); let dismissed = []; try { dismissed = JSON.parse(A().ls.get('kinn-suggx-' + U().uid)) || []; } catch (e) { /* none */ }
  return pick(st.rows, { me: U().uid, now: Date.now(), cards: st.cards, friends: so.friends, blocked: S().blocked, dismissed, pending: (so.reqOut || []).map(r => r.to).concat((so.reqIn || []).map(r => r.from)) });
}
// The bell counts new people as one item, however many joined.
export function unseen() { if (!U()) return 0; load(); ensureMine(); const seen = +(A().ls.get(seenKey()) || 0); return list().some(p => p.at > seen) ? 1 : 0; }
export function inboxHTML() {
  load(); const l = list(); if (!l.length) return ''; const on = A().online();
  const top = l[0].at; if (!(+(A().ls.get(seenKey()) || 0) >= top)) setTimeout(() => { try { A().ls.set(seenKey(), String(top)); } catch (e) { /* storage full */ } }, 1500);
  return `<h2 class="k-group-title kf-inboxsec">New on KinnFit</h2><ul class="kcr-list v6-newp" role="list">${l.map(p => `<li class="k-row k-row--static"><button type="button" class="v6-newp-open" data-act="kc" data-kc="person" data-uid="${esc(p.uid)}" aria-label="${esc(p.name)}’s profile">${A().av(p.uid, p.name, 40)}<span class="k-row-main">${esc(p.name)}<small>${joinedText(p.at, Date.now())}</small></span></button>
    <button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="sendreq" data-uid="${esc(p.uid)}" data-name="${esc(p.name)}"${on ? '' : ' disabled'} aria-label="Add ${esc(p.name)}">Add</button></li>`).join('')}</ul>`;
}
// Once, when a new person saves their profile and left the switch on.
export async function announce(name) {
  const n = String(name || '').trim().split(/\s+/)[0].slice(0, 20); if (!n || !U()) return false;
  try { await A().fb.set('newcomers/' + U().uid, { name: n, at: A().fb.now() }); A().pushSend({ t: 'join' }); return true; } catch (e) { console.warn('announce', e); return false; }
}

// v6.1.0 (BUG-048, 058, 063): event and community notices ring too. The Worker reads each notice back as proof; 12 people a call,
// and the first 48 of a big community (everyone has it in their Inbox).
export const RING = ['club_cancel', 'club_time', 'club_promo', 'club_in', 'club_removed', 'club_declined', 'club_kcev', 'club_kcask', 'club_kcok', 'club_kcrole', 'club_kcout'];
export const ringCalls = l => { const out = [], a = (l || []).slice(0, 48); for (let i = 0; i < a.length; i += 12) out.push({ t: 'note', l: a.slice(i, i + 12) }); return out; };
export const ring = l => ringCalls(l).forEach(b => A().pushSend(b));
// Which saved notices also ring the phone, and what the Worker needs to check them. Nothing the app sends is shown as text:
// the Worker reads the post, event, community or challenge itself.
export function pushFor(to, d) {
  const k = d && d.kind, ref = String((d && d.ref) || '');
  if (k === 'reaction' && ref) return { t: 'rx', owner: to, ev: ref };
  if (k === 'nudge') return { t: 'nudge', to };
  if (k === 'shoutout') return { t: 'shout', to };
  if (k === 'hudinvite' && ref.startsWith('hud:')) return { t: 'inv', to, k: 'hud', id: ref.slice(4) };
  if (k === 'kcinvite' && ref.startsWith('kclub:')) return { t: 'inv', to, k: 'club', id: ref.slice(6) };
  if (k === 'chal_invite' && ref.startsWith('chal:')) return { t: 'inv', to, k: 'chal', id: ref.slice(5) };
  return null;
}

// ---------- v5.2.0: People you may know, for everyone who said yes (docs/adr/0010-find-me.md) ----------
// findme/{uid} = {name, at, r}: a first name, when, and a random number so each phone reads a different 30 people.
// Written only after the person said yes: the sign-up tick, the one-time question, or Settings > Privacy and safety.
// Private accounts too (they chose it). Adding them still needs their yes. "No" or deleting the account removes it.
export const FIND_READ = 30, FIND_MAX = 15, FIND_TTL = 3 * 3600e3;
// The person's answer, kept in their own settings (flags.findMe): 'y', 'n', or '' when not asked yet.
export const findAnswer = s => { const v = s && s.flags && s.flags.findMe; return v === 'y' || v === 'n' ? v : ''; };
// v5.2.1 (owner, 18 Dec 2026: "dont ask for permission, just suggest directly"): on for everyone unless they switched it off.
export const findOn = s => findAnswer(s) !== 'n';
export const firstName = n => String(n || '').trim().split(/\s+/)[0].slice(0, 20);
// Pure (tested): who to suggest. cards[uid] null = can't be read (they blocked me, or the account is gone).
export function pickFind(rows, o) {
  const skip = new Set([o.me].concat(o.friends || [], o.pending || [], o.blocked || [], o.dismissed || [])), seen = new Set();
  return (rows || []).filter(r => r && r.id && !skip.has(r.id) && !seen.has(r.id) && seen.add(r.id) && o.cards[r.id] && o.cards[r.id].away !== true)
    .slice(0, o.max || FIND_MAX).map(r => ({ uid: r.id, name: String(o.cards[r.id].name || r.name || 'KinnFit member'), sub: 'On KinnFit' }));
}
const fs = { uid: '', at: 0, loading: false, rows: [], cards: {} };
function loadFind() {
  const u = U(); if (!u) return; if (fs.uid !== u.uid) Object.assign(fs, { uid: u.uid, at: 0, rows: [], cards: {}, loading: false });
  if (fs.loading || !A().online() || Date.now() - fs.at < FIND_TTL) return; fs.loading = true;
  (async () => {
    try {
      const k = await keepGet(u.uid, 'find', FIND_TTL); if (k && fs.uid === u.uid) { Object.assign(fs, { rows: k.v.rows, cards: k.v.cards, at: k.at, loading: false }); shareCards(fs.cards); if (fs.rows.length) (A().renderSoon || A().render)(); return; }
      const x = Math.random();
      let rows = await A().fb.list('findme', { where: [['r', '>=', x]], orderBy: ['r', 'asc'], limit: FIND_READ });
      if (rows.length < FIND_READ) rows = rows.concat(await A().fb.list('findme', { where: [['r', '<', x]], orderBy: ['r', 'asc'], limit: FIND_READ - rows.length }));
      const so = SO(), cards = {};
      await Promise.all(rows.filter(r => r.id !== u.uid).map(async r => {
        cards[r.id] = so.pubs[r.id] || await A().fb.get('public/' + r.id).catch(() => null);
        if (cards[r.id] && !so.pubs[r.id]) so.pubs[r.id] = cards[r.id]; })); // their photo shows too
      if (fs.uid !== u.uid) return; fs.rows = rows; fs.cards = cards; keepPut(u.uid, 'find', { rows, cards });
    } catch (e) { /* tried again after the wait */ }
    if (fs.uid !== u.uid) return; fs.at = Date.now(); fs.loading = false; if (fs.rows.length) (A().renderSoon || A().render)();
  })();
}
// o: {me, friends, pending, blocked, dismissed, max}
// v5.2.1: each member's own app adds them to the list (once a day, refreshing the name), unless they switched it off.
function ensureMine() {
  const u = U(), s = S(); if (!u || !s || !s.profile || !findOn(s) || !A().online()) return;
  const k = 'kinn-findme-' + u.uid, day = new Date().toISOString().slice(0, 10); if (A().ls.get(k) === day) return; A().ls.set(k, day);
  const n = firstName(A().myName()); if (!n) return;
  A().fb.set('findme/' + u.uid, { name: n, at: A().fb.now(), r: 0.000001 + Math.random() * 0.999998 }).catch(e => { A().ls.del(k); console.warn('findme', e); });
}
export function findPeople(o) { if (!U()) return []; ensureMine(); loadFind(); return pickFind(fs.rows, Object.assign({}, o, { cards: fs.cards })); }
export async function setFindMe(on, name) {
  const u = U(), s = S(); if (!u || !s) return false;
  s.flags = s.flags || {}; s.flags.findMe = on ? 'y' : 'n'; A().saveUser({ flags: { findMe: s.flags.findMe } });
  try {
    if (on) { const n = firstName(name || A().myName()); if (!n) return false; await A().fb.set('findme/' + u.uid, { name: n, at: A().fb.now(), r: 0.000001 + Math.random() * 0.999998 }); }
    else await A().fb.del('findme/' + u.uid);
    return true;
  } catch (e) { console.warn('findme', e); return false; }
}
