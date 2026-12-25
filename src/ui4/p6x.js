// KinnFit 4.0 P6 core: state and data for Progress, Challenges, Couples and Alerts (F6, F10, F11). Views live in p6.js (progress, challenges),
// p6c.js (couples) and p6a.js (alerts). Pages and sheets use the shared stack in p4x.js (data-act="kc").
// Quota: challenges are read once per screen visit (at most 20 + 10 documents), scores once per challenge page (at most 20, cached 60 s). Own scores are written
// at most every 20 seconds, and only when the total changed.
import {st, REG, U, S, SO, online, ls, lsJson, draw} from './p4x.js';
import {today, addDays} from './core/format.js';
import * as CH from './challenges.js';
import * as AL from './alerts.js';
import * as G from './progress.js';
import * as CO from './couples.js';

export const X6 = {A: null};
export const A = () => X6.A;
const fb = () => A().fb;
export const me = () => U().uid;
export const toast = m => A().toast(m);
export const redraw = () => { try { A().render(); } catch (e) { /* not ready */ } if (st.stack.length) draw(); };
export const first = n => String(n || '').split(' ')[0];

export const ps = {
  range: 30, metric: 'weight', table: false, yearLoading: false, yearDone: false,
  chals: [], inv: [], chalAt: 0, chalLoading: false, chalErr: '', scores: {}, scoreAt: {}, scoreErr: {}, scoreLoading: {}, last: {}, sel: '', busy: '',
  form: {title: '', metric: 'workouts', target: '', days: 7}, formErr: {}, formMsg: '',
  hidden: {}, undo: {}, remId: '', cp: {cats: CO.noCats(), busy: false, msg: ''}
};
export function reset() { Object.assign(ps, {chals: [], inv: [], chalAt: 0, chalLoading: false, chalErr: '', scores: {}, scoreAt: {}, last: {}, sel: '', busy: '', hidden: {}, undo: {}, yearDone: false, remId: ''}); clearTimeout(syncT); clearInterval(remTimer); remTimer = null; }

// ---------------- progress (F6): what the screens read ----------------
export function loggedSet() { const t = today(), s = new Set(); for (let i = 0; i < 730; i++) { const k = addDays(t, -i); if (A().activeOn(k)) s.add(k); } return s; }
export const passInfo = () => G.streakInfo(loggedSet(), today());
export function targetsOrNull() { try { return S().profile ? A().targets() : null; } catch (e) { return null; } }
export function series(metric, n) {
  const t = today(), keys = G.dayKeys(t, n), Sx = S(), totals = A().dayTotals, hasFood = k => (Sx.food[k] || []).length > 0;
  let pts, avg = null;
  if (metric === 'weight') { pts = G.weightSeries(Sx.weights, keys); avg = G.weightAvgSeries(Sx.weights, keys); }
  else if (metric === 'kcal') pts = G.totalsSeries(keys, totals, 'kcal', hasFood);
  else if (metric === 'protein') pts = G.totalsSeries(keys, totals, 'p', hasFood);
  else if (metric === 'workouts') pts = G.workoutSeries(keys, Sx.sessions, Sx.acts);
  else pts = G.runSeries(keys, Sx.acts);
  const mode = G.bucketFor(metric, n);
  if (mode) { pts = G.bucketWeeks(metric === 'weight' ? avg : pts, mode); avg = null; }
  const runs = metric === 'runs' ? Sx.acts.filter(a => keys.includes(a.date) && G.isRun(a)).length : null;
  return {pts, avg, weekly: !!mode, keys, runs};
}
// The one-year range reads 185 older logs once (from this phone's saved copy when it can).
export async function loadYear() {
  if (ps.yearDone || ps.yearLoading || !online()) return; ps.yearLoading = true; redraw();
  try { await A().loadDaysRange(addDays(today(), -365), addDays(today(), -181)); ps.yearDone = true; } catch (e) { toast('Couldn’t load the older logs. Showing what is on this phone.'); }
  ps.yearLoading = false; redraw();
}

