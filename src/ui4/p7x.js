// KinnFit 4.0 P7 core: state and data for safety, reports, the owner queue and suspension (F13, F14). Views are in p7.js (people) and p7o.js (owner).
// Quota: my reports are read once per visit (at most 30), the owner queue at most 100 on open (refresh by hand), the suspended document once per app open and
// again at most every 20 minutes while the app is in front. Nothing here listens live.
import {st, REG, U, S, SO, online, ls, lsJson, draw} from './p4x.js';
import {icon} from './icons.js';
import {esc} from './core/format.js';
import * as SF from './safety.js';
import * as CO from './couples.js';
import * as X6 from './p6x.js';

export const X7 = {A: null};
export const A = () => X7.A;
const fb = () => A().fb;
export const me = () => U().uid;
export const toast = m => A().toast(m);
export const redraw = () => { try { A().render(); } catch (e) { /* not ready */ } if (st.stack.length) draw(); };
export const first = n => String(n || '').split(' ')[0];

export const rs = {
  mine: [], mineAt: 0, mineLoading: false, mineErr: '',
  q: {rows: [], at: 0, loading: false, err: '', filter: 'open', search: '', more: 100},
  rev: {}, chk: {}, suspChecked: 0, busy: ''
};
export function reset() { Object.assign(rs, {mine: [], mineAt: 0, mineLoading: false, mineErr: '', q: {rows: [], at: 0, loading: false, err: '', filter: 'open', search: '', more: 100}, rev: {}, chk: {}, suspChecked: 0, busy: ''}); stopWatch(); }

// ---------------- sending a report ----------------
const sentKey = () => 'kinn-reports-sent-' + me();
export function blockReason(o) { return SF.reportBlock(lsJson(sentKey(), []), SF.reportKey(o), Date.now()); }
export async function sendReport(o) {
  const body = {by: me(), chat: String(o.chat || '').slice(0, 140), msg: String(o.msg || '').slice(0, 200), about: String(o.about || '').slice(0, 128), text: String(o.text || '').slice(0, 1000),
    reason: String(o.reason || '').slice(0, 40), note: String(o.note || '').trim().slice(0, 1000), at: fb().now(), status: 'open'};
  const id = await fb().add('reports', body);
  if (SF.flaggable(body.chat, body.msg)) { await flagReported(body.msg); const tw = twinOf(body.msg); if (tw) await flagReported(tw); } // v4.5.0: the 3rd report hides the post and its other copy
  ls.set(sentKey(), JSON.stringify(SF.noteSentReport(lsJson(sentKey(), []), SF.reportKey(o), Date.now())));
  rs.mineAt = 0; // the list is read again next time
  return id;
}

