// KinnFit 4.0 P6 controller, part 1: Progress (F6-02, F6-03) and group Challenges (F6-07). app.js calls init(api) once and draws progressHTML() inside You > Progress.
// Couples are in p6c.js, Alerts in p6a.js, data and rules mirrors in p6x.js. Existing data only: nothing new is stored for progress or the streak.
import {icon} from './icons.js';
import {esc, today, addDays, short, fmt, r1} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import * as G from './progress.js';
import * as K2 from './kf.js';
import {subTabsHTML} from './shell.js';
import * as LAP from '../ui6/lap.js';
import * as RP from './report.js';
import * as CH from './challenges.js';
import * as AL from './alerts.js';
import * as CO from './couples.js';
import {REG, st, U, S, SO, online, ls, act, btn, ghost, small, ibtn, chip, banner, empty, field, page, sheet, face, nm, push, pop, replace, draw, openSheet, closeSheet, closeAll, offlineNote, isFriend, openReport, download} from './p4x.js';
import * as X from './p6x.js';
import {A, ps, me, toast, redraw} from './p6x.js';
import * as PC from './p6c.js';
import * as PA from './p6a.js';

export function init(api) { X.X6.A = api; }
export {PC, PA};
export function start() {
  try { X.loadChals(false); PA.startAlerts(); X.startReminders(); retryPurge(); } catch (e) { /* signed out */ }
  return () => {};
}
export function stop() { PA.stopAlerts && PA.stopAlerts(); }
export function reset() { X.reset(); }
export const isOpen = () => st.stack.some(t => ['chlist', 'chnew', 'chdet', 'cpask', 'cppick', 'cpin', 'cpset', 'alset', 'almore'].includes(t.p));
export const alertCount = X.alertCount, onLog = X.onLog, replayScores = X.replayScores, purgeMine = X.purgeMine, pushPayload = X.pushPayload, flushDeletes = X.flushDeletes, remLimit = X.remLimit;
export const coupleCard = PC.coupleCard, couplePage = PC.couplePage, openRequest = PC.openRequest, partnerExtras = PC.partnerExtras;
export const alertsPage = PA.alertsPage, openNotice = PA.openNotice, openAlertSettings = PA.openSettings;
export const passInfo = X.passInfo;
export const myCats = X.myCats;
export const shareDayDoc = src => CO.shareDayDoc(src, X.myCats(), X.paused());
function retryPurge() { /* the couples purge flag is retried by app.js shareApply on the next link sync */ }