// ---------------- alerts preferences (F11) ----------------
export const prefs = () => AL.normPrefs(S().alerts, {remN: S().remN, pushOff: S().pushOff});
export function savePrefs(p) {
  const off = AL.legacyOff(p.off), clean = AL.pruneMutes(p, Date.now()), sig = JSON.stringify(clean);
  S().alerts = clean; S().pushOff = off; S().remN = clean.remN === 1 ? 1 : 2;
  // update() replaces the whole map, so a removed mute really goes away (a merge would keep it).
  fb().update('users/' + me(), {alerts: clean, pushOff: off, remN: S().remN}).catch(() => { fb().set('users/' + me(), {alerts: clean, pushOff: off, remN: S().remN}, true).catch(() => {}); });
  try { A().pushRefresh(); } catch (e) { /* push not on */ }
  return sig;
}
export const pushPayload = () => AL.pushPayload(prefs(), Date.now(), blockedList(), S().chatMute);
export const remLimit = (away) => AL.remLimit(prefs(), away);
export const blockedList = () => S().blocked || [];
export const notifs = () => (SO().notifs || []).filter(n => !ps.hidden[n.id]);
export const alertCount = () => AL.counts(notifs(), {blocked: blockedList(), prefs: prefs(), seenAt: S().notifSeenAt || 0, nowMs: Date.now()}) + CH.invitesFor(ps.inv, me(), Date.now()).length;
export function markRead(n, read) {
  n.rd = read; fb().update(`notifs/${me()}/items/${n.id}`, {rd: read}).catch(() => {});
}
export async function markAllRead() {
  S().notifSeenAt = Date.now(); A().saveUser({notifSeenAt: S().notifSeenAt});
  const flagged = notifs().filter(n => n.rd === false); flagged.forEach(n => { n.rd = true; });
  // SP-F8: says whether it worked (true) or not (false), and a failed save puts the unread marks back.
  if (flagged.length) { try { await fb().batch(flagged.slice(0, 400).map(n => ({op: 'update', path: `notifs/${me()}/items/${n.id}`, data: {rd: true}}))); } catch (e) { flagged.forEach(n => { n.rd = false; }); return false; } }
  return true;
}
// Delete with Undo: the notice is hidden at once and removed after 8 seconds unless undone (the owner can't recreate a notice, so nothing is deleted early).
export function hideWithUndo(n) {
  ps.hidden[n.id] = true; redraw();
  const t = setTimeout(() => { delete ps.undo[n.id]; fb().del(`notifs/${me()}/items/${n.id}`).catch(() => { delete ps.hidden[n.id]; }); }, 8000);
  ps.undo[n.id] = t;
  A().toastAction('Deleted.', 'Undo', () => { clearTimeout(t); delete ps.undo[n.id]; delete ps.hidden[n.id]; redraw(); }, 8000);
}
export function flushDeletes() { Object.keys(ps.undo).forEach(id => { clearTimeout(ps.undo[id]); fb().del(`notifs/${me()}/items/${id}`).catch(() => {}); }); ps.undo = {}; }
export function setGroupOff(id, off) { const p = prefs(), s = new Set(p.off); off ? s.add(id) : s.delete(id); savePrefs(Object.assign(p, {off: [...s]})); }
export function mutePerson(uid, hours) { const p = prefs(); p.mutedP = Object.assign({}, p.mutedP, {[uid]: hours ? Date.now() + hours * 3600e3 : 0}); savePrefs(p); }
export function unmutePerson(uid) { const p = prefs(), m = Object.assign({}, p.mutedP); delete m[uid]; p.mutedP = m; savePrefs(p); }

