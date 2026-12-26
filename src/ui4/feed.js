// KinnFit 4.0 P2: Home, feed and post markup (F2). Pure functions: they take plain data and return HTML strings built from k- components.
// Nothing here touches the DOM, Firebase or app state, so it can be unit tested. User text is always passed through esc().
// Clicks use data-act="k2" data-k2="name" (handled in p2.js); forms use data-k2form="name".
import {icon} from './icons.js';
import {esc,fmt} from './core/format.js';
import {pic} from './core/photo.js';
import {kinni} from './art.js';
import {kfLockup} from './brand.js';
import {tintFor} from './kf.js';

// ---------- audience ----------
// aud on an event: 'crew' (or missing) = owner, friends or a public profile; 'close' = owner + Close friends list; 'me' = owner only.
export const AUD={
  crew:{label:'Crew',icon:'users',help:'Your friends on KinnFit.'},
  close:{label:'Close friends',icon:'star',help:'Only people on your Close friends list.'},
  me:{label:'Only me',icon:'lock',help:'Saved to your profile. Nobody else sees it.'}
};
export const audOf=ev=>(ev&&AUD[ev.aud])?ev.aud:'crew';
export const REACTS=['🔥','💪','👏','🙌'];
export const REACT_NAMES={'🔥':'Fire','💪':'Strong','👏':'Clap','🙌':'Hooray'};
export const SHOUT_PRESETS=['👏 Proud of you!','🔥 You’re on fire this week','💪 Beast mode','🙌 Keep going, you’ve got this','🏃 Let’s train together soon'];
export const NUDGE_PRESETS=['👋 Let’s move today?','🔥 Keep the streak going!','🏃 Walk later? I’m in.'];

// ---------- pure helpers ----------
export function tsMs(v){return v&&typeof v.toMillis==='function'?v.toMillis():v&&typeof v.seconds==='number'?v.seconds*1000:(+v||0);}
// Which body a post shows: photo, run (cardio win), workout (gym, PR, activity), meal, or a plain win.
export function kindOf(ev){
  if(!ev) return 'win';
  if(typeof ev.photo==='string'&&ev.photo.slice(0,11)==='data:image/') return 'photo';
  const t=ev.win&&ev.win.type;
  if(ev.kind==='meal') return 'meal';
  if(['run','swim','cycle','walk'].includes(t)) return 'run';
  if(t==='gym'||ev.kind==='gym'||ev.kind==='pr'||ev.kind==='activity') return 'workout';
  return 'win';
}
export const isWorkout=ev=>{const k=kindOf(ev);return k==='run'||k==='workout'||(k==='photo'&&ev.win&&['run','swim','cycle','walk','gym'].includes(ev.win.type));};
export function filterFeed(list,f){
  if(f==='wins') return list.filter(e=>e.kind==='win');
  if(f==='workouts') return list.filter(isWorkout);
  return list;
}
export function reactionCounts(ev){
  const rx=(ev&&ev.reactions)||{}, counts={}, who=[];
  Object.keys(rx).forEach(u=>{if(rx[u]){counts[rx[u]]=(counts[rx[u]]||0)+1;who.push(u);}});
  return {counts,who,total:who.length};
}
// "Seen by": people other than the owner who opened the post. Times are real or empty, never NaN.
export function seenList(ev,ownerUid){
  const s=(ev&&ev.seen)||{};
  return Object.keys(s).filter(u=>u!==ownerUid).map(u=>({uid:u,at:tsMs(s[u])})).sort((a,b)=>b.at-a.at);
}
export function dateLine(d,names){
  const dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], mn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return dn[d.getDay()]+', '+d.getDate()+' '+mn[d.getMonth()];
}
export function greeting(d,name){
  const h=d.getHours(), g=h<5?'Still up':h<12?'Good morning':h<17?'Good afternoon':h<22?'Good evening':'Good night';
  const first=String(name||'').trim().split(' ')[0];
  return first?g+', '+first:g;
}
// Weekly recap built only from local data. Weight is added only when the person turned it on.
export function buildRecap(d){
  const r={days:d.days||0,mins:d.mins||0,kcalAvg:d.kcalAvg||0,sets:d.sets||0,water:d.water||0,best:d.streak||0};
  if(d.includeWeight&&d.weightChange!=null) r.weightChange=d.weightChange;
  r.empty=!(r.days||r.mins||r.sets);
  return r;
}
// v5.9.0: your last 7 days as one thin line of seven, a short sentence and Share. on: [bool x7], oldest first.
export function weekLineHTML(r,on){
  if(!r||r.empty) return '';
  const facts=[fmt(r.mins)+' min active',r.sets?fmt(r.sets)+' sets':''].filter(Boolean).join(' · ');
  return `<section class="kx-week" aria-label="Your last 7 days"><div class="kx-wk7" aria-hidden="true">${(on||[]).map(x=>`<i${x?' class="is-on"':''}></i>`).join('')}</div>
    <div class="kx-wkline"><p><b>${r.days} of 7 days</b> · ${esc(facts)}</p><button type="button" class="kx-text is-strong" data-act="k2" data-k2="recapopen" aria-haspopup="dialog">Share<span class="sr"> my week</span></button></div></section>`;
}
// The words that leave the phone. Weight goes in only when you switch it on in the share step, every time.
export function weekShareText(r,withWeight){
  return 'My week on KinnFit: '+r.days+' of 7 days logged, '+fmt(r.mins)+' active minutes'+(r.sets?', '+fmt(r.sets)+' gym sets':'')+(withWeight&&r.weightChange!=null?', weight '+(r.weightChange>0?'+':'')+r.weightChange+' kg':'')+'.';
}
export function weekShareHTML(r,o){
  o=o||{};
  return sheet('Share your week',`<p class="kx-quote">${esc(weekShareText(r,o.weightOn))}</p>
    ${o.hasWeight?`<div class="k-row k-row--static k-switchrow"><span class="k-row-main"><span id="k2rw">Include my weight change</span><small>Off unless you turn it on, each time.</small></span><button type="button" class="k-switch" role="switch" aria-checked="${!!o.weightOn}" aria-labelledby="k2rw" data-act="k2" data-k2="recapweight"><i></i></button></div>`:''}
    <button type="button" class="k-btn k-btn--primary" data-act="k2" data-k2="recapshare">${icon(o.canShare?'share':'copy',20)}${o.canShare?'Share':'Copy'}</button>
    <p class="k-help">Nobody sees your week unless you share it.</p>`,'Cancel');
}

