// D-50: package.json (and the lock file's root) carry the same version as the app, so a release never leaves 4.0.0 behind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const j = f => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'));
const appVersion = /const VERSION = '([^']+)'/.exec(readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8'))[1];

test('package.json version equals the app version', () => { assert.equal(j('package.json').version, appVersion); });
test('package-lock.json root version equals the app version', () => {
  const l = j('package-lock.json'); assert.equal(l.version, appVersion); assert.equal(l.packages[''].version, appVersion);
});
test('project.config.json version equals the app version', () => { assert.equal(j('project.config.json').version, appVersion); });