// ---------------- Home banners: the last day that keeps the streak (v6.4.0), and a reminder that skips when you have logged ----------------
export function banners() {
  let out = '';
  try {
    if (S().olderDone) {
      const n = G.lastChanceNotice(X.passInfo(), today(), ls.get('kinn-risk-seen-' + me()) || '');
      if (n) out += `<div class="k-banner" role="status">${icon('fire', 20)}<span class="k-banner-main"><span>${esc(n.text)}</span><span class="k-banner-actions">${small('Got it', 'riskok', {d: {day: n.day}})}</span></span></div>`;
    }
    const d = X.dueNow();
    if (d) out += `<div class="k-banner" role="status">${icon('bell', 20)}<span class="k-banner-main"><span>${esc(d.text)}</span><span class="k-banner-actions">${btn(d.need === 'food' ? 'Log food' : 'Log activity', 'remgo', {cls: 'k-btn--primary k-btn--small', auto: true, d: {id: d.id, go: d.action}})}${small('Not now', 'remskip', {d: {id: d.id}})}</span></span></div>`;
  } catch (e) { /* never block Home */ }
  return out;
}
// Phase D4 (spec 50): streak milestone card on Track · Today. Shown once per milestone (kinn-streak-seen-{uid}).
const WDN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export function streakMilestoneCard() {
  try {
    if (!S().olderDone) return '';
    const info = X.passInfo(), m = G.streakMilestone(info, A().activeOn(today()), ls.get('kinn-streak-seen-' + me()));
    if (!m || ls.get('kinn-streak-big-' + me()) === today()) return ''; // the full-screen celebration already played today
    let days = '', on = 0; for (let i = 6; i >= 0; i--) { const k = addDays(today(), -i), d = new Date(k + 'T12:00:00'), a = A().activeOn(k); on += a ? 1 : 0; days += K2.kfStreakDay({ day: WDN[d.getDay()], label: short(k), active: a }); }
    return `<section class="kf-card kf-tint--peach kf-streakcard" aria-labelledby="k6stk">${K2.kfKinni({ pose: 'celebrate', size: 96, alt: '' })}<p class="kf-card-eyebrow">LOGGING STREAK</p><h2 class="t-title2" id="k6stk">${esc(G.activeDays(m.n))}!</h2><p class="t-callout">${m.isBest ? 'That’s your best streak yet.' : 'Your best is ' + m.best + ' days.'} ${esc(G.STREAK_HELP)}</p><div class="kf-streakc" aria-label="Last 7 days, ${on} active">${days}</div><div class="kf-btnrow"><button type="button" class="kf-btn kf-btn--primary kf-btn--medium kf-press" data-act="k3" data-k3="log" data-q="win">Share with my crew</button><button type="button" class="kf-btn kf-btn--gray kf-btn--medium kf-press" ${act('streakok', { n: m.n })}>Keep going</button></div></section>`;
  } catch (e) { return ''; }
}
// The Lap: on day 7, 30, 100 and 365 the streak fills the screen, once that day. Share opens the same "share a win" form as before.
export function checkBigDay() {
  try {
    if (!S().olderDone || st.sheet || st.stack.length || document.querySelector('#layer>*,#k3layer>*,#chatlayer>*,#storylayer>*,#runlayer>*')) return;
    const key = 'kinn-streak-big-' + me(), n = LAP.bigDay(X.passInfo().streak, A().activeOn(today()), ls.get(key), today());
    if (n && LAP.party(n, shareWin)) { ls.set(key, today()); A().announce(G.activeDays(n) + '.'); }
  } catch (e) { /* never block a screen */ }
}
function shareWin() { const b = document.createElement('button'); b.hidden = true; Object.assign(b.dataset, { act: 'k3', k3: 'log', q: 'win' }); document.body.appendChild(b); b.click(); b.remove(); }
// ---------------- levels and XP (v2 E4, spec 51) ----------------
// XP is worked out from the logs on this phone; the best total is kept on your own profile so levels never go down.
function myXp() {
  const Sx = S(), keys = G.dayKeys(today(), 180), w = G.workoutSeries(keys, Sx.sessions || [], Sx.acts || []), wOn = {};
  w.forEach(p => { wOn[p.k] = p.v; });
  const now = G.xpFrom({ keys, logged: k => A().activeOn(k), workoutsOn: k => wOn[k] || 0 }), st0 = Sx.xp || { best: 0, seen: 0 };
  return G.bestXp(st0.best, now);
}
// Speed 2.2: drawing never saves. After a redraw the app calls this once; a new best XP is kept and saved then.
export function syncXp() {
  const Sx = S(); if (!Sx.olderDone) return;
  const st0 = Sx.xp || (Sx.xp = { best: 0, seen: 0 }), best = myXp();
  if (best > st0.best) { st0.best = best; A().saveUser({ xp: { best, seen: st0.seen } }); }
}
export function levelUpCard() {
  try {
    if (!S().olderDone) return '';
    const xp = myXp(), n = G.levelUpTo(xp, (S().xp || {}).seen); if (!n) return '';
    const L = G.levelOf(xp);
    return `<section class="kf-card kf-tint--mint kf-streakcard kf-levelcard" aria-labelledby="k6lvl">${K2.kfKinni({ pose: 'celebrate', size: 96, alt: '' })}<p class="kf-card-eyebrow">LEVEL UP</p><h2 class="t-title2" id="k6lvl">Level ${L.n} · ${esc(L.name)}</h2><p class="t-callout">You’ve earned ${fmt(L.xp)} XP by logging and moving. Next: Level ${L.n + 1} · ${esc(L.nextName)}.</p>${xpBar(L)}<div class="kf-btnrow"><button type="button" class="kf-btn kf-btn--primary kf-btn--medium kf-press" ${act('lvlok', { n })}>Keep going</button></div></section>`;
  } catch (e) { return ''; }
}
const xpBar = L => `<div class="kf-xp"><div class="kf-bar" role="progressbar" aria-label="XP to the next level" aria-valuemin="${L.at}" aria-valuemax="${L.nextAt}" aria-valuenow="${L.xp}"><span style="width:${Math.round(L.pct * 100)}%"></span></div><p class="t-footnote kf-muted">${fmt(L.xp)} XP · Level ${L.n + 1} at ${fmt(L.nextAt)} XP</p></div>`;
// v5.0: the level number shows on Profile (Figma 10.1).
export function myLevel() { try { return G.levelOf(myXp()).n; } catch (e) { return 0; } }
function levelCard() {
  if (!S().olderDone) return '';
  const L = G.levelOf(myXp());
  return `<section class="kf-card kf-levelrow" aria-labelledby="k6lv"><p class="kf-card-eyebrow">YOUR LEVEL</p><h2 class="t-title3" id="k6lv">Level ${L.n} · ${esc(L.name)}</h2>${xpBar(L)}<p class="t-footnote kf-muted">You earn ${G.XP_DAY} XP for each day you log, ${G.XP_WORKOUT} for each workout or activity and ${G.XP_WEEK} for every 7 days in a row. Only you see your level.</p></section>`;
}
REG.clicks.lvlok = b => { const x = S().xp || (S().xp = { best: 0, seen: 0 }); x.seen = +b.dataset.n; A().saveUser({ xp: { best: x.best, seen: x.seen } }); A().render(); };
REG.clicks.streakok = b => { ls.set('kinn-streak-seen-' + me(), String(b.dataset.n)); A().render(); };
REG.clicks.riskok = b => { ls.set('kinn-risk-seen-' + me(), b.dataset.day); A().render(); };
REG.clicks.remskip = b => { X.remShown(b.dataset.id); X.ps.remId = ''; A().render(); };
REG.clicks.remgo = b => { X.remShown(b.dataset.id); X.ps.remId = ''; A().openQuick(b.dataset.go); };

