// v5.5.1 (owner, 19 Dec 2026): Chats top left on Kin only. Club: Your clubs (big picture cards) top left, no search icon.
// Track: History (calendar) top left. Profile: Edit profile top left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('top left per tab: Chats on Kin only, Your clubs on Club, History on Track', async () => {
  const app = read('app.js');
  assert.ok(app.includes("const left=view.tab==='people'?P5.yourClubsBtnHTML():view.tab==='track'?KF.kfIconBtn({icon:'calendar',label:'History'") && app.includes(":view.tab==='home'?null:'';"));
  assert.ok(app.includes("return tabHead('Track','')+offlineBanner()"), 'History is not repeated on the right');
  const SH = await import('../../src/ui4/shell.js');
  assert.ok(SH.headerIconsHTML({ tab: 'home' }, 0, {}, 1).includes('kf-tabhead-chats'));
  assert.ok(!SH.headerIconsHTML({ tab: 'track' }, 0, {}, 1, '').includes('Chats'), 'no Chats off Kin');
});

test('Club: no header search icon, the box is always in the bar; Your clubs lists big picture cards', () => {
  const p5 = read('ui4/p5.js'), p8 = read('ui4/p8.js'), css = read('mono.css');
  assert.ok(p5.includes("const head = A().clubHead('');") && p5.includes('${P8.searchBoxHTML()}${areaI}${filtI}${view}'));
  assert.ok(p5.includes("export const yourClubsBtnHTML = () =>") && p5.includes("act('clseg', { v: cs.seg === 'mine' ? 'discover' : 'mine' })"));
  assert.ok(!p5.includes('P8.ringsHTML(nMine)'), 'the Yours row left the page');
  assert.ok(p8.includes('<ul class="kc-mycards" role="list">') && p8.includes("CV.cardCoverHTML(c.cover, 'kf-ccard-art has-cover')") && p8.includes('Request sent'));
  assert.ok(css.includes('.kc-mycards .kf-ccard{width:100%}') && css.includes('.kc-mycards .kf-ccard-art{height:160px}'));
  assert.ok(p8.includes("${ks.q ? `<button type=\"button\" class=\"kf-csearch-x\""), '× only when there is something to clear');
  assert.ok(p8.includes("const el = document.getElementById('kcq'); if (el) el.value = ''; X.redraw(); };"), '× empties the box itself');
});

test('Profile: Edit profile top left, not repeated as a pill', () => {
  const app = read('app.js');
  assert.ok(app.includes("KF.kfIconBtn({icon:'edit',label:'Edit profile',act:'data-act=\"sheet\" data-sheet=\"profile\"',className:'kf-tabhead-chats'})"));
  assert.ok(!app.includes('data-sheet="profile">Edit profile</button>'));
});
