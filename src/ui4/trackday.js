// Track · Today (v5.0 Monochrome, Figma 8.1): this week's dots, a goals ring ("3/4 Nearly there"), the goal rows and Up next.
// Pure markup: app.js gathers the numbers and passes them in, so this file can be unit tested. Text is always escaped.
import { icon } from './icons.js';
import { esc } from './core/format.js';

const LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// days: [{date:'YYYY-MM-DD', dow:0..6, state:'logged'|'missed'|'today'|'future'}], Monday first.
export function weekDotsHTML(days) {
  return `<div class="kf-wdots" role="group" aria-label="This week">${(days || []).map(d => {
    const st = ['logged', 'missed', 'today', 'future'].includes(d.state) ? d.state : 'future';
    const words = { logged: 'logged', missed: 'not logged', today: d.logged ? 'today, logged' : 'today', future: 'coming up' }[st];
    return `<span class="kf-wdot is-${st}${d.logged ? ' is-logged' : ''}"><span aria-hidden="true">${LETTER[d.dow] || ''}</span><i aria-hidden="true"></i><span class="sr">${esc(DAY[d.dow] || '')}, ${words}</span></span>`;
  }).join('')}</div>`;
}

// Ring headline from how many goals are done.
export function ringWords(done, total) {
  if (!total) return 'Set your goals';
  if (done >= total) return 'All done';
  if (done === total - 1) return 'Nearly there';
  if (done > 0) return 'Good start';
  return 'Let’s get going';
}

// done/total goals as a ring card. tip: one short sentence under the headline.
export function goalsRingHTML(done, total, tip) {
  const p = total ? Math.max(0, Math.min(1, done / total)) : 0, r = 40, c = 2 * Math.PI * r;
  return `<section class="kf-ringcard" aria-label="Goals today: ${done} of ${total} done">
    <span class="kf-ring" aria-hidden="true"><svg width="96" height="96" viewBox="0 0 96 96"><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--kf-line)" stroke-width="6"/><circle class="kf-ring-fill" cx="48" cy="48" r="${r}" fill="none" stroke="var(--kf-text)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}" transform="rotate(-90 48 48)" style="--kf-ring-c:${c.toFixed(1)}"/></svg><b>${done}/${total}</b></span>
    <span class="kf-ringcard-text"><span class="kf-ringcard-title">${esc(ringWords(done, total))}</span>${tip ? `<span class="kf-ringcard-tip">${esc(tip)}</span>` : ''}</span></section>`;
}

// goals: [{icon, label, value, done, pct (0..1, shown as a bar while not done), act (attribute string), addLabel}]
export function goalRowsHTML(goals, editAct) {
  const row = g => {
    const end = g.done
      ? `<span class="kf-goal-check" aria-hidden="true">${icon('check', 16)}</span>`
      : `<span class="kf-goal-add" aria-hidden="true">${icon('plus', 16)}</span>`;
    const bar = !g.done && g.pct != null ? `<span class="kf-goal-bar" aria-hidden="true"><span style="width:${Math.round(Math.max(0, Math.min(1, g.pct)) * 100)}%"></span></span>` : '';
    return `<button type="button" class="kf-goal kf-press" ${g.act || ''} aria-label="${esc(g.label)}: ${esc(g.value)}${g.done ? ', done' : '. ' + esc(g.addLabel || 'Log it')}"><span class="kf-goal-ic" aria-hidden="true">${icon(g.icon, 20)}</span><span class="kf-goal-main"><span class="kf-goal-label">${esc(g.label)}</span>${bar}</span><span class="kf-goal-val">${esc(g.value)}</span>${end}</button>`;
  };
  return `<div class="kf-section kf-section--title"><h2 class="t-title3">Goals</h2>${editAct ? `<button type="button" class="kf-link" ${editAct}>Edit</button>` : ''}</div><div class="kf-goals">${(goals || []).map(row).join('')}</div>`;
}

// next: {title, sub, act} or null
export function upNextHTML(next) {
  if (!next) return '';
  return `<div class="kf-section kf-section--title"><h2 class="t-title3">Up next</h2></div><button type="button" class="kf-goal kf-upnext kf-press" ${next.act || ''}><span class="kf-goal-ic" aria-hidden="true">${icon('calendar', 20)}</span><span class="kf-goal-main"><span class="kf-goal-label">${esc(next.title)}</span>${next.sub ? `<span class="kf-goal-sub">${esc(next.sub)}</span>` : ''}</span><span class="kf-row-chev" aria-hidden="true">${icon('chevron', 18)}</span></button>`;
}

// The whole Today body under the header and segment.
export function trackTodayHTML(o) {
  const goals = o.goals || [], done = goals.filter(g => g.done).length;
  return `${weekDotsHTML(o.week)}${goalsRingHTML(done, goals.length, o.tip)}${goalRowsHTML(goals, o.editAct)}${upNextHTML(o.next)}`;
}

// Monday-first days of the week that holds `todayKey`. activeOn(key) says if anything was logged that day.
export function weekOf(todayKey, activeOn) {
  const t = new Date(todayKey + 'T12:00:00'), dow = t.getDay(), back = (dow + 6) % 7, out = [];
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 7; i++) {
    const d = new Date(t); d.setDate(t.getDate() - back + i);
    const k = key(d), logged = !!activeOn(k);
    out.push({ date: k, dow: d.getDay(), logged, state: k === todayKey ? 'today' : k > todayKey ? 'future' : logged ? 'logged' : 'missed' });
  }
  return out;
}
