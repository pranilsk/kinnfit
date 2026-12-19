// v5.8.0 (owner's voice request): whole-meal food log, no automatic location, smoother map, Your clubs, Create rows, profile sides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { logSheetHTML } from '../../src/ui4/shell.js';
import { goalsRingHTML } from '../../src/ui4/trackday.js';
import { dishRow, nextBox, pickedDishes, MEAL_BOXES, MEAL_MAX } from '../../src/ui4/p3f.js';
import { cleanArea } from '../../src/ui4/bannerui.js';
import { sheetStop } from '../../src/ui4/p5.js';
const read = p => readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a meal opens four dish boxes and moves on to the next empty one', () => {
  assert.equal(MEAL_BOXES, 4); assert.ok(MEAL_MAX > 4);
  const rows = Array.from({ length: 4 }, dishRow); rows[0].food = 'dal';
  assert.equal(nextBox(rows, 0), 1);
  rows[1].food = 'roti'; rows[3].food = 'rice';
  assert.equal(nextBox(rows, 3), 2, 'wraps round to the box left empty');
  rows[2].food = 'curd'; assert.equal(nextBox(rows, 2), -1, 'all full');
  assert.equal(pickedDishes(rows).length, 4);
  assert.notEqual(dishRow(), dishRow(), 'each box is its own');
});
test('one save writes every picked dish, each with its own id, and typed text without a match is not dropped silently', () => {
  const f = read('ui4/p3f.js');
  assert.ok(f.includes("id: k + '-' + now + '-' + i, slot, food: r.food, qty: r.qty") && f.includes('Pick a match for'));
});
test('location is never filled in by itself', () => {
  const p8 = read('ui4/p8.js'), p5h = read('ui4/p5h.js'), p5 = read('ui4/p5.js');
  assert.ok(p8.includes("lat: null, lng: null, areaName: '', place: ''"));
  assert.ok(p5h.includes('if (!g.areaName && !(ev && (ev.originalEvent || ev.kfPan))) return;'), 'the map settling does not pick a place');
  for (const s of [p8, p5h, p5]) assert.ok(!/openBanner\([^;]*\barea:/.test(s), 'banners only get a suggestion');
  assert.equal(cleanArea('  Near  Hebbal, Bengaluru '), 'Hebbal, Bengaluru'); assert.equal(cleanArea(null), ''); assert.equal(cleanArea('x'.repeat(80)).length, 40);
});
test('the map panel stops at the nearest height, or one stop on with a flick', () => {
  const st = { peek: 160, half: 440, full: 780 };
  assert.equal(sheetStop(st, 200, 0, 'peek'), 'peek'); assert.equal(sheetStop(st, 400, 0, 'peek'), 'half'); assert.equal(sheetStop(st, 700, 0, 'half'), 'full');
  assert.equal(sheetStop(st, 200, 0.9, 'peek'), 'half'); assert.equal(sheetStop(st, 760, -0.9, 'full'), 'half'); assert.equal(sheetStop(st, 150, -0.9, 'peek'), 'peek');
});
test('Create: Post and Story are two wide buttons, the rest sit four to a row', () => {
  const h = logSheetHTML({ online: true }); assert.equal((h.match(/class="kx-wide /g) || []).length, 2);
  assert.ok(read('mono.css').includes('.kx-four{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))'));
});
test('Your clubs has Clubs beside the four event lists; a failed load is not "No communities"', () => {
  const p5 = read('ui4/p5.js');
  assert.ok(p5.includes("[['clubs', 'Clubs'], ['going', 'Going'], ['hosting', 'Hosting'], ['requested', 'Requested'], ['past', 'Past']]"));
  assert.ok(p5.includes('(cs.err || P8.nearErr()) && !cs.rows.length') && p5.includes('P8.loadNear(true); };'));
});
test('profile has Posts and Communities and no Share; Share lives in Settings; Track uses the sage colour', () => {
  const a = read('app.js');
  assert.ok(a.includes("ptab('posts','Posts')") && a.includes("ptab('clubs','Communities')") && !a.includes('data-act="shareuser"'));
  assert.ok(read('ui4/settings.js').includes('Share my profile'));
  assert.ok(goalsRingHTML([{ label: 'Water', done: true }], '').includes('class="is-fill"') && read('mono.css').includes('.kx-dayring .is-fill{stroke:var(--kf-sage)}'));
});
