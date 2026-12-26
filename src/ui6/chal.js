// KinnFit v5.1.0 · Community challenges (CLUB-03, docs/adr/0008-community-challenges.md): one shared goal per community per month.
// clubs/{cid}/chal/{YYYY-MM} holds the goal (an owner or admin starts it); .../scores/{uid} holds one total per person who chose to
// join. Joining is what shares your total: nobody who has not tapped Join is on the board. Totals come from your own logs.
// Cost: a community page reads 2 small documents (3 in the first week of a month); the board, at most 50, only when it is opened.
import {REG, S, U, online, act, btn, ghost, small, banner, empty, chip, page, push, pop, popIf, draw, top, face, blocked} from '../ui4/p4x.js';
import {icon} from '../ui4/icons.js';
import {esc, today} from '../ui4/core/format.js';
import {confirmDialog} from '../ui4/core/dialog.js';
import * as CH from '../ui4/challenges.js';
import * as KC from '../ui4/kclub.js';
import {A, me, toast} from '../ui4/p5x.js';
import {myScore} from '../ui4/p6x.js';
import {ks} from '../ui4/p8.js';

const fb = () => A().fb;
const path = (cid, ym) => `clubs/${cid}/chal/${ym}`;
export const FRESH = 600000, BOARD = 50;
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------------- pure (tested) ----------------
export const monthOf = day => String(day).slice(0, 7);
export const monthName = ym => LONG[+ym.slice(5, 7) - 1] || '';
export const lastDay = ym => { const [y, m] = ym.split('-').map(Number); return ym + '-' + String(new Date(y, m, 0).getDate()).padStart(2, '0'); };
export const shiftMonth = (ym, d) => { const [y, m] = ym.split('-').map(Number), t = new Date(y, m - 1 + d, 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
// The stored goal with its dates, in the shape the shared scoring (ui4/challenges.js) reads.
export const full = (ym, d) => Object.assign({}, d, { id: ym, start: ym + '-01', end: lastDay(ym) });
export const PRESETS = { distance: [30, 50, 100], workouts: [8, 12, 20], minutes: [300, 600, 1000], days: [15, 20, 25] };
export const autoTitle = (metric, target, ym) => { const m = CH.METRICS[metric]; return m && +target > 0 ? `${Math.round(+target)} ${+target === 1 ? m.one : metric === 'minutes' ? 'active minutes' : m.unit} in ${monthName(ym)}` : ''; };
export function checkGoal(f, hasBad) {
  const errs = {}, m = CH.METRICS[f.metric], n = Math.round(+f.target), t = String(f.title || '').trim();
  if (!m) errs.target = 'Pick what counts.';
  else { const max = f.metric === 'days' ? +lastDay(f.ym).slice(8) : m.max; if (!(+f.target > 0) || n < m.min || n > max) errs.target = `Enter a number between ${m.min} and ${max}.`; }
  if (t.length > 40) errs.title = 'Keep the name to 40 letters.'; else if (t && (hasBad && hasBad(t) || KC.hasPhone(t) || KC.hasLink(t))) errs.title = 'Please reword the name. No rude words, phone numbers or links.';
  return { ok: !Object.keys(errs).length, errs };
}
// Highest first; people you blocked are left out; the same total shares a place.
export function board(rows, o = {}) {
  const l = (rows || []).filter(x => x && x.id && !(o.blocked || []).includes(x.id)).map(x => ({ uid: x.id, name: String(x.name || 'Member'), total: +x.total || 0 }));
  if (o.me && o.mine != null) { const i = l.findIndex(x => x.uid === o.me); if (i >= 0) l[i].total = o.mine; }
  l.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  let rank = 0, prev = null; l.forEach((x, i) => { if (x.total !== prev) { rank = i + 1; prev = x.total; } x.rank = rank; });
  return l;
}
// v6.3.0 (G7, owner): when you have joined but are not in the top 50 loaded, a "You" row shows your total with the place "50+".
// An exact place would need a count query (not in fb.js) or reading every score; "50+" is honest and costs nothing extra.
export function youRow(rows, o = {}) {
  if (!o.isIn || o.mine == null || !o.full || (rows || []).some(r => r.uid === o.me)) return null;
  return { uid: o.me, name: 'You', total: +o.mine || 0, rank: BOARD + '+' };
}
export const leftText = (c, day) => { if (day < c.start) return 'Starts 1 ' + monthName(c.id); if (day > c.end) return 'Finished'; const n = CH.daysLeft(c, day); return n === 1 ? 'Last day' : n + ' days left'; };

// ---------------- data ----------------
const cs = {}; // community id -> {at, loading, months: {ym: goal or null}, mine: {ym: my saved total or undefined}}
const scores = {}; // 'cid/ym' -> {at, loading, err, list}
let form = null, syncT = null, owner = '';
const box = cid => { if (owner !== me()) { Object.keys(cs).forEach(k => delete cs[k]); Object.keys(scores).forEach(k => delete scores[k]); owner = me(); } return cs[cid] || (cs[cid] = { at: 0, loading: false, months: {}, mine: {} }); };
const redraw = () => { const t = top(); if (t && ['kclub', 'kcchal', 'kcchalnew'].includes(t.p)) draw(); else if (!t && A().view.tab === 'home') A().render(); };
const nowYm = () => monthOf(today());
export const goal = (cid, ym) => { const d = box(cid).months[ym]; return d ? full(ym, Object.assign({}, d, { title: A().maskBad(String(d.title || '')) })) : null; };
export const joined = (cid, ym) => box(cid).mine[ym] !== undefined;
const myTotal = c => myScore(c).total;

export async function load(cid, force) {
  const b = box(cid); if (!U() || !online() || b.loading || (!force && Date.now() - b.at < FRESH)) return;
  b.loading = true;
  const ym = nowYm(), t = top(), inPage = !!(t && t.id === cid), list = [ym]; if (inPage && +today().slice(8) <= 7) list.push(shiftMonth(ym, -1)); if (inPage && +today().slice(8) >= 22) list.push(shiftMonth(ym, 1));
  try {
    for (const m of list) {
      const d = await fb().get(path(cid, m)); b.months[m] = d || null;
      if (d) { const s = await fb().get(`${path(cid, m)}/scores/${me()}`).catch(() => null); if (s) b.mine[m] = +s.total || 0; else delete b.mine[m]; }
    }
    b.at = Date.now();
  } catch (e) { b.at = Date.now() - FRESH + 30000; /* not a member any more, or no connection: try again in 30 seconds */ }
  b.loading = false; redraw(); sync(cid).catch(() => {});
}
// My saved total follows my logs. Written only when it changed, and only for a goal I joined.
async function sync(cid) {
  const b = box(cid), months = [nowYm()]; if (+today().slice(8) <= 2) months.push(shiftMonth(months[0], -1)); // what was logged late on the last day still counts
  for (const ym of months) {
    const c = goal(cid, ym); if (!c || !joined(cid, ym) || !online()) continue;
    const total = myTotal(c); if (total === b.mine[ym]) continue;
    await save(cid, c, total); b.mine[ym] = total;
  }
}
async function save(cid, c, total) {
  const mem = ((ks.my[cid] || {}).mem) || await fb().get(`clubs/${cid}/members/${me()}`); if (!mem) throw new Error('not a member');
  await fb().set(`${path(cid, c.id)}/scores/${me()}`, { name: mem.name, total, at: fb().now() });
}
// After anything is logged: wait for a quiet 20 seconds, then update the goals I joined.
// Like D-31: the 20 s wait is in page memory, so a note (kinn-kcsync-<uid>) stays on the phone until every goal synced, and
// the next start (after older days load) replays it once.
const kcKey = () => 'kinn-kcsync-' + me();
const kcNote = on => { try { if (on) localStorage.setItem(kcKey(), String(Date.now())); else localStorage.removeItem(kcKey()); } catch (e) { /* private mode */ } };
async function syncAll() {
  if (!U() || !online()) return false; let ok = true;
  for (const id of (S().kclubs || []).slice(0, 10)) { try { const b = box(id); if (Date.now() - b.at >= FRESH) await load(id); await sync(id); /* throws when a save fails (load hides its errors) */ } catch (e) { ok = false; /* the next log or start tries again */ } }
  if (ok) kcNote(false);
  redraw(); return ok;
}
export function onLog() {
  if (!U() || !(S().kclubs || []).length) return; kcNote(true); clearTimeout(syncT);
  syncT = setTimeout(() => { syncAll().catch(() => {}); }, 20000);
}
let kcRun = null;
export function replaySync() {
  let on = false; try { on = !!localStorage.getItem(kcKey()); } catch (e) { /* none */ }
  if (kcRun || !on || !U() || !online()) return kcRun || Promise.resolve(false);
  kcRun = syncAll().catch(() => false).finally(() => { kcRun = null; }); return kcRun;
}
async function loadBoard(cid, ym, force) {
  const k = cid + '/' + ym, x = scores[k] || (scores[k] = { at: 0, list: [] }); if (x.loading || !online() || (!force && Date.now() - x.at < 60000)) return;
  x.loading = true; x.err = ''; redraw();
  try { x.list = await fb().list(path(cid, ym) + '/scores', { orderBy: ['total', 'desc'], limit: BOARD }); x.at = Date.now(); } catch (e) { x.err = 'Couldn’t load the leaderboard.'; }
  x.loading = false; redraw();
}
// Take my totals off every goal of a community (leaving it, or deleting the account). Members only can list, so call this before leaving.
export async function dropScores(cid, uid) {
  const l = await fb().list(`clubs/${cid}/chal`, { limit: 36 }).catch(() => []);
  for (const c of l) await fb().del(`${path(cid, c.id)}/scores/${uid}`).catch(() => {});
  if (uid === me()) delete cs[cid];
}
// Everything: the board first, then the goal. Used when a community, or one goal, is deleted.
export async function wipe(cid, ym) {
  const ids = ym ? [ym] : (await fb().list(`clubs/${cid}/chal`, { limit: 36 })).map(c => c.id);
  for (const id of ids) {
    for (let i = 0; i < 20; i++) { const l = await fb().list(path(cid, id) + '/scores', { limit: BOARD }); if (!l.length) break; for (const x of l) await fb().del(`${path(cid, id)}/scores/${x.id}`); }
    await fb().del(path(cid, id));
  }
  delete cs[cid];
}
export async function exportLines(cid) {
  const l = await fb().list(`clubs/${cid}/chal`, { limit: 36 }).catch(() => []), out = [];
  for (const c of l) { const x = await fb().get(`${path(cid, c.id)}/scores/${me()}`).catch(() => null); if (x) out.push(`    Challenge ${c.title}: ${CH.valueText(c.metric, +x.total || 0)}`); }
  return out;
}

// ---------------- the card (community feed, Kin > Communities) ----------------
const bar = (pct, label) => `<div class="k-progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>`;
function cardHTML(cid, c, from) {
  const day = today(), isIn = joined(cid, c.id), total = isIn ? (day > c.end ? box(cid).mine[c.id] : myTotal(c)) : 0, goalN = CH.targetStored(c), pct = Math.min(100, Math.round(total / goalN * 100)), d = { id: cid, ym: c.id };
  const line = isIn ? `${CH.valueText(c.metric, total)} of ${CH.valueText(c.metric, goalN)}${pct >= 100 ? ' · Goal reached' : ''}` : day > c.end ? 'See how everyone did' : day < c.start ? leftText(c, day) : 'Join to count what you log this month';
  return `<section class="v6-chal" aria-label="Challenge: ${esc(c.title)}"><button type="button" class="v6-chal-open kf-press" ${act('kcchalopen', d)}><span class="v6-chal-ic" aria-hidden="true">${icon('trophy', 22)}</span><span class="v6-chal-t"><b>${esc(c.title)}</b><small>${from ? esc(from) + ' · ' : ''}${esc(leftText(c, day))}</small></span><span class="v6-chal-go" aria-hidden="true">${icon('chevron', 20)}</span></button>
    ${isIn ? bar(pct, 'Your progress') : ''}<div class="v6-chal-foot"><span>${esc(line)}</span>${!isIn && day <= c.end && day >= c.start ? `<button type="button" class="kf-pill kf-btn--primary kf-press" ${act('kcchaljoin', d)}${online() ? '' : ' disabled'}>Join</button>` : ''}</div></section>`;
}
export function clubHTML(c, mod) {
  load(c.id); const b = box(c.id), ym = nowYm(), cur = goal(c.id, ym), next = goal(c.id, shiftMonth(ym, 1)), prev = goal(c.id, shiftMonth(ym, -1));
  if (!b.at && !cur) return '';
  const old = prev && +today().slice(8) <= 7 ? cardHTML(c.id, prev) : '';
  const start = m => `<button type="button" class="v6-chal v6-chal--new kf-press" ${act('kcchalnew', { id: c.id, ym: m })}${online() ? '' : ' disabled'}><span class="v6-chal-ic" aria-hidden="true">${icon('trophy', 22)}</span><span class="v6-chal-t"><b>Start a ${monthName(m)} challenge</b><small>One goal everyone works on ${m === ym ? 'this' : 'next'} month</small></span><span class="v6-chal-go" aria-hidden="true">${icon('plus', 20)}</span></button>`;
  const late = +today().slice(8) >= 22;
  return (cur ? cardHTML(c.id, cur) : mod && b.at && !late ? start(ym) : '') + (late && b.at ? (next ? cardHTML(c.id, next) : mod && b.months[shiftMonth(ym, 1)] !== undefined ? start(shiftMonth(ym, 1)) : '') : '') + old;
}
// Kin > Communities shows one: a goal you joined first, else one you could join.
export function kinHTML(clubs) {
  const ym = nowYm(), l = (clubs || []).slice(0, 6); l.forEach(c => { load(c.id); });
  const live = l.filter(c => goal(c.id, ym)), c = live.find(x => joined(x.id, ym)) || live[0];
  return c ? cardHTML(c.id, goal(c.id, ym), c.name) : '';
}

// ---------------- the challenge page ----------------
REG.clicks.kcchalopen = b => { const { id, ym } = b.dataset; push({ p: 'kcchal', id, ym }); loadBoard(id, ym, true); };
REG.clicks.kcchalretry = b => { loadBoard(b.dataset.id, b.dataset.ym, true); };
const roleIn = cid => { const c = ks.byId[cid]; return !c ? '' : c.by === me() ? 'owner' : (((ks.my[cid] || {}).mem) || {}).role || ''; };
REG.views.kcchal = t => {
  const c = goal(t.id, t.ym); if (!c) return page('Challenge', empty('trophy', 'This challenge is gone', 'An admin may have removed it.', `<div class="k4-stack">${ghost('Back', 'back')}</div>`));
  const x = scores[t.id + '/' + t.ym] || { list: [] }, day = today(), live = day >= c.start && day <= c.end, isIn = joined(t.id, t.ym), mine = isIn ? (live ? myTotal(c) : box(t.id).mine[t.ym]) : null, goalN = CH.targetStored(c), d = { id: t.id, ym: t.ym };
  const rows = board(x.list, { blocked: blocked(), me: me(), mine }), you = youRow(rows, { isIn, mine, me: me(), full: (x.list || []).length >= BOARD }), done = rows.filter(r => r.total >= goalN).length, pct = isIn ? Math.min(100, Math.round(mine / goalN * 100)) : 0;
  const list = x.err ? banner('error', 'alert', esc(x.err), small('Try again', 'kcchalretry', { d })) : !x.at && online() ? '<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>' : !x.at ? '<p class="k-help">Needs internet to load the leaderboard.</p>'
    : !rows.length ? `<p class="k-help">${live ? 'Nobody has joined yet. Be the first.' : day < c.start ? 'Nobody has joined yet.' : 'Nobody joined this one.'}</p>`
    : `<ol class="v6-board">${rows.map(r => `<li class="${r.uid === me() ? 'is-me' : ''}"><span class="v6-board-n" aria-label="Place ${r.rank}">${r.rank}</span>${face(r.uid, 36, r.name)}<span class="v6-board-w">${esc(r.uid === me() ? 'You' : r.name)}${r.total >= goalN ? `<span class="v6-board-ok">${icon('check', 14)}<span class="k-sr">reached the goal</span></span>` : ''}</span><b>${esc(CH.valueText(c.metric, r.total))}</b></li>`).join('')}${you ? `<li class="is-me"><span class="v6-board-n" aria-label="Place ${you.rank}">${you.rank}</span>${face(you.uid, 36, 'You')}<span class="v6-board-w">You</span><b>${esc(CH.valueText(c.metric, you.total))}</b></li>` : ''}</ol>`;
  return page('Challenge', `<section class="v6-chalhero"><span class="v6-chal-ic" aria-hidden="true">${icon('trophy', 26)}</span><h2>${esc(c.title)}</h2><p>${esc((ks.byId[t.id] || {}).name || '')} · ${esc(leftText(c, day))}</p>
      ${isIn ? `<div class="v6-chal-me"><b>${esc(CH.valueText(c.metric, mine))}</b><span>of ${esc(CH.valueText(c.metric, goalN))}</span></div>${bar(pct, 'Your progress')}` : ''}</section>
    ${!isIn && live ? btn('Join the challenge', 'kcchaljoin', { d, dis: !online() }) + '<p class="k-help">If you join, members see your first name and this one total. Nothing else from your logs is shown. You can leave any time.</p>' : ''}
    <section aria-labelledby="kcchl"><h3 class="k-group-title" id="kcchl">Leaderboard${done ? ` · ${done} reached the goal` : ''}</h3>${list}</section>
    <p class="k-help">${esc(CH.metricOf(c).help)} Counts from 1 ${monthName(c.id)}. Totals come from what each person logs.</p>
    ${isIn ? ghost('Leave the challenge', 'kcchalleave', { d, dis: !online() }) : ''}${KC.isMod(roleIn(t.id)) ? ghost('Delete this challenge', 'kcchaldel', { d, dis: !online() }) : ''}`, { cls: 'k5-page' });
};
REG.clicks.kcchaljoin = async b => {
  const { id, ym } = b.dataset, c = goal(id, ym), x = box(id); if (!c || x.busy || joined(id, ym)) return; x.busy = true;
  const total = myTotal(c);
  try { await save(id, c, total); x.mine[ym] = total; toast('You’re in. What you log this month counts.'); A().announce('You joined the challenge.'); await loadBoard(id, ym, true); }
  catch (e) { console.warn('join challenge', e); toast('Couldn’t join. Check your connection and try again.'); }
  x.busy = false; redraw();
};
// SP-G5: a second tap while Leave or Delete is on its way does nothing; Delete closes only this challenge's page; a failed
// delete reloads, so you see what is really left.
const going = new Set();
REG.clicks.kcchalleave = async b => {
  const { id, ym } = b.dataset, k = 'leave' + id + ym; if (going.has(k)) return; going.add(k);
  try {
    if (!(await confirmDialog({ title: 'Leave this challenge?', body: 'Your total comes off the leaderboard. Your logs stay. You can join again this month.', confirmLabel: 'Leave', cancelLabel: 'Stay', danger: true }))) return;
    try { await fb().del(`${path(id, ym)}/scores/${me()}`); delete box(id).mine[ym]; await loadBoard(id, ym, true); toast('You left the challenge.'); } catch (e) { toast('Couldn’t leave. Try again.'); } redraw();
  } finally { going.delete(k); }
};
REG.clicks.kcchaldel = async b => {
  const { id, ym } = b.dataset, k = 'del' + id + ym; if (going.has(k)) return; going.add(k);
  try {
    if (!(await confirmDialog({ title: 'Delete this challenge?', body: 'The goal and the leaderboard go for everyone. This can’t be undone.', confirmLabel: 'Delete', cancelLabel: 'Keep', danger: true }))) return;
    try { await wipe(id, ym); delete scores[id + '/' + ym]; const t = top(); if (t && t.p === 'kcchal' && t.id === id) pop(); toast('Challenge deleted.'); load(id, true); }
    catch (e) { toast('Couldn’t delete it. Try again.'); delete scores[id + '/' + ym]; loadBoard(id, ym, true).catch(() => {}).then(() => redraw()); }
  } finally { going.delete(k); }
};

// ---------------- start one (owner and admins) ----------------
REG.clicks.kcchalnew = b => { form = { id: b.dataset.id, ym: b.dataset.ym, metric: 'distance', target: '50', title: '', errs: {}, msg: '', busy: false }; push({ p: 'kcchalnew', id: form.id }); };
REG.clicks.kcchalm = b => { if (form) { form.metric = b.dataset.v; form.target = String(PRESETS[form.metric][1]); form.errs = {}; draw(); } };
REG.clicks.kcchalt = b => { if (form) { form.target = b.dataset.v; form.errs = {}; draw(); } };
REG.inputs.kch_target = v => { if (form) form.target = v; };
REG.inputs.kch_title = v => { if (form) form.title = v; };
REG.views.kcchalnew = () => {
  const f = form; if (!f) return page('New challenge', ''); const m = CH.METRICS[f.metric], er = k => f.errs[k] ? `<span class="k-error" id="kch_${k}-e" role="alert">${icon('alert', 16)}<span>${esc(f.errs[k])}</span></span>` : '', ar = k => f.errs[k] ? ` aria-invalid="true" aria-describedby="kch_${k}-e"` : '';
  return page(monthName(f.ym) + ' challenge', `<h3 class="k-group-title" id="kchm">What counts</h3><div class="kc-chips" role="group" aria-labelledby="kchm">${['distance', 'workouts', 'minutes', 'days'].map(k => chip(CH.METRICS[k].label, 'kcchalm', f.metric === k, { v: k })).join('')}</div><p class="k-help">${esc(m.help)}</p>
    <h3 class="k-group-title" id="kcht">Goal for each person</h3><div class="kc-chips" role="group" aria-labelledby="kcht">${PRESETS[f.metric].map(n => chip(n + ' ' + m.unit, 'kcchalt', +f.target === n, { v: n })).join('')}</div>
    <div class="k-field"><label class="k-label" for="kch_target">Or type a number (${esc(m.unit)})</label><input class="k-input" id="kch_target" inputmode="numeric" maxlength="5" value="${esc(f.target)}" data-kcin="kch_target" autocomplete="off"${ar('target')}>${er('target')}</div>
    <div class="k-field"><label class="k-label" for="kch_title">Name (optional)</label><input class="k-input" id="kch_title" maxlength="40" value="${esc(f.title)}" data-kcin="kch_title" placeholder="${esc(autoTitle(f.metric, f.target, f.ym))}" autocomplete="off"${ar('title')}>${er('title')}</div>
    ${f.msg ? banner('error', 'alert', esc(f.msg)) : ''}<div class="k4-stack">${btn(f.busy ? 'Starting…' : 'Start the challenge', 'kcchalgo', { dis: f.busy || !online() })}</div>
    <p class="k-help">One challenge a month. It runs from 1 to ${+lastDay(f.ym).slice(8)} ${monthName(f.ym)}, and members choose whether to join. Please don’t offer money or prizes.</p>`, { cls: 'k5-page' });
};
REG.clicks.kcchalgo = async () => {
  const f = form; if (!f || f.busy) return; ['target', 'title'].forEach(k => { const el = document.getElementById('kch_' + k); if (el) f[k] = el.value; });
  const ck = checkGoal(f, A().hasBadWords); f.errs = ck.errs; f.msg = ''; if (!ck.ok) { draw(); return; }
  f.busy = true; draw();
  const d = { title: String(f.title || '').trim() || autoTitle(f.metric, f.target, f.ym), metric: f.metric, target: Math.round(+f.target), by: me(), at: fb().now() };
  try {
    await fb().set(path(f.id, f.ym), d); box(f.id).months[f.ym] = Object.assign({}, d, { at: Date.now() }); const ym = f.ym, id = f.id; form = null; popIf('kcchalnew', id); toast('Challenge started. Members see it on the community page.'); A().pushSend({ t: 'cchal', c: id, ym }); A().announce('Challenge started.');
    if (ym === nowYm()) load(id, true);
  } catch (e) { console.warn('start challenge', e); f.busy = false; f.msg = e && e.code === 'permission-denied' ? 'Couldn’t start it. Another admin may have already started one this month. Open the community again.' : 'Couldn’t start it. Check your connection and try again.'; draw(); }
};
export const PAGES = ['kcchal', 'kcchalnew'];
