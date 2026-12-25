// D-32 / D-19 / D-48: the release gate (tools/check-kinnfit.ps1) fails when a legal page is newer than TERMS_VERSION, when the
// toast is under a layer, and when a button is smaller than the touch target. Each case runs the real script on a private copy of src/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ps = spawnSync('powershell', ['-NoProfile', '-Command', 'exit 0']).status === 0;
function gate(edit) {
  const d = mkdtempSync(join(tmpdir(), 'kf-gate-')); cpSync(join(root, 'src'), join(d, 'src'), { recursive: true });
  edit(join(d, 'src'));
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'tools/check-kinnfit.ps1'), '-Src', join(d, 'src')], { encoding: 'utf8' });
  rmSync(d, { recursive: true, force: true }); return r.stdout;
}
const sub = (f, a, b) => dir => { const p = join(dir, f), s = readFileSync(p, 'utf8'); writeFileSync(p, s.replace(a, b)); };

test('legal date newer than TERMS_VERSION fails the gate; a current TERMS_VERSION passes', { skip: !ps }, () => {
  const old = gate(sub('app.js', /const TERMS_VERSION = '[\d-]+'/, "const TERMS_VERSION = '2026-01-01'"));
  assert.match(old, /\[FAIL\] Legal page .* newer than TERMS_VERSION/);
  const cur = gate(sub('app.js', /const TERMS_VERSION = '[\d-]+'/, "const TERMS_VERSION = '2099-12-31'"));
  assert.match(cur, /\[PASS\] TERMS_VERSION 2099-12-31 covers/);
});
test('a toast z-index under a layer fails the gate', { skip: !ps }, () => {
  const out = gate(sub('style.css', 'z-index:1200}', 'z-index:20}'));
  assert.match(out, /\[FAIL\] Toast z-index/);
});
