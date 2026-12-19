// KinnFit navigation shell (v2 reskin, C1): floating tab bar Kin · Club · (+) · Track · Chats, the tab root header
// (eyebrow + Large Title, bell → Inbox, avatar → Profile), the Track chips and the Plus (Log) sheet.
// Pure markup helpers. app.js keeps the view state and the click handler (data-act="tab" / "quick").
// Routes are unchanged: Kin = view.tab 'home', Club = 'people' (Crew | Clubs), Track = 'track', Chats = 'chats',
// Inbox = 'alerts', Profile = 'me'.
import {icon} from './icons.js';
import {i3d} from './art.js';
import {esc} from './core/format.js';
import {kfTabBar, kfSeg, kfIconBtn, kfAvatar, kfChip, kfChipRow, kfGrabber, kfSection, kfRow, kfList, kfTile} from './kf.js';

// Which tab is current, from the app's own view.tab. Inbox and Profile live in the header, so no tab is active there.
export function activeTabId(view){
  const t=view.tab;
  if(t==='home') return 'kin';
  if(t==='people'||t==='friends'||t==='clubs') return 'club';
  if(t==='track'||t==='today'||t==='progress') return 'track';
  if(t==='me') return 'me'; // v5.5: Profile is a tab; Chats lives in the header
  return '';
}
// The app route each tab opens.
export const TAB_ROUTE={kin:'home',club:'people',track:'track',me:'me'};
const cnt=n=>n>9?'9+':String(n);
// Inner markup of the #tabs nav (the nav element itself is in index.html). badges = {club, chats}.
export function tabBarHTML(view,badges){
  const b=badges||{};
  return kfTabBar(activeTabId(view),{badges:{club:b.club|0},act:id=>`data-act="tab" data-tab="${TAB_ROUTE[id]}"`,
    plusAct:'data-act="quick" aria-haspopup="dialog"'}).replace(/^<nav[^>]*>/,'').replace(/<\/nav>$/,'');
}
// Header actions on every tab root: your photo (Profile) and the bell (Inbox, with badge).
// v6 nav: photo first (it sits left, 44 px), the bell last (right, 44 px), on Kin, Club, Track and Chats alike (spec navigation).
// me = {uid, name, photo}.
// v5.5 (owner, 19 Dec): Chats (with unread messages and friend requests) sits top left instead of your photo; Profile is a tab.
export function chatsBtnHTML(view,chatN){
  const c=chatN|0;
  return kfIconBtn({icon:'chats',label:c?`Chats, ${c>9?'more than 9':c} new`:'Chats',act:`data-act="tab" data-tab="chats"${view.tab==='chats'?' aria-current="page"':''}`,badge:c,className:'kf-tabhead-chats'});
}
// v5.5.1 (owner): Chats top left on Kin only. Other tabs pass their own left button (Club: Your clubs, Track: History).
export function headerIconsHTML(view,alertN,me,chatN,left){
  const n=alertN|0;
  return `<div class="kf-tabhead-act">${left!=null?left:chatsBtnHTML(view,chatN)}${kfIconBtn({icon:'bell',label:n?`Inbox, ${cnt(n)} new`:'Inbox',act:`data-act="tab" data-tab="alerts"${view.tab==='alerts'?' aria-current="page"':''}`,badge:n,className:'kf-tabhead-bell'})}</div>`;
}
// Tab root header. page: kin | club | track | chats | profile. eyebrow: date or area. actionsHTML replaces the bell + avatar.
export function tabHeadHTML(o){
  const page=['kin','club','track','chats','profile'].includes(o.page)?o.page:'kin';
  return `<header class="kf-tabhead" data-page="${page}"><div class="kf-tabhead-text">${o.eyebrow?`<p class="kf-eyebrow">${esc(o.eyebrow)}</p>`:''}<h1 class="t-large" tabindex="-1">${esc(o.title)}</h1></div>${o.actionsHTML||''}</header>`;
}
// Club tab: Communities | Crew, and Communities | Pods | Crew when Pods is on (v6 nav, CORE-02).
// Routes through the existing friends / clubs tab aliases (normTab sets view.clubSeg); pods → view.clubSeg 'pods'.
export function clubSegHTML(current,pods){
  // v5.4 (owner, 19 Dec): Crew moved to Chats; Club is communities only, so the switch shows only when Pods is on.
  if(!pods) return '';
  const opts=[['clubs','Communities'],['pods','Pods']];
  return kfSeg({options:opts,selected:current==='pods'&&!pods?'clubs':current,label:'Club',act:v=>`data-act="tab" data-tab="${v==='crew'?'friends':v==='pods'?'pods':'clubs'}"`});
}
// Offline banner (spec 46). pending = writes Firestore has queued on this phone.
export function offlineBannerHTML(pending){
  const n=pending|0;
  return `<div class="kf-banner kf-tint--butter kf-offline" role="status">${i3d('signal',24)}<p><b>You’re offline</b><br>${n?`${n} ${n===1?'log':'logs'} will sync when you’re back.`:'Anything you log is saved on this phone and syncs when you’re back.'}</p></div>`;
}
// Track segment (v5.0, Figma 8.1): Today | Progress. Food and Gym moved to the Create sheet.
export function trackSegHTML(current){
  return kfSeg({options:[['today','Today'],['progress','Progress']],selected:current==='progress'?'progress':'today',label:'Track',act:v=>`data-act="youseg" data-seg="${v}"`});
}
// The Create sheet (v6 nav, CORE-03, spec LOG-00 merged in): one sheet of 44 px circles in three groups.
// SHARE (Post, Story), LOG (Water, Food, Workout, Run, Sleep, Activity, Weight, Timer), TOGETHER (Plan, Event, Challenge,
// Community, then any tiles the Bengaluru features add: createTiles() is empty while their switches are off).
// Logging circles route to the P3 loggers (data-act="k3" data-k3="log"). + never navigates: closing returns where you were.
// state = {workout, run, online}: a workout or run in progress shows a Resume line at the top; sharing needs internet.
export function logSheetHTML(state,extra){
  const st=state||{}, off=st.online===false;
  const circ=(ic,label,act,o)=>`<button type="button" class="kf-ccirc kf-press"${o&&o.dis?' disabled':''} ${act}><span class="kf-ccirc-i" aria-hidden="true">${icon(ic,22)}</span><span class="kf-ccirc-l">${esc(label)}</span>${o&&o.sub?`<span class="sr">, ${esc(o.sub)}</span>`:''}</button>`;
  const log=q=>`data-act="k3" data-k3="log" data-q="${q}"`;
  const group=(id,name,circles)=>`<h3 class="kf-cgroup" id="kfcg-${id}">${name}</h3><div class="kf-cgrid kf-cgrid--circ${id==='share'?' kf-cgrid--wide':''}" role="group" aria-labelledby="kfcg-${id}">${circles}</div>`;
  const live=st.workout?['Workout running','gym','Back to your workout']:st.run?['Run running','run','Back to your run']:null;
  const more=(Array.isArray(extra)?extra:[]).filter(t=>t&&t.label&&t.act).map(t=>circ(t.icon||'plus',t.label,t.act)).join('');
  return `<div class="kf-create kf-create--v6"><div class="kf-create-head"><h2 id="logtitle" class="t-title2" tabindex="-1">Create</h2><button type="button" class="kf-iconbtn kf-press kf-create-x" data-act="closesheet" aria-label="Close">${icon('close',22)}</button></div>
    ${live?`<button type="button" class="kf-create-live kf-press" ${log(live[1])} aria-label="${esc(live[2])}"><i aria-hidden="true"></i><span>${esc(live[0])}</span><b>Resume</b></button>`:''}
    ${group('share','Share',
      circ('camera','Post','data-act="k2" data-k2="compose"',{dis:off,sub:off?'Needs internet':''})
      +circ('fire','Story','data-act="k2" data-k2="storycam"',{dis:off,sub:off?'Needs internet':''}))}
    ${off?'<p class="kf-create-off">Sharing needs internet. Logs save on this phone.</p>':''}
    ${group('log','Log',
      circ('water','Water',log('water'))+circ('food','Food',log('food'))
      +circ('dumbbell','Workout',log('gym'),{sub:st.workout?'Back to your workout':''})
      +circ('run','Run',log('run'),{sub:st.run?'Back to your run':''})
      +circ('moon','Sleep',log('sleep'))+circ('pulse','Activity',log('activity'))
      +circ('weight','Weight',log('weight'))+circ('timer','Timer','data-act="opentimer"'))}
    ${group('together','Together',
      circ('calendar','Plan','data-act="kc" data-kc="planpick"',{sub:'Pick who it’s with, then make a plan'})
      +circ('pin','Event','data-act="kc" data-kc="clhost"',{sub:'In one of your communities'})
      +circ('trophy','Challenge','data-act="kc" data-kc="chcreate"',{sub:'Start a new challenge'})
      +circ('users','Community','data-act="kc" data-kc="kcnew"')+more)}</div>`;
}
