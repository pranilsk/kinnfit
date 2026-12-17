// KinnFit v5.1.0 · New people: who joined in the last 14 days, so others can add them (docs/adr/0009-new-people-and-pushes.md).
// newcomers/{uid} = {name, at}, written once by the person's own app when they finish their profile with "Tell people I joined" on.
// It holds a first name only. Everyone can be listed, private accounts too: adding them still needs their yes.
// Shown in the Inbox; the push Worker sends one phone notification a day at most.
import {X} from './core.js';
import {esc} from '../ui4/core/format.js';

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

const st = { uid: '', at: 0, loading: false, rows: [], cards: {} };
const seenKey = () => 'kinn-newp-seen-' + U().uid;
export function load() {
  const u = U(); if (!u) return; if (st.uid !== u.uid) Object.assign(st, { uid: u.uid, at: 0, rows: [], cards: {}, loading: false });
  if (st.loading || !A().online() || Date.now() - st.at < TTL) return; st.loading = true;
  (async () => {
    try {
      const rows = await A().fb.list('newcomers', { orderBy: ['at', 'desc'], limit: READ });
      const cards = {}; await Promise.all(rows.filter(r => r.id !== u.uid).map(async r => {
        if (r.at && r.at < Date.now() - (DAYS + 1) * DAY) { A().fb.del('newcomers/' + r.id).catch(() => {}); return; } // past its time: anyone's app clears it
        cards[r.id] = await A().fb.get('public/' + r.id).catch(() => null); if (cards[r.id] && !SO().pubs[r.id]) SO().pubs[r.id] = cards[r.id]; })); // their photo shows too
      if (st.uid !== u.uid) return; st.rows = rows; st.cards = cards;
    } catch (e) { /* tried again after the wait */ }
    if (st.uid !== u.uid) return; st.at = Date.now(); st.loading = false; if (list().length) A().render();
  })();
}
function list() {
  const so = SO(); let dismissed = []; try { dismissed = JSON.parse(A().ls.get('kinn-suggx-' + U().uid)) || []; } catch (e) { /* none */ }
  return pick(st.rows, { me: U().uid, now: Date.now(), cards: st.cards, friends: so.friends, blocked: S().blocked, dismissed, pending: (so.reqOut || []).map(r => r.to).concat((so.reqIn || []).map(r => r.from)) });
}
// The bell counts new people as one item, however many joined.
export function unseen() { if (!U()) return 0; load(); const seen = +(A().ls.get(seenKey()) || 0); return list().some(p => p.at > seen) ? 1 : 0; }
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