// ---------- Home ----------
const skelStory=()=>`<span class="k-story-skel"><span class="k-skel" style="width:60px;height:60px;border-radius:50%"></span><span class="k-skel k-skel--line" style="width:44px"></span></span>`;
export function skeletonHome(headHTML){
  return `<div class="k-home kx-kin" aria-busy="true" aria-label="Loading your feed">${headHTML||''}<div class="k-stories">${skelStory()+skelStory()+skelStory()+skelStory()}</div>
        ${[0,1].map(()=>`<div class="k-card"><div style="display:flex;gap:12px;align-items:center"><span class="k-skel" style="width:44px;height:44px;border-radius:50%"></span><span style="flex:1;display:flex;flex-direction:column;gap:8px"><span class="k-skel k-skel--line" style="width:55%"></span><span class="k-skel k-skel--line" style="width:30%"></span></span></div><span class="k-skel k-skel--line"></span><span class="k-skel k-skel--line" style="width:80%"></span></div>`).join('')}</div>`;
}
export function homeHeaderHTML(o){
  // v4.2 (owner): Kin shows no greeting or title, just the bell and your profile at the top right. The heading stays for screen readers.
  // v5.0 Monochrome (Figma 3.1): your photo, the kinnfit lockup, then the bell. v5.0.2 (owner): no search button on Kin.
  if(o.bare) return `<header class="kf-tabhead kf-tabhead--bare" data-page="kin"><h1 class="kf-wordmark kf-greet" tabindex="-1">${kfLockup(22)}<span class="k-sr">KinnFit, Kin</span></h1>${(o.icons||'')}</header>`;
  // v2 reskin (C1): the Kin tab header, eyebrow date + greeting as the Large Title.
  // v4.2 (owner, Figma 57): with a crew, your avatar sits left, the greeting is the small line and "Your crew is moving" the title.
  if(o.title) return `<header class="kf-tabhead kf-tabhead--kin" data-page="kin"><div class="kf-tabhead-text"><p class="kf-eyebrow">${esc(o.greeting)}</p><h1 class="t-title3 kf-greet" tabindex="-1">${esc(o.title)}</h1></div>${o.icons}</header>`;
  return `<header class="kf-tabhead" data-page="kin"><div class="kf-tabhead-text"><p class="kf-eyebrow">${esc(o.date)}</p><h1 class="t-large kf-greet" tabindex="-1">${esc(o.greeting)}</h1></div>${o.icons}</header>`;
}
// Stories row: your story first (with +), then friends with an unseen (coloured) or seen (grey) ring.
export function storiesBarHTML(o){
  const mine=o.mine, ring=(cls,face)=>`<span class="k-ring ${cls}">${face}</span>`;
  const you=`<div class="k-story"><button type="button" class="k-story-btn" data-act="k2" data-k2="${mine?'storyopen':'storycam'}" data-uid="${esc(o.myUid)}" aria-label="${mine?'Your story':'Add to your story'}">${ring(mine?'is-seen is-mine':'is-add',o.face(o.myUid,o.myName,true))}</button><button type="button" class="k-story-plus" data-act="k2" data-k2="storycam" aria-label="Add to your story">${icon('plus',16)}</button><span class="k-story-name">Your day</span></div>`;
  const rest=o.items.map(x=>`<div class="k-story"><button type="button" class="k-story-btn" data-act="k2" data-k2="storyopen" data-uid="${esc(x.uid)}" aria-label="${esc(x.name)}’s story, ${x.unseen?'new':'seen'}">${ring(x.unseen?'is-new':'is-seen',o.face(x.uid,x.name,false))}</button><span class="k-story-name">${esc(String(x.name).split(' ')[0])}</span></div>`).join('');
  return `${o.eyebrow?`<p class="kf-eyebrow kf-kin-eyebrow">${esc(o.eyebrow)}</p>`:''}<section class="k-stories" aria-label="Stories">${you}${rest}</section>`;
}
// "Today" hero: Eat, Move, Protein, Water rings with the numbers also in text, and the streak.
export function ring(pct,color,label,val,sub){
  const p=Math.max(0,Math.min(1,pct||0)), r=26, c=2*Math.PI*r, off=c*(1-p);
  return `<div class="k-hring"><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><b class="k-hring-num">${esc(val)}</b><span class="k-hring-label">${esc(label)}</span>${sub?`<span class="k-hring-sub">${esc(sub)}</span>`:''}</div>`;
}
export function todayHeroHTML(t){
  const eatPct=t.kcalGoal?t.kcal/t.kcalGoal:0, protPct=t.protGoal?t.prot/t.protGoal:0, wPct=t.waterGoal?t.water/t.waterGoal:0, mPct=t.minsGoal?t.mins/t.minsGoal:0;
  return `<button type="button" class="k-block k-block--hero k-hero" data-act="tab" data-tab="today" aria-label="Today: ${fmt(t.kcal)} of ${fmt(t.kcalGoal)} calories, ${fmt(t.prot)} of ${fmt(t.protGoal)} grams protein, ${t.water} of ${t.waterGoal} glasses of water${t.streak>1?', '+t.streak+' day streak':''}. Open today."><span class="k-hero-top"><span class="k-hero-title">Today</span>${t.streak>1?`<span class="k-streak">${icon('fire',16)}${t.streak} day streak</span>`:''}</span>
    <span class="k-hero-rings">${ring(eatPct,'var(--kf-ink-peach)','Eat',fmt(t.kcal),'of '+fmt(t.kcalGoal))}${ring(mPct,'var(--kf-ink-sky)','Move',fmt(t.mins),'of '+t.minsGoal+' min')}${ring(protPct,'var(--kf-ink-rose)','Protein',fmt(t.prot)+' g','of '+fmt(t.protGoal)+' g')}${ring(wPct,'var(--kf-ink-lavender)','Water',t.water+'','of '+t.waterGoal)}</span></button>`;
}
// v2 reskin (C4, spec 57): Crew hero card, lavender. TODAY · {moved} /{total} moved today, the faces of who moved,
// and a Nudge chip for one friend who has been quiet 3+ days (the existing nudge flow). Tap the card → Club · Crew.
export function crewHeroHTML(c){
  if(!c||!c.total) return '';
  const names=c.moved.slice(0,2).map(x=>String(x.name).split(' ')[0]);
  const foot=c.moved.length?(names.join(' and ')+(c.moved.length>2?' and '+(c.moved.length-2)+' more':'')+(c.moved.length===1?' has':' have')+' moved today'):'No one has moved yet today';
  const q=c.quiet;
  const nudge=q?`<div class="kf-nudge">${c.face(q.uid,q.name)}<span class="kf-nudge-t">${esc(String(q.name).split(' ')[0])} is quiet · ${q.days} days</span><button type="button" class="kf-pill kf-btn--primary kf-press" data-act="k2" data-k2="nudgeopen" data-uid="${esc(q.uid)}" aria-label="Nudge ${esc(q.name)}">Nudge</button></div>`:'';
  return `<section class="kf-hero kf-tint--lavender kf-crewhero" aria-label="Your crew today"><button type="button" class="kf-crewhero-main" data-act="tab" data-tab="friends" aria-label="${c.moved.length} of ${c.total} in your crew moved today. Open your crew."><p class="kf-hero-eyebrow">TODAY</p><span class="kf-crewhero-row"><span><span class="t-metric-l">${c.moved.length}</span><span class="kf-crewhero-of"> /${c.total} moved today</span></span>${!c.moved.length?kinni('nudge',{size:72}):c.moved.length>=c.total?kinni('celebrate',{size:72}):`<span class="k-avstack" aria-hidden="true">${c.moved.slice(0,3).map(x=>c.face(x.id,x.name)).join('')}</span>`}</span><span class="kf-hero-foot">${esc(foot)}</span></button>${nudge}</section>`;
}
export function crewStripHTML(c){
  if(!c||!c.total) return '';
  const names=c.moved.slice(0,2).map(x=>String(x.name).split(' ')[0]);
  const text=c.moved.length?(names.join(' and ')+(c.moved.length>2?' and '+(c.moved.length-2)+' more':'')+(c.moved.length===1?' has':' have')+' moved today'):'No one in your crew has moved yet today';
  return `<button type="button" class="k-row k-crewstrip" data-act="tab" data-tab="friends"><span class="k-avstack" aria-hidden="true">${c.moved.slice(0,3).map(x=>c.face(x.id,x.name)).join('')}</span><span class="k-row-main">${esc(text)}<small>${c.moved.length} of ${c.total} in your crew</small></span><span class="k-row-end">${icon('chevron',20)}</span></button>`;
}
export const crewWinsHead=()=>'<div class="kf-section kf-section--title"><h2 class="t-title3">Crew wins</h2></div>';
export function filterChipsHTML(cur){
  const f=[['all','All'],['wins','Wins'],['workouts','Workouts']];
  return `<div class="k-chips k-feedfilter" role="group" aria-label="Filter the feed">${f.map(x=>`<button type="button" class="k-chip" data-act="k2" data-k2="filter" data-v="${x[0]}" aria-pressed="${cur===x[0]}">${x[1]}</button>`).join('')}</div>`;
}
// First run, nothing but you: the checklist plus "Your crew starts here".
export function firstRunHTML(o){
  const item=(done,label,sub,act)=>`<li class="k-check-item${done?' is-done':''}"><span class="k-check-ic" aria-hidden="true">${done?icon('check',18):''}</span>${done?`<span class="k-row-main">${esc(label)}<small>Done</small></span>`:`<button type="button" class="k-check-btn" ${act}><span class="k-row-main">${esc(label)}<small>${esc(sub)}</small></span>${icon('chevron',20)}</button>`}</li>`;
  return `<section class="k-card k-firstrun" aria-labelledby="k2fr"><span class="k-empty-ic" aria-hidden="true">${icon('users',32)}</span><h2 id="k2fr">Your crew starts here</h2><p>Add friends by @username or share yours. Their wins show up here.</p>
    <div class="k-firstrun-actions"><button type="button" class="k-btn k-btn--primary" data-act="tab" data-tab="friends">${icon('plus',20)}Add friends</button><button type="button" class="k-btn k-btn--ghost" data-act="k2" data-k2="shareme">${icon('share',20)}Share my @username</button></div>
    <ol class="k-checklist" aria-label="Getting started">${item(o.friend,'Add your first friend','Find them by @username','data-act="tab" data-tab="friends"')}${item(o.logged,'Log your first meal or workout','Takes under a minute','data-act="quick"')}${item(o.win,'Share a win with your crew','Only when you choose','data-act="k2" data-k2="compose"')}</ol></section>`;
}
export const quietDayHTML=()=>`<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('clock',32)}</span><h2>Quiet day</h2><p>Nothing new from your crew yet. Share a win or log a workout.</p><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="k2" data-k2="compose">Share a win</button></section>`;
export const feedErrorHTML=(t)=>`<section class="k-banner k-banner--error" role="alert">${icon('alert',20)}<span class="k-banner-main"><b>${esc(t||'Couldn’t load your feed.')}</b><span>Try again.</span><span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="k2" data-k2="feedretry">Retry</button></span></span></section>`;
export const FEED_CAP=60; // the most posts Kin loads (p2.js merged())
// D-46: at the cap, older posts exist, so it must not say "all caught up".
export const caughtUpHTML=(n)=>n>=FEED_CAP?`<div class="k-caughtup" role="status">${icon('check',20)}<b>That’s the latest ${FEED_CAP} posts</b><span>Older posts from your crew aren’t shown here.</span></div>`:`<div class="k-caughtup" role="status">${icon('check',20)}<b>You’re all caught up</b><span>That’s everything from your crew.</span></div>`;
export function offlineFeedBanner(updatedLabel){
  return `<div class="k-banner k-banner--warn" role="status">${icon('wifi-off',20)}<span class="k-banner-main"><b>Showing your feed from earlier.</b><span>${updatedLabel?'Feed last updated '+esc(updatedLabel)+'. ':''}Reacting, commenting and posting need internet.</span></span></div>`;
}