// ---------------- Progress (F6-02) ----------------
const chartIcon = {weight: 'scale', kcal: 'food', protein: 'food', workouts: 'dumbbell', runs: 'run'};
// v5.9.0: one line from edge to edge in sage, ending in an open ring; workouts and runs are bars. The labels are text, not drawn.
function smooth(pts) { let d = 'M' + pts[0].map(n => n.toFixed(1)).join(' '); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = ((a[0] + b[0]) / 2).toFixed(1); d += `C${m} ${a[1].toFixed(1)} ${m} ${b[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; } return d; }
function chartSVG(metric, s) {
  const pts = s.pts, real = G.real(pts); if (!real.length) return '';
  const W = 390, H = 180, T = 24, B = 24, bars = metric === 'workouts' || metric === 'runs', L = bars ? 20 : 0, R = 20;
  const vals = real.map(p => p.v).concat(s.avg ? G.real(s.avg).map(p => p.v) : []);
  let lo = bars ? 0 : Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) hi = lo + 1;
  if (metric === 'weight' && hi - lo < 2) { const m = (hi + lo) / 2; lo = m - 1; hi = m + 1; } // a quiet month should look quiet
  const x = i => bars ? L + (i + 0.5) * (W - L - R) / pts.length : pts.length === 1 ? W / 2 : i * (W - R) / (pts.length - 1), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const unit = { weight: ' kg', protein: ' g', kcal: ' kcal', runs: ' km' }[metric] || '', fmtY = v => (metric === 'kcal' || metric === 'protein' ? fmt(v) : String(Math.round(v * 10) / 10)) + unit;
  let inner = '';
  if (bars) { const bw = Math.max(2, Math.min(14, (W - L - R) / pts.length * 0.56)); inner = `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" class="kx-base"/>` + pts.map((p, i) => p.v ? `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${y(p.v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(lo) - y(p.v)).toFixed(1)}" rx="${Math.min(3, bw / 2).toFixed(1)}" class="kx-bar"/>` : '').join(''); }
  else {
    const line = s.avg || pts, seg = []; let cur = []; line.forEach((p, i) => { if (p.v == null) { if (cur.length) seg.push(cur); cur = []; } else cur.push([x(i), y(p.v)]); }); if (cur.length) seg.push(cur);
    const last = seg.length ? seg[seg.length - 1][seg[seg.length - 1].length - 1] : null, long = seg.filter(g => g.length > 1);
    inner = '<defs><linearGradient id="kxfill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8FBF9F" stop-opacity=".2"/><stop offset="1" stop-color="#8FBF9F" stop-opacity="0"/></linearGradient></defs>'
      + long.map(g => `<path d="${smooth(g)}L${g[g.length - 1][0].toFixed(1)} ${H}L${g[0][0].toFixed(1)} ${H}Z" fill="url(#kxfill)"/>`).join('')
      + (real.length <= 40 ? pts.map((p, i) => p.v != null ? `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2" class="kx-dot"/>` : '').join('') : '')
      + long.map(g => `<path d="${smooth(g)}" class="kx-line"/>`).join('')
      + (last ? `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="6" class="kx-end"/>` : '');
  }
  return `<div class="kx-trend"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.label)}" focusable="false">${inner}</svg><span class="kx-ax is-top" aria-hidden="true">${fmtY(hi)}</span>${bars ? '' : `<span class="kx-ax is-low" aria-hidden="true">${fmtY(lo)}</span>`}</div><div class="kx-dates" aria-hidden="true"><span>${esc(short(pts[0].k))}</span><span>Today</span></div>`;
}
function progressChart() {
  const metric = ps.metric, n = ps.range, T = X.targetsOrNull();
  if (n === 365 && !ps.yearDone && !ps.yearLoading && online()) setTimeout(() => X.loadYear(), 0);
  const s = X.series(metric, n), inRange = G.inRangeDays(s.pts, T), ex = {T, inRange, runs: s.runs, weekly: s.weekly};
  s.label = G.summarize(metric, s.pts, n, ex);
  const few = G.fewPoints(s.pts), cards = G.statCards(metric, s.pts, ex);
  const nums = `<div class="kx-nums kx-nums--chart">${cards.map(c => `<div><b>${esc(c[0])}</b><span>${esc(c[1])}</span></div>`).join('')}</div>`;
  let body;
  if (n === 365 && ps.yearLoading) body = '<div class="k-skel k-skel--block" aria-label="Loading older logs"></div>';
  else if (!G.real(s.pts).length) body = empty(chartIcon[metric], 'Nothing to show yet', {weight: 'Log your weight on a few days to see a trend.', kcal: 'Log your meals to see calories against your range.', protein: 'Log your meals to see your protein.', workouts: 'Log a workout or an activity to start this chart.', runs: 'Track or log a run to see it here.'}[metric]);
  else body = few ? nums : chartSVG(metric, s);
  const rows = G.tableRows(metric, s.pts, s.weekly), canTable = rows.length && !few;
  const table = ps.table && canTable ? `${nums}<table class="k6-table kx-table"><caption class="sr">${esc({weight: 'Weight', kcal: 'Calories', protein: 'Protein', workouts: 'Workouts', runs: 'Distance'}[metric])}${s.weekly ? ' by week' : ' by day'}</caption><thead><tr><th scope="col">${s.weekly ? 'Week' : 'Day'}</th><th scope="col">Value</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>` : '';
  const ranges = `<div class="kx-range">${subTabsHTML({ options: G.RANGES, selected: ps.range, label: 'Range', act: v => act('pgrange', { v }) })}${canTable ? `<button type="button" class="kx-text" ${act('pgtable')} aria-expanded="${ps.table}">${ps.table ? 'Hide table' : 'Table'}</button>` : ''}</div>`;
  return `<p class="kx-say" role="status">${esc(s.label)}</p>${n === 365 && !online() && !ps.yearDone ? banner('warn', 'wifi-off', 'Needs internet for the older logs. This shows what is saved on this phone.') : ''}${body}${ranges}${table}`;
}
// v6.4.0: two plain numbers (streak and best) and one line on how it keeps going. No passes any more: missing 1 or 2 days never breaks it.
const FLAME = '<svg viewBox="5 5 14 16.5" width="13" height="15" aria-hidden="true"><path d="M12 21C8.1 21 5.5 18.4 5.5 14.8C5.5 11.2 8.5 9.2 9.5 5.5C12.2 7.1 12.9 9.8 12.5 11.5C13.5 11.1 14.3 10 14.5 8.7C16.2 10.3 18.5 12.3 18.5 14.8C18.5 18.4 15.9 21 12 21Z"/></svg>';
function streakCard() {
  const info = X.passInfo();
  const num = (v, l, ic) => `<div><b>${ic || ''}${v}</b><span>${l}</span></div>`;
  const by = info.streak && !info.atRisk && info.gap ? ` Log by ${esc(short(info.keepBy))} to keep it.` : '';
  return `<section class="kx-streak" aria-label="Streak"><div class="kx-nums">${num(info.streak, info.streak === 1 ? 'active day' : 'active days', info.streak ? FLAME : '')}${num(Math.max(info.best || 0, info.streak), 'best')}</div>
    <p class="k-help">${esc(G.STREAK_HELP)}${by}</p>
    ${info.atRisk && info.streak ? banner('warn', 'alert', 'Today is the last day to keep your streak. Log a meal, your weight or a short walk.') : ''}
    <details class="kx-how"><summary>How streaks work</summary><p class="k-help">A day counts when you log food, weight, a workout or an activity. Your streak is the number of days you were active, so 3 days this week and 3 next week make 6. Missing a day or two is fine; it ends only after 3 days in a row with nothing logged.</p></details></section>`;
}
// ---------------- monthly report (v2 E3, spec 67): a PDF made on this phone ----------------
function reportSummary(ym) {
  const Sx = S();
  return RP.monthSummary({ keys: RP.monthKeys(ym), weights: Sx.weights || {}, hasFood: k => ((Sx.food || {})[k] || []).length > 0, totalsOf: k => A().dayTotals(k),
    T: X.targetsOrNull(), sessions: Sx.sessions || [], acts: Sx.acts || [], logged: k => A().activeOn(k) });
}
function reportCard() {
  const t = today(), ym = ps.repMonth || RP.prevMonth(t), s = reportSummary(ym), keys = RP.monthKeys(ym);
  const cur = ym === RP.thisMonth(t), range = `1–${cur ? +t.slice(8) : keys.length} ${RP.monthTitle(ym).slice(0, 3)}`;
  const lines = [`Logged on ${s.logged} of ${cur ? 'the days so far' : s.days + ' days'}`, s.wChange != null ? `Weight ${s.wChange > 0 ? '+' : ''}${s.wChange} kg` : s.wStart != null ? `One weigh-in: ${s.wStart} kg` : 'No weight logged', `${s.workouts} ${s.workouts === 1 ? 'workout or activity' : 'workouts and activities'}${s.runs ? ' · ' + s.runKm + ' km run' : ''}`];
  const seg = subTabsHTML({ options: [['p', RP.monthTitle(RP.prevMonth(t))], ['c', 'This month so far']], selected: cur ? 'c' : 'p', label: 'Report month', act: v => act('repmonth', { v: v === 'c' ? RP.thisMonth(t) : RP.prevMonth(t) }) });
  return `<div class="k4-body kx-report">${seg}<h2 class="kx-say">${esc(RP.monthTitle(ym))}</h2><p class="kx-note">${esc(range)} · weight, calories, protein, workouts, runs</p><ul class="kx-replines">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>${btn('Download PDF', 'repdl', { icon: 'download', d: { v: ym }, dis: !S().olderDone })}<p class="kf-lockline">${icon('lock', 16)}<span>Only you can see this. Your crew never sees weight or food.</span></p></div>`;
}
REG.views.monthrep = () => page('Monthly report', reportCard());
REG.clicks.repopen = () => push({ p: 'monthrep' });
REG.clicks.repmonth = b => { ps.repMonth = b.dataset.v; redraw(); };
REG.clicks.repdl = b => {
  if (!S().olderDone) return; // D-30: not from part of the data
  const ym = b.dataset.v, s = reportSummary(ym), T = X.targetsOrNull();
  const doc = RP.pdf(RP.reportLines(ym, s, { T: T ? { kLo: Math.round(T.kLo), kHi: Math.round(T.kHi) } : null, made: short(today()) }));
  toast(download(RP.fileName(ym), doc, 'application/pdf') ? 'Report saved. Find it in your downloads.' : 'Couldn’t save the report.');
};
export function prCard() {
  const gym = G.gymPRs(S().sessions, id => { const e = A().exOf(id); return e ? e.name : ''; }), runs = G.runPRs(S().acts);
  const head = '<div class="kx-sechead"><h2>Personal records</h2><button type="button" class="kx-text" data-act="k3" data-k3="log" data-q="gym">Add<span class="sr"> a workout</span></button></div>';
  if (!gym.length && !runs.longest) return `<section class="kx-sec" aria-label="Personal records">${head}<p class="kx-note">Your best lifts and runs show up here once you log them.</p></section>`;
  const row = (t, v, when) => `<div class="kx-row"><span class="kx-row-t"><b>${esc(t)}</b><small>${esc(when)}</small></span><b class="kx-row-v">${esc(v)}</b></div>`;
  return `<section class="kx-sec" aria-label="Personal records">${head}
    ${gym.map(p => row(p.name, p.bw ? p.r + ' reps' : r1(p.w) + ' kg × ' + p.r, short(p.date))).join('')}
    ${runs.longest ? row('Longest run', r1(runs.longest.m / 1000) + ' km', short(runs.longest.date)) : ''}
    ${runs.fastest ? row('Fastest pace', G.paceText(runs.fastest.pace), short(runs.fastest.date)) : ''}</section>`;
}
// v5.9.0: rows at the end of Progress. more: [[title, right text, act attributes]]
export function progressRowsHTML(more) {
  const now = Date.now(), on = CH.active(ps.chals, me(), now).length, inv = CH.invitesFor(ps.inv, me(), now).length;
  const row = ([t, r, a, isNew]) => `<button type="button" class="kx-row kx-link kf-press" ${a}><b>${esc(t)}</b><small${isNew ? ' class="is-new"' : ''}>${esc(r)}</small><span class="kx-chev" aria-hidden="true">${icon('chevron', 18)}</span></button>`;
  return `<section class="kx-sec kx-links" aria-label="More">${[['Challenges', inv ? inv + (inv === 1 ? ' invite' : ' invites') : on ? on + ' active' : 'None active', act('chlist'), !!inv],
    ['Monthly report', RP.monthTitle(RP.prevMonth(today())).split(' ')[0] + ' is ready', act('repopen')], ...(more || [])].map(row).join('')}</section>`;
}
export function progressTopHTML() {
  const order = ['workouts', 'runs', 'weight', 'protein', 'kcal'].map(k => G.METRICS.find(m => m[0] === k)).filter(Boolean);
  return `${streakCard()}<section class="kx-trends" aria-label="Trends">${subTabsHTML({ options: order, selected: ps.metric, label: 'What to chart', cls: 'is-bleed', act: v => act('pgmetric', { v }) })}${progressChart()}</section>`;
}
REG.clicks.pgrange = b => { ps.range = +b.dataset.v; ps.table = false; if (ps.range === 365) X.loadYear(); redraw(); A().announce(b.textContent + ' range'); };
REG.clicks.pgmetric = b => { ps.metric = b.dataset.v; ps.table = false; redraw(); };
REG.clicks.pgtable = () => { ps.table = !ps.table; redraw(); };

