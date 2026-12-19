// v5.5.0 (owner, 19 Dec 2026): Profile is a tab where Chats was; Chats is the top-left header icon where your photo was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('tab bar: Kin, Club, +, Track, Profile; Profile opens your profile and is marked current there', async () => {
  const K = await import('../../src/ui4/kf.js'), SH = await import('../../src/ui4/shell.js');
  assert.deepEqual(K.TABS.map(x => x[0]), ['kin', 'club', 'plus', 'track', 'me']);
  const bar = SH.tabBarHTML({ tab: 'me' }, {});
  assert.ok(bar.includes('data-tab="me"') && !bar.includes('data-tab="chats"'));
  assert.match(bar, /kf-tab--me kf-press" aria-current="page"/);
});

test('header: Chats top left with messages + requests badge, the bell top right, no photo on any page', async () => {
  const SH = await import('../../src/ui4/shell.js');
  const h = SH.headerIconsHTML({ tab: 'people' }, 3, { name: 'A', uid: 'u' }, 2);
  assert.ok(h.indexOf('kf-tabhead-chats') < h.indexOf('kf-tabhead-bell') && h.includes('aria-label="Chats, 2 new"') && h.includes('aria-label="Inbox, 3 new"'));
  assert.ok(!h.includes('kf-tabhead-me') && !h.includes('data-tab="me"'), 'your photo is not in the header any more');
  const css = read('mono.css');
  assert.ok(css.includes('.kf-tabhead .kf-tabhead-chats{order:-1;') && css.includes('.kf-tabhead[data-page="chats"] .kf-tabhead-chats{display:none}'), 'left side; hidden on Chats itself');
});

test('Profile is a tab root: Edit profile where Back was (v5.5.1); the TAB_OF map knows Profile', () => {
  const app = read('app.js');
  assert.ok(app.includes(`<header class="kf-tabhead kf-profhead" data-page="profile">\${KF.kfIconBtn({icon:'edit',label:'Edit profile',act:'data-act="sheet" data-sheet="profile"',className:'kf-tabhead-chats'})}`));
  assert.ok(read('ui6/nav.js').includes("progress: 'track', me: 'me' };"));
});
