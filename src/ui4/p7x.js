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
  q: {rows: [], at: 0, loading: false, err: '', filter: 'open', search: ''},
  rev: {}, chk: {}, suspChecked: 0, busy: ''
};
export function reset() { Object.assign(rs, {mine: [], mineAt: 0, mineLoading: false, mineErr: '', q: {rows: [], at: 0, loading: false, err: '', filter: 'open', search: ''}, rev: {}, chk: {}, suspChecked: 0, busy: ''}); stopWatch(); }

// ---------------- sending a report ----------------
const sentKey = () => 'kinn-reports-sent-' + me();
export function blockReason(o) { return SF.reportBlock(lsJson(sentKey(), []), SF.reportKey(o), Date.now()); }
export async function sendReport(o) {
  const body = {by: me(), chat: String(o.chat || '').slice(0, 140), msg: String(o.msg || '').slice(0, 200), about: String(o.about || '').slice(0, 128), text: String(o.text || '').slice(0, 1000),
    reason: String(o.reason || '').slice(0, 40), note: String(o.note || '').trim().slice(0, 1000), at: fb().now(), status: 'open'};
  const id = await fb().add('reports', body);
  ls.set(sentKey(), JSON.stringify(SF.noteSentReport(lsJson(sentKey(), []), SF.reportKey(o), Date.now())));
  rs.mineAt = 0; // the list is read again next time
  return id;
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
export async function loadQueue(force) {
  const q = rs.q; if (!U() || !online() || q.loading) return;
  if (!force && q.at && Date.now() - q.at < 30000) return;
  q.loading = true; q.err = ''; redraw();
  try { q.rows = await fb().list('reports', {orderBy: ['at', 'desc'], limit: 100}); q.at = Date.now(); }
  catch (e) { console.warn('queue', e); q.err = 'Couldn’t load the reports (' + ((e && e.code) || 'error') + '). Make sure you published the latest firestore.rules.'; }
  q.loading = false; redraw();
}
export const queueRow = id => rs.q.rows.find(r => r.id === id) || null;
// What is stored now at the reported path (not the reporter's copy). null = the path is gone; {err} = could not read.
export async function checkStored(r) {
  const path = SF.reportPath(r), out = {path, at: Date.now()};
  if (!path) return Object.assign(out, {none: true});
  try { const d = await fb().get(path); out.gone = !d; out.text = d ? storedText(d) : ''; }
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
  const res = SF.resolution(kind, r, Date.now()); if (!res) return false;
  const ops = [{op: 'update', path: 'reports/' + r.id, data: {status: res.status, outcome: res.outcome == null ? fb().delField() : res.outcome, hist: res.hist, upd: fb().now()}}];
  if (res.notice && SF.uidOk(r.by)) ops.push({op: 'set', path: `notifs/${r.by}/items/${SF.noticeId(r.id, kind, me())}`, data: {from: me(), fromName: 'KinnFit', kind: 'report_update', text: res.notice, ref: SF.noticeRef(r.id), at: fb().now()}});
  try {
    await fb().batch(ops);
    Object.assign(r, {status: res.status, hist: res.hist, upd: Date.now()}); if (res.outcome == null) delete r.outcome; else r.outcome = res.outcome;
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
export async function suspendedDoc(uid) { try { return await fb().get('suspended/' + uid); } catch (e) { return undefined; } }
export async function markSuspended(uid, refId) {
  if (!SF.uidOk(uid)) { toast('That is not a user id.'); return false; }
  try { await fb().set('suspended/' + uid, {at: fb().now(), ref: String(refId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)}); await fb().del('public/' + uid).catch(() => {}); return true; }   // review fix: also remove their public card (the rules let the owner delete it)
  catch (e) { toast('Couldn’t mark them (' + ((e && e.code) || 'error') + ').'); return false; }
}
export async function unsuspend(uid) { try { await fb().del('suspended/' + uid); return true; } catch (e) { toast('Couldn’t lift it (' + ((e && e.code) || 'error') + ').'); return false; } }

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