// ---------------- Challenges (F6-07): list ----------------
const first = n => String(n || '').split(' ')[0];
const phaseTag = (c, nowMs) => { const p = CH.phase(c, nowMs); return p === 'ended' ? '<span class="k-tag">Ended</span>' : p === 'upcoming' ? '<span class="k-tag k-tag--sky">Starts soon</span>' : `<span class="k-tag k-tag--volt">${CH.daysLeft(c, today())} ${CH.daysLeft(c, today()) === 1 ? 'day' : 'days'} left</span>`; };
function chalRow(c, nowMs) {
  const m = CH.metricOf(c), mine = c.members.includes(me()), sc = (ps.last[c.id]) || (mine ? X.myScore(c) : null), pct = sc ? Math.min(100, Math.round(sc.total / Math.max(1, CH.targetStored(c)) * 100)) : 0;
  return `<button type="button" class="k-row is-link k6-chrow" ${act('chopen', {id: c.id})}><span class="k4-gtile" style="background:var(--k-volt)" aria-hidden="true">${icon('trophy', 22)}</span>
    <span class="k-row-main">${esc(c.title)}<small>${esc(c.target + ' ' + m.unit)} · ${esc(m.label)} · ${c.members.length} ${c.members.length === 1 ? 'person' : 'people'}</small>${mine && sc ? `<span class="k-progress k6-prog" role="progressbar" aria-label="Your progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></span>` : ''}</span>${phaseTag(c, nowMs)}</button>`;
}
// v5.0 Monochrome (Figma 8.4): Active / Past switch, a card per challenge with a bar and faces, and Ideas you can start in one tap.
function chalCard(c, nowMs) {
  const m = CH.metricOf(c), mine = c.members.includes(me()), sc = (ps.last[c.id]) || (mine ? X.myScore(c) : null), tgt = Math.max(1, CH.targetStored(c)), pct = sc ? Math.min(100, Math.round(sc.total / tgt * 100)) : 0;
  const done = sc ? Math.round(sc.total / (m.scale || 1) * 10) / 10 : 0, p = CH.phase(c, nowMs), left = p === 'ended' ? 'Ended' : p === 'upcoming' ? 'Starts soon' : CH.daysLeft(c, today()) + (CH.daysLeft(c, today()) === 1 ? ' day left' : ' days left');
  return `<button type="button" class="kf-chcard kf-press" ${act('chopen', {id: c.id})}><b class="kf-chcard-t">${esc(c.title)}</b><small>${mine && sc ? esc(done + ' / ' + c.target + ' ' + m.unit) : esc(c.target + ' ' + m.unit + ' · ' + m.label)} · ${esc(left)}</small>${mine ? `<span class="k-progress kf-chbar" role="progressbar" aria-label="Your progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></span>` : ''}<span class="kf-chfaces" aria-label="${c.members.length} ${c.members.length === 1 ? 'person' : 'people'}">${c.members.slice(0, 4).map(u => face(u, 24, nm(u))).join('')}</span></button>`;
}
export const CH_IDEAS = [{icon: 'fire', title: '7 workouts in 7 days', metric: 'workouts', target: 7, days: 7}, {icon: 'calendar', title: 'Log every day for 2 weeks', metric: 'days', target: 14, days: 14}, {icon: 'run', title: '50 km in 30 days', metric: 'distance', target: 50, days: 30}];
REG.clicks.chidea = b => { const i = CH_IDEAS[+b.dataset.i]; if (!i) return; REG.clicks.chnew(); Object.assign(ps.form, {title: i.title, metric: i.metric, target: String(i.target), days: i.days}); draw(); };
REG.clicks.chseg = b => { ps.chseg = b.dataset.v; draw(); };
export function openChallenges() { X.loadChals(true); push({p: 'chlist'}); }
REG.clicks.chlist = () => openChallenges();
REG.views.chlist = () => {
  const now = Date.now(), act_ = CH.active(ps.chals, me(), now), past = ps.chals.filter(c => !CH.isLive(c, now)).sort((a, b) => b.endAt - a.endAt), inv = CH.invitesFor(ps.inv, me(), now), free = CH.hasFreeSlot(ps.chals, me(), now);
  let body = offlineNote();
  if (ps.chalLoading && !ps.chals.length && !ps.inv.length) body += '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  else if (ps.chalErr && !ps.chals.length) body += empty('alert', 'Couldn’t load challenges', ps.chalErr, `<div class="k4-stack">${btn('Try again', 'chretry', {icon: 'refresh'})}</div>`);
  else {
    if (inv.length) body += `<h3 class="k-group-title">Invites</h3><div class="k-list">${inv.map(c => `<div class="k-row k-row--static k4-inv"><span class="k-row-main">${esc(c.title)}<small>${esc(first(nm(c.invby && c.invby[me()] || c.by)))} invited you · ${esc(CH.metricOf(c).label)}, ${c.target} ${esc(CH.metricOf(c).unit)}</small></span><span class="k4-reqbtns">${btn('Accept', 'chaccept', {cls: 'k-btn--primary k-btn--small', auto: true, d: {id: c.id}, dis: ps.busy === 'acc' + c.id})}${small('Decline', 'chdecline', {d: {id: c.id}})}</span></div>`).join('')}</div>`;
    if (!free) body += banner('', 'info', 'You are in 3 active challenges, the most you can join. Leave or finish one to start or join another.');
    const seg = ps.chseg === 'past' ? 'past' : 'active', shown = seg === 'past' ? past : act_;
    body += `<div class="k-seg" role="tablist" aria-label="Challenges">${[['active', 'Active'], ['past', 'Past']].map(x => `<button type="button" role="tab" aria-selected="${seg === x[0]}" ${act('chseg', {v: x[0]})}>${x[1]}</button>`).join('')}</div>`;
    body += shown.length ? `<div class="kf-chcards">${shown.map(c => chalCard(c, now)).join('')}</div>` : `<p class="k-help kf-chnone">${seg === 'past' ? 'Finished challenges show here.' : 'No active challenges. Start one below or tap +.'}</p>`;
    if (seg === 'active' && free) body += `<section class="kf-wsec"><div class="kcr-sechead"><h2>Ideas</h2></div><div class="kcr-list">${CH_IDEAS.map((x, i) => `<div class="kcr-row kf-wtpl"><span class="kf-well" aria-hidden="true">${icon(x.icon, 20)}</span><span class="kcr-pt"><b>${esc(x.title)}</b></span><button type="button" class="kf-pill kf-pill--soft kf-press" ${act('chidea', {i})} aria-label="Start ${esc(x.title)}"${online() ? '' : ' disabled'}>Start</button></div>`).join('')}</div></section>`;
  }
  return page('Challenges', `<div class="k4-body">${body}</div>`, {right: free ? ibtn('plus', 'Start a challenge', 'chnew') : ''});
};
REG.clicks.chretry = () => X.loadChals(true);
REG.clicks.chaccept = async b => { const c = ps.inv.find(x => x.id === b.dataset.id); if (c && await X.acceptInvite(c)) { redraw(); } };
REG.clicks.chdecline = async b => { const c = ps.inv.find(x => x.id === b.dataset.id); if (c) await X.declineInvite(c); };

