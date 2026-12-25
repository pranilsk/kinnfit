// KinnFit v6 · nav workstream: the shell's tab behaviour (active tab scrolls to top, each tab keeps its scroll, Club
// remembers its segment), Kin's Crew | Communities switch (CORE-01 / KIN-02, Discover removed from Kin), the solo Kin
// (KIN-03), the Crew page's small pieces (CREW-01 search, rows with Chat / Nudge) and Scan a code (CREW-03).
// Pure HTML helpers take their data as arguments where they can, so tests can call them without the app.
import {X, register} from './core.js';
import {esc} from '../ui4/core/format.js';
import {icon} from '../ui4/icons.js';
import {i3d} from '../ui4/art.js';
import * as KC from '../ui4/kclub.js';
import * as CL from '../ui4/clubs.js';
import * as CV from '../ui4/cover.js';
import {REG, st} from '../ui4/p4x.js';
import {ks, loadMine, loadNear, nearClubs} from '../ui4/p8.js';
import {loadPosts, postHTML, flagged} from '../ui4/p8c.js';
import {hasPodsTab, clubBadgesHTML} from './blr.js';
import * as CH6 from './chal.js'; // v5.1.0: monthly community challenges

const A = () => X.A;
const S = () => A().getS(), U = () => A().getU(), online = () => !!(A() && A().online());
const ms = KC.ms_;
const DAY = 864e5;

