// v5.2.2: fixes from the 18 Dec 2026 live bug report and the "one object, one place" report.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

test('Track updates after a logger closes: closing a page always redraws the main screen', () => {
  assert.ok(read('app.js').includes('onPageClose(()=>{ pendingMain=false; render(); });'));
});
test('Club: area saves queue in order, a refused search saves the area again and retries once, and the message only blames the connection when offline', async () => {
  const x = read('ui4/p5x.js');
  assert.ok(x.includes('cellsQ = cellsQ.catch(() => {}).then(() => fb().set(') && x.includes('export async function listInCells('));
  assert.ok(x.includes("listInCells(cells, 'huddles'") && read('ui4/p8.js').includes("X.listInCells(cells, 'clubs'"));
  assert.ok(x.includes("if (cs.loading) { cs.again = true; return; }") && read('ui4/p8.js').includes('if (ks.loading) { ks.again = true; return; }'));
  assert.ok(x.includes("online() ? 'Couldn’t load ' + what + '. Try again.'"));
  assert.ok(read('ui4/p5.js').includes("cellsKey: '', cellsWant: '',"), 'sign-out forgets the saved area');
});
test('Club starts where the phone is when location was already allowed (no new prompt)', () => {
  const x = read('ui4/p5x.js');
  assert.ok(x.includes("P.query({ name: 'geolocation' })") && x.includes("p.state === 'granted'"));
});
test('sleep starts with the last times logged (or 23:00 to 07:00); weight starts with the last weight', () => {
  const f = read('ui4/p3f.js');
  assert.ok(f.includes("bed: det.bed || (last ? last.bed : '23:00'), wake: det.wake || (last ? last.wake : '07:00')"));
  assert.ok(f.includes('(prevWeight(k) ? r1(prevWeight(k).kg) : \'\')'));
});
test('a run starts by itself after 5 seconds instead of asking about weak GPS', () => {
  assert.ok(read('ui4/p3r.js').includes("if (Date.now() - run.findStart > 5000) { startTiming(null); return; }"));
});
test('Share never fails silently, and an empty comment says what to do', () => {
  const a = read('app.js'); assert.ok(a.includes("toast('Your username is @'+(S.username||'')+'. Share it so friends can add you.')"));
  assert.ok(read('ui4/p2.js').includes("if(!text){k.err='Write a comment first.'"));
});
test('no refused calls: no Discover copy (and no delete before it), no read of a request that is not there', () => {
  const p2 = read('ui4/p2.js'); assert.ok(p2.includes('export async function publishDiscover(){ return; }'));
  assert.ok(!read('ui4/p4.js').includes("fb.get('requests/' + uid + '_' + me)"));
});
test('one object, one place: no second comment count, my communities not again in near-you, one Chat and one Calendar on an event', () => {
  assert.ok(!read('ui4/feed.js').includes("class=\"k-postcount kf-psum-btn\""));
  assert.ok(read('ui4/p8.js').includes('near = nearClubs().filter(c => !mineIds.has(c.id))'));
  const p5 = read('ui4/p5.js'); assert.ok(!p5.includes("pill('chat', 'Chat', 'clchat'") && !p5.includes("pill('calendar', 'Calendar', 'clcal'"));
});
test('privacy page: birthday no longer says off by default; Discover copies stopped', () => {
  const p = read('privacy.html'); assert.ok(!p.includes('“Show my birthday” (off by default)')); assert.ok(p.includes('No new copies are made since 18 December 2026'));
});
