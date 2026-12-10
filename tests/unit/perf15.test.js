// Speed programme 1.5: the "Saving…" status redraws the whole screen at most once per save. It used to redraw when saving started and
// again when it finished. Now: saving starts with no pill on screen -> one redraw so "Saving…" appears (as before); a pill already on screen
// is patched in place; saving finishes -> the pill is removed in place, no redraw. The handler is read straight from src/app.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8');
const one = (name) => { const a = SRC.indexOf('function ' + name + '('); assert.ok(a >= 0, name + ' is in app.js'); return SRC.slice(a, SRC.indexOf('\n', a)); };

// Like the app: the pill is in the markup only while something is saving (header() -> syncText()).
function setup({ pill = false, online = true } = {}) {
  const mkPill = () => ({ textContent: 'Saving…', removed: false, remove() { this.removed = true; ctx.pillEl = null; } });
  const ctx = {
    pendingWrites: 0, online, view: { screen: 'app' }, renders: 0, p3: 0, pillEl: pill ? mkPill() : null,
    render() { ctx.renders++; ctx.pillEl = ctx.syncText() ? mkPill() : null; }, P3: { onPending() { ctx.p3++; } },
    document: { querySelector: (s) => (s === '.syncpill' ? ctx.pillEl : null) },
  };
  vm.runInNewContext(one('syncText') + '\n' + one('syncPill') + '\n' + one('onSaving'), ctx);
  return ctx;
}

test('1.5: one save = one redraw: "Saving…" appears when it starts, and goes away in place when it ends', () => {
  const c = setup();
  c.onSaving(1); assert.equal(c.renders, 1); assert.equal(c.pillEl && c.pillEl.textContent, 'Saving…');
  const pill = c.pillEl;
  c.onSaving(2); assert.equal(c.renders, 1, 'more saves while saving: nothing');
  c.onSaving(0); assert.equal(c.renders, 1, 'the end of a save does not redraw'); assert.equal(pill.removed, true);
  assert.equal(c.p3, 3, 'the Food/Gym/Run sync chip is still told every time');
});
test('1.5: a pill already on screen (the click handler redrew after the save began) is patched, not redrawn', () => {
  const c = setup({ pill: true });
  c.onSaving(1); assert.equal(c.renders, 0); assert.equal(c.pillEl.textContent, 'Saving…');
  c.onSaving(0); assert.equal(c.renders, 0); assert.equal(c.pillEl, null);
});
test('1.5: offline, the banner counts the saved-up logs, so it is still redrawn when saving starts or ends', () => {
  const c = setup({ online: false });
  c.onSaving(1); c.onSaving(3); c.onSaving(0); assert.equal(c.renders, 2);
});
test('1.5: the app uses it', () => {
  assert.match(SRC, /fb\.onPending\(onSaving\)/);
});
