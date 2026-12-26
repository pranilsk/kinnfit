// For fix-sec (account deletion): (a) the note an unfinished deletion leaves (kinn-del-pending-<uid>) must survive Log out,
// so the next sign-in can finish it; (b) purgeMine (communities) returns how many steps failed instead of swallowing them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(text, head) {
  const i = text.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = text.indexOf('{', i + head.length - 1), d = 0;
  for (; j < text.length; j++) { if (text[j] === '{') d++; else if (text[j] === '}' && --d === 0) break; }
  return text.slice(i, j + 1);
}
function wipeWith(keys, all) {
  const keep = /const KEEP_LS=\[[^\]]*\];/.exec(app)[0] + '\n' + /const KEEP_LS_RE=[^\n]*/.exec(app)[0] + '\n' + /const keepLs=[^\n]*/.exec(app)[0];
  const code = keep + '\n' + lift(app, 'function wipeLocal(st,all){') + '\nwipeLocal(store,' + (all ? 'true' : 'false') + ');';
  const m = new Map(keys.map(k => [k, 'x']));
  const store = { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, removeItem: k => m.delete(k) };
  vm.runInNewContext(code, { store, localStorage: store, sessionStorage: { removeItem() {} } });
  return [...m.keys()].sort();
}
const UID = 'Ab12Cd34Ef56Gh78Ij90Kl12Mn34';

test('(a) Log out keeps an unfinished account deletion note; other personal keys still go', () => {
  assert.deepEqual(wipeWith(['kinn-del-pending-' + UID, 'kinn-feedc-' + UID, 'kinn-del-pending-x'], false), ['kinn-del-pending-' + UID]);
});
