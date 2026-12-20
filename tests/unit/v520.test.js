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
  assert.match(read('ui4/p2.js'), /findPeople\(o\)/); assert.doesNotMatch(read('ui4/p2.js'), /findAskHTML/, 'v5.2.1: no question');
  assert.match(read('ui6/start.js'), /tellJoined\(p\.name\); setFindMe\(true, p\.name\)/); assert.doesNotMatch(read('ui6/start.js'), /id="st-tell"/, 'v5.2.1: no tick');
  assert.match(read('ui4/settings.js'), /'swfind','Suggest me to people on KinnFit'/); assert.match(read('ui4/p1.js'), /case 'swfind'/);
  assert.match(read('app.js'), /fb\.del\('findme\/'\+uid\)/);
  assert.match(read('privacy.html'), /<td>People you may know<\/td>/);
  assert.match(read('firestore.rules'), /match \/findme\/\{uid\}/);
  assert.match(read('index.html'), /"\.\/ui6\/newp\.js":"\.\/ui6\/newp\.js\?v=\d+\.\d+\.\d+"/);
});
test('v5.2.1: on for everyone unless switched off', () => {
  assert.equal(NP.findOn({}), true); assert.equal(NP.findOn({ flags: { findMe: 'y' } }), true); assert.equal(NP.findOn({ flags: { findMe: 'n' } }), false);
});
test('v5.2.1: saving About you moves sign-up on (5.2.0 left setStep inside a comment)', () => {
  const save = read('ui6/start.js').split('\n').find(l => l.includes('A.forcePublish();'));
  assert.ok(save, 'the About you save line'); assert.match(save.split('//')[0], /setStep\('join'\)/);
});
test('v5.2.1: People you may know is not left empty when the day\'s saved people are not in this session\'s list', async () => {
  const DS = await import('../../src/ui4/discover.js');
  const o = (people, session, gone) => ({ cards: {}, pubs: {}, face: () => '', online: true, seed: 1, people, session, gone });
  const P = n => Array.from({ length: n }, (_, i) => ({ uid: 'p' + i, name: 'P' + i }));
  const s = { ids: ['old1', 'old2', 'old3', 'old4', 'old5', 'old6'], prev: [] };
  const h = DS.suggestRowHTML([], o(P(8), s, new Set()));
  assert.equal((h.match(/class="kf-scard"/g) || []).length, 6, 'six people show'); assert.ok(s.ids.every(u => u.startsWith('p')));
  const hid = { ids: ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'], prev: [] };   // all six hidden with × today: no one new comes in
  assert.equal(DS.suggestRowHTML([], o(P(8).slice(6), hid, new Set(hid.ids))), '');
});
