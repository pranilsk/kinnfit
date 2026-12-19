// v5.6.1 (owner, 19 Dec 2026): Club phase 2. Members-only community events, "Who can add events", a notice to members
// for each new event, and the next event at the top of the community feed. Rules: tests/rules/core.test.js (v5.6.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from '../../src/ui4/clubs.js';
import * as KC from '../../src/ui4/kclub.js';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');
const form = (o = {}) => ({ title: 'Sunday 5k', kind: 'run', when: Date.now() + 864e5, dur: 60, lat: 12.9716, lng: 77.5946, areaName: 'Near Cubbon Park', mode: 'open', cap: 10, ...o });

test('an event made in a community carries it and is members-only unless opened up', () => {
  const o = { me: 'alice', name: 'Alice' };
  assert.equal('kc' in K.buildPub(form(), o), false, 'a plain event names no community');
  assert.deepEqual([K.buildPub(form({ kc: 'alice_1' }), o).kc, K.buildPub(form({ kc: 'alice_1' }), o).mo], ['alice_1', true]);
  assert.equal(K.buildPub(form({ kc: 'alice_1', mo: false }), o).mo, false);
  assert.equal('kc' in K.buildPub(form({ kc: 'bad id!' }), o), false);
  const p5h = read('ui4/p5h.js');
  assert.ok(p5h.includes("if (o && o.forClub) { f.kc = o.forClub; f.mo = true; }"));
  assert.ok(p5h.includes("'Members of ' + (cs.forClubName || 'the community') + ' only'") && p5h.includes("'Members and people nearby'"));
});

test('members-only events stay out of Discover for others and show a lock instead of I’m in', () => {
  const p5x = read('ui4/p5x.js'), p5 = read('ui4/p5.js');
  assert.ok(p5x.includes("export const seesEvent = h => !h || h.mo !== true || h.by === me() || (S().kclubs || []).includes(h.kc);"));
  assert.ok(p5x.includes('K.filterClubs(cs.rows.filter(seesEvent), cs.f,'));
  assert.ok(p5.includes('can join this event.') && p5.includes("small('See the community', 'kcopen'"));
});

test('who can add events: a setting (admins by default); allowed members host and add only their own event', () => {
  assert.equal(KC.settingsOf({}).host, 'admins');
  assert.equal(KC.settingsOf({ host: 'all' }).host, 'all');
  const p8 = read('ui4/p8.js'), p8c = read('ui4/p8c.js');
  assert.ok(p8c.includes("${whoRows('host', 'Who can add events', f.host)}") && p8c.includes('host: f.host,'));
  assert.ok(p8.includes('export const canHost = c =>') && p8.includes("KC.may(KC.settingsOf(c).host, CO.roleOf(c) || 'member')"));
  assert.ok(p8.includes('const evs = mod ? KC.addEvent(cur, KC.evOf(ev), Date.now()) : cur.concat([KC.evOf(ev)]);'));
});

test('members hear about a new event once; the feed leads with the next event', () => {
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes('tellMembers(c, ev)') && p8.includes("`notifs/${u}/items/kcev_${ev.id}_${from}`") && p8.includes("kind: 'club_kcev'"));
  assert.ok(p8.includes('ids.slice(i, i + 20)'), 'sent in small groups');
  assert.ok(p8.includes("const body = tab === 'feed' ? nextUp + CH6.clubHTML(c, mod)") && p8.includes('<small>Next up</small>'));
  assert.ok(read('firestore.rules').includes("newData().kind == 'club_kcev'"));
});
