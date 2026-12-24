// The QA robots. One command starts a private copy of KinnFit on this computer, tests it, stops it and prints a short summary.
//   npm run qa                        quick: permissions, 20 people, fast taps, awkward input (about 10 minutes)
//   npm run qa -- full                everything, 100 people and every button (about 45 minutes)
//   npm run qa -- buttons kin,track   only the buttons of some areas (names in buttons.mjs)
//   npm run qa -- rules | users 50 | taps | hard | two | rush | speed (photo post timing on a phone-like connection)
// Details go to .qa-runs/<time>/. It never touches kinnfit.com, and every step has a time limit.
import { spawn, spawnSync } from 'node:child_process'; import { mkdirSync, openSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { join, relative } from 'node:path'; import { fileURLToPath } from 'node:url'; import net from 'node:net';
const here = fileURLToPath(new URL('.', import.meta.url)), top = join(here, '..', '..'), [mode = 'quick', arg] = process.argv.slice(2), MIN = 60000;
const S = { rules: ['rules.mjs', [], 5], users: n => ['users.mjs', [n, 8, Math.max(300, n * 9)], Math.max(8, n * 0.2)], taps: ['taps.mjs', [], 5], hard: ['hard.mjs', [], 6], two: ['two.mjs', [], 5], rush: ['rush.mjs', [], 6], speed: ['postspeed.mjs', [3], 8], buttons: (a, s) => ['buttons.mjs', [a, s], s / 60 + 3] };
const plans = { quick: [S.rules, S.users(20), S.taps, S.hard, S.two], full: [S.rules, S.users(100), S.taps, S.hard, S.two, S.rush, S.speed, S.buttons('all', 1200)], rules: [S.rules], users: [S.users(+arg || 100)], taps: [S.taps], hard: [S.hard], two: [S.two], speed: [S.speed], rush: [S.rush], buttons: [S.buttons(arg || 'all', arg ? Math.min(1200, 300 * Math.ceil(arg.split(',').length / 4)) : 1200)] };
const plan = plans[mode]; if (!plan) { console.error('Unknown: ' + mode + '. Use quick, full, rules, users, taps, hard, two, rush, speed or buttons.'); process.exit(2); }
const busy = port => new Promise(r => { const s = net.connect(port, '127.0.0.1'); s.once('connect', () => { s.destroy(); r(true); }); s.once('error', () => r(false)); });
for (const p of [8080, 5182]) if (await busy(p)) { console.error(`Port ${p} is in use: another test run is open. Wait for it or close it, then try again.`); process.exit(2); }
const d = new Date(), OUT = join(top, '.qa-runs', new Date(d - d.getTimezoneOffset() * MIN).toISOString().slice(0, 19).replace(/[:T]/g, '-') + '-' + mode), T0 = Date.now(); mkdirSync(OUT, { recursive: true });
const log = openSync(join(OUT, 'output.log'), 'a'), mine = [], start = (file, args = []) => { const c = spawn(process.execPath, [file, ...args.map(String)], { cwd: top, env: { ...process.env, QA_OUT: OUT }, stdio: ['ignore', log, log] }); mine.push(c); return c; };
const kill = c => { if (c.exitCode !== null) return; if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' }); else c.kill('SIGKILL'); };
const stop = () => mine.forEach(kill); process.on('SIGINT', () => { stop(); process.exit(130); }); process.on('SIGTERM', () => { stop(); process.exit(143); });
const up = async (port, sec) => { for (let i = 0; i < sec * 2; i++) { if (await busy(port)) return; await new Promise(r => setTimeout(r, 500)); } throw new Error(`The local copy did not start (port ${port}). See ${relative(top, join(OUT, 'output.log'))}`); };
const done = [], late = []; let code = 0;
try {
  start(join(top, 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js'), ['emulators:start', '--only', 'firestore', '--project', 'demo-kinnfit']); await up(8080, 90); start(join(here, 'world.mjs')); await up(5182, 90);
  for (const [i, [file, args, min]] of plan.entries()) { const name = file.replace('.mjs', ''); if (i) await (await fetch('http://localhost:5182/__seed', { signal: AbortSignal.timeout(90000) })).text(); console.log(`... ${name} (at most ${Math.ceil(min)} min)`);
    const c = start(join(here, file), args), end = await Promise.race([new Promise(r => c.on('exit', r)), new Promise(r => setTimeout(r, min * MIN, 'late').unref())]); if (end === 'late') { kill(c); late.push(`TIMED OUT: ${name}`); } else if (end !== 0) late.push(`STOPPED: ${name} (see output.log)`); const f = join(OUT, name + '.json'); if (existsSync(f)) done.push(JSON.parse(readFileSync(f, 'utf8'))); }
} catch (e) { late.push('NOT RUN: ' + e.message); } finally { stop(); }
const known = JSON.parse(readFileSync(join(here, 'known.json'), 'utf8')), all = done.flatMap(x => x.findings), bug = f => known.find(k => k.match.every(m => f.what.includes(m)))?.bug, fresh = all.filter(f => !bug(f)), old = [...new Set(all.map(bug).filter(Boolean))];
const cut = (s, n) => s.length > n ? s.slice(0, n) + '…' : s, head = [`# Robots: ${mode}, ${Math.round((Date.now() - T0) / MIN)} min`, ...done.map(x => `- ${x.step}: ${x.did}`), ...late.map(x => '- ' + x), `- NEW findings: ${fresh.length}. Already logged and still there: ${old.join(', ') || 'none'}`], row = f => `- ${cut(f.what, 260)}${f.n > 1 ? ` (${f.n} times)` : ''}${f.ex ? ` [${cut(f.ex, 120)}]` : ''}`;
writeFileSync(join(OUT, 'summary.md'), [...head, '', '## New findings', ...fresh.map(row), ''].join('\n')); fresh.slice(0, 5).forEach(f => head.push(cut(row(f), 220))); console.log(head.join('\n')); console.log('Details: ' + relative(top, join(OUT, 'summary.md')).replace(/\\/g, '/'));
code = late.length ? 2 : fresh.length ? 1 : 0; process.exit(code); // 0 clean, 1 something new to look at, 2 not everything ran
