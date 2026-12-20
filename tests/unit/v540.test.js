// v5.4.0 (owner, 19 Dec 2026): no Crew | Communities switch anywhere. Kin is one feed (friends and your communities),
// Club is communities only, and Crew moved to Chats behind a "Your crew" button. The look of every screen is unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = new URL('../../src/', import.meta.url);
const read = f => readFileSync(new URL(f, SRC), 'utf8').replace(/\r\n/g, '\n');

test('Kin: no switch; friends and community posts are one feed, newest first', () => {
  const p2 = read('ui4/p2.js');
  assert.ok(!p2.includes('A.nav.kinSegHTML(') && !p2.includes("k.seg==='communities'"), 'no Crew | Communities switch on Kin');
  assert.ok(p2.includes('.concat(mix.items.map(x=>({at:x.at,html:()=>x.html}))).sort((a,b)=>b.at-a.at)'), 'mixed by time');
  assert.ok(p2.includes('&&!mix.items.length) body+=F.quietDayHTML()'), 'a quiet friends day still shows community posts');
  const nav = read('ui6/nav.js');
  assert.ok(nav.includes('export function communityMix()') && nav.includes("if (!ids.length) return { head: '', items: [] };"));
});

test('Club: communities only; no switch while Pods is off; an old Crew choice opens Communities', async () => {
  const SH = await import('../../src/ui4/shell.js');
  assert.equal(SH.clubSegHTML('clubs', false), '');
  assert.ok(!SH.clubSegHTML('pods', true).includes('Crew'));
  const app = read('app.js');
  assert.ok(!app.includes("if(seg==='crew') return P4.crewPage('',true)"), 'Club never draws Crew');
});

test('Chats: a "Your crew" button opens the same crew list; back and the Chats tab return to chats', () => {
  const p4 = read('ui4/p4.js'), app = read('app.js');
  assert.ok(p4.includes('<b>Your crew</b>') && p4.includes("act('crewin')") && p4.includes('M.chatsBody(crewRow)'));
  assert.ok(p4.includes("if (onChats && st.crew) return backHeadHTML({ title: 'Your crew', backLabel: 'Back to chats'") && p4.includes('crewBody()}</div>`;'), 'the same Crew list');
  assert.ok(p4.includes("REG.clicks.crewout = () => { st.crew = false;") && p4.includes("if (st.crew && A().view.tab === 'chats') { st.crew = false;"));
  assert.ok(app.includes("else if(t==='friends'){view.tab='chats';P4.openCrew();}"), 'old links to Crew open it in Chats');
  assert.ok(app.includes("if(b.dataset.tab==='chats'&&view.tab==='chats'&&P4.crewOpen()){P4.closeCrew();render();"));
});

test('v5.4.1: friend requests count on Chats, not Club (v5.5: on the top-left Chats icon)', () => {
  const app = read('app.js'), p4 = read('ui4/p4.js');
  assert.ok(app.includes('K.tabBarHTML(view,{club:0})') && app.includes('K.headerIconsHTML(view,unreadNotifs(),meInfo(),unreadCount()+social.reqIn.length,left)'));
  assert.ok(p4.includes("${inn}${inn === 1 ? ' request' : ' requests'}"), 'the Your crew row says requests, not "new"');
  assert.ok(read('ui4/p2.js').includes("cards=A.blr.kinCardsHTML({uid:u.uid,online:online(),seg:'all'});"), 'Kin cards drawn once');
});
