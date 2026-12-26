// D-09 (swarm 2026-12-25, fix-ops): when the push Worker says 429 (too many new phones today) the person is told, not shown a "check your connection" lie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const i = src.indexOf('async function enablePush()'), code = src.slice(i, src.indexOf('// Turns notifications off for this phone', i));
function run(err) {
  const toasts = [];
  const ctx = { NATIVE: () => false, pushNeedsInstall: () => false, pushOK: () => true, pushBusy: false, render() {}, Notification: { requestPermission: async () => 'granted' }, toast: (t) => toasts.push(t), console: { warn() {} },
    pushSubscribe: async () => { throw err; }, ls: { set() {} }, view: {}, renderLayer() {} };
  vm.runInNewContext(code + '\nthis.enablePush = enablePush;', ctx);
  return ctx.enablePush().then(() => toasts);
}
test('D-09: a 429 from the Worker shows "Notifications are busy. Try again tomorrow."', async () => {
  assert.deepEqual(await run(new Error('push 429')), ['Notifications are busy. Try again tomorrow.']);
});
test('D-09: any other failure keeps the old connection message', async () => {
  assert.match((await run(new Error('push 500')))[0], /Check your connection/);
});
