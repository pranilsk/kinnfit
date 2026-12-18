// v5.2.0 (18 Dec 2026): People you may know for everyone who said yes (docs/adr/0010-find-me.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }) };
globalThis.document ??= { addEventListener() {}, getElementById: () => null, querySelector: () => null, documentElement: { dataset: {} } };
const NP = await import('../../src/ui6/newp.js');
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('find me: private accounts too, but not me, friends, asked, blocked, dismissed, away, unreadable or twice', () => {
  const ids = ['ok', 'me', 'fr', 'ask', 'bl', 'gone', 'away', 'denied', 'ok2'];
  const rows = ids.map(id => ({ id, name: id })).concat([{ id: 'ok', name: 'ok' }]);
  const cards = Object.fromEntries(ids.map(id => [id, { name: id.toUpperCase(), private: true }])); cards.away.away = true; cards.denied = null;
  const got = NP.pickFind(rows, { me: 'me', cards, friends: ['fr'], pending: ['ask'], blocked: ['bl'], dismissed: ['gone'] });
  assert.deepEqual(got.map(p => p.uid), ['ok', 'ok2']);
  assert.deepEqual(got[0], { uid: 'ok', name: 'OK', sub: 'On KinnFit' }, 'the name comes from their own card');
  assert.equal(NP.pickFind(Array.from({ length: 40 }, (_, i) => ({ id: 'p' + i })), { me: 'x', cards: new Proxy({}, { get: () => ({ name: 'A' }) }) }).length, NP.FIND_MAX);
});
test('find me: the answer is asked once and stored as y or n', () => {
  assert.equal(NP.findAnswer({}), ''); assert.equal(NP.findAnswer({ flags: { findMe: 'y' } }), 'y');
  assert.equal(NP.findAnswer({ flags: { findMe: 'n' } }), 'n'); assert.equal(NP.findAnswer({ flags: { findMe: true } }), '');
  assert.equal(NP.firstName('  Priya   Sharma '), 'Priya'); assert.equal(NP.firstName(''), '');
});
test('find me: wired into suggestions, sign-up, settings, account deletion, privacy page and the offline cache', () => {
  assert.match(read('ui4/p2.js'), /findPeople\(o\)/); assert.match(read('ui4/p2.js'), /findAskHTML\(\)\+pymkRow/);
  assert.match(read('ui6/start.js'), /setFindMe\(s\.tell !== false, p\.name\)/);
  assert.match(read('ui6/start.js'), /Tell people on KinnFit I joined and suggest me to them/);
  assert.match(read('ui4/settings.js'), /'swfind','Suggest me to people on KinnFit'/); assert.match(read('ui4/p1.js'), /case 'swfind'/);
  assert.match(read('app.js'), /fb\.del\('findme\/'\+uid\)/);
  assert.match(read('privacy.html'), /People you may know \(if you say yes\)/);
  assert.match(read('firestore.rules'), /match \/findme\/\{uid\}/);
  assert.match(read('index.html'), /"\.\/ui6\/newp\.js":"\.\/ui6\/newp\.js\?v=5\.2\.0"/);
});
