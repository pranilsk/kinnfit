// D-36: every unit test file must be in the package.json test list, or it never runs in the gates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const listed = new Set((pkg.scripts['test:rules'].match(/[\w./-]+\.test\.(?:js|mjs)/g) || []));

test('every tests/unit/*.test.js is in the test:rules list', () => {
  const missing = readdirSync(new URL('tests/unit/', root)).filter(f => /\.test\.(js|mjs)$/.test(f)).filter(f => !listed.has('tests/unit/' + f));
  assert.deepEqual(missing, [], 'not in package.json test:rules: ' + missing.join(', '));
});
test('every worker and rules test file is in the list too', () => {
  const dirs = [['worker/kinnfit-push/', ''], ['tests/rules/', '']];
  const missing = [];
  for (const [d] of dirs) for (const f of readdirSync(new URL(d, root))) if (/\.test\.(js|mjs)$/.test(f) && !listed.has(d + f)) missing.push(d + f);
  assert.deepEqual(missing, []);
});
test('the list names no file that does not exist', () => {
  const gone = [...listed].filter(f => { try { readFileSync(new URL(f, root)); return false; } catch (e) { return true; } });
  assert.deepEqual(gone, []);
});
