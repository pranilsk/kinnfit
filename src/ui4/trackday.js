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

// v5.9.0 (owner: no boxes). One ring split into an arc per goal, each filling with its own progress; beside it what comes next.
// Two short lines: the goal to do next and how far it is.
export function heroWords(goals, tip) {
  const open = goals.filter(g => !g.done);
  if (!goals.length) return ['Set your goals', 'Tap Edit to choose them.'];
  if (!open.length) return ['All done', tip || 'Every goal is done. Rest well.'];
  if (tip && open.length === goals.length) return ['Let’s get going', tip];
  return [open[0].label + ' is next', open[0].left || open[0].value];
}
export function goalsRingHTML(goals, tip) {
  const n = goals.length || 1, done = goals.filter(g => g.done).length, r = 50, gap = 10, arcLen = 360 / n - gap;
  const pt = d => { const a = (d - 90) * Math.PI / 180; return (52 + r * Math.cos(a)).toFixed(2) + ' ' + (52 + r * Math.sin(a)).toFixed(2); };
  const arc = (i, p, c) => { const a = i * 360 / n + gap / 2, s = arcLen * p; return `<path class="${c}" d="M${pt(a)}A${r} ${r} 0 ${s > 180 ? 1 : 0} 1 ${pt(a + s)}"/>`; };
  const words = heroWords(goals, tip);
  return `<section class="kx-hero" aria-label="Goals today: ${done} of ${goals.length} done">
    <span class="kx-dayring" aria-hidden="true"><svg width="104" height="104" viewBox="0 0 104 104">${goals.map((g, i) => { const p = g.done ? 1 : Math.max(0, Math.min(1, g.pct || 0)); return arc(i, 1, 'is-rest') + (p > 0.02 ? arc(i, p, 'is-fill') : ''); }).join('')}</svg><b>${done}/${goals.length}</b></span>
    <span class="kx-hero-text"><b>${esc(words[0])}</b><span>${esc(words[1])}</span></span></section>`;
}

// goals: [{icon, label, sub, value, done, pct (0..1), act (attribute string), addLabel}]. The + sits in a thin ring that fills.
const C40 = 2 * Math.PI * 18;
export function goalRowsHTML(goals, editAct) {
  const row = g => {
    const p = Math.max(0, Math.min(1, g.pct || 0));
    const end = g.done ? `<span class="kx-goal-end is-done" aria-hidden="true">${icon('check', 18)}</span>`
      : `<span class="kx-goal-end" aria-hidden="true"><svg class="kx-goal-ring" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/>${p > 0.01 ? `<circle class="is-fill" cx="20" cy="20" r="18" stroke-dasharray="${(C40 * p).toFixed(1)} ${C40.toFixed(1)}" transform="rotate(-90 20 20)"/>` : ''}</svg>${icon('plus', 18)}</span>`;
    return `<button type="button" class="kx-goal kf-press" ${g.act || ''} aria-label="${esc(g.label)}${g.sub ? ', ' + esc(g.sub.toLowerCase()) : ''}: ${esc(g.value)}${g.done ? ', done' : '. ' + esc(g.addLabel || 'Log it')}"><span class="kx-goal-ic" aria-hidden="true">${icon(g.icon, 24)}</span><span class="kx-goal-l"><b>${esc(g.label)}</b>${g.sub ? `<small>${esc(g.sub)}</small>` : ''}</span><span class="kx-goal-v">${esc(g.value)}</span>${end}</button>`;
  };
  return `<section class="kx-sec" aria-label="Goals"><div class="kx-sechead"><h2>Goals</h2>${editAct ? `<button type="button" class="kx-text" ${editAct}>Edit<span class="sr"> goals</span></button>` : ''}</div><div class="kx-goals">${(goals || []).map(row).join('')}</div></section>`;
}

// next: {title, sub, act} or null
export function upNextHTML(next) {
  if (!next) return '';
  return `<section class="kx-sec" aria-label="Up next"><div class="kx-sechead"><h2>Up next</h2></div><button type="button" class="kx-goal is-event kf-press" ${next.act || ''}><span class="kx-goal-ic" aria-hidden="true">${icon('calendar', 24)}</span><span class="kx-goal-l"><b>${esc(next.title)}</b>${next.sub ? `<small>${esc(next.sub)}</small>` : ''}</span><span class="kx-chev" aria-hidden="true">${icon('chevron', 18)}</span></button></section>`;
}

// The whole Today body under the header and tabs.
export function trackTodayHTML(o) {
  const goals = o.goals || [];
  return `<div class="kx-today">${goalsRingHTML(goals, o.tip)}${weekDotsHTML(o.week)}${goalRowsHTML(goals, o.editAct)}${upNextHTML(o.next)}</div>`;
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