// ---------------- Challenges: new (a form with a field label, hint and error each) ----------------
REG.clicks.chnew = () => {
  if (!online()) { toast('Needs internet.'); return; }
  if (!CH.hasFreeSlot(ps.chals, me(), Date.now())) { toast('You are in 3 active challenges, the most you can join.'); return; }
  ps.formErr = {}; ps.formMsg = ''; push({p: 'chnew'});
};
// v5.3.0 (audit F7): Create › Challenge starts a new challenge (was: the Challenges list). Back goes to that list.
let chBusy = false; // code review: a second tap while loading opened the form twice
REG.clicks.chcreate = async () => { if (chBusy) return; if (!online()) { toast('Needs internet.'); return; } chBusy = true; try { await X.loadChals(true); } catch (e) { /* the form still opens */ } finally { chBusy = false; } push({p: 'chlist'}); REG.clicks.chnew(); };
REG.views.chnew = () => {
  const f = ps.form, m = CH.METRICS[f.metric], er = ps.formErr;
  const body = `<form class="k4-body" data-kcform="chnew" novalidate>
    ${field('chtitle', 'Name', {value: f.title, k: 'chtitle', max: 40, ph: 'December moves', err: er.title})}
    <fieldset class="k3-fs"><legend class="k-label">What counts?</legend><div class="k-chips" role="group" aria-label="What counts">${CH.METRIC_LIST.map(x => chip(x.label, 'chmetric', f.metric === x.id, {v: x.id})).join('')}</div>${m ? `<span class="k-help">${esc(m.help)}</span>` : ''}${er.metric ? `<span class="k-error" role="alert">${icon('alert', 16)}<span>${esc(er.metric)}</span></span>` : ''}</fieldset>
    ${field('chtarget', 'Target (' + (m ? m.unit : '') + ')', {value: f.target, k: 'chtarget', type: 'text', ph: String(m ? m.sample : 10), err: er.target, help: 'The goal for each person over the whole challenge.'}).replace('<input ', '<input inputmode="numeric" ')}
    <fieldset class="k3-fs"><legend class="k-label">How long?</legend><div class="k-chips" role="group" aria-label="How long">${CH.DURATIONS.map(d => chip(d + ' days', 'chdays', f.days === d, {v: d})).join('')}</div><span class="k-help">It starts today.</span></fieldset>
    ${ps.formMsg ? `<div class="k-error" role="alert">${icon('alert', 16)}<span>${esc(ps.formMsg)}</span></div>` : ''}
    ${offlineNote()}<button type="submit" class="k-btn k-btn--primary"${ps.busy === 'create' || !online() ? ' disabled' : ''}>${ps.busy === 'create' ? 'Creating…' : 'Start challenge'}</button>
    <p class="k-help">You can invite friends next. People join only when they accept.</p></form>`;
  return page('New challenge', body);
};
REG.inputs.chtitle = v => { ps.form.title = v; }; REG.inputs.chtarget = v => { ps.form.target = v; };
REG.clicks.chmetric = b => { const f = ps.form; f.metric = b.dataset.v; const m = CH.METRICS[f.metric]; if (f.target === '' || f.target == null) f.target = ''; ps.formErr = {}; draw(); const el = document.getElementById('chtarget'); if (el && m) el.placeholder = String(m.sample); };
REG.clicks.chdays = b => { ps.form.days = +b.dataset.v; draw(); };
REG.submits.chnew = async () => {
  const id = await X.createChallenge(); if (!id) return; X.loadScores(id, true); // v5.0.5: the leaderboard opened with 0 until a refresh
  await X.loadChals(true); replace({p: 'chdet', id}); A().announce('Challenge started'); setTimeout(() => REG.clicks.chinvite && REG.clicks.chinvite({dataset: {id}}), 150);
};