// ---------------- tabs: tap the active tab = scroll to top; each tab keeps its own scroll ----------------
// Route (data-tab) → tab id. Inbox and Profile are not tabs.
export const TAB_OF = { home: 'kin', kin: 'kin', people: 'club', friends: 'club', clubs: 'club', pods: 'club', track: 'track', today: 'track', progress: 'track', me: 'me' };
const scrollAt = {};
const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// Returns true when the tap was handled here (the active tab in the tab bar: scroll to top, no redraw).
// Otherwise it remembers where the current tab was scrolled to, and the app switches tabs as before.
export function tabTap(b, view, from, paged) {
  const inBar = !!(b && b.closest && b.closest('#tabs')), to = TAB_OF[b && b.dataset && b.dataset.tab] || '';
  if (inBar && to && to === from && !paged && !(view && view.sheet)) {
    try { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    return true;
  }
  if (from) { try { scrollAt[from] = window.scrollY || 0; } catch (e) { /* no window */ } }
  return false;
}
// After the switch: a new tab opens where you left it; a segment change inside a tab, Inbox and Profile start at the top.
export function restoreScroll(from, to) {
  const y = to && to !== from ? scrollAt[to] || 0 : 0;
  try { window.scrollTo(0, y); } catch (e) { /* no window */ }
}
export const scrollFor = id => scrollAt[id] || 0;
// Club opens on the last segment you used (Communities, Pods or Crew), on this phone.
let lastClub = '';
export function rememberClubSeg(view, ls) {
  if (!view || view.tab !== 'people') return;
  if (!view.clubSeg) { const v = ls.get('kinn-clubseg'); view.clubSeg = ['clubs', 'pods'].includes(v) ? v : 'clubs'; lastClub = view.clubSeg; }
  if (view.clubSeg === 'crew' || (view.clubSeg === 'pods' && !hasPodsTab())) view.clubSeg = 'clubs'; // v5.4: Crew lives in Chats
  if (view.clubSeg !== lastClub) { lastClub = view.clubSeg; ls.set('kinn-clubseg', view.clubSeg); }
}

// ---------------- Kin: Crew | Communities ----------------
export const KIN_SEGS = [['crew', 'Crew'], ['communities', 'Communities']];
export const kinSegOf = v => v === 'communities' ? 'communities' : 'crew';
export function kinSegHTML(cur) {
  const c = kinSegOf(cur);
  return `<div class="k-seg k4-seg kc-kinseg" role="tablist" aria-label="Kin">${KIN_SEGS.map(s => `<button type="button" role="tab" aria-selected="${c === s[0]}" data-act="k2" data-k2="kinseg" data-v="${s[0]}">${s[1]}</button>`).join('')}</div>`;
}
const kinKey = uid => 'kinn-kinseg-' + uid;
export const savedKinSeg = (ls, uid) => kinSegOf(ls.get(kinKey(uid)));
export const saveKinSeg = (ls, uid, v) => ls.set(kinKey(uid), kinSegOf(v));

// ---------------- KIN-02: the Communities feed ----------------
const visible = c => !!c && c.status === 'on' && !(S().blocked || []).includes(c.by);
export function myCommunities() {
  const ids = S().kclubs || [];
  if (ids.some(id => ks.byId[id] === undefined) && online()) loadMine();
  return ids.map(id => ks.byId[id]).filter(visible);
}
const postAt = {};
function ensurePosts(list) {
  if (!online()) return;
  const now = Date.now();
  list.slice(0, 6).forEach(c => {
    const f = ks.posts[c.id]; if (f && (f.loading || now - (postAt[c.id] || 0) < 120000)) return;
    postAt[c.id] = now;
    Promise.resolve(loadPosts(c.id)).then(() => { if (A().view.tab === 'home') A().render(); }).catch(() => {});
  });
}
// Events in your communities in the next 7 days, soonest first, at most 2 (KIN-02 rule).
export function weekEvents(clubs, now) {
  const out = [];
  (clubs || []).forEach(c => KC.upcoming(c, now).forEach(e => { const t = ms(e.when); if (t - now <= 7 * DAY) out.push({ c, e, t }); }));
  return out.sort((a, b) => a.t - b.t).slice(0, 2);
}
// Posts from your communities: blocked people never; newest first, a busy post (claps) floats up by up to half a day.
export function communityPosts(clubs, posts, o) {
  const all = [];
  (clubs || []).forEach(c => { const f = posts[c.id]; if (!f) return; KC.feedOf(f.list, { me: o.me, blocked: o.blocked, flagged: o.flagged, cid: c.id, mod: false }).forEach(p => all.push({ c, p })); });
  const score = x => ms(x.p.at) + Math.min(12, (x.p.up || []).length) * 3600e3;
  return all.sort((a, b) => score(b) - score(a)).slice(0, o.max || 20);
}
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const hhmm = t => { const d = new Date(t); let h = d.getHours(); const m = d.getMinutes(), ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap; };
export function eventCardHTML(x) {
  const d = new Date(x.t);
  const day = DOW[d.getDay()], cap = day[0] + day.slice(1).toLowerCase();
  return `<article class="kx-event"><button type="button" class="kx-event-open kf-press" data-act="kc" data-kc="clopen" data-id="${esc(x.e.id)}"><span class="kx-date" aria-hidden="true"><b>${d.getDate()}</b><small>${cap}</small></span>
    <span class="kx-event-t"><b>${esc(x.e.title)}</b><small><span class="sr">${cap} ${d.getDate()}, </span>${esc(x.c.name)} · ${hhmm(x.t)}</small></span></button>
    <button type="button" class="kx-text is-strong" data-act="kc" data-kc="clopen" data-id="${esc(x.e.id)}" aria-label="Going to ${esc(x.e.title)}?">Going?</button></article>`;
}
// A community post on Kin: the community's name on top (opens the community), then the post as on the community page.
// Claps are routed through v6 so Kin redraws (the community page's own redraw only covers its page).
export function postOnKinHTML(c, p) {
  const body = postHTML(c, p).replace(/data-act="kc" data-kc="kcclap"/g, 'data-act="v6" data-v6="nav:clap"');
  return `<div class="v6-kpost"><button type="button" class="v6-kpost-from kf-press" data-act="kc" data-kc="kcopen" data-id="${esc(c.id)}">${icon('users', 14)}<span>${esc(c.name)}</span></button>${body}</div>`;
}
// A community you could join: picture, name, members, Join (the community's own join sheet) or Open.
export function joinCardHTML(c, o) {
  const k = CL.kindOf(c.kind), art = CL.kindArt(k[0]), isIn = (S().kclubs || []).includes(c.id);
  const pic = CV.isCover(c.cover) ? CV.cardCoverHTML(c.cover, 'v6-jpic') : `<span class="v6-jpic kf-tint--${art[1]}" aria-hidden="true">${i3d(art[0], 32)}</span>`;
  const meta = [k[1], c.km != null ? CL.kmAbout(c.km) : String(c.area || ''), (c.n || 0) + ' ' + (c.n === 1 ? 'member' : 'members')].filter(Boolean).join(' · ');
  const join = isIn ? '' : c.mode === 'invite' ? '' : `<button type="button" class="kf-pill kf-btn--primary kf-press v6-jgo" data-act="kc" data-kc="kcjoin" data-id="${esc(c.id)}"${(o && o.online) === false ? ' disabled' : ''} aria-label="${c.mode === 'ask' ? 'Ask to join' : 'Join'} ${esc(c.name)}">${c.mode === 'ask' ? 'Ask' : 'Join'}</button>`;
  return `<div class="v6-jcard"><button type="button" class="v6-jopen kf-press" data-act="kc" data-kc="kcopen" data-id="${esc(c.id)}">${pic}<span class="v6-jtxt"><b>${esc(c.name)}</b><small>${esc(meta)}</small>${clubBadgesHTML(c)}</span></button>${join}</div>`;
}
const safeNear = () => { try { return nearClubs(); } catch (e) { return []; } };
const head = (t, more) => `<div class="kcr-sechead"><h2>${esc(t)}</h2>${more || ''}</div>`;
const skel = n => Array.from({ length: n }, () => '<div class="k-skel k-skel--block"></div>').join('');
// No communities yet: never empty. Nearby ones to join (the list Club already loads), then a way to find or start one.
export function joinListHTML(o) {
  o = o || {};
  if (online()) loadNear(false);
  const mine = new Set(S().kclubs || []), l = safeNear().filter(c => !mine.has(c.id)).slice(0, o.max || 6);
  const loading = online() && !l.length && (ks.loading || !ks.nearAt);
  const list = l.length ? `<div class="v6-jlist">${l.map(c => joinCardHTML(c, { online: online() })).join('')}</div>` : loading ? skel(2) : `<p class="k-help">${online() ? 'No communities near you yet. Search by name, or start one and your crew will follow.' : 'Needs internet to find communities.'}</p>`;
  return `<section class="kcr-sec v6-join" aria-label="Communities to join">${head(o.title || 'Communities to join', `<button type="button" class="kcr-seeall" data-act="tab" data-tab="clubs">See all</button>`)}${list}
    <div class="v6-pills"><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="tab" data-tab="clubs">${icon('search', 16)}<span>Find communities</span></button><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="kcnew">${icon('plus', 16)}<span>Start one</span></button></div></section>`;
}
// KIN-02. o.compact: the solo Kin's last block (posts only, no events heading).
export function communitiesFeedHTML(o) {
  o = o || {};
  const clubs = myCommunities(), ids = S().kclubs || [];
  if (!ids.length) return joinListHTML();
  if (!clubs.length) return online() ? skel(2) : `<p class="k-help">Needs internet to load your communities.</p>`;
  ensurePosts(clubs);
  const now = Date.now(), evs = o.compact ? [] : weekEvents(clubs, now);
  const posts = communityPosts(clubs, ks.posts, { me: U().uid, blocked: S().blocked || [], flagged: flagged(), max: 20 });
  const waiting = clubs.slice(0, 6).some(c => !ks.posts[c.id] || (!ks.posts[c.id].loaded && ks.posts[c.id].loading));
  const ev = evs.length ? `<section class="kcr-sec" aria-label="This week">${head('This week')}<div class="v6-evlist">${evs.map(eventCardHTML).join('')}</div></section>` : '';
  let body;
  if (posts.length) body = `<div class="k-feed v6-kfeed">${posts.map(x => postOnKinHTML(x.c, x.p)).join('')}</div>`;
  else if (waiting && online()) body = skel(2);
  else if (!online()) body = `<p class="k-help">Needs internet to load your communities’ posts.</p>`;
  else body = `<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('users', 32)}</span><h2>Quiet in your communities</h2><p>Be the first to share a run, a plan or a photo.</p><button type="button" class="kf-pill kf-btn--primary kf-press" data-act="kc" data-kc="kcopen" data-id="${esc(clubs[0].id)}">Open ${esc(clubs[0].name)}</button></section>`;
  const more = o.compact ? '' : `<button type="button" class="kl-seeall v6-findmore" data-act="tab" data-tab="clubs">Find more communities</button>`;
  return (o.compact ? '' : CH6.kinHTML(clubs)) + ev + (o.compact ? `<h2 class="k-group-title v6-fromc">From your communities</h2>` : '') + body + more;
}

// v5.4 (owner, 19 Dec): Kin is one feed. Your communities' challenges and this week's events on top, then their posts
// as {at, html} so Kin can mix them with your friends' posts by time. No communities: nothing (Kin shows friends only).
export function communityMix() {
  const ids = S().kclubs || [];
  if (!ids.length) return { head: '', items: [] };
  const clubs = myCommunities();
  if (!clubs.length) return { head: '', items: [] };
  ensurePosts(clubs);
  const evs = weekEvents(clubs, Date.now()).slice(0, 1), chal = CH6.kinHTML(clubs); // v5.9.0: one thing next. The next event, else the community challenge.
  const ev = evs.length ? `<section class="kx-nextup" aria-label="Next event">${evs.map(eventCardHTML).join('')}</section>` : chal;
  const posts = communityPosts(clubs, ks.posts, { me: U().uid, blocked: S().blocked || [], flagged: flagged(), max: 20 });
  return { head: ev, items: posts.map(x => ({ at: ms(x.p.at), html: postOnKinHTML(x.c, x.p) })) };
}

// ---------------- KIN-03: Kin for someone with no friends yet ----------------
// day = {done, total, items:[{key,label,icon,done,q}]}: personal progress first, then fill your crew, then communities.
export function dayCardHTML(day) {
  const d = day || { done: 0, total: 4, items: [] }, pct = d.total ? d.done / d.total : 0, r = 20, c = 2 * Math.PI * r;
  const ring = `<svg class="v6-dayring" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="4"/><circle cx="24" cy="24" r="${r}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}" transform="rotate(-90 24 24)"/></svg>`;
  const circ = it => `<button type="button" class="kf-ccirc kf-press${it.done ? ' is-done' : ''}" data-act="k3" data-k3="log" data-q="${esc(it.q)}" aria-label="Log ${esc(it.label.toLowerCase())}${it.done ? ', done today' : ''}"><span class="kf-ccirc-i" aria-hidden="true">${icon(it.done ? 'check' : it.icon, 22)}</span><span class="kf-ccirc-l">${esc(it.label)}</span></button>`;
  const line = d.done === 0 ? 'Log one thing to get going.' : d.done >= d.total ? 'All done today. Nice.' : `${d.done} of ${d.total} done today`;
  return `<section class="k-card v6-day" aria-labelledby="v6dayh"><div class="v6-dayhead">${ring}<span class="v6-daytxt"><h2 id="v6dayh">Your day</h2><small>${esc(line)}</small></span><button type="button" class="kcr-seeall" data-act="tab" data-tab="track">Track</button></div>
    <div class="kf-cgrid kf-cgrid--circ v6-dayq" role="group" aria-label="Quick log">${(d.items || []).map(circ).join('')}</div></section>`;
}
export function fillCrewHTML() {
  return `<section class="k-card v6-fill" aria-labelledby="v6fillh"><span class="k-empty-ic" aria-hidden="true">${icon('users', 28)}</span><h2 id="v6fillh">Fill your crew</h2><p>Friends see your wins and cheer you on. Their posts show here.</p>
    <div class="v6-pills"><button type="button" class="kf-pill kf-btn--primary kf-press" data-act="v6" data-v6="nav:findpeople">${icon('search', 16)}<span>Find people</span></button><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="mycode">${icon('qr', 16)}<span>My code</span></button></div></section>`;
}
export function soloKinHTML(o) {
  return dayCardHTML(o.day) + (o.mine || '') + fillCrewHTML() + (o.people || '') + communitiesFeedHTML({ compact: true });
}

// ---------------- CREW-01: the Crew page ----------------
// Search is the first thing: it filters your crew as you type; "Search everyone" looks up an @username (Add friends).
export function crewSearchHTML(q) {
  const v = String(q || '');
  return `<div class="kf-searchfield v6-crewsearch" role="search">${icon('search', 18)}<label class="k-sr" for="kcsearch">Find people</label><input class="k-input" id="kcsearch" type="search" data-kcin="q" value="${esc(v)}" placeholder="Name or @username" autocomplete="off" autocapitalize="off" enterkeyhint="search"></div>`
    + (v.trim().length >= 2 ? `<button type="button" class="kcr-row kf-press v6-findall" data-act="v6" data-v6="nav:findall" data-q="${esc(v.trim())}"><span class="kf-well" aria-hidden="true">${icon('search', 20)}</span><span class="kcr-pt"><b>Search everyone for “${esc(v.trim().replace(/^@/, ''))}”</b><small>Find a friend by @username</small></span></button>` : '');
}
// One crew row: open the profile; a ring when they moved today; Chat when they moved, Nudge (fire) when quiet.
export function crewRowHTML(x, o) {
  const moved = !!o.moved, nudge = !moved && o.canNudge;
  const end = nudge ? `<button type="button" class="kf-iconbtn kf-press v6-rowbtn" data-act="k2" data-k2="nudgeopen" data-uid="${esc(x.id)}" aria-label="Nudge ${esc(o.first)}">${icon('fire', 20)}</button>`
    : `<button type="button" class="kf-iconbtn kf-press v6-rowbtn" data-act="kc" data-kc="dm" data-uid="${esc(x.id)}" aria-label="Message ${esc(o.first)}">${icon('chat', 20)}</button>`;
  return `<div class="kcr-row v6-crow"><button type="button" class="v6-crow-main kf-press" data-act="kc" data-kc="friend" data-uid="${esc(x.id)}"><span class="v6-ring${moved ? ' is-moved' : ''}">${o.face}</span><span class="kcr-pt"><b>${esc(o.name)}</b><small>${esc(o.line)}</small></span></button>${end}</div>`;
}
export function addMoreHTML() {
  return `<div class="v6-pills v6-addmore" role="group" aria-label="Add more"><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="add">${icon('plus', 16)}<span>Add by @username</span></button><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="mycode">${icon('qr', 16)}<span>My code</span></button><button type="button" class="kf-pill kf-pill--soft kf-press" data-act="kc" data-kc="invites">${icon('link', 16)}<span>Invite link</span></button></div>`;
}

// ---------------- CREW-03: scan a code ----------------
// The friend link is <origin><path>?add=CODE. A scanned link from this app opens it (the app shows the person and you
// choose to send a request; links never add anyone on their own). Anything else is ignored.
export function addCodeFrom(text, origin, path) {
  try { const u = new URL(String(text || '')); if (u.origin !== origin || (path && u.pathname !== path)) return ''; const c = u.searchParams.get('add') || ''; return /^[A-Za-z0-9_-]{3,40}$/.test(c) ? c : ''; } catch (e) { return ''; }
}
export const canScan = () => typeof window !== 'undefined' && 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
let scan = null;
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.hidden) stopScan(); });
// v6.1.0 (BUG-060): true when a scanner was open. Also closes when the app goes to the background.
export function stopScan() { if (!scan) return false; try { scan.stream && scan.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* gone */ } cancelAnimationFrame(scan.raf); try { scan.el.remove(); } catch (e) { /* gone */ } scan = null; return true; }
async function startScan() {
  if (!canScan()) { A().toast('Open your phone’s camera and point it at the code. It opens KinnFit.'); return; }
  stopScan();
  const el = document.createElement('div');
  el.className = 'v6-scan'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Scan a code');
  el.innerHTML = `<video playsinline muted aria-hidden="true"></video><div class="v6-scan-frame" aria-hidden="true"></div><p>Point at a friend’s KinnFit code</p><button type="button" class="kf-iconbtn kf-press v6-scan-x" data-act="v6" data-v6="nav:scanx" aria-label="Close">${icon('close', 22)}</button>`;
  document.body.appendChild(el);
  scan = { el, raf: 0, stream: null };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (!scan || scan.el !== el) { stream.getTracks().forEach(t => t.stop()); return; }
    scan.stream = stream; const v = el.querySelector('video'); v.srcObject = stream; await v.play();
    const det = new window.BarcodeDetector({ formats: ['qr_code'] });
    const tick = async () => {
      if (!scan) return;
      try { const r = await det.detect(v); const hit = r.map(x => addCodeFrom(x.rawValue, (window.KNative?window.KNative.origin():location.origin), location.pathname)).find(Boolean); if (hit) { stopScan(); location.href = location.pathname + '?add=' + encodeURIComponent(hit); return; } } catch (e) { /* next frame */ }
      if (scan) scan.raf = requestAnimationFrame(tick);
    };
    tick();
  } catch (e) { stopScan(); A().toast('Couldn’t open the camera. Allow camera access, or use your phone’s camera app.'); }
}
export const scanButtonHTML = () => `<button type="button" class="k-btn k-btn--ghost" data-act="v6" data-v6="nav:scan">${icon('camera', 20)}Scan a code</button>`;

// ---------------- clicks ----------------
register('nav', async (action, b) => {
  if (action === 'clap') { const h = REG.clicks.kcclap; if (!h) return; const p = h(b); A().render(); await p; A().render(); return; }
  if (action === 'findpeople') { A().view.tab = 'friends'; A().render(); try { window.scrollTo(0, 0); } catch (e) { /* */ } setTimeout(() => { const i = document.getElementById('kcsearch'); if (i) i.focus(); }, 60); return; }
  if (action === 'findall') { const q = String(b.dataset.q || '').replace(/^@/, '').toLowerCase(); REG.clicks.add(); st.f.uname = q; if (REG.submits.lookup) await REG.submits.lookup(); return; }
  if (action === 'scan') { startScan(); return; }
  if (action === 'scanx') { stopScan(); return; }
});