// ---------- feed card ----------
const audBadge=a=>`<span class="k-aud" title="${esc(AUD[a].label)}">${icon(AUD[a].icon,14)}<span class="k-sr">Shared with: </span>${esc(AUD[a].label)}</span>`;
// v5.0 Monochrome (Figma 3.1): numbers sit above the photo as big stats; the caption follows the cheer bar.
const KIND_LABEL={run:'Run',workout:'Workout',meal:'Meal',win:'Win',photo:'Post'};
function statsOf(ev){
  const k=kindOf(ev), w=ev.win||{}, st=(v,l)=>`<span class="kf-pstat"><b>${esc(v)}</b><small>${esc(l)}</small></span>`;
  if(k==='run'&&w.dist!=null){
    const swim=w.type==='swim', pace=!swim&&w.sec&&+w.dist>0?fmtT(w.sec/+w.dist):'';
    return `<div class="k-postnums kf-pstats">${st(w.dist+(swim?' m':' km'),'Distance')}${w.sec?st(fmtT(w.sec),'Time'):''}${pace?st(pace+' /km','Pace'):''}</div>`;
  }
  if(k==='workout'&&w.kg!=null&&w.reps!=null) return `<div class="k-postnums kf-pstats">${st(w.kg?w.kg+' kg':'Bodyweight','Weight')}${st(String(w.reps),'Reps')}</div>`;
  return '';
}
// v5.0 (Figma 10.1): what a no-photo profile tile shows for a run or a lift. null = show the words instead.
const TILE_KIND={run:'Run',swim:'Swim',cycle:'Ride',walk:'Walk'};
export function tileFacts(ev){
  const k=kindOf(ev), w=(ev&&ev.win)||{};
  if(k==='run'&&w.dist!=null){const swim=w.type==='swim';return {icon:'run',val:w.dist+(swim?' m':' km'),sub:(TILE_KIND[w.type]||'Run')+(w.sec?' · '+fmtT(w.sec):'')};}
  if(k==='workout'&&w.kg!=null&&w.reps!=null) return {icon:'dumbbell',val:w.exName||'Gym PR',sub:(w.kg?w.kg+' kg':'Bodyweight')+' × '+w.reps};
  return null;
}
// The Lap: a post that is only words stands on its writer's colour, big enough to read at a glance. Longer ones stay plain text.
const isSay=ev=>{const t=String(ev.text||'').trim();return !!t&&t.length<=140;};
export const sayHTML=(uid,name,text)=>`<p class="lap-say lap-tint--${tintFor(uid||name)}${String(text).length>70?' is-long':''}">${esc(text)}</p>`;
function body(ev){
  const k=kindOf(ev);
  if(k!=='photo') return statsOf(ev)||(isSay(ev)?sayHTML(ev.uid,ev.name,ev.text):'');
  return `<img class="k-postphoto" src="${pic(ev.photo)}" alt="Photo shared by ${esc(ev.name)}" loading="lazy" decoding="async" width="600" height="600" draggable="false">`;
}
function caption(ev,mine){
  const k=kindOf(ev), t=String(ev.text||'');
  // v4.2 (owner): a photo post shows the caption only when the person wrote one (no "Shared a moment").
  if(k==='photo') return t&&!/^Shared a moment\b/.test(t)?`<p class="k-posttext k-posttext--caption">${esc(t)}</p>`:'';
  if(!statsOf(ev)&&isSay(ev)) return ''; // the words are the picture
  return t?`<p class="kf-pcap"><b>${esc(mine?'You':ev.name)}</b> ${esc(t)}</p>`:'';
}
function fmtT(sec){sec=Math.round(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
// v4.2 (owner): reactions open from one button. On stories it is an emoji button; on posts it is the text "10 reactions"
// (o.label, with your reaction in front). Inside: the four reactions and, when anyone reacted, who reacted (o.extra).
export function reactPicker(buttons,my,o={}){
  const sum=o.label!=null
    ? `<summary class="k-postcount" aria-label="${esc(o.aria||o.label)}">${my?`<span aria-hidden="true">${my}</span> `:''}${esc(o.label)}</summary>`
    : `<summary class="k-iconbtn k-reactbtn" aria-label="${my?'Your reaction: '+esc(REACT_NAMES[my]||my)+'. Change it':'React'}">${my?`<span class="k-reactmine" aria-hidden="true">${my}</span>`:icon('smile',24)}</summary>`;
  return `<details class="k-reactpick${o.dark?' k-reactpick--dark':''}">${sum}<div class="k-reacts${o.dark?' k-reacts--dark':''}" role="group" aria-label="Reactions">${buttons}${o.extra||''}</div></details>`;
}
export const countLabel=(n,one,many,zero)=>n?n+' '+(n===1?one:many):zero;
export function reactBar(ev,o){
  const rc=reactionCounts(ev), my=(ev.reactions||{})[o.myUid]||'', off=!o.online;
  const label=countLabel(rc.total,'reaction','reactions','React');
  const who=rc.total?`<button type="button" class="k-reactwho" data-act="k2" data-k2="reactors" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}">See who</button>`:'';
  return reactPicker(REACTS.map(e=>`<button type="button" class="k-react" data-act="k2" data-k2="react" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}" data-e="${e}" aria-pressed="${my===e}" aria-label="${REACT_NAMES[e]}${rc.counts[e]?', '+rc.counts[e]:''}${off?'. Needs internet':''}"${off?' aria-disabled="true"':''}><span aria-hidden="true">${e}</span></button>`).join(''),my,
    {label,aria:(my?'Your reaction: '+(REACT_NAMES[my]||my)+'. ':'')+label+'. Open reactions',extra:who});
}
// Cheer (Figma 3.1 cheer bar): one tap cheers, a second tap takes it back. Stored as the 🔥 reaction, so older posts
// and the reactions list keep working; any earlier reaction counts as a cheer.
// v6.3.0 (TS8): LOCK.is(uid) is true when that public account switched off comments and cheers from people who aren't
// friends and you are not one (p2.js sets it). The cheer button and the comment box then stay hidden; reading stays.
export const LOCK={is:()=>false};
export function cheerBarHTML(ev,o){
  const rc=reactionCounts(ev), my=(ev.reactions||{})[o.myUid]||'', off=!o.online, nc=Math.max(0,ev.nc|0), lk=ev.uid!==o.myUid&&!my&&LOCK.is(ev.uid);
  const id=`data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}"`;
  return `<div class="kf-cheerbar">${lk?'':`<button type="button" class="kf-cheer kf-press" data-act="k2" data-k2="react" ${id} data-e="${esc(my||'🔥')}" aria-pressed="${!!my}" aria-label="${my?'Cheered':'Cheer'}${rc.total?', '+rc.total:''}${off?'. Needs internet':''}"${off?' aria-disabled="true"':''}>${icon('cheer',24)}${rc.total?`<span aria-hidden="true">${rc.total}</span>`:''}</button>`}<button type="button" class="kf-cmtpill kf-press" data-act="k2" data-k2="${o.inDetail?'post':'cmts'}" ${id} aria-label="${countLabel(nc,'comment','comments','Comment')}">${icon('comment',24)}${nc?`<span aria-hidden="true">${nc}</span>`:''}</button></div>`;
}
function cheerSummary(ev,o,mine){
  const rc=reactionCounts(ev), nc=Math.max(0,ev.nc|0), ids=Object.keys(ev.reactions||{}).filter(u=>(ev.reactions||{})[u]);
  const id=`data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}"`, nm=o.name||(()=>'');
  const named=ids.filter(u=>u!==o.myUid).map(u=>nm(u)).filter(Boolean).slice(0,2);
  const me=ids.includes(o.myUid);
  const people=[...(me?['you']:[]),...named];
  const rest=rc.total-people.length;
  const who=rc.total?(people.length?people.join(', ')+(rest>0?` and ${rest} ${rest===1?'other':'others'}`:''):countLabel(rc.total,'person','people','')):'';
  const parts=[];
  if(rc.total) parts.push(`<button type="button" class="kf-psum-btn" data-act="k2" data-k2="reactors" ${id}>Cheered by ${esc(who)}</button>`);
  // v5.0.1 (Figma 4.2): the summary line shows only when there are cheers or comments; the comment button already invites the first one.
  // v5.2.2 (owner: one object, one place): the comment count lives only on the 💬 pill, not again under the caption.
  if(!parts.length) return '';
  return `<p class="kf-psum">${parts.join('<span aria-hidden="true"> · </span>')}</p>`;
}
export function feedCardHTML(ev,o){
  const a=audOf(ev), mine=ev.uid===o.myUid, k=kindOf(ev);
  const id=`data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}"`;
  return `<article class="k-post kf-post" ${mine?'':`data-evu="${esc(ev.uid)}" data-evid="${esc(ev.id)}"`} data-fire-u="${esc(ev.uid)}" data-fire-id="${esc(ev.id)}" aria-label="${esc(ev.name==='You'?'Your':ev.name+'’s')} post">
    <header class="k-posthead">${mine?o.face(ev.uid,ev.name):`<button type="button" class="k-facebtn" data-act="friend" data-uid="${esc(ev.uid)}" aria-label="${esc(ev.name)}’s profile">${o.face(ev.uid,ev.name)}</button>`}
      <span class="k-postwho"><b>${esc(mine?'You':ev.name)}</b><span class="k-postmeta">${k!=='photo'&&!(k==='win'&&!ev.win)?esc(KIND_LABEL[k]||'Post')+' · ':''}${esc(o.when(ev.at))} · ${audBadge(a)}</span></span>
      <button type="button" class="k-iconbtn" data-act="k2" data-k2="menu" ${id} aria-label="More options for this post" aria-haspopup="dialog">${icon('more',22)}</button></header>
    ${mine&&ev.hide===true?`<p class="k-banner k-banner--warn k-dreview">${icon('flag',18)}<span>Hidden while it’s being reviewed after reports. Only you can see it.</span></p>`:''}
    ${body(ev)}
    ${cheerBarHTML(ev,o)}
    ${caption(ev,mine)}
    ${cheerSummary(ev,o,mine)}</article>`;
}

// ---------- sheets ----------
// Same wrapper as the other bottom sheets, so focus, Esc and "Cancel" behave the same. title is plain text.
export function sheet(title,inner,close){
  return `<div class="sheet-back" data-act="closesheet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="k2t"><span class="grab" aria-hidden="true"></span><h2 id="k2t">${esc(title)}</h2>${inner}${close===false?'':`<button class="sheetclose" data-act="closesheet">${esc(close||'Close')}</button>`}</div></div>`;
}
const rowBtn=(k2,ic,label,sub,extra,cls)=>`<button type="button" class="k-row is-link${cls?' '+cls:''}" data-act="k2" data-k2="${k2}"${extra||''}>${icon(ic,22)}<span class="k-row-main">${esc(label)}${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
export function postMenuHTML(m){
  const data=` data-uid="${esc(m.uid)}" data-id="${esc(m.id)}"`;
  if(m.mine){
    return sheet('Your post',`<div class="k-list">
      ${m.canEdit?rowBtn('editcap','edit','Edit caption',null,data):''}
      ${rowBtn('audience','lock','Change who sees this','Now: '+AUD[m.aud].label,data)}
      ${m.canShare?rowBtn('sharepic','share','Share picture',null,data):''}
      ${rowBtn('reactors','eye','Reactions and seen by',null,data)}
      ${rowBtn('delete','trash','Delete post','Its comments are deleted too',data,'k-row--danger')}</div>`);
  }
  return sheet(m.name+'’s post',`<div class="k-list">
      ${m.canShout?rowBtn('shout','heart','Send a shout-out',null,data):''}
      ${rowBtn('mute','eye','Hide '+m.name.split(' ')[0]+'’s posts','You won’t see their posts or stories. They aren’t told.',data)}
      ${rowBtn('report','flag','Report post',null,data)}
      ${rowBtn('block','ban','Block '+m.name.split(' ')[0],'Removes them from your crew',data,'k-row--danger')}</div>`);
}
// Audience picker: Crew, Close friends, Only me. Used in the composer and when changing a post.
export function audiencePickerHTML(cur,o){
  o=o||{};
  const opt=a=>{const on=cur===a, dis=a==='close'&&o.closeCount===0;
    return `<button type="button" class="k-aud-opt" role="radio" aria-checked="${on}" data-act="k2" data-k2="audpick" data-v="${a}"${dis?' aria-disabled="true"':''}><span class="k-aud-ic" aria-hidden="true">${icon(AUD[a].icon,22)}</span><span class="k-row-main">${esc(AUD[a].label)}<small>${esc(a==='close'&&o.closeCount!=null?(o.closeCount?o.closeCount+' '+(o.closeCount===1?'person':'people')+' on your list.':(o.friendCount?'No one on your list yet. Tap Edit Close friends.':'No one yet. Add friends first.')):AUD[a].help)}</small></span><span class="k-aud-dot" aria-hidden="true"></span></button>`;};
  return `<div class="k-field"><span class="k-label" id="k2audl">Who sees this</span><div class="k-aud-group" role="radiogroup" aria-labelledby="k2audl">${['crew','close','me'].map(opt).join('')}</div>
    <button type="button" class="k-linkbtn" data-act="k2" data-k2="closeopen">Edit Close friends</button></div>`;
}
export function changeAudienceHTML(cur,o){
  return sheet('Who sees this post',`${audiencePickerHTML(cur,o)}<button type="button" class="k-btn k-btn--primary" data-act="k2" data-k2="audsave">Save</button>`,'Cancel');
}
export function editCaptionHTML(s){
  return sheet('Edit caption',`<form data-k2form="editcap" class="k-form" novalidate><div class="k-field"><label class="k-label" for="k2cap">Caption</label><textarea class="k-input" id="k2cap" name="cap" rows="3" maxlength="80" aria-describedby="k2cap-e"${s.err?' aria-invalid="true"':''}>${esc(s.text)}</textarea><span class="k-error" id="k2cap-e" role="alert"${s.err?'':' hidden'}>${s.err?icon('alert',16)+'<span>'+esc(s.err)+'</span>':''}</span></div><button type="submit" class="k-btn k-btn--primary">Save caption</button></form>`,'Cancel');
}
// v4.2 (owner): no "Seen by" anywhere. This sheet lists who reacted, nothing else.
export function reactorsHTML(s){
  const row=u=>`<li class="k-row k-row--static">${s.face(u.uid,u.name)}<span class="k-row-main">${esc(u.name)}</span><span class="k-reactemoji" aria-label="${esc(REACT_NAMES[u.emoji]||'Reaction')}">${esc(u.emoji)}</span></li>`;
  const list=s.reacts.length?`<ul class="k-list k-plain">${s.reacts.map(row).join('')}</ul>`:`<p class="k-help">No reactions yet.</p>`;
  return sheet(s.reacts.length?'Reactions · '+s.reacts.length:'Reactions',list);
}


// ---------- post detail with comments (F2-07) ----------
export function commentHTML(c,o,x){
  x=x||{};
  const mineC=c.from===o.myUid, collapsed=(o.blocked.includes(c.from)||o.hidden.has(c.id))&&!o.show.has(c.id);
  if(collapsed) return `<li class="k-cmt k-cmt--collapsed"><span>${o.blocked.includes(c.from)?'Comment from someone you blocked.':'You hid this comment.'}</span><button type="button" class="k-linkbtn" data-act="k2" data-k2="cmtshow" data-cid="${esc(c.id)}">Show</button></li>`;
  const at=x.at?`<span class="kf-cmtat">@${esc(x.at)}</span> `:''; // v6.4.0: a reply names the person it answers
  if(c.pending) return `<li class="k-cmt is-pending">${o.face(c.from,c.name||'Friend')}<div class="k-cmt-main"><div class="k-cmt-bubble"><b>You</b> ${at}${esc(c.text)}</div><span class="k-postmeta" role="status">Sending…</span></div></li>`;
  const open=o.open===c.id, d=` data-cid="${esc(c.id)}"`;
  // v6.4.0 (owner): edit your own comment in place. Save or Cancel; Esc cancels (p2.js onKey).
  if(mineC&&o.edit===c.id){ const v=o.editDraft==null?c.text:o.editDraft;
    return `<li class="k-cmt k-cmt--editing">${o.face(c.from,c.name||'Friend')}<form class="k-cmt-main k-cmtedit" data-k2form="cmtedit"${d} novalidate><label class="k-sr" for="k2cedit">Edit your comment</label><input class="k-input" id="k2cedit" name="text" maxlength="280" autocomplete="off" value="${esc(v)}"${o.editErr?' aria-invalid="true" aria-describedby="k2ceditErr"':''}>${o.editErr?`<span class="k-error" id="k2ceditErr" role="alert">${icon('alert',16)}<span>${esc(o.editErr)}</span></span>`:''}<span class="k-cmtedit-row"><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmteditno"${d}>Cancel</button><button type="submit" class="k-btn k-btn--primary k-btn--small is-auto"${o.editBusy?' disabled aria-busy="true"':''}>Save</button></span></form></li>`; }
  const acts=[];
  if(mineC&&o.online!==false) acts.push(`<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmtedit"${d}>Edit</button>`);
  if(mineC||o.owner) acts.push(`<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmtdel"${d}>Delete</button>`);
  if(!mineC){ acts.push(`<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmtreport"${d}>Report</button>`,`<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmthide"${d}>Hide</button>`,`<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cmtblock"${d} data-uid="${esc(c.from)}">Block</button>`); }
  const canReply=!mineC&&o.online!==false&&!x.orphan; // a thread whose top comment is gone takes no new replies
  return `<li class="k-cmt">${o.face(c.from,c.name||'Friend')}<div class="k-cmt-main"><div class="k-cmt-bubble"><b>${esc(mineC?'You':c.name||'A friend')}</b> ${at}${esc(mineC?c.text:o.mask(c.text))}</div><span class="k-postmeta">${esc(o.when(c.at))}${c.edited?' · <span class="kf-cmtedited">edited</span>':''}${canReply?` · <button type="button" class="kf-cmtreply" data-act="k2" data-k2="cmtreply"${d}${c.re?` data-re="${esc(c.re)}"`:''} data-name="${esc(String(c.name||'').split(' ')[0])}" aria-label="Reply to ${esc(c.name||'this comment')}">Reply</button>`:''}</span>${open?`<div class="k-cmt-actions">${acts.join('')}</div>`:''}</div><button type="button" class="k-iconbtn" data-act="k2" data-k2="cmtmore"${d} aria-expanded="${open}" aria-label="Comment options">${icon('more',22)}</button></li>`;
}
// v6.4.0: the first name a reply answers: the reply named in rt when it is in the same thread, else the thread's top comment.
export function replyTo(c,byId,myUid){
  if(!c.re) return '';
  const r=c.rt&&byId[c.rt], t=r&&(r.re===c.re||r.id===c.re)?r:byId[c.re];
  if(!t||t.from===c.from) return '';
  return t.from===myUid?'you':String(t.name||'').split(' ')[0];
}
// v5.7.0 (owner): replies sit under their comment, hidden until "View N replies" is tapped.
// v6.4.0: replies whose top comment was deleted stay, shown open under "Comment deleted" (they can't be answered any more).
export function threadHTML(cmts,o){
  const byId={}, kids={}, tops=[], lost={};
  for(const c of cmts) byId[c.id]=c;
  for(const c of cmts){ if(c.re&&c.re!==c.id){ if(byId[c.re]) (kids[c.re]=kids[c.re]||[]).push(c); else { if(!lost[c.re]){ lost[c.re]=[]; tops.push({gone:true,id:c.re}); } lost[c.re].push(c); } } else tops.push(c); }
  const open=o.threads||new Set(), at=c=>({at:replyTo(c,byId,o.myUid)});
  return tops.map(c=>{
    if(c.gone) return `<li class="k-cmt k-cmt--gone"><span class="k-help">Comment deleted</span></li><li class="k-thread"><ul class="k-cmtlist k-cmtreplies">${lost[c.id].map(x=>commentHTML(x,o,Object.assign(at(x),{orphan:true}))).join('')}</ul></li>`;
    const r=kids[c.id]||[]; if(!r.length) return commentHTML(c,o);
    const on=open.has(c.id), n=r.length, lab=on?'Hide replies':`View ${n} ${n===1?'reply':'replies'}`;
    return commentHTML(c,o)+`<li class="k-thread"><button type="button" class="k-threadbtn" data-act="k2" data-k2="cmtthread" data-cid="${esc(c.id)}" aria-expanded="${on}" aria-controls="kth-${esc(c.id)}"><span class="k-threadline" aria-hidden="true"></span>${esc(lab)}</button>${on?`<ul class="k-cmtlist k-cmtreplies" id="kth-${esc(c.id)}">${r.map(x=>commentHTML(x,o,at(x))).join('')}</ul>`:''}</li>`;
  }).join('');
}
// v4.2.6: the comment list and the comment box are shared by the full post page and the comments sheet.
function cmtParts(o){
  const ev=o.ev;
  let list;
  if(o.cmts===undefined) list=`<div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line" style="width:70%"></div>`;
  else if(o.cmts===null) list=`<div class="k-banner k-banner--error" role="alert">${icon('alert',20)}<span class="k-banner-main"><b>Couldn’t load comments.</b><span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="k2" data-k2="cmtretry">Retry</button></span></span></div>`;
  else if(!o.cmts.length) list=`<p class="k-help k-center">No comments yet. Say something kind.</p>`;
  else list=`<ul class="k-cmtlist">${threadHTML(o.cmts,o)}</ul>${o.more?`<button type="button" class="k-btn k-btn--ghost k-btn--small" data-act="k2" data-k2="cmtloadmore">Show more comments</button>`:''}`;
  const reBar=o.reTo&&o.online?`<div class="k-rebar" role="status"><span>Replying to <b>${esc(o.reTo.name||'a comment')}</b></span><button type="button" class="k-iconbtn k-iconbtn--sm" data-act="k2" data-k2="cmtrecancel" aria-label="Cancel reply">${icon('close',18)}</button></div>`:'';
  const composer=ev.uid!==o.myUid&&LOCK.is(ev.uid)?`<div class="k-composer"><p class="k-help">Only friends can comment on this post.</p></div>`
    :o.online?`<form class="k-composer" data-k2form="comment" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}" novalidate>${reBar}${o.err?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(o.err)}</span></span>`:''}<div class="k-composer-row"><label class="k-sr" for="k2cin">Write a comment</label><input class="k-input" id="k2cin" name="text" maxlength="280" autocomplete="off" ${o.reTo?'placeholder="Write a reply"':'placeholder="Message"'} value="${esc(o.draft||'')}"${o.err?' aria-invalid="true"':''}><button type="submit" class="k-iconbtn k-send" aria-label="Send comment">${icon('send',22)}</button></div></form>`
    :`<div class="k-composer"><div class="k-banner k-banner--warn" role="status">${icon('wifi-off',20)}<span class="k-banner-main">Needs internet to comment.</span></div></div>`;
  return {list,composer};
}
export function postDetailHTML(o){
  const ev=o.ev, {list,composer}=cmtParts(o);
  return `<div class="k-page k-postpage" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head"><button type="button" class="k-iconbtn" data-act="closesheet" aria-label="Back">${icon('back',24)}</button><h1 id="kpt" tabindex="-1">Post</h1></header>
    <div class="k-page-body">${feedCardHTML(ev,Object.assign({},o,{myUid:o.myUid,inDetail:true}))}<h2 class="k-group-title">Comments</h2>${list}</div>${composer}</div>`;
}
// v4.2.6: tapping Comment on a post opens only its comments, in a sheet from the bottom, with the box at its foot.
export function commentsSheetHTML(o){
  const {list,composer}=cmtParts(o), n=Array.isArray(o.cmts)?o.cmts.filter(c=>!c.pending).length:0;
  return `<div class="sheet-back k-cmtback" data-act="closesheet"><div class="sheet k-cmtsheet" role="dialog" aria-modal="true" aria-labelledby="k2ct"><span class="grab" aria-hidden="true"></span><header class="k-cmthead"><h2 id="k2ct" tabindex="-1">Comments${n?` <span class="k-cmtcount">${n}</span>`:''}</h2><button type="button" class="k-iconbtn" data-act="closesheet" aria-label="Close comments">${icon('close',22)}</button></header><div class="k-cmtscroll">${list}</div>${composer}</div></div>`;
}
export function postGoneHTML(){
  return `<div class="k-page" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head"><button type="button" class="k-iconbtn" data-act="closesheet" aria-label="Back">${icon('back',24)}</button><h1 id="kpt" tabindex="-1">Post</h1></header><div class="k-page-body"><section class="k-empty"><span class="k-empty-ic" aria-hidden="true">${icon('search',32)}</span><h2>This isn’t available any more</h2><p>This post may have been deleted, or you may no longer have access to it.</p><button type="button" class="k-btn k-btn--primary" data-act="closesheet">Back</button></section></div></div>`;
}

