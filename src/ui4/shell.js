// KinnFit 4.0 navigation shell: bottom tabs Home, Crew, + Log, Clubs, You and the Log sheet.
// Pure markup helpers. app.js keeps the view state and the click handler (data-act="tab" / "quick").
import {icon} from './icons.js';
import {esc} from './core/format.js';

// Which of the five tabs is current, from the app's own view.tab. Alerts is reached from the bell, so no tab is active there.
export function activeTabId(view){
  const t=view.tab;
  if(t==='home') return 'home';
  if(t==='chats'||t==='friends'||(t==='people'&&view.clubSeg==='crew')) return 'crew';
  if(t==='people'||t==='clubs') return 'clubs';
  if(t==='alerts'||t==='notfound') return '';
  return 'you';
}
const cnt=n=>n>9?'9+':String(n);
// badges = {crew: number, home: number}
export function tabBarHTML(view,badges){
  const cur=activeTabId(view), b=badges||{};
  const tab=(id,label,ic,go,n)=>{
    const on=cur===id, name=label+(n?`, ${cnt(n)} new`:'');
    return `<button type="button" class="k-tab" data-act="tab" data-tab="${go}" aria-label="${esc(name)}"${on?' aria-current="page"':''}><span class="k-tab-ic">${icon(ic,24,{filled:on&&ic!=='map-pin'})}</span><span>${esc(label)}</span>${n?`<span class="k-badge" aria-hidden="true">${cnt(n)}</span>`:''}</button>`;
  };
  return tab('home','Home','home','home',b.home)+tab('crew','Crew','users','friends',b.crew)
    +`<button type="button" class="k-tab k-tab--log" data-act="quick" aria-label="Log: food, workout, run, weight, water, sleep or a win" aria-haspopup="dialog"><span class="k-tab-ic">${icon('plus',28)}</span><span>Log</span></button>`
    +tab('clubs','Clubs','map-pin','clubs',0)+tab('you','You','user','me',0);
}
// The "You" area keeps Profile and the old Track views as segments, so nothing is lost.
export function youSegHTML(current){
  const seg=[['profile','Profile'],['today','Today'],['food','Food'],['gym','Gym'],['progress','Progress']];
  return `<div class="k-seg is-scroll" role="tablist" aria-label="You">${seg.map(s=>`<button type="button" role="tab" aria-selected="${current===s[0]}" data-act="youseg" data-seg="${s[0]}">${s[1]}</button>`).join('')}</div>`;
}
// Crew has two segments: Friends (requests, crew, add) and Chats (DMs, groups, plans).
export function crewSegHTML(current,unread){
  return `<div class="k-seg" role="tablist" aria-label="Crew"><button type="button" role="tab" aria-selected="${current==='friends'}" data-act="tab" data-tab="friends">Friends</button><button type="button" role="tab" aria-selected="${current==='chats'}" data-act="tab" data-tab="chats">Chats${unread?` <span class="k-badge" aria-label="${unread} unread">${cnt(unread)}</span>`:''}</button></div>`;
}
// Header icons: Chats and Alerts (the bell). Badge numbers are part of the accessible name.
export function headerIconsHTML(view,chatUnread,alertN){
  const btn=(go,label,ic,n,on)=>`<button type="button" class="k-iconbtn" data-act="tab" data-tab="${go}" aria-label="${label}${n?', '+cnt(n)+' new':''}"${on?' aria-current="page"':''}>${icon(ic,24)}${n?`<span class="k-badge" aria-hidden="true">${cnt(n)}</span>`:''}</button>`;
  return `<span class="k-topbtns">${btn('chats','Chats','chat',chatUnread,view.tab==='chats')}${btn('alerts','Notifications','bell',alertN,view.tab==='alerts')}</span>`;
}
// The centre Log sheet (inner HTML). Every tile routes to an existing logging screen through data-act.
export function logSheetHTML(){
  const tile=(act,q,bg,ic,title,sub)=>`<button type="button" class="k-logtile" data-act="${act}"${q?` data-q="${q}"`:''} style="background:var(--k-${bg})">${icon(ic,28)}<span>${esc(title)}<small>${esc(sub)}</small></span></button>`;
  return `<h2 id="logtitle">What do you want to log?</h2>
    <div class="k-loggrid">
      ${tile('quickgo','food','peach','food','Food','What did you eat?')}
      ${tile('quickgo','gym','lav','dumbbell','Workout','Sets and reps')}
      ${tile('runfromquick','','volt','run','Run','Track with GPS')}
      ${tile('quickgo','activity','sky','timer','Activity','Walk, class or sport')}
      ${tile('quickgo','weight','volt','scale','Weight','Today’s weigh-in')}
      ${tile('quickgo','water','sky','drop','Water','Glasses today')}
      ${tile('quickgo','sleep','lav','moon','Sleep','Hours last night')}
      ${tile('quickgo','win','peach','trophy','Share a win','Your crew will see it')}
    </div>
    <div class="k-list" style="margin-top:12px">
      <button type="button" class="k-row is-link" data-act="opentimer">${icon('timer',22)}<span class="k-row-main">Timer<small>For any exercise</small></span><span class="k-row-end">${icon('chevron',20)}</span></button>
      <button type="button" class="k-row is-link" data-act="openchallenges">${icon('target',22)}<span class="k-row-main">Challenges<small>Levels 1 to 100</small></span><span class="k-row-end">${icon('chevron',20)}</span></button>
    </div>`;
}
