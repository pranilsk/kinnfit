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
// The Plus sheet (inner HTML, inside the app's bottom sheet). Tiles and rows route to the P3 logging screens
// (data-act="k3" data-k3="log"). state = {workout, run, online}: a workout or run in progress reads "Back to your ...";
// sharing a win needs internet (US-013).
export function logSheetHTML(state){
  const st=state||{}, off=st.online===false;
  const tile=(q,tone,art,title,sub)=>`<button type="button" class="kf-logtile kf-tint--${tone} kf-press" data-act="k3" data-k3="log" data-q="${q}">${kfTile(art,tone,'l')}<span class="kf-logtile-text"><span class="kf-logtile-title">${esc(title)}</span><span class="kf-logtile-sub">${esc(sub)}</span></span></button>`;
  const row=(art,tone,title,sub,act)=>kfRow({leading:{art,tone},title,subtitle:sub,act});
  return `<h2 id="logtitle" class="t-title2 kf-logsheet-title">Log something</h2>
    ${kfSection({label:'Log'})}
    <div class="kf-loggrid">
      ${tile('food','peach','curry','Food','What did you eat?')}
      ${tile('gym','rose','dumbbell',st.workout?'Back to your workout':'Workout',st.workout?'It is still running':'Sets and reps')}
      ${tile('weight','sky','scale','Weight','Today’s weigh-in')}
      ${tile('water','sky','drop','Water','Glasses today')}
    </div>
    ${kfList(row('sleepy','lavender','Sleep','Hours last night','data-act="k3" data-k3="log" data-q="sleep"'))}
    ${kfSection({label:'Start moving'})}
    ${kfList(
      row('run','mint',st.run?'Back to your run':'Track a run or walk',st.run?'It is still running':'GPS route, pace and distance','data-act="k3" data-k3="log" data-q="run"')
      +row('notebook','butter','Add a past activity','A walk, class or sport you already did','data-act="k3" data-k3="log" data-q="activity"')
      +row('target','peach','Join a challenge','Levels 1 to 100','data-act="openchallenges"')
      +row('watch','sky','Timer','For any exercise','data-act="opentimer"'))}
    ${kfList(off
      ?`<button type="button" class="kf-row has-sub is-off kf-press" aria-disabled="true" data-act="k3" data-k3="log" data-q="win">${kfTile('trophy','butter')}<span class="kf-row-main"><span class="kf-row-title">Share a win with your crew</span><span class="kf-row-sub">Needs internet</span></span></button>`
      :row('trophy','butter','Share a win with your crew','Your crew will see it','data-act="k3" data-k3="log" data-q="win"'))}`;
}
