// v5.6.0 (owner, 19 Dec 2026): every event belongs to a community. No stand-alone "Host an event" on the Club page;
// hosting asks which community, starts from that community, and the event page links back. Hosts get an Event button
// in the community from any tab. See docs/audits/CLUB-END-TO-END.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('no stand-alone hosting on the Club page; every Host an event asks which community', () => {
  const p5 = read('ui4/p5.js');
  assert.ok(!p5.includes('Or host a one-off event'), 'empty state no longer offers a one-off event');
  assert.ok(!p5.includes("${ghost('Host an event', 'clhost', { icon: 'plus' })}"), 'Club page bottom has only Start a community');
  assert.ok(p5.includes("REG.clicks.clhost = () => P8.pickHost();") && p5.includes('export const hostNow = () => P8.pickHost();'));
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes('export async function pickHost()') && p8.includes("openSheet({ t: 'kchostpick' })"));
  assert.ok(p8.includes("if (can.length === 1) { REG.clicks.kcevent({ dataset: { id: can[0].id } }); return; }"), 'one community: straight in');
  assert.ok(p8.includes("Events live inside a community") && p8.includes("btn('Start a community', 'kchostnew'"), 'none: start one');
  assert.ok(read('ui4/shell.js').includes("{sub:'In one of your communities'}"));
});

test('inside a community: owners and admins see Event on every tab', () => {
  const p8 = read('ui4/p8.js');
  assert.ok(p8.includes("${canHost(c) ? pill('calendar', 'Event', 'kcevent', 'kf-btn-text') : ''}"), 'v5.6.1: anyone allowed to host');
  assert.ok(!p8.includes("mod && !own ? small('New event'"), 'the owner is no longer left out on Feed');
});

test('hosting from a community starts from its kind, offers its usual spot in one tap (v5.8.0), and names it', () => {
  const p8 = read('ui4/p8.js'), p5h = read('ui4/p5h.js');
  assert.ok(p8.includes('H.startHosting({ forClub: c.id, club: clubSeed(c) })'));
  assert.ok(p8.includes("place: d.place || '', plat: d.plat, plng: d.plng"));
  assert.ok(p8.includes("if (!ks.det[c.id]) ks.det[c.id] = await fb().get(`${P(c.id)}/private/detail`)"), 'meeting point loads when hosting from +');
  assert.ok(p5h.includes("if (o && o.club) {") && p5h.includes("areaName: k.area || '', place: k.place || '' };") && p5h.includes('REG.clicks.clhspot'));
  assert.ok(p5h.includes("' · For <b>' + esc(cs.forClubName) + '</b>'"));
  assert.ok(p5h.includes("toast(fcName ? 'Your event is live in ' + fcName + '.'"));
});

test('event page says which community it is part of; Your events opens where your events are', () => {
  const p5 = read('ui4/p5.js'), p8 = read('ui4/p8.js');
  assert.ok(p8.includes('export const communityOf = eid =>') && p5.includes('Part of ${esc(kc.name)}'));
  assert.ok(p5.includes("${lockMo ? lockHTML : actionBlock(h, s, det)}${partOf}"), 'v5.6.1: members-only lock replaces the join button');
  assert.ok(p5.includes("if (!cs.mpicked && (b.clubs.length || !b[cs.mseg].length))") && p5.includes('cs.mpicked = true;'));
});
