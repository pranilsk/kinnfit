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
  if(t==='chats') return 'chats';
  return '';
}
// The app route each tab opens.
export const TAB_ROUTE={kin:'home',club:'people',track:'track',chats:'chats'};
const cnt=n=>n>9?'9+':String(n);
// Inner markup of the #tabs nav (the nav element itself is in index.html). badges = {club, chats}.
export function tabBarHTML(view,badges){
  const b=badges||{};
  return kfTabBar(activeTabId(view),{badges:{club:b.club|0,chats:b.chats|0},act:id=>`data-act="tab" data-tab="${TAB_ROUTE[id]}"`,
    plusAct:'data-act="quick" aria-haspopup="dialog"'}).replace(/^<nav[^>]*>/,'').replace(/<\/nav>$/,'');
}
// Header actions on every tab root: bell (Inbox, with badge) and your avatar (Profile).
// me = {uid, name, photo}.
export function headerIconsHTML(view,alertN,me){
  const m=me||{}, n=alertN|0;
  return `<div class="kf-tabhead-act">${kfIconBtn({icon:'bell',label:n?`Inbox, ${cnt(n)} new`:'Inbox',act:`data-act="tab" data-tab="alerts"${view.tab==='alerts'?' aria-current="page"':''}`,badge:n})}<button type="button" class="kf-tabhead-me kf-press" data-act="tab" data-tab="me" aria-label="Profile"${view.tab==='me'?' aria-current="page"':''}>${kfAvatar({name:m.name,uid:m.uid,photo:m.photo,size:'s',decorative:true})}</button></div>`;
}
// Tab root header. page: kin | club | track | chats | profile. eyebrow: date or area. actionsHTML replaces the bell + avatar.
export function tabHeadHTML(o){
  const page=['kin','club','track','chats','profile'].includes(o.page)?o.page:'kin';
  return `<header class="kf-tabhead" data-page="${page}"><div class="kf-tabhead-text">${o.eyebrow?`<p class="kf-eyebrow">${esc(o.eyebrow)}</p>`:''}<h1 class="t-large" tabindex="-1">${esc(o.title)}</h1></div>${o.actionsHTML||''}</header>`;
}
// Club tab: Crew | Clubs. Routes through the existing friends / clubs tab aliases (normTab sets view.clubSeg).
export function clubSegHTML(current){
  return kfSeg({options:[['crew','Crew'],['clubs','Communities']],selected:current,label:'Club',act:v=>`data-act="tab" data-tab="${v==='crew'?'friends':'clubs'}"`});
}
// Offline banner (spec 46). pending = writes Firestore has queued on this phone.
export function offlineBannerHTML(pending){
  const n=pending|0;
  return `<div class="kf-banner kf-tint--butter kf-offline" role="status">${i3d('signal',24)}<p><b>You’re offline</b><br>${n?`${n} ${n===1?'log':'logs'} will sync when you’re back.`:'Anything you log is saved on this phone and syncs when you’re back.'}</p></div>`;
}
// Track chips: Today · Food · Gym · Progress. Food and Gym open the existing P3 logging screens.
export function trackSegHTML(current){
  const c=(v,label,act)=>kfChip({label,selected:current===v,act});
  return kfChipRow(
    c('today','Today','data-act="youseg" data-seg="today"')
    +c('food','Food','data-act="k3" data-k3="log" data-q="food"')
    +c('gym','Gym','data-act="k3" data-k3="log" data-q="gym"')
    +c('progress','Progress','data-act="youseg" data-seg="progress"'),'Track');
}
// The Create sheet (v5.0 Monochrome, Figma 5.1): the only place to start anything. Four groups of tiles:
// TRACK (Run/walk, Workout, Activity, Timer), LOG (Food, Water, Sleep, Weight), SHARE (Story, Post),
// TOGETHER (Plan, Event, Challenge, Community). Logging tiles route to the P3 screens (data-act="k3" data-k3="log").
// state = {workout, run, online}: a workout or run in progress shows a Resume line at the top; sharing needs internet.
export function logSheetHTML(state){
  const st=state||{}, off=st.online===false;
  const tile=(ic,label,act,o)=>`<button type="button" class="kf-ctile kf-press"${o&&o.off?' aria-disabled="true"':''}${o&&o.dis?' disabled':''} ${act}>${icon(ic,24)}<span>${esc(label)}</span>${o&&o.sub?`<span class="sr">, ${esc(o.sub)}</span>`:''}</button>`;
  const log=q=>`data-act="k3" data-k3="log" data-q="${q}"`;
  const group=(name,tiles)=>`<h3 class="kf-cgroup">${name}</h3><div class="kf-cgrid">${tiles}</div>`;
  const live=st.workout?['Workout running','gym','Back to your workout']:st.run?['Run running','run','Back to your run']:null;
  return `<div class="kf-create"><div class="kf-create-head"><h2 id="logtitle" class="t-title2" tabindex="-1">Create</h2><button type="button" class="kf-iconbtn kf-press kf-create-x" data-act="closesheet" aria-label="Close">${icon('close',22)}</button></div>
    ${live?`<button type="button" class="kf-create-live kf-press" ${log(live[1])} aria-label="${esc(live[2])}"><i aria-hidden="true"></i><span>${esc(live[0])}</span><b>Resume</b></button>`:''}
    ${group('Track',
      tile('run','Run / walk',log('run'),{sub:st.run?'Back to your run':'GPS route, pace and distance'})
      +tile('dumbbell','Workout',log('gym'),{sub:st.workout?'Back to your workout':'Sets and reps'})
      +tile('flame','Activity',log('activity'),{sub:'A walk, class or sport you already did'})
      +tile('timer','Timer','data-act="opentimer"'))}
    ${group('Log',
      tile('food','Food',log('food'))+tile('water','Water',log('water'))+tile('moon','Sleep',log('sleep'))+tile('weight','Weight',log('weight')))}
    ${group('Share',
      tile('camera','Story','data-act="k2" data-k2="storycam"',{dis:off,sub:off?'Needs internet':''})
      +tile('edit','Post','data-act="k2" data-k2="compose"',{dis:off,sub:off?'Needs internet':''})
      +tile('trophy','Win',log('win'),{off,sub:off?'Needs internet':'Share a win with your crew'}))}
    ${group('Together',
      tile('calendar','Plan','data-act="tab" data-tab="chats"',{sub:'Pick a chat, then make a plan'})
      +tile('pin','Event','data-act="k3" data-k3="clhost"')
      +tile('sparkle','Challenge','data-act="openchallenges"')
      +tile('users','Community','data-act="k3" data-k3="kcnew"'))}</div>`;
}