// ---------- shout-out and nudge (F2-09, F2-10) ----------
export function shoutHTML(s){
  const first=esc(String(s.name).split(' ')[0]);
  return sheet('Shout-out for '+String(s.name).split(' ')[0],`<form data-k2form="shout" class="k-form" novalidate>
    <div class="k-field"><span class="k-label" id="k2shl">Pick a message</span><div class="k-chips" role="radiogroup" aria-labelledby="k2shl">${s.presets.map((p,i)=>`<button type="button" class="k-chip" role="radio" aria-checked="${s.pick===i}" aria-pressed="${s.pick===i}" data-act="k2" data-k2="shoutpick" data-i="${i}">${esc(p)}</button>`).join('')}</div></div>
    <div class="k-field"><label class="k-label" for="k2note">Add a note (optional)</label><input class="k-input" id="k2note" name="note" maxlength="100" autocomplete="off" value="${esc(s.note||'')}" aria-describedby="k2note-e"${s.err?' aria-invalid="true"':''}><span class="k-error" id="k2note-e" role="alert"${s.err?'':' hidden'}>${s.err?icon('alert',16)+'<span>'+esc(s.err)+'</span>':''}</span></div>
    ${s.offline?`<p class="k-help">Needs internet to send.</p>`:''}
    <button type="submit" class="k-btn k-btn--primary"${s.offline||s.busy?' disabled':''}>${s.busy?'Sending…':'Send to '+first}</button></form>`,'Cancel');
}
export function nudgeHTML(s){
  const first=esc(String(s.name).split(' ')[0]);
  if(s.done) return sheet('Nudge '+String(s.name).split(' ')[0],`<div class="k-banner k-banner--ok" role="status">${icon('check',20)}<span class="k-banner-main">You nudged ${first} today. Try again tomorrow.</span></div>`);
  return sheet('Nudge '+String(s.name).split(' ')[0],`<p class="k-help">${first} allows nudges. You can send one a day.</p>
    <div class="k-aud-group" role="radiogroup" aria-label="Nudge message">${s.presets.map((p,i)=>`<button type="button" class="k-aud-opt" role="radio" aria-checked="${s.pick===i}" data-act="k2" data-k2="nudgepick" data-i="${i}"><span class="k-row-main">${esc(p)}</span><span class="k-aud-dot" aria-hidden="true"></span></button>`).join('')}</div>
    ${s.err?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(s.err)}</span></span>`:''}${s.offline?`<p class="k-help">Needs internet to send.</p>`:''}
    <button type="button" class="k-btn k-btn--primary" data-act="k2" data-k2="nudgesend"${s.offline||s.busy?' disabled':''}>${s.busy?'Sending…':'Send nudge'}</button>`,'Cancel');
}

// ---------- Close friends and muted people ----------
export function closeFriendsPage(o){
  const row=(f,on)=>`<li class="k-row k-row--static">${o.face(f.id,f.name)}<span class="k-row-main">${esc(f.name)}</span><button type="button" class="k-switch" role="switch" aria-checked="${on}" aria-label="${esc(f.name)} is a close friend" data-act="k2" data-k2="closetoggle" data-uid="${esc(f.id)}"${o.offline?' disabled':''}><i></i></button></li>`;
  const muted=o.muted.length?`<h2 class="k-group-title">Hidden people</h2><ul class="k-list k-plain">${o.muted.map(f=>`<li class="k-row k-row--static">${o.face(f.id,f.name)}<span class="k-row-main">${esc(f.name)}<small>You don’t see their posts or stories</small></span><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="unmute" data-uid="${esc(f.id)}">Show again</button></li>`).join('')}</ul>`:'';
  return `<div class="k-page" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head"><button type="button" class="k-iconbtn" data-act="k2" data-k2="closeback" aria-label="Back">${icon('back',24)}</button><h1 id="kpt" tabindex="-1">Close friends</h1></header>
    <div class="k-page-body"><p class="k-help">Posts shared with Close friends are seen only by the people you switch on here. They aren’t told they’re on the list.</p>
    ${o.offline?`<div class="k-banner k-banner--warn" role="status">${icon('wifi-off',20)}<span class="k-banner-main">Needs internet to change your list.</span></div>`:''}
    ${o.friends.length?`<ul class="k-list k-plain">${o.friends.map(f=>row(f,o.close.includes(f.id))).join('')}</ul>`:`<section class="k-empty"><span class="k-empty-ic" aria-hidden="true">${icon('users',32)}</span><h2>No friends yet</h2><p>Add friends first, then pick your close ones.</p><button type="button" class="k-btn k-btn--primary" data-act="tab" data-tab="friends">Add friends</button></section>`}
    ${muted}</div></div>`;
}
export const closeRowHTML=()=>`<div class="k-list" style="margin:8px 0"><button type="button" class="k-row is-link" data-act="k2" data-k2="closeopen">${icon('star',22)}<span class="k-row-main">Close friends<small>Choose who sees your close posts</small></span><span class="k-row-end">${icon('chevron',20)}</span></button></div>`;

// ---------- composer extras (go inside the existing Share a win sheet) ----------
export function composeExtrasHTML(s,o){
  const aud=AUD[s.aud]?s.aud:o.defaultAud;
  return `${audiencePickerHTML(aud,o)}
    <div class="k-row k-row--static k-switchrow"><span class="k-row-main"><span id="k2nums">Show numbers</span><small>Distance, time, weight and reps appear on the post. On by default.</small></span><button type="button" class="k-switch" role="switch" aria-checked="${s.showNums!==false}" aria-labelledby="k2nums" data-act="k2" data-k2="nums"><i></i></button></div>
    
    <details class="k-details"><summary>Camera or photos blocked? How to allow</summary><p class="k-help">iPhone: Settings, then your browser or KinnFit, then Camera and Photos, then Allow. Android: tap the lock icon by the address, then Permissions, then allow Camera and Photos. You can still post without a photo.</p></details>
    <p class="k-help">Photos are shared with the audience you pick. Food, weight, water and sleep are never shared.</p>`;
}
export const compositeLabel=a=>AUD[a]?AUD[a].label:'Crew';

// ---------- v2 E6 (spec 62): Kin segments and the Discover city feed ----------
export function kinSegHTML(cur){
  return `<div class="k-seg k4-seg kc-kinseg" role="tablist" aria-label="Kin">${[['crew','Crew'],['discover','Discover']].map(s=>`<button type="button" role="tab" aria-selected="${cur===s[0]}" data-act="k2" data-k2="kinseg" data-v="${s[0]}">${s[1]}</button>`).join('')}</div>`;
}
// p = {id, by, name, city, text, at}; o = {myUid, face(uid,name), when(ms), left(p) = days left}
export function cityCardHTML(p,o){
  const mine=p.by===o.myUid;
  return `<article class="k-card kc-citycard"><header class="kc-cityhead">${o.face(p.by,p.name)}<span class="k-row-main"><b>${esc(p.name)}</b><small>${esc(p.city)} · ${esc(o.when(p.at))}${mine?' · yours, '+o.left(p)+(o.left(p)===1?' day':' days')+' left':''}</small></span><button type="button" class="k-iconbtn" data-act="k2" data-k2="citymenu" data-id="${esc(p.id)}" aria-label="Options for ${esc(p.name)}’s post">${icon('more',22)}</button></header><p class="kc-citytext">${esc(p.text)}</p></article>`;
}
export function cityFeedHTML(o){
  if(!o.city) return `<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('map-pin',32)}</span><h2>Pick your area first</h2><p>Discover shows posts people in your city chose to make public. Pick your area to see them.</p><button type="button" class="k-btn k-btn--primary" data-act="sheet" data-sheet="homearea">Pick your area</button></section>`;
  const head=''; // v5.0.3 (owner): no explainer line under Near you; the privacy note stays in Settings and the post menu
  if(o.offline&&!o.list.length) return head+`<section class="k-card k-quiet"><h2>Needs internet</h2><p>Connect to see Discover.</p></section>`;
  if(o.loading&&!o.list.length) return head+'<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  if(o.err&&!o.list.length) return head+`<section class="k-banner k-banner--error" role="alert">${icon('alert',20)}<span class="k-banner-main"><b>Couldn’t load Discover.</b><span>Try again.</span></span><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k2" data-k2="cityretry">Try again</button></section>`;
  if(!o.list.length) return head+`<section class="k-card k-quiet"><span class="k-empty-ic" aria-hidden="true">${icon('users',32)}</span><h2>Nothing in ${esc(o.city)} yet</h2><p>When you share a win, switch on “Public in ${esc(o.city)}” and it shows here.</p></section>`;
  return head+`<div class="k-feed">${o.list.map(p=>cityCardHTML(p,o)).join('')}</div>`;
}
export function cityMenuHTML(p,o){
  const mine=p.by===o.myUid;
  return sheet(mine?'Your Discover post':p.name+'’s post',`<div class="k-list">${mine?rowBtn('cityremove','trash','Remove from Discover','Your post stays with your crew','','k-row--danger')
    :rowBtn('cityhide','eye','Hide this post','Only for you','')+rowBtn('cityreport','flag','Report','','')+`<button type="button" class="k-row k-row--danger is-link" data-act="kc" data-kc="block" data-uid="${esc(p.by)}">${icon('ban',22)}<span class="k-row-main">Block ${esc(p.name)}</span></button>`}</div>`);
}
