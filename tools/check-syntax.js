// Syntax-checks every KinnFit script with `node --check`, one file at a time.
// Replaces the long `node --check a && node --check b && ...` chain in package.json,
// which hung forever on Windows when cmd.exe ran it (Dec 2026). Each file gets its own
// 30 s limit, so this step finishes (pass or fail) instead of stalling the gates.
// Checks app.js, sw.js, fb.js and every .js file under src/ui4 (new modules are picked up automatically).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['src/app.js', 'src/sw.js', 'src/fb.js'];
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) walk(rel);
    else if (e.name.endsWith('.js')) files.push(rel);
  }
})('src/ui4');
(function walk2(dir) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) walk2(rel); else if (e.name.endsWith('.js')) files.push(rel);
  }
})('src/ui6');

let failed = 0;
for (const f of files) {
  if (!fs.existsSync(path.join(root, f))) { console.error('MISSING ' + f); failed++; continue; }
  const r = spawnSync(process.execPath, ['--check', f], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000, encoding: 'utf8' });
  if (r.error || r.status !== 0) {
    failed++;
    console.error('FAIL ' + f + (r.error ? ' (' + r.error.code + ')' : ''));
    if (r.stderr) console.error(r.stderr.trim());
  }
}
console.log('syntax check: ' + (files.length - failed) + '/' + files.length + ' files OK');
process.exit(failed ? 1 : 0);
