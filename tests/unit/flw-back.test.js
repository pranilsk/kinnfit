// D-18 (+ D-01 re-arm): Back, Esc and the X button now share one closeTopLayer(). Back on a dirty new post asks first; Back on
// the first-run targets sheet does not throw it away; Back while an account deletion runs keeps the Back guard armed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../../src/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function lift(head) {
  const i = app.indexOf(head); if (i < 0) throw new Error('not found: ' + head);
  let j = app.indexOf('{', i + head.length - 1), d = 0;
  for (; j < app.length; j++) { if (app[j] === '{') d++; else if (app[j] === '}' && --d === 0) break; }
  return app.slice(i, j + 1);
}
function make(sheet, { dirty = false, discard = false } = {}) {
  const log = [];
  const ctx = {
    view: { sheet, confirm: null, fmenu: false, hmenu: false }, log,
    renderLayer: () => log.push('layer'), render: () => log.push('render'), readWinForm: () => {}, stopTmr: () => log.push('stopTmr'),
    askCancelPost: () => log.push('askCancel'),
    P2: { composeDirty: () => dirty, confirmDiscard: async () => { log.push('asked'); return discard; } },
  };
  vm.createContext(ctx); vm.runInContext(lift('async function closeTopLayer(') + '\nthis.f=closeTopLayer;', ctx); return ctx;
}

test('Back on a dirty new post asks; keeping it leaves the sheet open, discarding closes it', async () => {
  let c = make({ type: 'achieve' }, { dirty: true, discard: false });
  assert.equal(await c.f(), true); assert.ok(c.log.includes('asked')); assert.equal(c.view.sheet.type, 'achieve');
  c = make({ type: 'achieve' }, { dirty: true, discard: true });
  await c.f(); assert.equal(c.view.sheet, null);
});
test('Back on the first-run targets sheet does not close it', async () => {
  const c = make({ type: 'onboard' });
  assert.equal(await c.f(), true, 'Back is used up'); assert.equal(c.view.sheet.type, 'onboard');
});
test('a confirm box closes before its sheet; menus close; a timer stops; posting asks', async () => {
  let c = make({ type: 'profile' }); c.view.confirm = { t: 1 };
  await c.f(); assert.equal(c.view.confirm, null); assert.equal(c.view.sheet.type, 'profile', 'sheet stays for the next Back');
  await c.f(); assert.equal(c.view.sheet, null);
  c = make({ type: 'timer' }); await c.f(); assert.ok(c.log.includes('stopTmr')); assert.equal(c.view.sheet, null);
  c = make({ type: 'achieve', posting: true }); await c.f(); assert.ok(c.log.includes('askCancel')); assert.ok(c.view.sheet);
  c = make(null); c.view.hmenu = true; assert.equal(await c.f(), true); assert.equal(c.view.hmenu, false);
  c = make(null); assert.equal(await c.f(), false, 'nothing open');
});
test('Back, Esc and X all use closeTopLayer; Back re-arms while deleting (source)', () => {
  const pop = lift('function onPopBack(');
  assert.ok(pop.includes('if(deleting){armBack();return;}'), 'D-01: Back stays guarded during deletion');
  assert.ok(!/view\.confirm=null;view\.sheet=null;view\.fmenu=false/.test(pop), 'no direct sheet wipe in onPopBack');
  assert.equal(pop.split('closeTopLayer()').length - 1, 2);
  assert.ok(app.includes("if(a==='closesheet'){ if(b.classList.contains('sheet-back')&&e.target!==b) return; await closeTopLayer('x'); return; }"));
  const esc = app.slice(app.indexOf("window.addEventListener('keydown',e=>{if(e.key==='Escape'&&view.hmenu)"));
  assert.ok(esc.slice(0, esc.indexOf('\n')).includes('closeTopLayer()'));
});