// v4.5.0: count my report on the post: my private flag document and the count, in one write. If someone else's report
// landed first, read again and retry (up to 3 tries). The post goes on my phone's "reported by me" list either way.
const flaggedKey = () => 'kinn-flagged-' + me();
export const flaggedSet = () => new Set(lsJson(flaggedKey(), []));
export async function flagReported(path) {
  if (!path) return;
  try { ls.set(flaggedKey(), JSON.stringify(lsJson(flaggedKey(), []).filter(p => p !== path).concat([path]).slice(-300))); } catch (e) { /* full */ }
  const flag = path + '/flags/' + me();
  for (let i = 0; i < 3; i++) {
    try {
      if (await fb().get(flag).catch(() => null)) return; // I reported it before
      const d = await fb().get(path); const data = SF.flagUpdate(d, /^discover\//.test(path), fb().delField()); if (!data) return;
      await fb().batch([{op: 'set', path: flag, data: {at: fb().now()}}, {op: 'update', path, data}]); return;
    } catch (e) { await new Promise(r => setTimeout(r, 300 * (i + 1))); }
  }
}
// ---------------- my reports (reporter) ----------------
export const byTime = (a, b) => (+b.at || 0) - (+a.at || 0);
export async function loadMine(force) {
  if (!U() || !online() || rs.mineLoading) return;
  if (!force && rs.mineAt && Date.now() - rs.mineAt < 60000) return;
  rs.mineLoading = true; rs.mineErr = ''; redraw();
  try { rs.mine = (await fb().list('reports', {where: [['by', '==', me()]], limit: 30})).sort(byTime); rs.mineAt = Date.now(); }
  catch (e) { console.warn('my reports', e); rs.mineErr = 'Couldn’t load your reports. Check your connection and try again.'; }
  rs.mineLoading = false; redraw();
}
export const mineById = id => rs.mine.find(r => r.id === id) || null;
export async function withdraw(r) {
  try { await fb().del('reports/' + r.id); rs.mine = rs.mine.filter(x => x.id !== r.id); return true; } catch (e) { toast('Couldn’t withdraw it. Try again.'); return false; }
}

// ---------------- the owner queue ----------------
// D-06: every open or reviewing report (by status, up to 300, so an old open one is never pushed out by newer closed ones; no
// orderBy, so no composite index), plus the newest `more` reports by time (those from old app versions carry no status).
// Merged by id, newest first. The dashboard counts read the same way (readQueue).
const tms = r => (r && r.at && (typeof r.at.toMillis === 'function' ? r.at.toMillis() : +r.at)) || 0;
export async function readQueue(more = 100) {
  const [live, recent] = await Promise.all([fb().list('reports', {where: [['status', 'in', ['open', 'reviewing']]], limit: 300}), fb().list('reports', {orderBy: ['at', 'desc'], limit: more})]);
  const by = {}; recent.concat(live).forEach(r => { by[r.id] = r; });
  return Object.values(by).sort((a, b) => tms(b) - tms(a));
}
export async function loadQueue(force) {
  const q = rs.q; if (!U() || !online() || q.loading) return;
  if (!force && q.at && Date.now() - q.at < 30000) return;
  q.loading = true; q.err = ''; redraw();
  try { q.rows = await readQueue(q.more || 100); q.at = Date.now(); }
  catch (e) { console.warn('queue', e); q.err = (e && e.code) === 'permission-denied' ? 'The server refused to show the reports. Check that you are signed in as the owner and the latest firestore.rules are published.' : 'Couldn’t load the reports. Check your connection and try again.'; }
  q.loading = false; redraw();
}
export function queueOlder() { rs.q.more = Math.min(500, (rs.q.more || 100) + 100); return loadQueue(true); }
export const queueRow = id => rs.q.rows.find(r => r.id === id) || null;
// What is stored now at the reported path (not the reporter's copy). null = the path is gone; {err} = could not read.
export async function checkStored(r) {
  const path = SF.reportPath(r), out = {path, at: Date.now()};
  if (!path) return Object.assign(out, {none: true});
  try { const d = await fb().get(path); out.gone = !d; out.text = d ? storedText(d) : ''; if (d) { out.hidden = d.hide === true; out.flags = Number.isInteger(d.nf) ? d.nf : 0; out.ok = d.ok === true; out.photo = d.photo || null; } }
  catch (e) { out.err = (e && e.code) || 'error'; }
  return out;
}
function storedText(d) {
  const t = d.text || d.title || d.name || '';
  return String(t || (d.photo ? '(photo)' : '(no text)')).slice(0, 600);
}
export async function removeStored(path) {
  if (!SF.removable(path)) return false;
  try { await fb().del(path); return true; } catch (e) { toast('Couldn’t remove it (' + ((e && e.code) || 'error') + ').'); return false; }
}
// Set a status or outcome, and tell the reporter when it is an outcome. One batch: the report and the notice together.
export async function resolve(r, kind) {
  const now = Date.now(), res = SF.resolution(kind, r, now); if (!res) return false;
  const opsFor = (x, rx) => {
    const o = [{op: 'update', path: 'reports/' + x.id, data: {status: rx.status, outcome: rx.outcome == null ? fb().delField() : rx.outcome, hist: rx.hist, upd: fb().now()}}];
    if (rx.notice && SF.uidOk(x.by)) o.push({op: 'set', path: `notifs/${x.by}/items/${SF.noticeId(x.id, kind, me())}`, data: {from: me(), fromName: 'KinnFit', kind: 'report_update', text: rx.notice, ref: SF.noticeRef(x.id), at: fb().now()}});
    return o;
  };
  const ops = opsFor(r, res), done = [[r, res]];
  // QA swarm D-47 (ADM-7): closing a report closes the other still-open reports about the same item too (same chat and msg),
  // in the same save, and each reporter is told. At most 100 at a time (a batch holds 500 writes).
  const closed = st => st === 'actioned' || st === 'dismissed';
  if (closed(res.status) && r.msg) {
    for (const x of ((rs.q && rs.q.rows) || []).filter(x => x && x.id !== r.id && x.chat === r.chat && x.msg === r.msg && !closed(x.status)).slice(0, 100)) {
      const rx = SF.resolution(kind, x, now); if (rx) { ops.push(...opsFor(x, rx)); done.push([x, rx]); }
    }
  }
  try {
    await fb().batch(ops);
    for (const [x, rx] of done) { Object.assign(x, {status: rx.status, hist: rx.hist, upd: Date.now()}); if (rx.outcome == null) delete x.outcome; else x.outcome = rx.outcome; }
    return true;
  } catch (e) { console.warn('resolve', e); toast('Couldn’t save that (' + ((e && e.code) || 'error') + ').'); return false; }
}
// ---------------- suspension ----------------
// v4.4.0 (audit security 4): who wrote the reported item, read from the item itself, never from the reporter's form.
// '' = can't tell, and the moderation screen then shows the account the reporter named as an unchecked claim. That covers:
// the item is gone; a report on a person (profile, nearby), where the reporter picks the person; and groups and challenges,
// whose creator is not necessarily who renamed or filled them.
export async function reportedAuthor(r, get) {
  get = get || (p => fb().get(p));
  const path = SF.reportPath(r);
  if (!path || /^(chats|challenges)\/[A-Za-z0-9_-]+$/.test(path) || /^public\/[A-Za-z0-9_-]+$/.test(path)) return '';
  try {
    const d = await get(path); if (!d) return '';
    const m = /^public\/([A-Za-z0-9_-]+)\/events\/[A-Za-z0-9_-]+$/.exec(path); if (m) return m[1]; // a post lives on its author's card
    const w = d.from || d.by || ''; return SF.uidOk(w) ? w : '';
  } catch (e) { return ''; }
}
// v4.5.0 (owner): review a hidden post. Keep: shown again for good (no more hiding), a Discover copy gets its photo back.
export async function keepStored(path) {
  try {
    const ev = (p) => fb().get(p).catch(() => null);
    const fix = async (p) => { // a Discover copy gets its words and photo back from the original post
      const data = {hide: false, ok: true};
      if (/^discover\//.test(p)) { const o = await ev(twinOf(p)); if (o && (o.aud || 'crew') === 'crew') { data.text = String(o.text || '').slice(0, 120); if (o.photo && !/^discover\/[A-Za-z0-9]+_run-/.test(p)) data.photo = o.photo; } }
      return data;
    };
    await fb().update(path, await fix(path));
    // A Discover report also clears the original post's hidden mark, and the reverse.
    const twin = twinOf(path); if (twin && await ev(twin)) await fb().update(twin, await fix(twin)).catch(() => {});
    return true;
  } catch (e) { toast('Couldn’t keep it (' + ((e && e.code) || 'error') + ').'); return false; }
}
// The other copy of a post: the Discover copy of a feed post, or the feed post of a Discover copy.
export function twinOf(path) {
  let m = /^public\/([A-Za-z0-9]+)\/events\/([A-Za-z0-9_-]+)$/.exec(path || ''); if (m) return 'discover/' + m[1] + '_' + m[2];
  m = /^discover\/([A-Za-z0-9]+)_([A-Za-z0-9_-]+)$/.exec(path || ''); if (m) return 'public/' + m[1] + '/events/' + m[2];
  return null;
}
// Remove: the post and its other copy go; the author gets a strike; the 2nd strike bans them. Returns {ok, n, ban}.
export async function removeWithStrike(path, author, refId) {
  if (!SF.removable(path)) return {ok: false};
  // Read it fresh first: a second report about something already removed must not count as a new strike.
  let cur0 = null; try { cur0 = await fb().get(path); } catch (e) { toast('Couldn’t check it (' + ((e && e.code) || 'error') + ').'); return {ok: false}; }
  if (!cur0) { toast('It was already removed.'); return {ok: false, gone: true}; }
  const del = {op: 'delete', path};
  if (!SF.uidOk(author) || author === me()) {
    try { await fb().del(path); } catch (e) { toast('Couldn’t remove it (' + ((e && e.code) || 'error') + ').'); return {ok: false}; }
    const twin = twinOf(path); if (twin) await fb().del(twin).catch(() => {});
    return {ok: true, n: 0, ban: false};
  }
  // QA swarm D-47 (ADM-4): the strike (and the ban) and the removal are one save: either all happen or nothing does, so a
  // removed item always has its strike and a failed save can simply be tried again.
  let s;
  try {
    const cur = await fb().get('strikes/' + author).catch(() => null); s = SF.nextStrikes(cur, SF.strikeRef(path));
    const ops = [{op: 'set', path: 'strikes/' + author, data: {n: s.n, refs: s.refs, at: fb().now()}}];
    if (s.ban) ops.push({op: 'set', path: 'suspended/' + author, data: {at: fb().now(), ref: String(refId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), ban: true}});
    ops.push(del);
    await fb().batch(ops);
  } catch (e) { toast('Couldn’t remove it or record the strike (' + ((e && e.code) || 'error') + '). Nothing changed; try again.'); return {ok: false}; }
  const twin = twinOf(path); if (twin) await fb().del(twin).catch(() => {});
  if (s.ban) { await fb().del('public/' + author).catch(() => {}); await dropDiscover(author); await closeTheirs(author, false); }
  return {ok: true, n: s.n, ban: s.ban};
}
export async function suspendedDoc(uid) { try { return await fb().get('suspended/' + uid); } catch (e) { return undefined; } }
export async function markSuspended(uid, refId, ban) {
  if (!SF.uidOk(uid)) { toast('That is not a user id.'); return false; }
  try { await fb().set('suspended/' + uid, Object.assign({at: fb().now(), ref: String(refId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)}, ban ? {ban: true} : {})); await fb().del('public/' + uid).catch(() => {}); await dropDiscover(uid); await closeTheirs(uid, false); return true; }   // review fix: also remove their public card (the rules let the owner delete it)
  catch (e) { toast('Couldn’t mark them (' + ((e && e.code) || 'error') + ').'); return false; }
}
// v6.3.0 (TS3, owner): suspending someone closes their upcoming events (cancelled, cause "other") and their communities
// (status off: no new members). Lifting it opens the communities again; a cancelled event stays cancelled. Returns how many changed.
export async function closeTheirs(uid, open) {
  let n = 0; const now = Date.now(), ms = v => (v && v.toMillis) ? v.toMillis() : +v || 0;
  if (!open) {
    try { for (const h of await fb().list('huddles', {where: [['by', '==', uid]], limit: 20})) if (h.v === 2 && h.status === 'on' && ms(h.when) > now) { try { await fb().update('huddles/' + h.id, {status: 'off', cx: 'other', cxat: fb().now()}); n++; } catch (e) { /* next */ } } } catch (e) { /* none listed */ }
  }
  try { for (const c of await fb().list('clubs', {where: [['by', '==', uid]], limit: 30})) if (c.status === (open ? 'off' : 'on')) { try { await fb().update('clubs/' + c.id, {status: open ? 'on' : 'off'}); n++; } catch (e) { /* next */ } } } catch (e) { /* none listed */ }
  return n;
}
// v4.5.0: their Discover posts go too (the owner may delete them).
async function dropDiscover(uid) {
  try { for (let i = 0; i < 25; i++) { const rows = await fb().list('discover', {where: [['by', '==', uid]], limit: 40}); if (!rows.length) break; for (const r of rows) await fb().del('discover/' + r.id); } } catch (e) { /* the copies expire in 30 days */ }
}
// Lifting a ban also clears the strikes, so the account starts again from 0.
export async function unsuspend(uid) { try { await fb().del('suspended/' + uid); await fb().del('strikes/' + uid).catch(() => {}); await closeTheirs(uid, true); return true; } catch (e) { toast('Couldn’t lift it (' + ((e && e.code) || 'error') + ').'); return false; } }

// Is this signed-in person suspended? Called by app.js at sign-in (it passes the document it already read) and, while the app is open, at most every 20 minutes.
let watchT = null, onVis = null;
export function startWatch(onSuspended) {
  stopWatch();
  onVis = async () => {
    if (document.visibilityState !== 'visible' || !U() || !online() || Date.now() - rs.suspChecked < 20 * 60000) return;
    rs.suspChecked = Date.now(); const d = await suspendedDoc(me()); if (d) onSuspended(d);
  };
  document.addEventListener('visibilitychange', onVis); watchT = setTimeout(onVis, 5 * 60000); rs.suspChecked = Date.now();
}
export function stopWatch() { if (onVis) document.removeEventListener('visibilitychange', onVis); onVis = null; clearTimeout(watchT); watchT = null; }

// ---------------- helpers the views share ----------------
const STATUS_IC = {open: 'clock', reviewing: 'eye', actioned: 'check', dismissed: 'shield'};
export const statusChip = s => { const k = SF.statusOf({status: s}); return `<span class="k7-status k7-status--${k}">${icon(STATUS_IC[k], 14)}${esc(SF.statusLabel(k))}</span>`; };
export const dt = t => { const n = typeof t === 'number' ? t : t && t.toMillis ? t.toMillis() : 0; return n ? new Date(n).toLocaleDateString('en-IN', {day: 'numeric', month: 'short'}) + ', ' + new Date(n).toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit'}) : ''; };
export const checkupAt = () => +ls.get(SF.checkupKey(me())) || 0;
export const ctxChk = () => {
  const s = S(), a = A(), so = SO();
  return {private: s.private !== false, bday: s.shareBday === true, away: s.away === true, noNudge: s.noNudge === true, blocked: (s.blocked || []).length, routeM: s.routePriv || 300, area: s.homeArea || '',
    linked: !!so.partner, paused: s.sharePaused === true, shares: CO.onKeys(X6.myCats()).map(CO.catLabel).join(', '), pushOn: !!a.pushOn(), quiet: X6.prefs().quiet.on === true};
};
export {st, REG, SO, S, U, online, ls};
