// D-49: the password change had no time limit (a stuck request spun for ever), and "Change email" on the verify screen
// deleted the new account with one tap and, if the second step failed, signed out leaving it half deleted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { updatePasswordREST } from '../../src/ui4/identity.js';

test('password change gives up after the time limit with a network-style error', async () => {
  const hang = (url, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))); });
  const t0 = Date.now();
  await assert.rejects(updatePasswordREST('k', 't', 'pw123456', hang, 50), e => e.code === 'auth/timeout');
  assert.ok(Date.now() - t0 < 2000);
});
test('Change email asks first and never signs out half way (source)', () => {
  const s = readFileSync(new URL('../../src/ui4/p1.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const c = s.slice(s.indexOf("case 'changeemail': {"), s.indexOf("case 'breakstay'"));
  assert.ok(c.indexOf('confirmDialog(') > 0 && c.indexOf('confirmDialog(') < c.indexOf('A.fb.del('), 'asks before deleting');
  assert.ok(!c.includes('await A.signOut()'), 'a failure keeps you here to try again');
  assert.ok(c.includes("v.authMsg='Couldn’t change the email. Check your connection and try again.'"));
});
