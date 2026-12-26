// KinnFit monthly report (v2 reskin E3, spec 67): a one-page PDF made on the phone from data already on it.
// Pure functions: the month's numbers, the lines of text, and a small PDF 1.4 writer (built-in Helvetica, no fonts or
// libraries to download, nothing sent anywhere). Text is kept to plain ASCII so the PDF needs no font encoding work.
import {addDays} from './core/format.js';
import {workoutSeries, isRun} from './progress.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = n => String(n).padStart(2, '0');
const r1 = n => Math.round(n * 10) / 10;

// 'YYYY-MM' -> every day key of that month.
export function monthKeys(ym) {
  const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate();
  return Array.from({length: n}, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`);
}
// The month before the one a day key falls in.
export function prevMonth(dayKey) { const [y, m] = dayKey.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`; }
export const thisMonth = dayKey => dayKey.slice(0, 7);
export const monthTitle = ym => { const [y, m] = ym.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };

// o = {keys, weights, hasFood(k), totalsOf(k), T, sessions, acts, logged(k)}
export function monthSummary(o) {
  const keys = o.keys, inMonth = new Set(keys);
  const ws = keys.filter(k => o.weights[k] != null).map(k => +o.weights[k]);
  const foodKeys = keys.filter(k => o.hasFood(k)), kc = foodKeys.map(k => +(o.totalsOf(k).kcal || 0)), pr = foodKeys.map(k => +(o.totalsOf(k).p || 0));
  const avg = l => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null;
  const runs = o.acts.filter(a => inMonth.has(a.date) && isRun(a)), km = runs.map(a => ((a._raw && a._raw.dist) || 0) / 1000);
  return {
    days: keys.length, logged: keys.filter(k => o.logged(k)).length,
    wStart: ws.length ? ws[0] : null, wEnd: ws.length ? ws[ws.length - 1] : null, wChange: ws.length > 1 ? r1(ws[ws.length - 1] - ws[0]) : null,
    foodDays: foodKeys.length, kcalAvg: avg(kc), protAvg: avg(pr), inRange: o.T ? kc.filter(v => v >= o.T.kLo && v <= o.T.kHi).length : 0,
    workouts: workoutSeries(keys, o.sessions, o.acts).reduce((a, p) => a + p.v, 0),
    runs: runs.length, runKm: r1(km.reduce((a, b) => a + b, 0)), longestKm: km.length ? r1(Math.max(...km)) : 0
  };
}

// Plain ASCII: curly quotes, dashes, dots and the times sign become their plain forms; anything else is dropped.
export const ascii = t => String(t).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[·•]/g, '-').replace(/×/g, 'x').replace(/[^\x20-\x7e]/g, '');

// The report as lines. A line starting with "# " is a heading.
export function reportLines(ym, s, o = {}) {
  const keys = monthKeys(ym), first = keys[0].slice(8) * 1, last = keys[keys.length - 1].slice(8) * 1, mon = monthTitle(ym).split(' ')[0].slice(0, 3);
  const sign = v => (v > 0 ? '+' : '') + v;
  const L = ['# KinnFit monthly report', `${monthTitle(ym)} (${first}-${last} ${mon})${o.name ? ' - ' + o.name : ''}`, ''];
  L.push('# Logging', `You logged on ${s.logged} of ${s.days} days.`, '');
  L.push('# Weight');
  L.push(s.wStart == null ? 'No weight logged this month.' : s.wChange == null ? `One weigh-in: ${s.wStart} kg.` : `From ${s.wStart} kg to ${s.wEnd} kg (${sign(s.wChange)} kg).`, '');
  L.push('# Food');
  if (!s.foodDays) L.push('No food logged this month.');
  else { L.push(`On the ${s.foodDays} days you logged food: about ${s.kcalAvg} kcal and ${s.protAvg} g protein a day.`); if (o.T) L.push(`${s.inRange} of those days were inside your calorie range (${o.T.kLo}-${o.T.kHi} kcal).`); }
  L.push('', '# Movement', s.workouts ? `${s.workouts} ${s.workouts === 1 ? 'workout or activity' : 'workouts and activities'}.` : 'No workouts or activities logged this month.');
  if (s.runs) L.push(`${s.runs} ${s.runs === 1 ? 'run' : 'runs'}, ${s.runKm} km in total. Longest: ${s.longestKm} km.`);
  L.push('', `Made on your phone by KinnFit${o.made ? ' on ' + o.made : ''}. Only you can see this report unless you share it.`, 'These numbers are estimates from what you logged, not medical advice.');
  return L.map(ascii);
}

// ---------------- a minimal PDF 1.4 writer: one A4 page, Helvetica and Helvetica-Bold ----------------
const esc = t => ascii(t).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
function wrap(t, max) { const out = []; let cur = ''; for (const w of t.split(' ')) { if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } out.push(cur); return out; }
export function pdf(lines) {
  let y = 790; const ops = [];
  lines.forEach((ln, i) => {
    const head = ln.startsWith('# '), text = head ? ln.slice(2) : ln, size = head ? (i === 0 ? 20 : 13) : 11;
    if (!text) { y -= 8; return; }
    for (const part of wrap(text, head ? 60 : 88)) { if (y < 50) return; ops.push(`BT /${head ? 'F2' : 'F1'} ${size} Tf 50 ${y} Td (${esc(part)}) Tj ET`); y -= size + 6; }
    if (head) y -= 2;
  });
  const stream = ops.join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return out;
}
export const fileName = ym => `kinnfit-report-${ym}.pdf`;
// Days back from today that a month's report needs loaded (the app keeps the last 180 days on hand).
export const daysBack = (todayKey, ym) => { let n = 0; const first = ym + '-01'; for (let k = todayKey; k >= first && n < 400; k = addDays(k, -1)) n++; return n; };