// ---------------- Challenges: detail with the leaderboard ----------------
REG.clicks.chopen = b => { const id = b.dataset.id; X.syncScores().then(() => X.loadScores(id, true)); push({p: 'chdet', id}); };
REG.views.chdet = t => {
  const c = X.chalById(t.id), now = Date.now(); if (!c) return page('Challenge', `<div class="k4-body">${empty('trophy', 'Challenge not found', 'It may have been deleted.', btn('Back', 'back'))}</div>`);
  const m = CH.metricOf(c), mine = c.members.includes(me()), live = CH.isLive(c, now), creator = c.by === me();
  const rows = CH.leaderboard(c, (ps.scores[c.id] || []).map(s => Object.assign({}, s, mine && s.uid === me() && ps.last[c.id] ? {total: ps.last[c.id].total} : {})), c.members);
  const myRow = rows.find(r => r.uid === me());
  // v5.0 Monochrome (Figma 8.5): your total big, then target · days left · rank, then one thin bar.
  const left = CH.phase(c, now) === 'ended' ? 'ended' : CH.phase(c, now) === 'upcoming' ? 'starts soon' : CH.daysLeft(c, today()) + (CH.daysLeft(c, today()) === 1 ? ' day left' : ' days left'), ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  const mpct = myRow ? Math.min(100, Math.round(myRow.total / Math.max(1, CH.targetStored(c)) * 100)) : 0;
  const big = myRow ? `<b class="kf-chbig num">${esc(CH.valueText(c.metric, myRow.total))}</b>` : `<b class="kf-chbig">${esc(m.label)}</b>`;
  const mono = `<div class="kf-chhero">${myRow ? LAP.ringHTML(212, mpct / 100, {w: 10, in: big}) : big}<p>of ${esc(c.target + ' ' + m.unit)} · ${esc(left)}${myRow && myRow.rank ? ' · you’re ' + ord(myRow.rank) : ''}</p>${myRow ? `<span class="k-progress kf-chbar" role="progressbar" aria-label="Your progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${mpct}"><span style="width:${mpct}%"></span></span>` : ''}</div>`;
  const hero = mono + `<div class="k-block k-block--hero k6-hero kf-mono-hide"><span class="k6-herotag">${phaseTag(c, now)}</span><h2>${esc(c.title)}</h2><p>${esc(c.target + ' ' + m.unit)} · ${esc(m.label)} · ${esc(short(c.start))} to ${esc(short(c.end))}</p>
    ${myRow ? `<p class="k6-herome"><b class="k-hero-num num">${esc(CH.valueText(c.metric, myRow.total))}</b> of ${esc(c.target + ' ' + m.unit)}${myRow.rank ? ' · #' + myRow.rank : ''}</p>` : ''}</div>`;
  let board;
  if (ps.scoreLoading[c.id] && !(ps.scores[c.id] || []).length) board = '<div class="k-skel k-skel--block"></div>';
  else if (ps.scoreErr[c.id] && !(ps.scores[c.id] || []).length) board = banner('error', 'alert', esc(ps.scoreErr[c.id]), small('Try again', 'chscores', {d: {id: c.id}}));
  else board = `<div class="k-list" role="list" aria-label="Leaderboard">${rows.map(r => `<div class="k-row k-row--static k6-lbrow${r.uid === me() ? ' is-me' : ''}" role="listitem"><span class="k6-rank num" aria-label="Rank ${r.rank}">${r.rank}</span>${face(r.uid, 36, r.uid === me() ? A().myName() : r.name || nm(r.uid))}<span class="k-row-main">${esc(r.uid === me() ? 'You' : r.name || first(nm(r.uid)))}${r.done ? ' <span class="k-tag k-tag--volt">Done</span>' : ''}<span class="k-progress k6-prog" role="progressbar" aria-label="${esc(r.uid === me() ? 'Your' : (r.name || 'Their') + '’s')} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.pct}"><span style="width:${r.pct}%"></span></span></span><b class="num k6-val">${esc(CH.valueText(c.metric, r.total))}</b>${r.uid !== me() && mine ? ibtn('more', 'More about ' + (r.name || first(nm(r.uid))), 'chmem', {id: c.id, uid: r.uid}) : ''}</div>`).join('')}</div>`;
  const pend = (c.invited || []).map(u => first(nm(u))).filter(Boolean);
  const actions = [];
  if (mine && live && (c.members.length + (c.invited || []).length) < CH.MAX_PEOPLE) actions.push(`<button type="button" class="kf-pill kf-pill--soft kf-press kf-chinv" ${act('chinvite', {id: c.id})}>${icon('user-plus', 16)}<span>Invite</span></button>`);
  if (mine && !creator && live) actions.push(ghost('Leave challenge', 'chleave', {d: {id: c.id}}));
  if (creator && live) actions.push(btn('End challenge', 'chend', {cls: 'k-btn--danger', d: {id: c.id}}));
  const body = `<div class="k4-body">${offlineNote()}${hero}${live && mine ? '' : !live ? banner('', 'trophy', 'This challenge has ended. This is the final leaderboard.') : ''}<h3 class="k-group-title">Leaderboard</h3>${board}
    ${pend.length ? `<p class="k-help">Invited, not joined yet: ${esc(pend.join(', '))}</p>` : ''}<p class="k-help">${icon('lock', 14)} Only members see this. Scores come from each person’s own logs.</p>${!creator && mine ? `<p class="k-help">${small('Report this challenge', 'chreport', {d: {id: c.id}})}</p>` : ''}
    ${actions.length ? `<div class="k4-stack">${actions.join('')}</div>` : ''}</div>`;
  return page(c.title, body, {right: ibtn('refresh', 'Refresh the leaderboard', 'chscores', {id: c.id})});
};
// v4.0.0-alpha.8 (P6 risks): report or block a member, report the challenge itself, and let the creator remove a member (P6-04).
REG.clicks.chmem = b => { const c = X.chalById(b.dataset.id); if (c) openSheet({t: 'chmem', id: c.id, uid: b.dataset.uid}); };
REG.sheets.chmem = s => {
  const c = X.chalById(s.id); if (!c) return '';
  const n = (((ps.scores[c.id] || []).find(x => x.uid === s.uid) || {}).name) || first(nm(s.uid)), creator = c.by === me(), live = CH.isLive(c, Date.now());
  const r = (ic, label, k, cls) => `<button type="button" class="k-row is-link ${cls || ''}" ${act(k, {id: c.id, uid: s.uid})}>${icon(ic, 22)}<span class="k-row-main">${esc(label)}</span></button>`;
  return sheet(n, `<div class="k-list">${r('flag', 'Report ' + n, 'chmemreport')}${r('ban', 'Block ' + n, 'chmemblock', 'k-row--danger')}${creator && live && s.uid !== me() ? r('logout', 'Remove ' + n + ' from the challenge', 'chmemremove', 'k-row--danger') : ''}</div>`);
};
REG.clicks.chmemreport = b => { const c = X.chalById(b.dataset.id); if (!c) return; closeSheet(); const n = (((ps.scores[c.id] || []).find(x => x.uid === b.dataset.uid) || {}).name) || first(nm(b.dataset.uid)); openReport({title: 'Report ' + n, chat: 'challenge', msg: c.id, about: b.dataset.uid, text: 'Member of the challenge "' + c.title + '": ' + n}); };
REG.clicks.chmemblock = b => { closeSheet(); if (REG.clicks.block) REG.clicks.block({dataset: {uid: b.dataset.uid}}); };
REG.clicks.chreport = b => { const c = X.chalById(b.dataset.id); if (c) openReport({title: 'Report challenge', chat: 'challenge', msg: c.id, about: c.by, text: 'Challenge: ' + c.title}); };
REG.clicks.chmemremove = async b => { b = { dataset: { ...b.dataset } }; // a redraw can reuse the button for someone else
 
  const c = X.chalById(b.dataset.id); if (!c) return; closeSheet();
  const n = first(nm(b.dataset.uid)), ok = await confirmDialog({title: 'Remove ' + n + '?', body: n + ' is taken off the leaderboard and cannot be invited or rejoin this challenge. They are not told why.', confirmLabel: 'Remove ' + n, cancelLabel: 'Keep them', danger: true}); if (!ok) return;
  if (await X.removeMember(c, b.dataset.uid)) { redraw(); toast(n + ' was removed.'); }
};
REG.clicks.chscores = b => { X.syncScores().then(() => X.loadScores(b.dataset.id, true)); };
REG.clicks.chleave = async b => {
  const c = X.chalById(b.dataset.id); if (!c) return;
  const ok = await confirmDialog({title: 'Leave this challenge?', body: 'Your score is removed from the leaderboard. You can be invited again.', confirmLabel: 'Leave', cancelLabel: 'Stay', danger: true}); if (!ok) return;
  if (await X.leaveChallenge(c)) { pop(); toast('You left the challenge.'); }
};
REG.clicks.chend = async b => {
  const c = X.chalById(b.dataset.id); if (!c) return;
  const ok = await confirmDialog({title: 'End this challenge for everyone?', body: 'The leaderboard is kept as it is, and nobody can add scores after this. Members get a notice.', confirmLabel: 'End challenge', cancelLabel: 'Keep going', danger: true}); if (!ok) return;
  if (await X.endChallenge(c)) { redraw(); toast('Challenge ended.'); }
};
REG.clicks.chinvite = b => {
  const c = X.chalById(b.dataset.id); if (!c) return; const why = CH.inviteBlock(c, Date.now()); if (why) { toast(why); return; }
  openSheet({t: 'chinvite', id: c.id}); X.loadChals(false);
};
REG.sheets.chinvite = s => {
  const c = X.chalById(s.id); if (!c) return '';
  const choices = CH.inviteChoices(c, SO().friends, S().blocked || []);
  const sent = (c.invited || []);
  return sheet('Invite friends', choices.length || sent.length ? `<div class="k-list">${choices.map(u => `<div class="k-row k-row--static">${face(u, 40, nm(u))}<span class="k-row-main">${esc(nm(u))}</span>${small('Invite', 'chinviteto', {d: {id: c.id, uid: u}})}</div>`).join('')}${sent.map(u => `<div class="k-row k-row--static">${face(u, 40, nm(u))}<span class="k-row-main">${esc(nm(u))}<small>Invited</small></span></div>`).join('')}</div>` : '<p class="k-help">All your friends are already in. Add friends from Crew first.</p>', 'They join only when they accept.');
};
REG.clicks.chinviteto = async b => {
  const c = X.chalById(b.dataset.id); if (!c || ps.busy === 'inv' + b.dataset.uid) return; ps.busy = 'inv' + b.dataset.uid; b.disabled = true;
  const ok = await X.inviteTo(c, b.dataset.uid); ps.busy = ''; if (ok) toast('Invite sent.'); draw();
};