// ---------------- reminders (local to this device) ----------------
let remTimer = null;
export function dueNow() {
  if (!U() || !S().profile) return null; const t = today();
  return AL.dueReminder({prefs: prefs(), now: new Date(), today: t, day: {food: (S().food[t] || []).length, moved: A().movedOn(t)}, shown: lsJson('kinn-rem-' + me(), [])});
}
export function remShown(id) { const l = lsJson('kinn-rem-' + me(), []).filter(x => String(x).startsWith(today())); l.push(id); ls.set('kinn-rem-' + me(), JSON.stringify(l.slice(-6))); }
export function startReminders() {
  const check = () => { if (document.visibilityState !== 'visible' || !U()) return; const d = dueNow(), id = d ? d.id : ''; if (id !== ps.remId) { ps.remId = id; if (A().view.tab === 'home') A().render(); } };
  if (!remTimer) { remTimer = setInterval(check, 60000); document.addEventListener('visibilitychange', check); }
  setTimeout(check, 4000);
}

// ---------------- challenges (F6) ----------------
const byId = list => { const m = {}; list.forEach(c => { m[c.id] = c; }); return m; };
export const chalById = id => ps.chals.find(c => c.id === id) || ps.inv.find(c => c.id === id) || null;
export const now = () => Date.now();
export async function loadChals(force) {
  if (!U() || !online() || ps.chalLoading) return;
  if (!force && ps.chalAt && Date.now() - ps.chalAt < 60000) return;
  ps.chalLoading = true; ps.chalErr = ''; redraw();
  try {
    const [mine, inv] = await Promise.all([fb().list('challenges', {where: [['members', 'array-contains', me()]], limit: 20}), fb().list('challenges', {where: [['invited', 'array-contains', me()]], limit: 10})]);
    const safeT = c => Object.assign(c, {title: A().maskBad ? A().maskBad(c.title) : c.title}); // v4.0.0-alpha.8: a title from another app version is masked on screen
    mine.forEach(safeT); inv.forEach(safeT);
    ps.chals = mine; ps.inv = inv.filter(c => !(c.members || []).includes(me()) && !blockedList().includes((c.invby || {})[me()] || c.by)); ps.chalAt = Date.now();
    A().ensurePubs([...mine, ...inv].map(c => c.by)).then(redraw).catch(() => {});
  } catch (e) { console.warn('challenges', e); ps.chalErr = 'Couldn’t load challenges. Check your connection and try again.'; }
  ps.chalLoading = false; redraw();
}
export async function loadScores(id, force) {
  if (!online() || ps.scoreLoading[id]) return;
  if (!force && ps.scoreAt[id] && Date.now() - ps.scoreAt[id] < 60000) return;
  ps.scoreLoading[id] = true; ps.scoreErr[id] = ''; redraw();
  try { const rows = await fb().list(`challenges/${id}/scores`, {limit: 30}); ps.scores[id] = rows.map(r => Object.assign(r, {uid: r.id, name: A().maskBad ? A().maskBad(r.name) : r.name})); ps.scoreAt[id] = Date.now(); }
  catch (e) { ps.scoreErr[id] = 'Couldn’t load the leaderboard. Try again.'; }
  ps.scoreLoading[id] = false; redraw();
}
const dayOf = k => { const s = S(), ss = s.sessions.find(x => x.date === k); return {sets: ss ? ss.sets.length : 0, acts: s.acts.filter(a => a.date === k).map(a => ({min: a.min, dist: (a._raw && a._raw.dist) || 0})), logged: A().activeOn(k)}; };
export const myScore = ch => CH.scoreFor(ch, today(), dayOf);
const shortName = () => { const n = first(A().myName()).slice(0, 20); return n && !/kinn|admin|official|support|moderator/i.test(n) ? n : 'Member'; };
let syncT = null;
// D-31: the 20 s wait lives in page memory, so closing KinnFit right after a log lost the score update. A note stays on the
// phone (kinn-chsync-<uid>) from the log until every changed score is saved; the next start (after older days load) replays it.
const chKey = () => 'kinn-chsync-' + me();
const chNote = on => { try { if (on) localStorage.setItem(chKey(), String(Date.now())); else localStorage.removeItem(chKey()); } catch (e) { /* private mode */ } };
export const scoreNote = () => { try { return !!localStorage.getItem(chKey()); } catch (e) { return false; } };
export function onLog() { if (!U()) return; chNote(true); if (!online()) return; clearTimeout(syncT); syncT = setTimeout(() => { syncScores().catch(() => {}); }, 20000); }
export async function syncScores() {
  if (!U() || !online()) return false;
  if (!ps.chalAt) await loadChals(false);
  if (ps.chalErr || !ps.chalAt) return false; // the list could not be read: keep the note
  const t = today(), n = Date.now(); let ok = true;
  for (const ch of CH.active(ps.chals, me(), n)) {
    if (CH.phase(ch, n) !== 'active') continue;
    const s = myScore(ch), prev = ps.last[ch.id]; if (CH.sameScore(prev, s) || (!prev && s.total === 0)) continue;
    try { await fb().set(`challenges/${ch.id}/scores/${me()}`, {total: s.total, d: s.d, name: shortName(), at: fb().now()}); ps.last[ch.id] = s; ps.scoreAt[ch.id] = 0; } catch (e) { ok = false; /* the next log or start tries again */ }
  }
  if (ok) chNote(false);
  return ok;
}
let replayRun = null;
export function replayScores() { if (replayRun || !U() || !online() || !scoreNote()) return replayRun || Promise.resolve(false); replayRun = syncScores().catch(() => false).finally(() => { replayRun = null; }); return replayRun; }
const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function claimKey() {
  const slots = await fb().get('chalslots/' + me()).catch(() => null);
  return CH.slotToClaim(slots, byId(ps.chals), Date.now());
}
export async function createChallenge() {
  const f = ps.form, chk = CH.checkForm(f, A().hasBadWords); ps.formErr = chk.errs; ps.formMsg = '';
  if (!chk.ok) { redraw(); return null; }
  if (!online()) { ps.formMsg = 'Needs internet.'; redraw(); return null; }
  ps.busy = 'create'; redraw();
  try {
    await loadChals(true); const key = await claimKey();
    if (!key) { ps.formMsg = 'You can be in 3 active challenges at most. Leave or finish one first.'; ps.busy = ''; redraw(); return null; }
    const id = newId(), doc = Object.assign(CH.buildChallenge(f, today()), {by: me(), byName: A().myName().slice(0, 40), members: [me()], invited: [], invby: {}, at: fb().now()});
    await fb().batch([{op: 'set', path: 'chalslots/' + me(), data: {[key]: id}, merge: true}, {op: 'set', path: 'challenges/' + id, data: doc}]);
    ps.chals = ps.chals.concat([Object.assign({id}, doc, {at: Date.now()})]); ps.chalAt = Date.now(); ps.busy = ''; ps.form = {title: '', metric: 'workouts', target: '', days: 7}; ps.formErr = {};
    await syncScores().catch(() => {}); return id; // v5.0.5: my score is saved before the leaderboard loads
  } catch (e) { console.warn(e); ps.formMsg = 'Couldn’t create it. Check your connection and try again.'; ps.busy = ''; redraw(); return null; }
}
export async function inviteTo(ch, uid) {
  const why = CH.inviteBlock(ch, Date.now()); if (why) { toast(why); return false; }
  if (!online()) { toast('Needs internet.'); return false; }
  try {
    await fb().update('challenges/' + ch.id, {invited: fb().arrAdd(uid), ['invby.' + uid]: me()});
    ch.invited = (ch.invited || []).concat([uid]); ch.invby = Object.assign({}, ch.invby, {[uid]: me()});
    A().sendNotif(uid, `chal_invite_${ch.id}_${me()}`, {kind: 'chal_invite', text: CH.noticeText('chal_invite', ch), ref: 'chal:' + ch.id}); return true;
  } catch (e) { toast('Couldn’t invite them. They may have blocked you or be at the limit.'); return false; }
}
export async function acceptInvite(ch) {
  if (!online()) { toast('Needs internet.'); return false; }
  ps.busy = 'acc' + ch.id; redraw();
  try {
    await loadChals(true); const key = await claimKey();
    if (!key) { toast('You can be in 3 active challenges at most. Leave or finish one first.'); ps.busy = ''; redraw(); return false; }
    await fb().batch([{op: 'set', path: 'chalslots/' + me(), data: {[key]: ch.id}, merge: true}, {op: 'update', path: 'challenges/' + ch.id, data: {members: fb().arrAdd(me()), invited: fb().arrDel(me()), ['invby.' + me()]: fb().delField()}}]);
    const inviter = (ch.invby || {})[me()]; if (inviter) A().sendNotif(inviter, `chal_accept_${ch.id}_${me()}`, {kind: 'chal_accept', text: CH.noticeText('chal_accept', ch), ref: 'chal:' + ch.id});
    ps.busy = ''; await loadChals(true); syncScores().catch(() => {}); toast('You’re in. Good luck.'); return true;
  } catch (e) { console.warn(e); ps.busy = ''; toast('Couldn’t join. The challenge may have ended or the invite was withdrawn.'); await loadChals(true); return false; }
}
export async function declineInvite(ch) {
  try { await fb().update('challenges/' + ch.id, {invited: fb().arrDel(me()), ['invby.' + me()]: fb().delField()}); ps.inv = ps.inv.filter(c => c.id !== ch.id); redraw(); return true; }
  catch (e) { toast('Couldn’t decline. Try again.'); return false; }
}
export async function leaveChallenge(ch) {
  try {
    await fb().batch([{op: 'update', path: 'challenges/' + ch.id, data: {members: fb().arrDel(me())}}, {op: 'delete', path: `challenges/${ch.id}/scores/${me()}`}]);
    ps.chals = ps.chals.filter(c => c.id !== ch.id); delete ps.last[ch.id]; return true;
  } catch (e) { toast('Couldn’t leave. Try again.'); return false; }
}
// P6-04: the creator removes one member; the rules put them on the challenge's nope list so they cannot be invited or accept again.
export async function removeMember(ch, uid) {
  try {
    await fb().update('challenges/' + ch.id, {members: fb().arrDel(uid), nope: fb().arrAdd(uid)});
    ch.members = (ch.members || []).filter(u => u !== uid); ch.nope = (ch.nope || []).concat([uid]); ps.scoreAt[ch.id] = 0; return true;
  } catch (e) { toast('Couldn’t remove them. Try again.'); return false; }
}
export async function endChallenge(ch) {
  try {
    await fb().update('challenges/' + ch.id, {ended: true, endedAt: fb().now()}); ch.ended = true;
    (ch.members || []).filter(u => u !== me()).forEach(u => A().sendNotif(u, `chal_end_${ch.id}_${me()}`, {kind: 'chal_end', text: CH.noticeText('chal_end', ch), ref: 'chal:' + ch.id}));
    return true;
  } catch (e) { toast('Couldn’t end it. Try again.'); return false; }
}
// Account deletion (F12): leave or end every challenge, remove my own scores and my slots. Creator with others: end it. Creator alone: delete it.
export async function purgeMine() {
  const uid = me();
  try {
    const mine = await fb().list('challenges', {where: [['members', 'array-contains', uid]], limit: 50});
    for (const c of mine) {
      await fb().del(`challenges/${c.id}/scores/${uid}`).catch(() => {});
      if (c.by === uid) { if ((c.members || []).length <= 1) await fb().del('challenges/' + c.id).catch(() => {}); else if (c.ended !== true) await fb().update('challenges/' + c.id, {ended: true, endedAt: fb().now()}).catch(() => {}); }
      else await fb().update('challenges/' + c.id, {members: fb().arrDel(uid)}).catch(() => {});
    }
    const inv = await fb().list('challenges', {where: [['invited', 'array-contains', uid]], limit: 20}).catch(() => []);
    for (const c of inv) await fb().update('challenges/' + c.id, {invited: fb().arrDel(uid), ['invby.' + uid]: fb().delField()}).catch(() => {});
  } catch (e) { /* keep deleting the rest of the account */ }
  await fb().del('chalslots/' + uid).catch(() => {});
}

// ---------------- couples (F10): my choices and the shared view ----------------
export const myCats = () => CO.normCats(S().shareCats || {weight: S().shareWeight === true});
export const paused = () => S().sharePaused === true;
