// KinnFit 4.0 P2 controller: Home, feed, post detail and comments, menus, audience, stories, shout-outs, nudges, Close friends, weekly recap.
// The markup lives in feed.js and story.js; this file holds the state and the actions. app.js calls init(api) once; the modules never
// reach into app.js internals. Clicks use data-act="k2" data-k2="name"; forms use data-k2form="name".
import * as F from './feed.js';
import * as SV from './story.js';
import {tintFor} from './kf.js';
import * as CT from './city.js'; // v2 E6: Discover city feed
import {REG} from './p4x.js'; // v4.6.0: the Communities row (p8c.js registers it)
import * as DS from './discover.js'; // v4.5.0: Discover posts from public accounts and people you may know
import {findPeople} from '../ui6/newp.js'; // v5.2.0: people on the find-me list (v5.2.1: everyone, unless switched off)
import {icon} from './icons.js';
import {confirmDialog} from './core/dialog.js';
import {morph} from './core/morph.js';
import * as POST from '../ui6/post.js'; // v6.2.0: the new post shows at once
import {lockScroll} from './core/scrolllock.js'; // v6.2.0: the page behind a story does not move
import {esc,today,dayKey,addDays,fmt,r1} from './core/format.js';
import {keepGet,keepPut} from './core/keep.js'; // v6.1.0
import {pic as photoPic, photoSrc} from './core/photo.js'; // named photoPic here: the post grid already has a local "pic"

let A=null;
export function init(api){ A=api; try{ window.addEventListener('pagehide',flushPending); document.addEventListener('keydown',onKey); document.addEventListener('focusin',onFocus); document.addEventListener('focusout',onFocus); document.addEventListener('pointerup',onPostTap,{passive:true});}catch(e){} }
const view=()=>A.view, U=()=>A.getU(), S=()=>A.getS(), SO=()=>A.getSocial(), online=()=>A.online();
// v4.5.0: posts I reported (kept on this phone; the post itself never says who reported it).
export const flagged=()=>{ try{ return new Set(JSON.parse(A.ls.get('kinn-flagged-'+U().uid))||[]); }catch(e){ return new Set(); } };
const K=()=>view().k2||(view().k2={filter:'all',more:20,hide:new Set(),cHide:new Set(),cShow:new Set(),cOpen:null,draft:'',err:'',pending:{},reTo:null,threads:new Set(),cEdit:null,eDraft:null,eErr:'',eBusy:false}); // v5.7.0: reTo = the comment being answered; threads = open reply threads
const nm=uid=>uid===U().uid?A.myName():((SO().pubs[uid]||{}).name||'A friend');
const face=(uid,name,big)=>A.av(uid,name||nm(uid),big?58:40);
const first=n=>String(n||'').split(' ')[0];
const utcDay=()=>{const d=new Date();return d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate();};
const reduceMotion=()=>{try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
const isMuted=uid=>(S().muted||[]).includes(uid);
const findEv=(uid,id)=>(SO().feed||[]).find(e=>e.uid===uid&&e.id===id)||(DST.orig[uid+'/'+id]||null)||((profPosts[uid]&&profPosts[uid].list)||[]).find(e=>e.id===id)||(uid===U().uid?(SO().myEv||{})[id]&&Object.assign({uid},(SO().myEv||{})[id]):null);
// v5.0.5: the same post can sit in the feed, the profile grid and Discover; a change goes to every copy, not only the first one found.
const patchEv=(uid,id,patch)=>[(SO().feed||[]).find(e=>e.uid===uid&&e.id===id),DST.orig[uid+'/'+id],((profPosts[uid]&&profPosts[uid].list)||[]).find(e=>e.id===id),uid===U().uid?(SO().myEv||{})[id]:null].forEach(e=>{ if(e) Object.assign(e,patch); });
const evKey=(uid,id)=>uid+'/'+id;
const ago=ms=>A.timeLabel(ms);

// ---------------- audience and Close friends ----------------
export const defaultAud=()=>{const a=A.ls.get('kinn-aud-'+U().uid);return F.AUD[a]&&!(a==='close'&&!(S().closeFriends||[]).length)?a:'crew';};
export const chosenAud=s=>F.AUD[s&&s.aud]?s.aud:defaultAud();
function rememberAud(a){ if(F.AUD[a]) A.ls.set('kinn-aud-'+U().uid,a); }
const closeCount=()=>(S().closeFriends||[]).filter(id=>SO().friends.includes(id)).length;
async function setClose(fid,on){
  const u=U().uid, s=S(); s.closeFriends=s.closeFriends||[];
  const had=s.closeFriends.includes(fid);
  if(on===had) return true;
  if(!online()){A.toast('Needs internet to change your Close friends.');return false;}
  s.closeFriends=on?s.closeFriends.concat([fid]):s.closeFriends.filter(x=>x!==fid);
  A.renderLayer();
  try{
    if(on) await A.fb.set(`public/${u}/close/${fid}`,{at:A.fb.now()});
    else await A.fb.del(`public/${u}/close/${fid}`);
    A.saveUser({closeFriends:on?A.fb.arrAdd(fid):A.fb.arrDel(fid)});
    return true;
  }catch(e){
    s.closeFriends=had?s.closeFriends.concat([fid]):s.closeFriends.filter(x=>x!==fid);
    A.renderLayer(); A.toast('Couldn’t update your Close friends. Try again.'); return false;
  }
}
// Called when someone is removed or blocked: drop them from the list and the mirror doc.
export function onUnfriend(fid){
  const s=S(); if(!U()||!(s.closeFriends||[]).includes(fid)) return;
  s.closeFriends=s.closeFriends.filter(x=>x!==fid);
  A.saveUser({closeFriends:A.fb.arrDel(fid)}); A.fb.del(`public/${U().uid}/close/${fid}`).catch(()=>{});
}
export async function deleteAllClose(uid){ try{const rows=await A.fb.list(`public/${uid}/close`,{});for(const r of rows)await A.fb.del(`public/${uid}/close/${r.id}`).catch(()=>{});}catch(e){} }
const friendList=()=>SO().friends.filter(id=>!(S().blocked||[]).includes(id)).map(id=>({id,name:nm(id)}));
function closePageHTML(){
  return F.closeFriendsPage({face:(id,n)=>face(id,n),friends:friendList(),close:S().closeFriends||[],muted:(S().muted||[]).map(id=>({id,name:nm(id)})),offline:!online()});
}

// ---------------- feed loading (audience aware) ----------------
let feedAt=0, idxMissing=false; const closeMemo={};
const cacheKey=()=>'kinn-feedc-'+U().uid;
// v6.1.0 (BUG-072): with many friends (over 30), "am I in their close friends" is remembered on this phone for 6 hours, also after
// closing the app: it was one read per friend on every opening.
const CLOSE_MANY=30, CLOSE_MS=6*3600e3; let closeMem=null, closeT=null;
const closeKept=()=>{ const u=U().uid; if(!closeMem||closeMem.u!==u){ let d={}; try{ d=JSON.parse(A.ls.get('kinn-inclose-'+u)||'{}'); }catch(e){ d={}; } closeMem={u,d}; } return closeMem.d; };
const closeSave=(id,v)=>{ closeKept()[id]={v,at:Date.now()}; const u=U().uid; clearTimeout(closeT); closeT=setTimeout(()=>{ if(U()&&U().uid===u&&closeMem&&closeMem.u===u) A.ls.set('kinn-inclose-'+u,JSON.stringify(closeMem.d)); },800); };
const closeNo=id=>{ closeMemo[id]={v:false,at:Date.now()}; if(closeKept()[id]) closeSave(id,false); }; // they took me off the list: refused, not a failure
// v4.5.0 (load test): the memo holds the read while it is in flight, so checks made at the same time share one read.
async function amInClose(id){
  const many=(SO().friends||[]).length>CLOSE_MANY, m=closeMemo[id]||(many?closeKept()[id]:null); if(m&&Date.now()-m.at<(many?CLOSE_MS:30*60000)) return m.v;
  const v=A.fb.get(`public/${id}/close/${U().uid}`).then(d=>{ if(many) closeSave(id,!!d); return !!d; },()=>{delete closeMemo[id];return false;}); // a failed read isn't remembered
  closeMemo[id]={v,at:Date.now()}; return v;
}
async function listEvents(id,aud,cutoff,max=10){
  const path=`public/${id}/events`;
  if(!aud) return A.fb.list(path,{where:[['at','>=',new Date(cutoff)]],orderBy:['at','desc'],limit:10});
  if(!idxMissing){
    try{ return await A.fb.list(path,{where:[['aud','==',aud],['at','>=',new Date(cutoff)]],orderBy:['at','desc'],limit:max}); }
    catch(e){ if(!(e&&(e.code==='failed-precondition'||/index/i.test(String(e.message))))) throw e; idxMissing=true; }
  }
  // No composite index yet: equality-only query, newest picked on the phone.
  return A.fb.list(path,{where:[['aud','==',aud]],limit:25});
}
// v4.5.0 (load test, 300 friends): only one feed load at a time. Home asked for a fresh load on every redraw until the first
// one finished, so a slow first load started the whole per-friend fan-out again and again (6 times in 6 s).
// A forced reload asked for while one runs (say the friends list just arrived) runs once more right after it.
let feedBusy=null, feedAgain=false;
export function loadFeed(force){
  if(feedBusy){ if(force) feedAgain=true; return feedBusy; }
  feedBusy=loadFeedNow(force).finally(()=>{ feedBusy=null; if(feedAgain){ feedAgain=false; loadFeed(true); } });
  return feedBusy;
}
export const feedLoading=()=>!!feedBusy;
// v4.5.2 (owner: "I only see my posts until I close and reopen the app"): one friend's read that failed, hung, or came back
// from this phone's saved copy used to leave that friend out of the feed with no error and no second try. Now each read has a
// time limit, a friend who couldn't be read keeps the posts already shown, and the load tries again by itself.
export const FEED_WAIT=12000, FEED_RETRY=[4000,15000,60000,180000];
// v5.0.1 (owner): opening the app shows the skeleton until the feed is ready, never a half-filled feed. A slow friend
// holds it at most FEED_SHOW_MAX; the photos of the first posts are decoded first (at most PHOTO_WARM_MAX).
export const FEED_SHOW_MAX=5000, PHOTO_WARM_MAX=2500, PHOTO_WARM_N=4;
export function warmPhotos(rows,o={}){
  const list=(rows||[]).filter(e=>typeof e.photo==='string'&&e.photo.slice(0,11)==='data:image/').slice(0,PHOTO_WARM_N);
  const Img=o.Image||globalThis.Image; if(!list.length||!Img) return Promise.resolve(); // nothing to wait for
  const wait=o.wait||PHOTO_WARM_MAX, src=o.src||photoSrc;
  const one=e=>{ try{ const i=new Img(); i.src=src(e.photo); return i.decode?i.decode().catch(()=>{}):Promise.resolve(); }catch(er){ return Promise.resolve(); } };
  return Promise.race([Promise.all(list.map(one)), new Promise(r=>setTimeout(r,wait))]);
}
const within=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v);},e=>{clearTimeout(t);rej(e);});});
let feedRetryT=null, feedTries=0, feedOkAt=0;
function retryFeedSoon(){
  clearTimeout(feedRetryT); if(feedTries>=FEED_RETRY.length) return;
  feedRetryT=setTimeout(()=>{ if(U()&&online()&&!document.hidden) loadFeed(true); },FEED_RETRY[feedTries++]);
}
// The app came back to the front, or the internet came back. feedTries starts again, so a feed that gave up gets another go.
export function wakeFeed(){
  if(!U()||!online()||feedBusy||SO().friendsReady===false) return;
  feedTries=0; if(!feedAt||Date.now()-feedOkAt>120000) loadFeed(true);
}
async function loadFeedNow(force){
  const u=U(); if(!u) return;
  const so=SO(), s=S(), me=u.uid;
  if(so.friendsReady===false) return; // the friends list isn't known yet: its listener starts the load (app.js)
  if(!force&&Date.now()-feedAt<180000) return; feedAt=Date.now(); clearTimeout(feedRetryT);
  // v4.2 (owner): posts stay on the wall for good, so every friend's newest posts load, however old (stories still last 24 h).
  const ids=[me].concat(so.friends.filter(id=>!s.blocked.includes(id)&&!isMuted(id)));
  const prev=so.feed&&so.feed.length?so.feed:readCache();
  const got={}; let bad=0;
  const hasCrew=rows=>(rows||[]).some(e=>e.uid!==me);
  const merged=()=>{
    const out=[]; ids.forEach(id=>{ const g=got[id]; if(g) out.push(...g.rows); if(!g||g.part) out.push(...prev.filter(e=>e.uid===id)); });
    const seen=new Set(); return out.filter(r=>{const key=r.uid+'/'+r.id;if(seen.has(key))return false;seen.add(key);return true;}).sort((x,y)=>(y.at||0)-(x.at||0)).slice(0,60);
  };
  const mine=()=>U()&&U().uid===me&&SO()===so; // still the same account
  const draw=A.renderSoon||A.render; // speed 1.4: one redraw per frame
  // Don't wait for the slowest friend: while no crew post is on screen, show the ones that have arrived.
  // v5.0.1: only after FEED_SHOW_MAX, and with the first photos ready, so a slow friend never leaves the skeleton up for long.
  const t0=Date.now(); let warming=false;
  const early=setInterval(()=>{ if(!mine()){clearInterval(early);return;} if(warming||(hasCrew(so.feed)&&so.feedLoaded)||Date.now()-t0<FEED_SHOW_MAX) return; const rows=merged(); if(hasCrew(rows)){ warming=true; warmPhotos(rows).then(()=>{ if(!mine()||so.feedLoaded) return; so.feed=rows; so.feedLoaded=true; K().feedErr=false; draw(); }); } },700);
  // v6.1.0 (BUG-072): with many friends, read the newest 3 of each first, then the full 10 only of those whose older posts
  // could still belong on the screen (it keeps 60) or in stories (24 h). The result is the same; 300 friends took 3,000 reads.
  const few=ids.length>21?3:10;
  const readFriend=async(id,max)=>{
    const one=async aud=>{ const rows=await within(listEvents(id,aud,0,max),FEED_WAIT); if(rows.fromCache&&online()) throw Object.assign(new Error('saved copy'),{rows}); return rows; };
    const reads=id===me?[one(null)]:[one('crew'),within(amInClose(id),FEED_WAIT).then(y=>y?one('close').catch(e=>{ if(!isDenied(e)) throw e; closeNo(id); return []; }):[])];
    const r=await Promise.allSettled(reads), g={rows:[],part:false}; let any=false;
    r.forEach(x=>{ const rows=x.status==='fulfilled'?x.value:(x.reason&&x.reason.rows); if(x.status==='rejected'){ g.part=true; bad++; } if(rows){ any=true; rows.forEach(e=>{if((e.at||0)>0)g.rows.push(Object.assign({uid:id},e));}); } });
    if(any){ g.low=Math.max(-1,...r.filter(x=>x.status==='fulfilled'&&x.value.length>=max).map(x=>Math.min(...x.value.map(e=>e.at||0)))); got[id]=g; }
  };
  await Promise.all(ids.map(id=>readFriend(id,few)));
  if(few<10&&mine()){ const top=merged(), cut=Math.min(Date.now()-864e5,top.length>=60?(top[59].at||0):0), more=ids.filter(id=>got[id]&&!got[id].part&&got[id].low>cut); await Promise.all(more.map(id=>readFriend(id,10))); }
  clearInterval(early); if(!mine()) return;
  so.feed=merged(); const k=K(), crew=so.friends.length>0;
  k.feedErr=bad>0&&online()&&!so.feed.length; // v4.5.1: its own flag; k.err is the comment box's, and a comment error used to hide the whole feed
  k.feedPart=bad>0&&online()&&crew&&!hasCrew(so.feed); // my posts loaded but nobody else's did: say so
  if(bad){ feedAt=0; retryFeedSoon(); } else { feedTries=0; feedOkAt=Date.now(); A.ls.set('kinn-feedat-'+me,String(Date.now())); }
  saveCache(); if(!so.feedLoaded) await warmPhotos(so.feed); if(!mine()) return; so.feedLoaded=true; draw(); A.loadMyEvents(); dropOldStories(); shrinkOldPhotos();
}
// A story lasts 24 hours: after that the phone that posted it deletes it (the viewers already stop showing it).
export const isStory=e=>!!e&&e.kind==='story';
export const storyExpired=(e,now)=>isStory(e)&&(e.at||0)<(now||Date.now())-864e5;
function dropOldStories(){
  const u=U(); if(!u||!online()) return;
  const mine=Object.values(SO().myEv||{}).concat((SO().feed||[]).filter(e=>e.uid===u.uid));
  const ids=[...new Set(mine.filter(e=>storyExpired(e)).map(e=>e.id))].slice(0,10);
  ids.forEach(id=>A.deleteEvent(`public/${u.uid}/events/${id}`).catch(()=>{}));
}
function saveCache(){ try{ const rows=(SO().feed||[]).slice(0,30).map(e=>{const c=Object.assign({},e);if(c.photo)delete c.photo;return c;}); A.ls.set(cacheKey(),JSON.stringify(rows)); }catch(e){} }
function readCache(){ try{ return JSON.parse(A.ls.get(cacheKey())||'[]').filter(e=>e&&e.uid&&e.id); }catch(e){ return []; } }
// Posts written before v4 have no aud; give them 'crew' once so new apps still find them.
export function healAud(rows){
  const u=U(); if(!u||!online()) return;
  const old=(rows||[]).filter(r=>!r.aud).slice(0,25); if(!old.length) return;
  A.fb.batch(old.map(r=>({op:'update',path:`public/${u.uid}/events/${r.id}`,data:{aud:'crew'}}))).catch(()=>{});
}

// ---------------- Home ----------------
function storyGroups(){
  const cut=Date.now()-864e5, g={}, s=S();
  (SO().feed||[]).forEach(e=>{ if(isStory(e)&&(e.at||0)>cut&&!(e.hide===true&&e.uid!==U().uid)&&!s.blocked.includes(e.uid)&&!isMuted(e.uid)&&!K().hide.has(evKey(e.uid,e.id))) (g[e.uid]=g[e.uid]||[]).push(e); });
  Object.values(g).forEach(l=>l.sort((a,b)=>(a.at||0)-(b.at||0)));
  return g;
}
const seenSet=()=>{try{return new Set(JSON.parse(A.ls.get('kinn-story-'+U().uid)||'[]'));}catch(e){return new Set();}};
const hasUnseen=list=>{const s=seenSet();return list.some(e=>!s.has(e.uid+'/'+e.id));};
function vm(ev){
  const mine=ev.uid===U().uid, raw=String(ev.text||'').replace(/^joined kinn(?!fit)\b/i,'joined KinnFit');
  return Object.assign({},ev,{name:mine?'You':nm(ev.uid),text:mine?raw.replace(/^is /,'are '):raw});
}
function visibleFeed(){
  const s=S(), k=K();
  const me=U().uid;
  return (SO().feed||[]).filter(e=>e.kind!=='streak'&&!isStory(e)&&!s.blocked.includes(e.uid)&&!isMuted(e.uid)&&!k.hide.has(evKey(e.uid,e.id))
    &&!(e.hide===true&&e.uid!==me)&&!flagged().has(`public/${e.uid}/events/${e.id}`)); // v4.5.0: hidden after 3 reports, or reported by me
}
function weekKey(){ const d=new Date(); const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()); t.setDate(t.getDate()-((t.getDay()+6)%7)); return dayKey(t); }
function recapData(own){
  const s=S(), days=[]; for(let i=0;i<7;i++) days.push(addDays(today(),-i));
  let logged=0,mins=0,sets=0,kcal=0,kd=0;
  days.forEach(k=>{
    const food=(s.food||{})[k]||[], ses=(s.sessions||[]).filter(x=>x.date===k), acts=(s.acts||[]).filter(a=>a.date===k);
    if(A.activeOn(k)) logged++;
    ses.forEach(x=>{const n=(x.sets||[]).length; sets+=n; mins+=n*3;}); acts.forEach(a=>{mins+=a.min||0;});
    if(food.length){kcal+=A.dayTotals(k).kcal;kd++;}
  });
  let wc=null; const ws=days.map(k=>[k,(s.weights||{})[k]]).filter(x=>x[1]!=null).reverse();
  if(ws.length>=2) wc=r1(ws[ws.length-1][1]-ws[0][1]);
  return F.buildRecap({days:logged,mins,sets,kcalAvg:kd?Math.round(kcal/kd):0,includeWeight:own===true||s.recapWeight===true,weightChange:wc,streak:A.activity().streak});
}
// v6.1.0 (BUG-052): with no friends yet, your own posts still show on Kin (the first one seemed to vanish).
function ownFeedHTML(rows){
  const me=U().uid, l=(rows||[]).filter(e=>e.uid===me).slice(0,3); if(!l.length) return '';
  const ctx={myUid:me,online:online(),face:(id,n)=>A.av(id,id===me?A.myName():n,40),when:ago,name:()=>''};
  return `<div class="k-feed">${l.map(e=>F.feedCardHTML(vm(e),ctx)).join('')}</div>`;
}
export function homeHTML(){
  const u=U(), s=S(), so=SO(), k=K();
  if(!so.feedLoaded){
    if(!online()){ so.feed=readCache(); so.feedLoaded=true; }
    else { loadFeed(false); return F.skeletonHome(F.homeHeaderHTML({bare:true,icons:A.headerIcons()})); } // v4.5.0: a redraw while loading must not queue another full load
  }
  const d=new Date(), g=storyGroups();
  const friends=A.friendRows(), items=friends.filter(x=>g[x.id]).sort((a,b)=>hasUnseen(g[b.id])-hasUnseen(g[a.id]));
  // v2 reskin (C4): your own Today numbers moved to Track (spec 57 keeps Kin social). todayHeroHTML stays in feed.js.
  // v4.5.0 (owner): the "Today: N moved / quiet friend / Nudge" card is gone from Home. crewHeroHTML stays in feed.js.
  const feed=visibleFeed(), shown=feed; // v4.2 (owner): no All / Wins / Workouts filter on Kin
  const hasCrew=so.friends.length>0, mineOnly=feed.every(e=>e.uid===u.uid);
  const logged=Object.keys(s.food||{}).some(x=>(s.food[x]||[]).length)||(s.sessions||[]).length>0||(s.acts||[]).length>0;
  let body='';
  // v5.4 (owner, 19 Dec): no Crew | Communities switch. Kin is one feed: friends and your communities, newest first.
  const seg='', cards=A.blr.kinCardsHTML({uid:u.uid,online:online(),seg:'all'}); // v6 nav: Bengaluru cards (empty while off)
  // v5.0 Monochrome (Figma 3.2): Discover keeps the stories row above the Crew / Discover switch.
  const bar=F.storiesBarHTML({eyebrow:'',myUid:u.uid,myName:A.myName(),mine:!!g[u.uid],items:items.map(x=>({uid:x.id,name:x.p.name,unseen:hasUnseen(g[x.id])})),face:(id,n)=>A.av(id,n,58)});
  // v6 nav (KIN-02): Discover left Kin; Communities is the feed of your communities (never empty: ones to join when you have none).
  if(!hasCrew) body=A.nav.soloKinHTML({day:dayModel(),mine:ownFeedHTML(shown),people:REG.pymk?REG.pymk():''}); // v6 nav (KIN-03): your day, fill your crew, people you may know, community posts
  else if(k.feedErr) body=F.feedErrorHTML();
  else {
    if(k.feedPart) body+=F.feedErrorHTML('Couldn’t load your crew’s posts.');
    const mix=A.nav.communityMix(); body+=mix.head;
    if((!feed.length||(mineOnly&&!shown.length))&&!mix.items.length) body+=F.quietDayHTML()+(REG.pymk?REG.pymk():'');
    else {
      const ctx={myUid:u.uid,online:online(),face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),when:ago,name:id=>{const n=nm(id);return n==='A friend'?'':String(n).split(' ')[0];}};
      const all=shown.map(e=>({at:e.at||0,html:()=>F.feedCardHTML(vm(e),ctx)})).concat(mix.items.map(x=>({at:x.at,html:()=>x.html}))).sort((a,b)=>b.at-a.at); // v5.4: friends and communities in one feed
      const cardsH=all.slice(0,k.more).map(x=>x.html()), sug=REG.pymk?REG.pymk():''; // v5.0.5: People you may know after the 2nd post
      body+=`<div class="k-feed">${cardsH.slice(0,2).join('')}</div>${sug}${cardsH.length>2?`<div class="k-feed">${cardsH.slice(2).join('')}</div>`:''}`;
      body+=all.length>k.more?`<button type="button" class="k-btn k-btn--ghost" data-act="k2" data-k2="more">Show more</button>`:F.caughtUpHTML(all.length);
    }
  }
  const recap=F.weekLineHTML(recapData(),Array.from({length:7},(_,i)=>A.activeOn(addDays(today(),i-6)))); // v5.9.0: always there, one line; nothing logged = nothing shown
  const updated=Number(A.ls.get('kinn-feedat-'+u.uid))||0;
  const off=!online()?A.offlineBanner()+F.offlineFeedBanner(updated?A.timeLabel(updated):''):'';
  // v4.2 (owner): no greeting or title on Kin; just the bell and your profile, top right.
  return `<div class="k-home kx-kin">${F.homeHeaderHTML({bare:true,icons:A.headerIcons()})}${off}
    ${bar}
    ${seg}${cards}${recap}${body}${A.extraBanners()}</div>`;
}
// v6 nav (KIN-03): today's four goals as on Track (Workout, Move, Water, Protein) and the quick-log circles.
function dayModel(){
  const s=S(), k=today(), T=A.targets(), d=A.dayTotals(k), wat=(s.water||{})[k]||0;
  const work=(s.sessions||[]).some(x=>x.date===k&&x.sets&&x.sets.length)||(s.acts||[]).some(a=>a.date===k), prot=T.p>0&&d.p>=T.p, move=A.weekMinutes()>=150;
  return {done:[work,move,wat>=8,prot].filter(Boolean).length,total:4,items:[{q:'water',label:'Water',icon:'water',done:wat>=8},{q:'food',label:'Food',icon:'food',done:prot},{q:'gym',label:'Workout',icon:'dumbbell',done:work},{q:'run',label:'Run',icon:'run',done:false}]};
}
export const closeRow=()=>F.closeRowHTML();
export function afterRender(){ /* seen-by watcher is started by app.js after every render */ }

// ---------------- reactions (optimistic, rolled back on failure: LC-19) ----------------
// v6.3.0 (TS8): this public account lets only friends comment and cheer, and you aren't one.
export const strangerLocked=uid=>{ const u=A&&U(); return !!u&&uid!==u.uid&&!(SO().friends||[]).includes(uid)&&((SO().pubs||{})[uid]||{}).strOff===true; };
F.LOCK.is=strangerLocked;
const cheerOk=(uid,id)=>{ const u=U(); if(!strangerLocked(uid)||((findEv(uid,id)||{}).reactions||{})[u.uid]) return true; A.toast('Only friends can cheer this post.'); return false; };
export async function react(uid,id,em){
  const u=U(); if(!u) return;
  if(!online()){A.toast('Needs internet to react.');return;}
  const ev=findEv(uid,id); if(!ev){A.toast('That post isn’t available any more.');return;}
  const key='rx'+id+em; if(A.busy.has(key)) return; // v4.5.1: only a double press on the same emoji is ignored; a quick switch to another one counts
  A.busy.add(key); setTimeout(()=>A.busy.delete(key),400);
  ev.reactions=ev.reactions||{}; const prev=ev.reactions[u.uid]||'', nv=prev===em?'':em;
  ev.reactions[u.uid]=nv; refreshViews();
  try{
    await A.fb.update(`public/${uid}/events/${id}`,{['reactions.'+u.uid]:nv});
    if(uid!==u.uid){ if(nv) A.sendNotif(uid,'rx_'+id+'_'+u.uid,{kind:'reaction',emoji:nv,ref:id,text:String(ev.text||'').slice(0,80)}); else A.fb.del(`notifs/${uid}/items/rx_${id}_${u.uid}`).catch(()=>{}); }
    // v5.3.1 (audit, Kin retention): the very first cheer you give gets a word of thanks, once per account.
    let firstCheer=false; try{const st0=A.getS(); firstCheer=!!nv&&uid!==u.uid&&((st0.stats||{}).reacts||0)<=(st0.myCmts||[]).length;}catch(x){} /* comments count as reacts too */ // never lets a thank-you undo the cheer
    if(nv){ A.bumpStat('reacts'); if(uid!==u.uid) A.bumpC('react'); }
    if(firstCheer) A.toast('First cheer sent. Small cheers keep friends moving.');
  }catch(e){
    if(ev.reactions[u.uid]===nv) ev.reactions[u.uid]=prev; // unless a newer tap has changed it since
    refreshViews(); A.toast('Couldn’t react. Try again.');
  }
}
// v4.5.0 (owner): double-tap a post to give it 🔥, like Instagram's heart. A double-tap only ever adds fire (never takes a
// reaction away); a 🔥 bursts on the post either way. Taps on buttons, links and fields inside the post don't count.
export const DTAP_MS=320, DTAP_PX=28;
export function isDoubleTap(prev,now){ return !!prev&&now.key===prev.key&&now.t-prev.t<=DTAP_MS&&Math.abs(now.x-prev.x)<=DTAP_PX&&Math.abs(now.y-prev.y)<=DTAP_PX; }
let lastTap=null;
function onPostTap(e){
  if(e.isPrimary===false||e.button>0) return;
  const t=e.target; if(!t||!t.closest) return;
  const post=t.closest('[data-fire-id]'); const hit=t.closest('button,a,input,textarea,select,summary,details,[role=group],[data-act]');
  if(!post||(hit&&post.contains(hit))) { lastTap=null; return; }
  const now={key:post.dataset.fireU+'/'+post.dataset.fireId,t:Date.now(),x:e.clientX,y:e.clientY};
  if(isDoubleTap(lastTap,now)){ lastTap=null; fireTap(post,post.dataset.fireU,post.dataset.fireId,e); }
  else lastTap=now;
}
function burst(post,e){
  try{ const r=post.getBoundingClientRect(), b=document.createElement('span'); b.className='k-fireburst'; b.setAttribute('aria-hidden','true'); b.textContent='🔥';
    b.style.left=((e&&e.clientX!=null?e.clientX:r.left+r.width/2)-r.left)+'px'; b.style.top=((e&&e.clientY!=null?e.clientY:r.top+r.height/2)-r.top)+'px';
    post.appendChild(b); setTimeout(()=>b.remove(),900); }catch(x){}
}
export function fireTap(post,uid,id,e){
  const u=U(), ev=u&&findEv(uid,id); if(!ev) return;
  const cur=(ev.reactions||{})[u.uid];
  if(cur){ if(cur==='🔥') burst(post,e); return; } // already reacted: a double-tap never takes away or swaps a reaction
  if(!online()){ A.toast('Needs internet to react.'); return; }
  if(!cheerOk(uid,id)) return; // v6.3.0 (TS8)
  burst(post,e); react(uid,id,'🔥');
}
function refreshViews(){ A.render(); const t=view().sheet&&view().sheet.type; if(t==='k2post'||t==='reactors') A.renderLayer(); if(st) paintStory(); }

// ---------------- post detail and comments ----------------
// type 'cmts' (v4.2.6): only the comments, in a sheet from the bottom; 'k2post': the full post page.
// The full post page and the comments sheet both show the comments, so comment actions work in either.
const onPost=sh=>!!sh&&(sh.type==='k2post'||sh.type==='cmts');
export function openPost(uid,id,type){
  const k=K(); k.cOpen=null; k.draft=''; k.err=''; k.cEdit=null; k.eDraft=null; k.eErr=''; k.reTo=null;
  const ev=findEv(uid,id);
  view().sheet={type:type==='cmts'?'cmts':'k2post',uid,id,ev:ev||undefined,gone:false};
  A.renderLayer(); A.loadComments(uid,id);
  if(!ev) A.fb.get(`public/${uid}/events/${id}`).then(d=>{const sh=view().sheet;if(!sh||(sh.type!=='k2post'&&sh.type!=='cmts')||sh.id!==id)return;if(d){sh.ev=Object.assign({uid,id},d);}else sh.gone=true;A.renderLayer();}).catch(()=>{const sh=view().sheet;if(onPost(sh)&&sh.id===id){sh.gone=true;A.renderLayer();}});
}
function detailHTML(s,sheetOnly){
  const k=K(), ev=findEv(s.uid,s.id)||s.ev;
  if(!ev||s.gone||(ev.hide===true&&s.uid!==U().uid)) return F.postGoneHTML(); // v4.5.0: hidden after reports
  const key=evKey(s.uid,s.id), list=A.cmtCache()[s.uid+'/'+s.id];
  const mine=s.uid===U().uid;
  return (sheetOnly?F.commentsSheetHTML:F.postDetailHTML)({ev:vm(ev),myUid:U().uid,online:online(),face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),when:ago,name:id=>{const n=nm(id);return n==='A friend'?'':String(n).split(' ')[0];},owner:mine,
    cmts:list===undefined||list===null?list:list.filter(c=>!k.cHide.has('gone:'+c.id)),blocked:S().blocked||[],hidden:k.cHide,show:k.cShow,open:k.cOpen,mask:A.maskBad,err:k.err,draft:k.draft,reTo:k.reTo,edit:k.cEdit,editDraft:k.eDraft,editErr:k.eErr,editBusy:k.eBusy,threads:k.threads||(k.threads=new Set()),more:!!(list&&list.more)});
}
export async function postComment(form){
  const u=U(), uid=form.dataset.uid, id=form.dataset.id, k=K();
  const inp=form.querySelector('input[name="text"]'), text=String(inp.value||'').trim().slice(0,280);
  k.draft=text; if(!text){k.err='Write a comment first.';A.renderLayer();focusComposer();return;} // v5.2.2: an empty send used to do nothing
  if(!online()){k.err='Needs internet to comment.';A.renderLayer();return;}
  if(strangerLocked(uid)){k.err='Only friends can comment on this post.';A.renderLayer();return;} // v6.3.0 (TS8)
  if(A.hasBadWords(text)){k.err=A.BAD_MSG;A.renderLayer();focusComposer();return;}
  if(Date.now()-(k.lastC||0)<2000){k.err='You’re commenting fast. Wait a moment.';A.renderLayer();focusComposer();return;}
  const bk='cm'+uid+id; if(!A.busyStart(bk)){k.err='Your last comment is still sending. Send this one in a moment.';A.renderLayer();focusComposer();return;}
  const cid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6), path=`public/${uid}/events/${id}/comments/${cid}`;
  const stranger=uid!==u.uid&&!(SO().friends||[]).includes(uid); // v5.0.4: a public account's post, from Discover
  // v4.2.5: the comment shows at once ("Sending…") and the box clears; the server write used to take 2 to 4 seconds first.
  const re=k.reTo&&k.reTo.id?String(k.reTo.id).slice(0,40):''; // v5.7.0: a reply belongs to its comment's thread
  const rt=re&&k.reTo.rt?String(k.reTo.rt).slice(0,40):''; // v6.4.0: the reply it answers inside that thread (for the @name)
  const key=uid+'/'+id, mineC=Object.assign({id:cid,from:u.uid,name:first(A.myName()),text,at:Date.now(),pending:true},rt?{rt}:{},re?{re}:{});
  {const c0=A.cmtCache(); if(!Array.isArray(c0[key])) c0[key]=[]; c0[key].push(mineC);} /* comments still loading: show it on its own */ k.reTo=null; k.draft=''; k.err=''; A.renderLayer(); if(!re) scrollCommentsEnd();
  try{
    await A.fb.batch([{op:'set',path,data:Object.assign({from:u.uid,name:first(A.myName()),text,at:A.fb.now()},rt?{rt}:{},re?{re}:{})},{op:'update',path:`public/${uid}/events/${id}`,data:{nc:A.fb.inc(1),ncid:cid}}] /* D-10: the count names its comment, same batch */
      .concat(stranger?[{op:'set',path:`public/${uid}/events/${id}/clast/${u.uid}`,data:{p:A.fb.now()}}]:[]));
    k.lastC=Date.now(); mineC.pending=false; if(stranger){ strangerAt[key]=Date.now(); if(A.rememberSent) A.rememberSent(`public/${uid}/events/${id}/clast/${u.uid}`); } /* SP-P2 */
    const ev=findEv(uid,id); if(ev) ev.nc=(ev.nc||0)+1;
    const list=A.cmtCache()[key]; if(list&&!list.some(c=>c.id===cid)) list.push(mineC); // the list may have reloaded meanwhile
    const s=S(); s.myCmts=(s.myCmts||[]).concat([path]); /* SP-A1: never cut, account deletion uses it */ A.saveUser({myCmts:A.fb.arrAdd(path)});
    // D-35: a reply tells the author of the comment it answers (rt, else its thread re), friend or not; ref = '<owner>/<post>' (the rules check it)
    const ansId=rt||re, ans=ansId?(((list||[]).find(c=>c.id===ansId))||{}).from:'', ansTo=ans&&ans!==u.uid&&ans!==uid?ans:'';
    const replyNote=()=>A.sendNotif(ansTo,'cm_'+cid+'_'+u.uid,{kind:'comment',text:text.slice(0,140),ref:uid+'/'+id});
    if(uid!==u.uid){ A.sendNotif(uid,'cm_'+cid+'_'+u.uid,{kind:'comment',text:text.slice(0,140),ref:id}); if(ansTo) replyNote(); A.pushSend({t:'cmt',owner:uid,ev:id,c:cid}); A.bumpC('react'); A.bumpStat('reacts'); }
    else if(re){ if(ansTo){ replyNote(); A.pushSend({t:'cmt',owner:uid,ev:id,c:cid,to:[ansTo]}); } }
    else {
      const others=[...new Set((list||[]).map(c=>c.from).filter(f=>f!==u.uid&&SO().friends.includes(f)))].slice(0,10);
      others.forEach(f=>A.sendNotif(f,'cr_'+cid+'_'+u.uid,{kind:'comment',text:text.slice(0,140),ref:id}));
      if(others.length) A.pushSend({t:'cmt',owner:uid,ev:id,c:cid,to:others});
    }
    A.render(); A.renderLayer(); focusComposer();
  }catch(e){ const l=A.cmtCache()[key]; if(l){const i=l.indexOf(mineC); if(i>=0) l.splice(i,1);} if(!k.draft) k.draft=text; k.err=stranger&&Date.now()-(strangerAt[key]||0)<35000?'You can comment here again in about 30 seconds. Your text is kept.':'Couldn’t post your comment. Your text is kept. Try again.'; A.renderLayer(); focusComposer(); }
  A.busyEnd(bk);
}
const strangerAt={}; // v5.0.5: my last comment on a post by someone I'm not friends with (the rules ask for 30 seconds between them)
function scrollCommentsEnd(){ requestAnimationFrame(()=>{const sc=document.querySelector('#layer .k-cmtscroll');if(sc){sc.scrollTop=sc.scrollHeight;return;}const l=document.querySelector('#layer .k-cmtlist');if(l&&l.lastElementChild){try{l.lastElementChild.scrollIntoView({block:'nearest'});}catch(e){}}}); }
// v6.4.0 (owner): the author changes the words of their own comment. Only text and the server's 'edited' time are written;
// nobody is notified again. The Save button is off while it saves (double taps), and the words are kept on an error.
function focusEdit(){ setTimeout(()=>{const i=document.getElementById('k2cedit');if(i){try{i.focus();i.setSelectionRange(i.value.length,i.value.length);}catch(e){}}},30); }
function cancelEdit(){ const k=K(), cid=k.cEdit; if(!cid) return; k.cEdit=null; k.eDraft=null; k.eErr=''; k.eBusy=false; A.renderLayer();
  setTimeout(()=>{const b=document.querySelector(`#layer [data-k2="cmtmore"][data-cid="${CSS.escape(cid)}"]`);if(b){try{b.focus({preventScroll:true});}catch(e){}}},30); }
export async function saveCommentEdit(form){
  const k=K(), sh=view().sheet, cid=form.dataset.cid; if(!onPost(sh)||!cid||k.cEdit!==cid) return;
  const inp=form.querySelector('input[name="text"]'), text=String(inp&&inp.value||'').trim().slice(0,280);
  const key=sh.uid+'/'+sh.id, list=A.cmtCache()[key]||[], c=list.find(x=>x.id===cid);
  k.eDraft=text;
  if(!c||c.from!==U().uid){ cancelEdit(); return; }
  if(!text){ k.eErr='Write something first, or delete the comment.'; A.renderLayer(); focusEdit(); return; }
  if(text===c.text){ cancelEdit(); return; }
  if(!online()){ k.eErr='Needs internet to save.'; A.renderLayer(); focusEdit(); return; }
  if(A.hasBadWords(text)){ k.eErr=A.BAD_MSG; A.renderLayer(); focusEdit(); return; }
  const bk='ce'+cid; if(!A.busyStart(bk)) return;
  k.eBusy=true; k.eErr=''; A.renderLayer();
  try{
    await A.fb.update(`public/${sh.uid}/events/${sh.id}/comments/${cid}`,{text,edited:A.fb.now()});
    c.text=text; c.edited=Date.now(); k.eBusy=false; if(k.cEdit===cid){ k.cEdit=null; k.eDraft=null; } A.renderLayer();
  }catch(e){ k.eBusy=false; k.eErr='Couldn’t save your change. Your words are kept. Try again.'; A.renderLayer(); focusEdit(); }
  A.busyEnd(bk);
}
function focusComposer(){ setTimeout(()=>{const i=document.getElementById('k2cin');if(i){try{i.focus();}catch(e){}}},30); }
function deleteComment(uid,id,cid){
  const k=K(), key='gone:'+cid;
  // v5.0.5: the app lowers the count on crew posts; a post opened from Discover is a separate copy, so lower it here too.
  const go=async()=>{ const ev=findEv(uid,id), n=ev&&ev.nc; await A.deleteComment(uid,id,cid,true); dropDel(key); if(ev&&n&&ev.nc===n){ ev.nc=n-1; A.render(); A.renderLayer(); } };
  k.cHide.add(key); A.renderLayer();
  noteDel(key,{k:'cmt',uid,id,cid}); // D-05: survives a closed tab; replayed at the next start
  const t=setTimeout(async()=>{ delete k.pending[key]; try{ await go(); }catch(e){ dropDel(key); k.cHide.delete(key); A.renderLayer(); A.toast('Couldn’t delete the comment. Try again.'); } },8000);
  k.pending[key]={t,commit:go};
  A.toastAction('Comment deleted.','Undo',()=>{clearTimeout(t);delete k.pending[key];dropDel(key);k.cHide.delete(key);A.renderLayer();},8000);
}

// ---------------- menus ----------------
function openMenu(uid,id){
  const ev=findEv(uid,id); if(!ev) return;
  const mine=uid===U().uid, w=(S().wins||[]).find(x=>'win-'+x.id===id);
  view().sheet={type:'k2menu',uid,id,mine};
  A.renderLayer();
}
function menuHTML(s){
  const ev=findEv(s.uid,s.id); if(!ev) return F.sheet('Post','<p class="k-help">This post isn’t available any more.</p>');
  const mine=s.uid===U().uid, w=(S().wins||[]).find(x=>'win-'+x.id===s.id);
  return F.postMenuHTML({uid:s.uid,id:s.id,mine,name:nm(s.uid),aud:F.audOf(ev),canEdit:mine&&ev.kind==='win',canShare:mine&&!!w,canShout:true});
}
async function deletePost(uid,id){
  const ev=findEv(uid,id); if(!ev) return;
  const nc=Math.max(0,ev.nc|0);
  const ok=await confirmDialog({title:'Delete this post?',body:nc?`Its ${nc} ${nc===1?'comment':'comments'} will be deleted too.`:'It will be removed for everyone you shared it with.',confirmLabel:'Delete post',cancelLabel:'Keep post',danger:true});
  if(!ok) return;
  const k=K(), key=evKey(uid,id);
  view().sheet=null; A.renderLayer();
  k.hide.add(key); A.render();
  const commit=()=>{ delete k.pending[key]; if(uid===U().uid){ unpublishCity(id); unpublishDiscover(id); } return A.deleteEvent(`public/${uid}/events/${id}`).then(()=>{ dropDel(key); const so=SO(); so.feed=(so.feed||[]).filter(e=>!(e.uid===uid&&e.id===id)); if(so.myEv) delete so.myEv[id]; k.hide.delete(key); saveCache(); A.render(); }).catch(()=>{ dropDel(key); k.hide.delete(key); A.render(); A.toast('Couldn’t delete the post. Try again.'); }); };
  noteDel(key,{k:'post',uid,id}); // D-05
  const t=setTimeout(commit,8000); k.pending[key]={t,commit};
  A.toastAction('Post deleted.','Undo',()=>{ clearTimeout(t); delete k.pending[key]; dropDel(key); k.hide.delete(key); A.render(); },8000);
}
// A closing tab commits any delete that was still waiting for its Undo window.
// D-05: pagehide does not wait for the network, so each waiting delete is also written to this phone (kinn-pdel-<uid>) when its
// timer starts and removed on commit or Undo. Notes left over (tab killed, phone off) run once at the next start.
const pdelKey=()=>'kinn-pdel-'+((U()||{}).uid||'');
function pdelRead(){ try{ const o=JSON.parse(localStorage.getItem(pdelKey())||'{}'); return o&&typeof o==='object'?o:{}; }catch(e){ return {}; } }
function pdelWrite(o){ try{ if(Object.keys(o).length) localStorage.setItem(pdelKey(),JSON.stringify(o)); else localStorage.removeItem(pdelKey()); }catch(e){} }
export function noteDel(key,rec){ if(!U()) return; const o=pdelRead(); o[key]=Object.assign({at:Date.now()},rec); pdelWrite(o); }
export function dropDel(key){ if(!U()) return; const o=pdelRead(); if(key in o){ delete o[key]; pdelWrite(o); } }
export const pendingDeletes=()=>pdelRead();
let pdelRun=null;
export function replayPendingDeletes(){
  if(pdelRun) return pdelRun; const u=U(); if(!u||!online()) return Promise.resolve(0);
  const o=pdelRead(), now=Date.now(), keys=Object.keys(o).filter(key=>!(K().pending||{})[key]&&now-((o[key]||{}).at||0)>=15000); if(!keys.length) return Promise.resolve(0); // review: a note under 15 s old may still be in another tab's Undo window
  pdelRun=(async()=>{ let n=0;
    for(const key of keys){ const r=o[key]||{};
      try{
        if(r.k==='cmt'&&r.uid&&r.id&&r.cid){ const c=await A.fb.get(`public/${r.uid}/events/${r.id}/comments/${r.cid}`); if(c) await A.deleteComment(r.uid,r.id,r.cid,true); } // review: already gone = the batch (with nc -1) landed before the tab died; never send it twice
        else if((r.k==='post'||r.k==='story')&&r.uid&&r.id){ if(r.k==='post'&&r.uid===u.uid){ unpublishCity(r.id); unpublishDiscover(r.id); } await A.deleteEvent(`public/${r.uid}/events/${r.id}`); }
        dropDel(key); n++;
      }catch(e){ if(isDenied(e)) dropDel(key); /* refused = already gone or not ours; other errors try again next start */ }
    }
    if(n){ const so=SO(); so.feed=(so.feed||[]).filter(e=>!keys.includes(evKey(e.uid,e.id))); A.render(); }
    return n; })().finally(()=>{ pdelRun=null; });
  return pdelRun;
}
function flushPending(){ const k=view().k2; if(!k||!k.pending) return; Object.keys(k.pending).forEach(key=>{const p=k.pending[key];clearTimeout(p.t);try{p.commit();}catch(e){}}); k.pending={}; }
function mute(uid){
  const s=S(); if(isMuted(uid)) return;
  s.muted=(s.muted||[]).concat([uid]); A.saveUser({muted:A.fb.arrAdd(uid)});
  view().sheet=null; A.renderLayer(); closeStory(); A.render();
  A.toastAction('Hid '+first(nm(uid))+'’s posts and stories.','Undo',()=>unmute(uid,true),8000);
}
function unmute(uid,quiet){
  const s=S(); s.muted=(s.muted||[]).filter(x=>x!==uid); A.saveUser({muted:A.fb.arrDel(uid)}); feedAt=0; A.render(); if(view().sheet&&view().sheet.type==='k2close') A.renderLayer();
  if(!quiet) A.toast('Showing '+first(nm(uid))+'’s posts again.');
}

// ---------------- reactions and seen-by sheet ----------------
// v4.2.2 (B3): people who reacted but are not on your friends list showed as ‘A friend’. Their public card is read once, then the sheet redraws with names.
const nameTried=new Set();
export function loadReactorNames(ev){ const rx=(ev&&ev.reactions)||{}, need=Object.keys(rx).filter(u=>rx[u]&&u!==U().uid&&!SO().pubs[u]&&!nameTried.has(u)); need.forEach(u=>nameTried.add(u)); if(!need.length||!A.ensurePubs) return false; A.ensurePubs(need).then(()=>{ const sh=view().sheet; if(sh&&sh.type==='reactors') A.renderLayer(); }).catch(()=>{}); return true; }
function reactorsSheetHTML(s){
  const ev=findEv(s.uid,s.id)||{}, mine=s.uid===U().uid, rx=ev.reactions||{}; loadReactorNames(ev);
  const reacts=Object.keys(rx).filter(u=>rx[u]).map(u=>({uid:u,name:nm(u),emoji:rx[u]}));
  const seen=F.seenList(ev,U().uid).map(x=>({uid:x.uid,name:nm(x.uid),at:x.at}));
  return F.reactorsHTML({mine,name:nm(s.uid),tab:mine&&s.tab==='seen'?'seen':'reactions',reacts,seen,face:(id,n)=>A.av(id,n,36),when:ago});
}

// ---------------- shout-out and nudge ----------------
function shoutSheetHTML(s){
  if(s.pick===undefined){ s.presets=s.bday?[s.text||'🎂 Happy birthday']:F.SHOUT_PRESETS; s.pick=0; s.note=''; }
  s.name=nm(s.uid);
  return F.shoutHTML(Object.assign({},s,{offline:!online()}));
}
async function sendShout(form){
  const sh=view().sheet; if(!sh||sh.type!=='shout') return;
  const note=String(form.querySelector('[name="note"]').value||'').trim().slice(0,100); sh.note=note;
  const text=((sh.pick!=null?sh.presets[sh.pick]:'')+(note?(sh.pick!=null?' · ':'')+note:'')).trim().slice(0,140);
  if(!text){sh.err='Pick a message or write one.';A.renderLayer();return;}
  if(note&&A.hasBadWords(note)){sh.err=A.BAD_MSG;A.renderLayer();return;}
  if(S().blocked.includes(sh.uid)){A.toast('You’ve blocked this person.');return;}
  if(!online()){return;}
  const lk='kinn-shouts-'+sh.uid+'-'+today(), n=+(A.ls.get(lk)||0);
  if(n>=3){sh.err='You’ve sent 3 shout-outs to them today. Save some for tomorrow.';A.renderLayer();return;}
  sh.busy=true; sh.err=''; A.renderLayer();
  try{
    await A.sendNotifStrict(sh.uid,'shout_'+Date.now()+'_'+U().uid,{kind:'shoutout',text});
    A.ls.set(lk,String(n+1)); if(sh.bday) A.ls.set('kinn-wish-'+sh.uid+'-'+today(),'1');
    A.bumpC('shout'); const who=first(nm(sh.uid)); view().sheet=null; A.renderLayer(); A.render(); A.toast(sh.bday?'Birthday wish sent to '+who+'.':'Shout-out sent to '+who+'.');
  }catch(e){ sh.busy=false; sh.err='Couldn’t send. Check your connection and try again.'; A.renderLayer(); }
}
function nudgeOpen(uid){
  const p=SO().pubs[uid]||{};
  if(S().blocked.includes(uid)||p.noNudge){return;}
  view().sheet={type:'k2nudge',uid,name:nm(uid),presets:F.NUDGE_PRESETS,pick:0,done:!!A.ls.get('kinn-nudged-'+uid+'-'+utcDay()),err:''};
  A.renderLayer();
}
async function nudgeSend(){
  const sh=view().sheet; if(!sh||sh.type!=='k2nudge'||sh.busy) return;
  if(!online()) return;
  const day=utcDay(), id='nudge_'+day+'_'+U().uid; sh.busy=true; sh.err=''; A.renderLayer();
  try{
    await A.sendNotifStrict(sh.uid,id,{kind:'nudge',text:sh.presets[sh.pick]});
    A.ls.set('kinn-nudged-'+sh.uid+'-'+day,'1'); const who=first(sh.name);
    view().sheet=null; A.renderLayer(); A.toast('Nudge sent to '+who+'.');
  }catch(e){
    sh.busy=false;
    if(e&&e.code==='permission-denied'){ A.ls.set('kinn-nudged-'+sh.uid+'-'+day,'1'); sh.done=true; }
    else sh.err='Couldn’t send. Check your connection and try again.';
    A.renderLayer();
  }
}

// ---------------- composer additions (the Share a win sheet lives in app.js) ----------------
// v5.0.2: Crew, then Close friends (only when the list has people), then Only me, then Crew again.
export function nextAud(cur,closeN){ const order=['crew','close','me'].filter(a=>a!=='close'||closeN>0); const i=order.indexOf(cur); return order[(i+1)%order.length]; }
export const audIcon=a=>(F.AUD[a]||F.AUD.crew).icon;
// v5.0.2 (owner): a public account's posts go to Discover with the city (never the area). Hidden when the person switched
// "Show my city on posts" off in Privacy, or tapped City on this post.
export function postCity(s){ const name=CT.cityOf(S().homeArea), can=S().private===false&&!!name&&!(s&&s.story); return {can,name,on:can&&S().hideCity!==true&&!(s&&s.noCity)}; }
export function composeExtras(s){ return F.composeExtrasHTML(s,{defaultAud:defaultAud(),closeCount:closeCount(),friendCount:SO().friends.length,city:CT.cityOf(S().homeArea)}); }
export function composeDirty(s){ return !!(s&&((s.note||'').trim()||s.photo||s.wtype||s.showAch)); }
export const confirmDiscard=()=>confirmDialog({title:'Discard this post?',body:'What you wrote will be lost.',confirmLabel:'Discard',cancelLabel:'Keep editing',danger:true});
// Build the event body. With "Show numbers" off, distances, times, weights and reps are left out.
export function winEvent(w,o){
  const t=w.type, sm=A.winSummary(w), emoji=A.winEmoji(t);
  const plain={run:'went for a run',swim:'went for a swim',cycle:'went for a ride',walk:'went for a walk',gym:'hit a new gym PR',other:'did it: '+(w.title||'a new goal')}[t]||'shared a win';
  const wd={};
  if(o.nums){ Object.keys(w).forEach(k=>{if(w[k]!==undefined&&w[k]!==null&&w[k]!==''&&k!=='id'&&k!=='date')wd[k]=w[k];}); if(t==='gym'){const ex=A.exOf(w.ex);if(ex)wd.exName=ex.name;} }
  else { wd.type=t; if(t==='other'&&w.title) wd.title=w.title; }
  const base=o.nums?sm.text:plain;
  const evd={kind:'win',text:(base+(w.note?' · '+w.note:'')).slice(0,116)+' '+emoji,win:wd,aud:F.AUD[o.aud]?o.aud:'crew'};
  if(o.photo) evd.photo=o.photo;
  return evd;
}
// v4.2 (owner): something shared from the story camera is a 24-hour story; anything else is a post that stays.
// v6.3.0 (P3): a story carries exp (posted + 24 h) so a Firestore TTL policy on the events collection group can delete it on the server.
export const asStory=(ev,story,now)=>story?Object.assign({},ev,{kind:'story',exp:new Date((now||Date.now())+864e5)}):ev;
// Profile: your posts (never stories), newest first, minus ones already in the Achievements grid. Tap opens the post.
// priv: wins you saved without posting ({val,sub,label}); they sit at the end of the grid with a lock and open nothing.
export function myPostsHTML(evs,skipIds,me,priv){
  const skip=new Set(skipIds||[]);
  const list=(evs||[]).filter(e=>e&&e.id&&!isStory(e)&&e.kind!=='streak'&&!skip.has(e.id)).sort((a,b)=>(b.at||0)-(a.at||0));
  const pv=priv||[], n=list.length+pv.length;
  if(!n) return '';
  const pt=pv.map(w=>`<div class="k-ptile is-stat is-private" role="img" aria-label="${esc('Private win, only you see it: '+w.label)}"><span class="k-ptile-lock" aria-hidden="true">${icon('lock',14)}</span><span class="k-ptile-stat" aria-hidden="true">${icon('trophy',18)}<b>${esc(w.val)}</b><small>${esc(w.sub)}</small></span></div>`).join('');
  return `<h2 class="k-sr">${n} ${n===1?'post':'posts'}</h2>${postGridHTML(list,me,'your post',pt)}`;
}
// A 3-column grid of post tiles; each opens the post. who: words for the label ("your post", "Asha's post").
export function postGridHTML(list,uid,who,tail){
  const tile=e=>{const pic=typeof e.photo==='string'&&e.photo.slice(0,11)==='data:image/';
    const f=pic?null:F.tileFacts(e);
    const inner=pic?`<img src="${photoPic(e.photo)}" alt="" loading="lazy" decoding="async">`:f?`<span class="k-ptile-stat">${icon(f.icon,18)}<b>${esc(f.val)}</b><small>${esc(f.sub)}</small></span>`:`<span class="k-ptile-text">${esc(String(e.text||'').trim().slice(0,80))}</span>`;
    return `<button type="button" class="k-ptile kf-press${pic?' has-pic':f?' is-stat':' is-text lap-tint--'+tintFor(uid)}" data-act="k2" data-k2="post" data-uid="${esc(uid)}" data-id="${esc(e.id)}" aria-label="Open ${esc(who)}: ${esc(String(e.text||'Post').slice(0,60))}">${inner}</button>`;};
  return `<div class="k-pgrid">${list.slice(0,30).map(tile).join('')}${tail||''}</div>`;
}

// ---------------- someone else's profile: their posts (v4.2) ----------------
// Public profile: anyone signed in sees their crew-audience posts. Private profile: only accepted crew; everyone else
// sees a lock card. Close-friends posts show only to people on their list. Stories and streak notes never show here.
// The rules already enforce this (public/{uid}/events read); the app only asks for what it may read.
const profPosts={};
export const canSeePosts=(pub,friend)=>!!pub&&(friend||pub.private!==true);
export const profileGridList=rows=>(rows||[]).filter(e=>e&&e.id&&!isStory(e)&&e.kind!=='streak').sort((a,b)=>(b.at||0)-(a.at||0));
export function profilePostsState(uid){return profPosts[uid]||null;}
export async function loadProfilePosts(uid,pub,friend,force){
  if(!pub) return false; // their card has not loaded yet; try again on the next draw
  const c=profPosts[uid];
  if(!force&&c&&(c.state==='loading'||Date.now()-c.at<120000)) return false;
  if(!canSeePosts(pub,friend)){profPosts[uid]={state:'locked',list:[],at:Date.now()};return !c||c.state!=='locked';}
  profPosts[uid]={state:'loading',list:(c&&c.list)||[],at:Date.now()};
  try{
    const auds=['crew']; if(friend&&await amInClose(uid)) auds.push('close');
    const rows=[]; for(const a of auds){ (await listEvents(uid,a,0)).forEach(r=>rows.push(r)); }
    const seen=new Set();
    profPosts[uid]={state:'ok',list:profileGridList(rows.filter(r=>!seen.has(r.id)&&seen.add(r.id))),at:Date.now()};
  }catch(e){
    const denied=e&&(e.code==='permission-denied'||/permission/i.test(String(e.message)));
    profPosts[uid]={state:denied?'locked':'error',list:[],at:Date.now()};
  }
  return true;
}
export function profilePostsHTML(uid,pub,friend){
  const first=esc(String((pub&&pub.name)||'They').split(' ')[0]), c=profPosts[uid];
  const head=`<h2 class="sechead k-ptitle">Posts</h2>`;
  if(!pub) return '';
  if(!canSeePosts(pub,friend)||(c&&c.state==='locked'))
    return head+`<section class="k-plock" aria-label="Posts are private"><span class="k-plock-ic" aria-hidden="true">${icon('lock',28)}</span><b>This account is private</b><span>Only ${first}’s crew can see ${first}’s posts. Send a request to see them once ${first} accepts.</span></section>`;
  if(!c||(c.state==='loading'&&!c.list.length)) return head+`<div class="k-pgrid is-loading" role="status" aria-label="Loading posts">${'<span class="k-ptile k-ptile--skel"></span>'.repeat(3)}</div>`;
  if(c.state==='error'&&!c.list.length) return head+`<p class="k-help" role="status">Couldn’t load ${first}’s posts. Check your connection and open the profile again.</p>`;
  if(!c.list.length) return head+`<p class="k-help k-pempty">${first} hasn’t posted yet.</p>`;
  const shown=c.list.filter(e=>e.hide!==true&&!flagged().has(`public/${uid}/events/${e.id}`)), n=shown.length;
  return `<h2 class="k-sr">${n} ${n===1?'post':'posts'}</h2>`+postGridHTML(c.list.filter(e=>e.hide!==true&&!flagged().has(`public/${uid}/events/${e.id}`)),uid,first+'’s post'); // v4.5.0: not posts hidden after reports
}
// v5.0.1: a words-only post (no photo key at all; the rules allow it).
export function textEvent(note,aud){ return {kind:'win',text:String(note||'').slice(0,116),aud:F.AUD[aud]?aud:'crew'}; }
export function photoEvent(note,photo,aud){ return {kind:'win',text:(note||'Shared a moment 📸').slice(0,116),photo,aud:F.AUD[aud]?aud:'crew'}; }
// v6.2.0 (owner): no 10-second limit any more. The limit said "Couldn't post" while the save was still on its way, and the
// post then appeared anyway. Now the composer waits for the real answer (with Cancel), and o.run (ui6/post.js) is the post
// being saved: Cancel deletes it, and nothing after the save runs once it is cancelled.
export async function publishEvent(id,evd,o){
  o=o||{}; const run=o.run;
  if(!online()) return {ok:false,msg:'Needs internet to post. You can save it without posting.'};
  const path=`public/${U().uid}/events/${id}`; if(run) run.path=path;
  try{ await A.fb.set(path,Object.assign({at:A.fb.now()},evd),true); }
  catch(e){ if(run&&run.cancelled) return {ok:false,cancelled:true}; return {ok:false,msg:'Couldn’t post. Your text is kept. Try again.'}; }
  if(run&&run.cancelled) return {ok:false,cancelled:true};
  if(o.city) await publishCity(id,evd);
  if(run&&run.cancelled){ unpublishCity(id); return {ok:false,cancelled:true}; }
  if(evd.photo&&evd.photo.length>BIG_PHOTO) bigPhotos(l=>l.filter(x=>x.id!==id).concat([{id,t:Date.now()}]));
  await publishDiscover(id,evd,o&&o.dcity);
  return {ok:true};
}
// v5.0.2 (owner): full-quality photos go back to a decent size after 24 hours. The app that posted remembers which of its
// posts carry a big photo and, once a day has passed, saves the photo again at the everyday size (app.js downsizePhoto).
export const BIG_PHOTO=215000, SHRINK_AFTER=24*3600e3;
const bigKey=()=>'kinn-bigph-'+(U()?U().uid:'');
function bigPhotos(fn){ let l=[]; try{ l=JSON.parse(A.ls.get(bigKey())||'[]'); }catch(e){} if(!Array.isArray(l)) l=[]; if(fn){ l=fn(l).slice(-60); try{ A.ls.set(bigKey(),JSON.stringify(l)); }catch(e){} } return l; }
export const dueToShrink=(l,now)=>(l||[]).filter(x=>x&&x.id&&now-(+x.t||0)>=SHRINK_AFTER).slice(0,5);
let shrinking=false;
export async function shrinkOldPhotos(){
  if(shrinking||!online()||!U()||!A.downsizePhoto) return; const due=dueToShrink(bigPhotos(),Date.now()); if(!due.length) return; shrinking=true;
  try{ for(const x of due){ const path=`public/${U().uid}/events/${x.id}`;
    try{ const ev=await A.fb.get(path); let done=!ev||!ev.photo||ev.photo.length<=BIG_PHOTO;
      if(!done){ const small=await A.downsizePhoto(ev.photo); if(small&&small.length<ev.photo.length){ await A.fb.update(path,{photo:small}); const row=(SO().feed||[]).find(r=>r.id===x.id&&r.uid===U().uid); if(row) row.photo=small; } done=true; }
      if(done) bigPhotos(l=>l.filter(y=>y.id!==x.id));
    }catch(e){ /* try again next time */ } } }
  finally{ shrinking=false; }
}
// ---------------- v2 E6 (spec 62): the Discover copy of a post, only when the author switched "Public in {city}" on ----------------
async function publishCity(id,evd){
  const city=CT.cityOf(S().homeArea); if(!CT.canPublic(evd.aud,city)) return;
  const now=Date.now(), p=CT.cityPost({uid:U().uid,name:A.myName(),city,text:evd.text,now}), path=CT.pathOf(city,U().uid,id);
  if(!p.text) return;
  try{ await A.fb.set(path,Object.assign(p,{at:A.fb.now()})); const l=(S().cposts||[]).filter(x=>x.p!==path).concat([{p:path,id,exp:p.exp.getTime()}]).slice(-200); S().cposts=l; A.saveUser({cposts:l}); CS.at=0; }
  catch(e){ A.toast('Posted to your crew. Couldn’t add it to Discover.'); }
}
// The Discover copy goes when the post is deleted, when its time is up, and on account deletion.
// ---------------- v4.5.0: Discover ----------------
// Only an account that is clearly public (private === false) is copied to Discover, and only crew posts that are wins,
// runs, workouts or photos. The copy goes when the post is deleted, when its audience changes, or when you go private.
const DST={list:[],loading:false,loaded:false,err:false,at:0,cards:{},cardAt:{},denied:new Set(),orig:{},origAt:{},kept:''};
// v6.1.0 (BUG-072): how long a suggested person's card and the Discover list stay good, also after closing the app.
const CARD_MS=3*3600e3, DISC_MS=20*60000, DISC_OPEN_MS=120000;
let keepT=null;
// One read of someone's card. Refused = they are not shown; a dropped connection is not remembered.
const readCard=id=>A.fb.get('public/'+id).then(p=>{ if(p) DST.cards[id]=p; DST.denied.delete(id); },e=>{ if(isDenied(e)) DST.denied.add(id); else delete DST.cardAt[id]; });
const keepDisc=()=>{ const u=U(); if(!u) return; clearTimeout(keepT); keepT=setTimeout(()=>{ if(!U()||U().uid!==u.uid) return; const cards={}; Object.keys(DST.cardAt).slice(-120).forEach(id=>{ cards[id]=[DST.cardAt[id],DST.cards[id]||null]; });
  keepPut(u.uid,'cards',{cards,denied:[...DST.denied]}); if(DST.loaded) keepPut(u.uid,'disc',DST.list,DST.at); },1200); };
async function fromKept(){
  const u=U(); if(!u||DST.kept===u.uid) return; DST.kept=u.uid;
  const [d,c]=await Promise.all([keepGet(u.uid,'disc',DISC_MS),keepGet(u.uid,'cards',CARD_MS)]); if(!U()||U().uid!==u.uid) return;
  if(c&&c.v){ Object.entries(c.v.cards||{}).forEach(([id,x])=>{ if(!DST.cardAt[id]&&Date.now()-x[0]<CARD_MS){ DST.cardAt[id]=x[0]; if(x[1]) DST.cards[id]=x[1]; } }); (c.v.denied||[]).forEach(id=>DST.denied.add(id)); }
  if(d&&!DST.loaded&&Array.isArray(d.v)){ DST.list=d.v; DST.at=d.at; DST.loaded=true; checkAuthors(); }
}
// v5.0.4 (owner): cheers and comments on Discover posts live on the author's real post. Load the real posts behind the copies
// you can see (12 at a time, each at most every 5 minutes), so the cheer bar shows the real count and your own cheer.
const evIdOf=p=>String(p.id||'').slice(String(p.by||'').length+1);
function loadOrig(list){
  if(!online()) return; const now=Date.now();
  const need=list.filter(p=>p.by&&p.by!==U().uid&&!(DST.origAt[p.id]>now-300000)).slice(0,12); if(!need.length) return;
  need.forEach(p=>{DST.origAt[p.id]=now;});
  Promise.all(need.map(p=>{const id=evIdOf(p);return A.fb.get(`public/${p.by}/events/${id}`).then(d=>{if(d) DST.orig[p.by+'/'+id]=Object.assign({uid:p.by,id},d);}).catch(()=>{});})).then(()=>(A.renderSoon||A.render)());
}
export const discState=()=>DST;
// v5.2.2: nothing shows Discover any more, so no public copy is made (it cost a write, a refused delete and split cheers).
// Old copies still go when the post is deleted, and expire after 30 days.
export async function publishDiscover(){ return; }
export async function unpublishDiscover(id){ try{ await A.fb.del('discover/'+DS.discoverId(U().uid,id)); }catch(e){ if(!isDenied(e)) /* v5.0.5: refused = there was no copy */ A.toast('Couldn’t take it off Discover. Try again, or it leaves in 30 days.'); } DST.list=DST.list.filter(p=>p.id!==DS.discoverId(U().uid,id)); }
const isDenied=e=>!!e&&(e.code==='permission-denied'||e.code==='not-found'||/permission/i.test(String(e.message)));
// v5.0.5: a new caption reaches the Discover copy too (the rules let the author set its words only to the post's own words).
export async function syncDiscoverText(id,text){
  if(S().private!==false) return true; const pid=DS.discoverId(U().uid,id);
  try{ await A.fb.update('discover/'+pid,{text}); const p=DST.list.find(x=>x.id===pid); if(p) p.text=text; }catch(e){ if(!isDenied(e)) return false; /* refused = this post has no copy */ }
  return true;
}
// Going private (or deleting the account): every Discover copy of mine goes. Returns true when none are left. Until it
// succeeds a note stays on the phone (kinn-disc-unpub-<uid>) and the next start tries again.
export async function unpublishAllDiscover(uid){
  uid=uid||(U()&&U().uid); if(!uid) return false;
  const key='kinn-disc-unpub-'+uid; try{ localStorage.setItem(key,'1'); }catch(e){}
  let done=false;
  try{ for(let i=0;i<25;i++){ const rows=await A.fb.list('discover',{where:[['by','==',uid]],limit:40}); if(!rows.length){ done=true; break; } for(const r of rows) await A.fb.del('discover/'+r.id); } }catch(e){ done=false; }
  DST.list=DST.list.filter(p=>p.by!==uid); keepDisc();
  if(done){ try{ localStorage.removeItem(key); }catch(e){} }
  return done;
}
export function retryUnpublish(){ const u=U(); if(!u||!online()) return; replayPendingDeletes(); /* D-05 */ let p=null; try{ p=localStorage.getItem('kinn-disc-unpub-'+u.uid); }catch(e){} if(p&&S().private!==false) unpublishAllDiscover(u.uid); }
// Someone who blocked you: their card can't be read (permission denied), so their Discover posts are left out. One read per
// author an hour; friends' cards are already loaded.
function checkAuthors(){
  const so=SO(), me=U().uid, seen=new Set();
  const need=DST.list.map(p=>p.by).filter(b=>b&&b!==me&&!seen.has(b)&&seen.add(b)&&!(so.pubs||{})[b]&&!DST.cards[b]&&!(DST.cardAt[b]>Date.now()-CARD_MS));
  if(!need.length) return;
  need.forEach(b=>{DST.cardAt[b]=Date.now();});
  Promise.all(need.map(readCard)).then(()=>{ keepDisc(); (A.renderSoon||A.render)(); });
}
async function loadDiscover(force,age){
  if(!online()||DST.loading) return;
  if(!force&&DST.loaded&&Date.now()-DST.at<(age||DISC_MS)) return;
  if(!force&&DST.fails&&Date.now()-DST.failAt<(DST.fails>1?120000:30000)) return; // D-26: after a failed read wait 30 s, then 2 minutes; the Retry button passes force
  DST.loading=true; DST.err=false;
  await fromKept(); DST.ready=true;
  if(!force){ if(DST.loaded&&Date.now()-DST.at<(age||DISC_MS)){ DST.loading=false; (A.renderSoon||A.render)(); return; } }
  try{ DST.list=await A.fb.list('discover',{orderBy:['at','desc'],limit:DS.LIMIT}); DST.loaded=true; DST.at=Date.now(); DST.fails=0; checkAuthors(); keepDisc(); }
  catch(e){ DST.err=true; DST.fails=(DST.fails||0)+1; DST.failAt=Date.now(); }
  DST.loading=false; (A.renderSoon||A.render)();
}
const suggKey=()=>'kinn-suggx-'+U().uid;
const dismissed=()=>{ try{ return JSON.parse(A.ls.get(suggKey()))||[]; }catch(e){ return []; } };
const discHidKey=()=>'kinn-dischide-'+U().uid;
const discHidden=()=>{ try{ return JSON.parse(A.ls.get(discHidKey()))||[]; }catch(e){ return []; } };
function suggestions(){
  const so=SO();
  const pending=(so.reqOut||[]).map(r=>r.to).concat((so.reqIn||[]).map(r=>r.from));
  const list=DS.suggest(U().uid,so.friends||[],so.pubs||{},{blocked:S().blocked||[],pending,dismissed:dismissed()});
  // Cards for people we have not loaded yet (at most 15 reads, once an hour each). Blocked-by-them cards can't be read: skip.
  const need=list.filter(s=>!so.pubs[s.uid]&&!DST.cards[s.uid]&&!(DST.cardAt[s.uid]>Date.now()-CARD_MS));
  if(need.length&&online()&&DST.ready){ need.forEach(s=>{DST.cardAt[s.uid]=Date.now();}); Promise.all(need.map(s=>readCard(s.uid))).then(()=>{ keepDisc(); (A.renderSoon||A.render)(); }); }
  return list.filter(s=>so.pubs[s.uid]||DST.cards[s.uid]);
}
// v5.0.2 (owner): random public profiles for people with few friends. A new order each time the app opens.
const PEOPLE_SEED=(Date.now()%1e9)|0;
// v5.0.5 (owner): people from my communities and group chats first, then public accounts, however many friends I have.
// Members of 3 communities, 30 each, at most once an hour. A card is read before someone shows: not if they are away or blocked me.
const SHARED={key:'',at:0,clubs:[]};
function loadShared(){
  const ids=(S().kclubs||[]).slice(-3), key=U().uid+':'+ids.join(); if(!online()||(SHARED.key===key&&Date.now()-SHARED.at<3600e3)) return;
  if(SHARED.key!==key) SHARED.clubs=[]; SHARED.key=key; SHARED.at=Date.now(); if(!ids.length) return;
  const uid=U().uid;
  keepGet(uid,'shared',CARD_MS).then(k=>k&&k.v&&k.v.key===key?k.v.clubs:Promise.all(ids.map(async id=>{ try{ const [c,members]=await Promise.all([A.fb.get('clubs/'+id),A.fb.list('clubs/'+id+'/members',{limit:30})]); return c?{name:c.name,members}:null; }catch(e){ return null; } }))
    .then(l=>{ if(l.length&&l.every(Boolean)) keepPut(uid,'shared',{key,clubs:l}); return l; }))
    .then(l=>{ if(SHARED.key!==key) return; SHARED.clubs=l.filter(Boolean); (A.renderSoon||A.render)(); });
}
function sharedList(o){
  loadShared(); const so=SO(), card=u=>(so.pubs||{})[u]||DST.cards[u];
  const list=DS.sharedPeople(SHARED.key.startsWith(U().uid+':')?SHARED.clubs:[],(so.chats||[]).filter(c=>c.type==='group'),o);
  const need=list.filter(p=>!card(p.uid)&&!(DST.cardAt[p.uid]>Date.now()-CARD_MS));
  if(need.length&&online()&&DST.ready){ need.forEach(p=>{DST.cardAt[p.uid]=Date.now();}); Promise.all(need.map(p=>readCard(p.uid))).then(()=>{ keepDisc(); (A.renderSoon||A.render)(); }); }
  return list.filter(p=>card(p.uid)&&card(p.uid).away!==true);
}
export function peopleList(max){
  const so=SO();
  loadDiscover(false);
  const shown=new Set(suggestions().map(s=>s.uid));
  const o={me:U().uid,friends:so.friends||[],pending:(so.reqOut||[]).map(r=>r.to).concat((so.reqIn||[]).map(r=>r.from)),blocked:S().blocked||[],dismissed:dismissed().concat([...shown],[...DST.denied])};
  const shared=sharedList(o), ids=new Set(shared.map(p=>p.uid));
  // v5.2.0: then people who chose to be suggested (most accounts are private, so the rows above are often empty).
  const find=findPeople(o).filter(p=>!ids.has(p.uid)&&ids.add(p.uid));
  return shared.concat(find,DS.randomPeople(DST.list,Object.assign(o,{seed:PEOPLE_SEED,max:max||8})).filter(p=>!ids.has(p.uid)));
}
export const peopleHTML=max=>DS.peopleRowHTML(peopleList(max),{face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),online:online()});
// v5.0.1 (Figma 7.2): Add friends also shows People you may know.
// v5.0.3 (owner): at most 6 people a day, everywhere the row shows (Kin, Discover, Club Crew, Add friends). The day's 6 are
// kept on this phone; × does not bring a new one, and a new 6 (in a new mix) comes the next day.
const pymkKey=()=>'kinn-pymk-'+U().uid;
function pymkDay(){ let st=null; try{ st=JSON.parse(A.ls.get(pymkKey())); }catch(e){ st=null; } if(!st||st.day!==today()||!Array.isArray(st.ids)) st={day:today(),ids:[],prev:st&&Array.isArray(st.ids)?st.ids:[]}; return st; }
const daySeed=()=>{ let h=2166136261; for(const ch of today()+U().uid){ h=Math.imul(h^ch.charCodeAt(0),16777619); } return h>>>0; };
// v5.2.1: o.gone = people who left the row for a reason (added, asked, hid, blocked): they still count towards the day's 6.
const pymkGone=()=>{ const so=SO(); return new Set([].concat(so.friends||[],(so.reqOut||[]).map(r=>r.to),(so.reqIn||[]).map(r=>r.from),S().blocked||[],dismissed())); };
function pymkRow(list,o){ const st=pymkDay(), was=JSON.stringify(st.ids), h=DS.suggestRowHTML(list,Object.assign({},o,{seed:daySeed(),session:st,gone:pymkGone()})); if(JSON.stringify(st.ids)!==was) A.ls.set(pymkKey(),JSON.stringify(st)); return h; }
REG.pymk=()=>{ const so=SO(); return pymkRow(suggestions(),{cards:Object.assign({},DST.cards,so.pubs||{}),pubs:so.pubs||{},face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),online:online(),people:peopleList(8)}); };
function discoverHTML(){
  loadDiscover(false,DISC_OPEN_MS);
  const me=U().uid, so=SO();
  const fl=flagged(); const list=DS.visible(DST.list.filter(p=>!fl.has('discover/'+p.id)),{me,blocked:S().blocked||[],hidden:discHidden(),denied:DST.denied,now:Date.now()});
  const cards=Object.assign({},DST.cards,so.pubs||{});
  const st=pymkDay(), n=JSON.stringify(st.ids); loadOrig(list);
  const cheer=p=>{ if(p.hide===true) return ''; const ev=DST.orig[p.by+'/'+evIdOf(p)]||(p.by===me?findEv(me,evIdOf(p)):null); return ev?F.cheerBarHTML(ev,{myUid:me,online:online()}):''; };
  const h=DS.discoverHTML({cheer,list,suggest:suggestions(),seed:daySeed(),session:st,gone:pymkGone(),people:peopleList(8),cards,pubs:so.pubs||{},me,online:online(),offline:!online(),loading:DST.loading||!DST.loaded,err:DST.err,
    private:S().private!==false,face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),when:v=>ago(CT_ms(v)),
    isFriend:uid=>(so.friends||[]).includes(uid),pending:uid=>(so.reqOut||[]).some(r=>r.to===uid)});
  if(JSON.stringify(st.ids)!==n) A.ls.set(pymkKey(),JSON.stringify(st));
  return h;
}
// The city section stays under Discover only when you picked an area and it has posts.
function cityNearHTML(){ const city=CT.cityOf(S().homeArea); if(!city) return ''; loadCity(false); const rows=cityRows(); return rows.length?`<h2 class="k-group-title">Near you</h2>${cityHTML()}`:''; }
export function discMenuHTML(p){
  const mine=p.by===U().uid, row=(k,ic,label,sub,cls)=>`<button type="button" class="k-row is-link${cls?' '+cls:''}" data-act="k2" data-k2="${k}">${icon(ic,22)}<span class="k-row-main">${esc(label)}${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
  return F.sheet(mine?'Your Discover post':p.name+'’s post',`<div class="k-list">${mine?row('dremove','trash','Remove from Discover','Your post stays with your crew','k-row--danger')
    :row('dhide','eye','Hide this post','Only for you')+row('dreport','flag','Report','After 3 reports it is hidden until KinnFit reviews it')}</div>`);
}
async function unpublishCity(id){ const l=S().cposts||[], hit=l.filter(x=>x.id===id); if(!hit.length) return; for(const x of hit) await A.fb.del(x.p).catch(()=>{}); S().cposts=l.filter(x=>x.id!==id); A.saveUser({cposts:S().cposts}); }
export async function cleanCity(all){
  const l=S().cposts||[], gone=all?l:CT.expired(l,Date.now()); if(!gone.length) return;
  const done=[]; for(const x of gone){ try{ await A.fb.del(x.p); done.push(x); }catch(e){ /* kept on the list for the next try */ } }
  S().cposts=l.filter(x=>!done.includes(x)); if(!all) A.saveUser({cposts:S().cposts});
}
// Data export: my Discover copies that are still stored.
export async function exportCity(){ const L=[]; for(const x of (S().cposts||[])){ const p=await A.fb.get(x.p).catch(()=>null); if(p) L.push('• '+p.city+': '+p.text+'  (until '+new Date(x.exp).toLocaleDateString('en-IN')+')'); } return L; }
const CS={list:[],loaded:'',loading:false,err:false,at:0};
async function loadCity(force){
  const city=CT.cityOf(S().homeArea); if(!city||!online()||CS.loading) return;
  if(!force&&CS.loaded===city&&Date.now()-CS.at<60000) return;
  CS.loading=true; CS.err=false;
  try{ const rows=await A.fb.list(`city/${CT.cityKey(city)}/posts`,{orderBy:['at','desc'],limit:CT.MAX_LIST}); CS.list=rows; CS.loaded=city; CS.at=Date.now(); }
  catch(e){ CS.err=true; }
  CS.loading=false; (A.renderSoon||A.render)();
}
const hiddenCity=()=>{ try{ return JSON.parse(A.ls.get('kinn-cityhide-'+U().uid))||[]; }catch(e){ return []; } };
const cityRows=()=>CT.visible(CS.list,{now:Date.now(),blocked:S().blocked||[],away:uid=>{const p=SO().pubs&&SO().pubs[uid];return !!p&&p.away===true;},hidden:hiddenCity()});
function cityHTML(){
  const city=CT.cityOf(S().homeArea); loadCity(false);
  return F.cityFeedHTML({city,list:cityRows(),loading:CS.loading||CS.loaded!==city,err:CS.err,offline:!online(),myUid:U().uid,face:(id,n)=>A.av(id,id===U().uid?A.myName():n,40),when:v=>ago(CT_ms(v)),left:p=>CT.daysLeft(p,Date.now())});
}
const CT_ms=v=>v&&typeof v.toMillis==='function'?v.toMillis():+v||Date.now();
// After a post lands: remember the audience, refresh, and offer Undo for 5 seconds (Undo removes the post, it stays saved privately).
// v6.2.0: evd = the post just saved; it shows at the top of Kin at once (the feed load then brings the saved copy).
export function afterPost(id,aud,saved,evd,story){
  rememberAud(aud); feedAt=0;
  if(evd){ const so=SO(), row=POST.localRow(U().uid,id,evd,Date.now()); so.feed=[row].concat((so.feed||[]).filter(e=>!(e.uid===row.uid&&e.id===id))); so.myEv=so.myEv||{}; so.myEv[id]=row; }
  setTimeout(()=>{loadFeed(true);A.loadMyEvents(true);},600);
  A.toastAction(story?'Added to your story.':'Posted to '+F.AUD[aud].label+'.','Undo',()=>undoPost(id,saved)); /* SP-E11: the owner's 2 s; toastAction takes no time */
}
// Undo (and "Stop posting" answered after the save had finished): the post and its public copies go; an achievement stays saved.
const undone=new Set(); // Undo and "Stop and discard" may both answer for the same post
export async function undoPost(id,saved){
  if(undone.has(id)) return; undone.add(id);
  unpublishDiscover(id); unpublishCity(id); // v4.5.0: the public copies go too
  try{ await A.deleteEvent(`public/${U().uid}/events/${id}`); }catch(e){ undone.delete(id); A.toast('Couldn\'t remove it. Check your connection and try again.'); return; } // BUG-080: say removed only when it is
  const so=SO(); so.feed=(so.feed||[]).filter(e=>!(e.uid===U().uid&&e.id===id)); if(so.myEv) delete so.myEv[id]; A.render();
  A.toast(saved?'Post removed. Saved to your achievements.':'Post removed.');
}
export const audLabel=compositeAud=>F.compositeLabel(compositeAud);
// ---------------- sheets router (called from app.js sheetHTML) ----------------
export function sheetHTML(s){
  switch(s.type){
    case 'k2post': return detailHTML(s);
    case 'cmts': if(!s.uid) return ''; return detailHTML(s,true);
    case 'k2menu': return menuHTML(s);
    case 'k2week': { const r=recapData(true); /* v5.9.0: your own sheet knows the weight change; it is shared only when the switch is on */ return F.weekShareHTML(r,{canShare:!!navigator.share,weightOn:s.weight===true,hasWeight:r.weightChange!=null}); }
    case 'k2aud': return F.changeAudienceHTML(s.aud,{closeCount:closeCount(),friendCount:SO().friends.length});
    case 'k2cap': return F.editCaptionHTML(s);
    case 'reactors': return reactorsSheetHTML(s);
    case 'shout': return shoutSheetHTML(s);
    case 'k2nudge': return F.nudgeHTML(Object.assign({},s,{offline:!online()}));
    case 'k2close': return closePageHTML();
    case 'k2disc': { const p=DST.list.find(x=>x.id===s.id); return p?discMenuHTML(p):''; }
    case 'k2city': { const p=CS.list.find(x=>x.id===s.id); return p?F.cityMenuHTML(p,{myUid:U().uid}):''; }
    case 'k2views': return viewsSheetHTML(s);
    case 'k2storymenu': return SV.storyMenuHTML({uid:s.uid,id:s.id,name:nm(s.uid)},F.sheet);
  }
  return '';
}
export const isK2Sheet=t=>t==='cmts'||t==='reactors'||t==='shout'||(typeof t==='string'&&t.slice(0,2)==='k2');
export function input(e){
  const t=e.target; if(!t) return;
  if(t.id==='k2cedit'){ const k=K(); k.eDraft=t.value; if(k.eErr){k.eErr='';t.removeAttribute('aria-invalid');const er=t.closest('form').querySelector('.k-error');if(er)er.remove();} } // v6.4.0: the edit box keeps its words through redraws
  if(t.id==='k2cin'){ const k=K(); k.draft=t.value; if(k.err){k.err='';t.removeAttribute('aria-invalid');const er=t.closest('form').querySelector('.k-error');if(er)er.remove();} }
  if(t.id==='k2note'&&view().sheet&&view().sheet.type==='shout'){ view().sheet.note=t.value; }
  if(t.id==='k2sr'&&st) st.reply=t.value;
}

// ---------------- clicks ----------------
export async function click(name,b,e){
  const d=b.dataset, k=K(), sh=view().sheet;
  switch(name){
    case 'filter': k.filter=d.v; A.render(); return;
    case 'more': k.more+=20; A.render(); return;
    case 'feedretry': k.feedErr=k.feedPart=false; SO().feedLoaded=false; feedAt=0; feedTries=0; A.render(); return;
    case 'react': if(cheerOk(d.uid,d.id)) react(d.uid,d.id,d.e); return; // v6.3.0 (TS8): only friends, when the account says so
    case 'post': if(st) closeStory(true); openPost(d.uid,d.id); return;
    case 'cmts': if(st) closeStory(true); openPost(d.uid,d.id,'cmts'); return;
    case 'menu': openMenu(d.uid,d.id); return;
    case 'reactors': { if(st) closeStory(true); const ev=findEv(d.uid,d.id)||{}; view().sheet={type:'reactors',uid:d.uid,id:d.id,tab:d.tab==='seen'?'seen':'reactions'}; if(d.uid===U().uid) A.ls.set('kinn-rx-'+U().uid,JSON.stringify(A.rxKeys().slice(-500))); loadReactorNames(ev); A.renderLayer(); A.render(); return; }
    case 'rtab': if(sh&&sh.type==='reactors'){sh.tab=d.v;A.renderLayer();} return;
    case 'compose': A.openPostCam?A.openPostCam('post'):A.openCompose(); return; // v5.0.2: Post opens the camera
    case 'storycam': A.openStoryCam(); return;
    case 'shareme': A.shareMyLink(); return;
    case 'recapopen': view().sheet={type:'k2week',weight:false}; A.renderLayer(); return;
    case 'recapweight': if(sh&&sh.type==='k2week'){ sh.weight=!sh.weight; A.renderLayer(); } return;
    case 'recapshare': { const t=F.weekShareText(recapData(true),!!(sh&&sh.type==='k2week'&&sh.weight)); if(navigator.share){ try{await navigator.share({text:t});}catch(er){ return; } } else { try{await navigator.clipboard.writeText(t); A.toast('Copied. Paste it anywhere.');}catch(er){ A.toast(t); } } view().sheet=null; A.renderLayer(); return; }
    // menu actions
    case 'editcap': { const ev=findEv(d.uid,d.id); if(!ev) return; view().sheet={type:'k2cap',uid:d.uid,id:d.id,text:String(ev.text||'').slice(0,120),err:''}; A.renderLayer(); return; }
    case 'audience': { const ev=findEv(d.uid,d.id); if(!ev) return; view().sheet={type:'k2aud',uid:d.uid,id:d.id,aud:F.audOf(ev)}; A.renderLayer(); return; }
    case 'audpick': { if(b.getAttribute('aria-disabled')==='true'){A.toast('Add friends to your Close friends list first.');return;} if(sh&&sh.type==='achieve'){A.readWinForm();sh.aud=d.v;A.renderLayer();return;} if(sh&&sh.type==='k2aud'){sh.aud=d.v;A.renderLayer();} return; }
    case 'audsave': { if(!sh||sh.type!=='k2aud') return; if(sh.busy) return; /* SP-K6: a double tap saved twice */ if(!online()){A.toast('Needs internet to change this.');return;} const ev=findEv(sh.uid,sh.id); sh.busy=true; try{ await A.fb.update(`public/${sh.uid}/events/${sh.id}`,{aud:sh.aud}); patchEv(sh.uid,sh.id,{aud:sh.aud}); if(sh.uid===U().uid){ if(sh.aud==='crew'&&ev) await publishDiscover(sh.id,ev); else if(sh.aud!=='crew'){ await unpublishDiscover(sh.id); unpublishCity(sh.id); } } /* v4.5.0: the Discover copy follows the audience */ rememberAud(sh.aud); view().sheet=null; A.renderLayer(); A.render(); A.toast('Now shared with '+F.AUD[sh.aud].label+'.'); }catch(er){ sh.busy=false; A.toast('Couldn’t change that. Try again.'); } return; }
    case 'cityretry': loadCity(true); A.render(); return;
    case 'dretry': loadDiscover(true); A.render(); return;
    case 'dmenu': view().sheet={type:'k2disc',id:d.id}; A.renderLayer(); return;
    case 'suggx': { A.ls.set(suggKey(),JSON.stringify(dismissed().concat([d.uid]).slice(-200))); A.render(); return; }
    case 'dhide': { const id=sh&&sh.id; if(id) A.ls.set(discHidKey(),JSON.stringify(discHidden().concat([id]).slice(-200))); view().sheet=null; A.renderLayer(); A.render(); A.toast('Hidden.'); return; }
    case 'dreport': { const p=sh&&DST.list.find(x=>x.id===sh.id); view().sheet=null; A.renderLayer(); if(p) A.openDiscReport('discover/'+p.id,p.by,p.name+': '+(p.text||'(photo)')); return; }
    case 'dremove': { const p=sh&&DST.list.find(x=>x.id===sh.id); view().sheet=null; A.renderLayer(); if(!p) return; try{ await A.fb.del('discover/'+p.id); DST.list=DST.list.filter(x=>x.id!==p.id); keepDisc(); A.render(); A.toast('Removed from Discover.'); }catch(e){ A.toast('Couldn’t remove it. Try again.'); } return; }
    case 'citymenu': view().sheet={type:'k2city',id:d.id}; A.renderLayer(); return;
    case 'cityhide': { const id=sh&&sh.id; if(id){ A.ls.set('kinn-cityhide-'+U().uid,JSON.stringify(hiddenCity().concat([id]).slice(-200))); } view().sheet=null; A.renderLayer(); A.render(); A.toast('Hidden.'); return; }
    case 'cityreport': { const p=sh&&CS.list.find(x=>x.id===sh.id); view().sheet=null; A.renderLayer(); if(p) A.openCityReport(`city/${CT.cityKey(CS.loaded)}/posts/${p.id}`,p.by,p.name+': '+p.text); return; }
    case 'cityremove': { const p=sh&&CS.list.find(x=>x.id===sh.id); view().sheet=null; A.renderLayer(); if(!p) return; try{ await A.fb.del(`city/${CT.cityKey(CS.loaded)}/posts/${p.id}`); CS.list=CS.list.filter(x=>x.id!==p.id); S().cposts=(S().cposts||[]).filter(x=>!x.p.endsWith('/'+p.id)); A.saveUser({cposts:S().cposts}); A.toast('Removed from Discover.'); }catch(e){ A.toast('Couldn’t remove it. Try again.'); } A.render(); return; }
    // v5.0.2 (owner): the glass buttons in the photo editor.
    case 'edaud': { if(sh&&sh.type==='achieve'){ A.readWinForm(); sh.aud=nextAud(chosenAud(sh),closeCount()); A.renderLayer(); A.announce&&A.announce('Who sees this: '+audLabel(sh.aud)); } return; }
    case 'edcity': { if(sh&&sh.type==='achieve'){ A.readWinForm(); sh.noCity=!sh.noCity; A.renderLayer(); } return; }
    case 'edclose': { if(!(sh&&sh.type==='achieve')) return; if(!closeCount()){ A.toast('Add friends to your Close friends list first.'); return; } A.readWinForm(); sh.aud='close'; const f=document.getElementById('winform'); if(f) f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true})); return; }
    case 'nums': { if(sh&&sh.type==='achieve'){A.readWinForm();sh.showNums=sh.showNums===false;A.renderLayer();} return; }
    case 'sharepic': { const id=d.id||(sh&&sh.id); if(st) closeStory(true); view().sheet=null; A.renderLayer(); A.shareWinEvent(id); return; }
    case 'delete': deletePost(d.uid,d.id); return;
    case 'mute': mute(d.uid); return;
    case 'report': { const ev=findEv(d.uid,d.id)||{}; closeStory(true); view().sheet=null; A.openReport('post',d.uid,d.id,ev.text); return; }
    case 'block': closeStory(true); A.openBlock(d.uid); return;
    case 'shout': view().sheet={type:'shout',uid:d.uid,text:''}; A.renderLayer(); return;
    case 'shoutpick': if(sh&&sh.type==='shout'){sh.note=(document.getElementById('k2note')||{}).value||sh.note;sh.pick=+d.i;A.renderLayer();} return;
    case 'nudgeopen': nudgeOpen(d.uid); return;
    case 'nudgepick': if(sh&&sh.type==='k2nudge'){sh.pick=+d.i;A.renderLayer();} return;
    case 'nudgesend': nudgeSend(); return;
    // comments
    case 'cmtmore': k.cOpen=k.cOpen===d.cid?null:d.cid; A.renderLayer(); return;
    // v5.7.0 (owner): Reply answers in that comment's thread (replies to a reply join the same thread); the thread opens.
    case 'cmtreply': { const i=document.getElementById('k2cin'); if(i) k.draft=i.value; const top=d.re||d.cid; k.reTo={id:top,name:d.name||''}; k.reTo.rt=d.re?d.cid:''; /* v6.4.0: the reply answered, for its @name */ (k.threads||(k.threads=new Set())).add(top); A.renderLayer(); focusComposer(); return; }
    case 'cmtrecancel': { const i=document.getElementById('k2cin'); if(i) k.draft=i.value; k.reTo=null; A.renderLayer(); focusComposer(); return; }
    // v6.4.0 (owner): edit your own comment in place.
    case 'cmtedit': { k.cEdit=d.cid; k.eDraft=null; k.eErr=''; k.cOpen=null; A.renderLayer(); focusEdit(); return; }
    case 'cmteditno': cancelEdit(); return;
    case 'cmtthread': { const t=k.threads||(k.threads=new Set()); if(t.has(d.cid)) t.delete(d.cid); else t.add(d.cid); A.renderLayer(); return; }
    case 'cmtshow': k.cShow.add(d.cid); A.renderLayer(); return;
    case 'cmthide': k.cHide.add(d.cid); k.cShow.delete(d.cid); k.cOpen=null; A.renderLayer(); A.toast('Comment hidden.'); return;
    case 'cmtdel': if(onPost(sh)) deleteComment(sh.uid,sh.id,d.cid); return;
    case 'cmtreport': if(onPost(sh)) A.openCommentReport(sh.uid,sh.id,d.cid); return;
    case 'cmtblock': A.openBlock(d.uid); return;
    case 'cmtloadmore': if(onPost(sh)){b.disabled=true;A.loadComments(sh.uid,sh.id,true);} return; // v6.1.0 (BUG-064); v6.2.0 (BUG-073): its own name, 'cmtmore' is a comment's menu
    case 'cmtretry': if(onPost(sh)){delete A.cmtCache()[sh.uid+'/'+sh.id];A.renderLayer();A.loadComments(sh.uid,sh.id);} return;
    // Close friends
    // v5.0.5: Back returns to where it was opened from (Settings, the post being written, the audience sheet), not to the page behind.
    case 'closeopen': { if(sh&&sh.type==='achieve') A.readWinForm(); view().sheet={type:'k2close',from:sh&&['settings4','achieve','k2aud'].includes(sh.type)?sh:null}; A.renderLayer(); return; }
    case 'closeback': view().sheet=(sh&&sh.from)||null; A.renderLayer(); return;
    case 'closetoggle': setClose(d.uid,!(S().closeFriends||[]).includes(d.uid)); return;
    case 'unmute': unmute(d.uid); return;
    // stories
    case 'storyopen': openStory(d.uid); return;
    case 'storynext': if(st&&st.suppress){st.suppress=false;return;} stepStory(1); return;
    case 'storyprev': if(st&&st.suppress){st.suppress=false;return;} stepStory(-1); return;
    case 'storyclose': closeStory(); return;
    case 'storypause': if(st){st.paused=!st.paused;syncStory();} return;
    case 'storymenu': view().sheet={type:'k2storymenu',uid:d.uid,id:d.id}; A.renderLayer(); return;
    case 'storyviewsretry': { const id=d.id; if(!id) return; if(views[id]) views[id].at=0; loadViews(id); A.renderLayer(); return; }
    case 'storyviews': { const ev=curEv(); if(!st||!ev||st.order[st.ui]!==U().uid) return; views[ev.id]&&(views[ev.id].at=0); loadViews(ev.id); view().sheet={type:'k2views',id:ev.id}; A.renderLayer(); return; }
    case 'storydel': if(st){st.confirmDel=true;paintStory();const b2=document.querySelector('.k-sv-confirm .k-btn');if(b2)b2.focus();} return;
    case 'storydelno': if(st){st.confirmDel=false;paintStory();} return;
    case 'storydelyes': storyDelete(); return;
  }
}
export function submit(name,form,e){
  e.preventDefault();
  if(name==='comment') return postComment(form);
  if(name==='cmtedit') return saveCommentEdit(form);
  if(name==='shout') return sendShout(form);
  if(name==='storyreply') return sendReply(form);
  if(name==='editcap') return saveCaption(form);
}
async function saveCaption(form){
  const sh=view().sheet; if(!sh||sh.type!=='k2cap') return;
  const text=String(form.querySelector('[name="cap"]').value||'').trim().slice(0,120); sh.text=text;
  if(!text){sh.err='Write something, or keep the old caption.';A.renderLayer();return;}
  if(A.hasBadWords(text)){sh.err=A.BAD_MSG;A.renderLayer();return;}
  if(!online()){sh.err='Needs internet to save.';A.renderLayer();return;}
  try{ await A.fb.update(`public/${sh.uid}/events/${sh.id}`,{text}); patchEv(sh.uid,sh.id,{text}); const both=sh.uid!==U().uid||await syncDiscoverText(sh.id,text); view().sheet=null; A.renderLayer(); A.render(); A.toast(both?'Caption saved.':'Caption saved for your crew, but Discover still shows the old one. Save it again to retry.'); }
  catch(er){ sh.err='Couldn’t save. Your text is kept. Try again.'; A.renderLayer(); }
}

// ---------------- stories (F2-02, F2-03) ----------------
let st=null, tickT=null, unlockPage=null, lastTick=0;
const TICK=100;
function storyView(uid,ev){
  const w=ev.win, mine=uid===U().uid; let card=null;
  if(w&&w.dist!=null||w&&w.kg!=null){ try{ const sm=A.winSummary(w); card={title:sm.title,stat:sm.stat,sub:sm.sub}; }catch(e){ card=null; } }
  const type=(w&&w.type)||'other';
  const rs=F.seenList(ev,U().uid);
  return {uid,id:ev.id,name:nm(uid),mine,aud:ev.aud,when:A.storyWhen(ev.at),photo:typeof ev.photo==='string'&&ev.photo.slice(0,11)==='data:image/'?ev.photo:'',text:String(ev.text||''),
    card,note:w&&w.note,bg:A.WIN_BG[type],iconHTML:A.winIcon(type),nc:ev.nc|0,seen:rs.length,myReaction:(ev.reactions||{})[U().uid]||'',canShare:mine&&!!(S().wins||[]).find(x=>'win-'+x.id===ev.id)};
}
export function openStory(uid){
  const g=storyGroups(); if(!g[uid]||!g[uid].length) return;
  if(uid!==U().uid) A.bumpC('story');
  const order=uid===U().uid?[uid]:[uid].concat(Object.keys(g).filter(u=>u!==U().uid&&u!==uid).sort((a,b)=>hasUnseen(g[b])-hasUnseen(g[a])));
  const seen=seenSet(), first_=g[uid].findIndex(e=>!seen.has(e.uid+'/'+e.id));
  st={g,order,ui:0,si:first_<0?0:first_,paused:false,hold:false,elapsed:0,manual:reduceMotion(),confirmDel:false,reply:'',err:'',running:false,suppress:false,opener:document.activeElement};
  document.body.classList.add('noscroll'); if(unlockPage) unlockPage(); unlockPage=lockScroll(document,window,'.k-sv-reply,#layer');
  lastTick=0; st.fresh=true; paintStory(true); clearInterval(tickT); tickT=setInterval(tick,TICK);
}
function curEv(){ const l=st&&st.g[st.order[st.ui]]; return l&&l[st.si]; }
function paintStory(focus){
  if(!st) return; const L=document.getElementById('storylayer'); if(!L) return;
  const uid=st.order[st.ui], list=st.g[uid]; let ev=list[st.si];
  const live=findEv(uid,ev.id); const removed=!live&&!(uid===U().uid&&(SO().myEv||{})[ev.id]);
  const c=removed?{removed:true,uid,id:ev.id,name:nm(uid),mine:uid===U().uid,when:''}:storyView(uid,live||ev);
  if(!removed){ const s=seenSet(); if(!s.has(uid+'/'+ev.id)){ s.add(uid+'/'+ev.id); A.ls.set('kinn-story-'+U().uid,JSON.stringify([...s].slice(-300))); }
    // v6.2.0 (owner): a story view goes to the story's own list (views/{me}), which only its owner can read. It used to be a
    // "seen" field on the story itself, which everyone who could see the story could also read.
    if(uid!==U().uid&&online()) markViewed(uid,ev.id); }
  if(uid===U().uid&&!removed) loadViews(ev.id);
  const reply=document.getElementById('k2sr'); if(reply) st.reply=reply.value;
  const fa=document.activeElement, keep=fa&&fa!==L&&L.contains(fa)?(fa.id?'#'+fa.id:fa.dataset&&fa.dataset.k2?'[data-k2="'+fa.dataset.k2+'"]':''):''; /* SP-K1: the redraw keeps focus on the same button */
  const html=SV.storyViewerHTML({c,list,pos:st.si,count:list.length,paused:st.paused||st.hold,manual:st.manual,confirmDel:st.confirmDel,online:online(),reply:st.reply,err:st.err,face:(id,n)=>A.av(id,n,38),elapsed:st.elapsed,views:c.mine?viewsOf(c.id,live||ev):null});
  /* D-22 (MF-2): a live update changes the screen in place (the photo is not decoded again, the reply box and its focus stay); a new story is drawn fresh so its bar starts at the beginning */
  const fresh=st.fresh; st.fresh=false; /* a new story is drawn fresh so its bar starts at the beginning */
  if(fresh||!L.firstElementChild){ L.innerHTML=html; } else { try{ morph(L,html); }catch(e){ L.innerHTML=html; } }
  bindHold(L); fitStoryPhoto(L);
  if(focus){ const t=L.querySelector('.k-sv-btn,.k-btn'); if(t) try{t.focus();}catch(e){} }
  else if(keep){ let t=null; try{ t=L.querySelector(keep); }catch(e){} t=t||L.querySelector('.k-sv-btn,.k-btn'); if(t) try{t.focus({preventScroll:true});}catch(e){} }
}
// ---------------- v6.2.0 (owner): who viewed my story ----------------
// One document per viewer under the story (public/{owner}/events/{id}/views/{viewer}, only "at"). The viewer writes their own,
// once; only the owner can read the list (rules); people either side has blocked are left out. Stories only, not posts.
let viewed=null; const VIEWS_MS=60000, views={};
function markViewed(uid,id){
  const me=U().uid; if(!viewed||viewed.uid!==me){ let l=[]; try{ l=JSON.parse(A.ls.get('kinn-svw-'+me)||'[]'); }catch(e){} viewed={uid:me,set:new Set(Array.isArray(l)?l:[])}; }
  const k=uid+'/'+id, v=viewed; if(v.set.has(k)) return; v.set.add(k);
  const keep=()=>{ if(viewed===v) A.ls.set('kinn-svw-'+me,JSON.stringify([...v.set].slice(-300))); };
  if(A.rememberSent) A.rememberSent(`public/${uid}/events/${id}/views/${me}`); /* SP-P2: account deletion removes your views too */
  A.fb.set(`public/${uid}/events/${id}/views/${me}`,{at:A.fb.now()},false).then(keep,e=>{ if(isDenied(e)) keep(); else v.set.delete(k); }); // refused = already counted, or not allowed
}
// The owner's list: read when the story is shown (at most once a minute), names fetched for people not in the crew.
function loadViews(id){
  const me=U().uid, c=views[id]; if(!online()||(c&&(c.busy||Date.now()-c.at<VIEWS_MS))) return;
  views[id]=Object.assign({list:[],at:0},c,{busy:true});
  A.fb.list(`public/${me}/events/${id}/views`,{limit:500}).then(rows=>{ views[id]={list:rows.map(r=>({uid:r.id,at:tsMs(r.at)})),at:Date.now(),err:false}; const need=rows.map(r=>r.id).filter(u=>!SO().pubs[u]&&!nameTried.has(u)); need.forEach(u=>nameTried.add(u)); if(need.length&&A.ensurePubs) A.ensurePubs(need).then(redrawViews).catch(()=>{}); redrawViews(); },()=>{ views[id]=Object.assign({},views[id],{busy:false,err:true,at:Date.now()-VIEWS_MS+15000}); redrawViews(); }); // BUG-079: say it failed, not "nobody"
}
const tsMs=v=>v&&typeof v.toMillis==='function'?v.toMillis():+v||0;
export function viewersOf(list,seenMap,me,blocked,since){
  const out={}, bl=new Set(blocked||[]);
  (list||[]).forEach(x=>{ if(x&&x.uid&&!(since&&x.at&&x.at<since)) out[x.uid]=Math.max(out[x.uid]||0,x.at||0); });
  Object.keys(seenMap||{}).forEach(u=>{ out[u]=Math.max(out[u]||0,tsMs(seenMap[u])); }); // viewers still on an older app version
  return Object.keys(out).filter(u=>u!==me&&!bl.has(u)).map(u=>({uid:u,at:out[u]})).sort((a,b)=>b.at-a.at);
}
function viewsOf(id,ev){ const c=views[id]; return {loaded:!!(c&&c.at&&!c.err),err:!!(c&&c.err&&!c.busy),list:viewersOf(c&&c.list,ev&&ev.seen,U().uid,S().blocked,tsMs(ev&&ev.at)-60000)}; } // BUG-083: views older than this story are from an earlier one with the same id
function redrawViews(){ const sh=view().sheet; if(sh&&sh.type==='k2views') A.renderLayer(); else if(st&&st.order[st.ui]===U().uid) paintStory(); }
function viewsSheetHTML(s){
  const ev=findEv(U().uid,s.id)||(SO().myEv||{})[s.id]||{}, v=viewsOf(s.id,ev);
  const rows=v.list.map(x=>`<li class="k-row k-row--static">${A.av(x.uid,nm(x.uid),36)}<span class="k-row-main">${esc(nm(x.uid))}${x.at?`<small>${esc(ago(x.at))}</small>`:''}</span></li>`).join('');
  return F.sheet(v.list.length?'Viewed by '+(v.list.length>=SV.VIEWS_LIMIT?SV.VIEWS_LIMIT+'+':v.list.length):'Viewed by',v.list.length?`<ul class="k-list k-plain">${rows}</ul>`:`<p class="k-help" role="status">${v.loaded?'Nobody has opened this story yet.':!online()?'Needs internet to see who viewed it.':v.err?'Couldn\'t load who viewed it.':'Loading…'}</p>${v.err&&!v.loaded&&online()?`<button type="button" class="k-btn k-btn--ghost kf-press" data-k2="storyviewsretry" data-id="${esc(s.id)}">Try again</button>`:''}`);
}
function fitStoryPhoto(L){
  const img=L.querySelector('.k-sv-photo'), body=img&&img.closest('.k-sv-body'); if(!body) return;
  const f=()=>body.classList.toggle('is-wide',SV.wideShot(img.naturalWidth,img.naturalHeight));
  if(img.complete) f(); else img.addEventListener('load',f,{once:true});
}
function bindHold(L){
  const body=L.querySelector('.k-sv-body'); if(!body) return;
  let t=null;
  const end=()=>{ clearTimeout(t); if(st&&st.hold){ st.hold=false; st.suppress=true; setTimeout(()=>{if(st)st.suppress=false;},350); syncStory(); } };
  body.addEventListener('pointerdown',()=>{ clearTimeout(t); t=setTimeout(()=>{ if(st){ st.hold=true; syncStory(); } },SV.HOLD_MS); });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>body.addEventListener(ev,end));
}
function shouldRun(){
  if(!st||st.manual||st.paused||st.hold||st.confirmDel||document.hidden) return false;
  if(view().sheet) return false;
  const ae=document.activeElement; if(ae&&ae.closest&&ae.closest('.k-sv-reply')) return false;
  return true;
}
function syncStory(){
  if(!st) return; const root=document.querySelector('.k-sv'); if(!root) return;
  const p=!shouldRun(); root.dataset.paused=String(p);
  const btn=root.querySelector('[data-k2="storypause"]');
  if(btn){ btn.setAttribute('aria-pressed',String(st.paused)); btn.setAttribute('aria-label',st.paused?'Play stories':'Pause stories'); btn.innerHTML=icon(st.paused?'play':'pause',24); }
  let hint=root.querySelector('.k-sv-hint[role="status"]'); const want=(st.paused||st.hold)&&!st.manual;
  if(want&&!hint){ hint=document.createElement('p'); hint.className='k-sv-hint'; hint.setAttribute('role','status'); hint.textContent='Paused'; root.querySelector('.k-sv-body').after(hint); } else if(!want&&hint) hint.remove();
}
function tick(){
  if(!st) return;
  const run=shouldRun(); const root=document.querySelector('.k-sv');
  if(root&&root.dataset.paused!==String(!run)) root.dataset.paused=String(!run);
  const step=SV.tickStep(lastTick,Date.now(),run); lastTick=step.last; const add=step.add; /* D-22: real time since the last tick, only while running */
  if(!run) return;
  st.elapsed+=add; if(st.elapsed>=SV.STORY_MS) stepStory(1);
}
function onFocus(){ if(st) syncStory(); }
function stepStory(d){
  if(!st) return; const n=SV.advance(st,d); if(!n){ closeStory(); return; }
  st.ui=n.ui; st.si=n.si; st.elapsed=0; lastTick=0; st.confirmDel=false; st.err=''; st.reply=''; st.fresh=true; paintStory();
}
export const storyOpen=()=>!!st; // v6.2.0 (BUG-074): the phone's Back closes the story
export function closeStory(silent){
  if(!st) return; clearInterval(tickT); tickT=null; const o=st.opener; st=null;
  const L=document.getElementById('storylayer'); if(L) L.innerHTML='';
  document.body.classList.remove('noscroll'); if(unlockPage){ unlockPage(); unlockPage=null; }
  if(!silent){ A.render(); try{ if(o&&o.isConnected&&o.focus) o.focus({preventScroll:true}); }catch(e){} /* BUG-085: focus without jumping to the top */ }
}
function onKey(e){
  if(e.key==='Escape'&&(document.activeElement||{}).id==='k2cedit'){ e.preventDefault(); e.stopPropagation(); cancelEdit(); return; } // v6.4.0: Esc cancels an edit, the sheet stays
  if(!st||view().sheet) return;
  if(e.key==='Escape'){ e.preventDefault(); const t=document.activeElement; if(t&&t.id==='k2sr'&&t.value.trim()){ t.blur(); return; } /* SP-K5: the first Esc keeps a typed reply */ closeStory(); }
  else if(e.key==='ArrowRight'&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){ stepStory(1); }
  else if(e.key==='ArrowLeft'&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')){ stepStory(-1); }
}
async function sendReply(form){
  if(!st) return; const uid=form.dataset.uid, inp=form.querySelector('input[name="text"]'), text=String(inp.value||'').trim().slice(0,280); st.reply=text;
  if(!text) return;
  if(!online()){ st.err='Needs internet to reply.'; paintStory(); return; }
  if(A.hasBadWords(text)){ st.err=A.BAD_MSG; paintStory(); const i=document.getElementById('k2sr'); if(i) i.focus(); return; }
  const bk='sr'+uid; if(!A.busyStart(bk)) return; // v6.2.0 (BUG-075): a double tap sent the reply twice
  try{ await A.sendDMQuiet(uid,text); if(st){ inp.value=''; st.reply=''; st.err=''; try{ inp.blur(); }catch(e){} /* D-45 (STC-4): typing paused the story by focus; after a send it plays again */ paintStory(); } /* v6.2.0 (BUG-090): the redraw reads the box back, so empty it first */ A.toast('Reply sent to '+first(nm(uid))+'.'); }
  catch(e){ if(st){ st.err='Couldn’t send. Your text is kept. Try again.'; paintStory(); } }
  finally{ A.busyEnd(bk); }
}
async function storyDelete(){
  if(!st) return; const uid=st.order[st.ui], ev=curEv(); if(!ev||uid!==U().uid){ st.confirmDel=false; paintStory(); return; }
  const key=evKey(uid,ev.id), k=K(); k.hide.add(key);
  closeStory(); A.render();
  noteDel(key,{k:'story',uid,id:ev.id}); // D-05
  const t=setTimeout(()=>{ delete k.pending[key]; A.deleteEvent(`public/${uid}/events/${ev.id}`).then(()=>{dropDel(key);const so=SO();so.feed=(so.feed||[]).filter(e=>!(e.uid===uid&&e.id===ev.id));if(so.myEv)delete so.myEv[ev.id];k.hide.delete(key);A.render();}).catch(()=>{dropDel(key);k.hide.delete(key);A.render();A.toast('Couldn’t delete the story. Try again.');}); },8000);
  k.pending[key]={t,commit:()=>A.deleteEvent(`public/${uid}/events/${ev.id}`).then(()=>dropDel(key))};
  A.toastAction('Story deleted.','Undo',()=>{clearTimeout(t);delete k.pending[key];dropDel(key);k.hide.delete(key);A.render();},8000);
}

// v4.0.0-alpha.5 (P4): the friend menu in Crew toggles Close friends and Mute with the same code as the Home screens.
export { setClose, mute as muteFriend, unmute as unmuteFriend, isMuted };
// Profile counts (v4.2): posts on the wall (not stories or streak notes) and crew members you haven't blocked.
export const myPostCount=evs=>(evs||[]).filter(e=>e&&e.id&&!isStory(e)&&e.kind!=='streak').length;
export const crewCount=(friends,blocked)=>(friends||[]).filter(id=>!(blocked||[]).includes(id)).length;
// v5.8.1 (owner, Figma 10.1 v5.8.1): the photo wears the streak. The ring round it opens at the bottom for a flame and the
// number of days, and brightens towards them. No streak: a plain closed ring, nothing missing.
const RING_HALF=[0,17,21,25,29];
export function streakRingHTML(photo,days){
  const n=Math.max(0,Math.floor(Number(days)||0)), h=n?RING_HALF[Math.min(4,String(n).length)]:0, y=(52+Math.sqrt(51*51-h*h)).toFixed(2);
  const ring=n?`<defs><linearGradient id="kfring" x1="0" y1="0" x2="0" y2="104" gradientUnits="userSpaceOnUse"><stop offset=".15" stop-color="#3A3835"/><stop offset="1" stop-color="#F2F0EB"/></linearGradient></defs><path d="M${52-h} ${y}A51 51 0 1 1 ${52+h} ${y}" stroke="url(#kfring)"/>`:'<circle cx="52" cy="52" r="51" stroke="#3A3835"/>';
  return `<svg class="kf-photoring" viewBox="0 0 104 104" aria-hidden="true">${ring}</svg><span class="kf-ringpic">${photo}</span>${n?`<span class="kf-ringmark" aria-hidden="true"><svg viewBox="5 5 14 16.5" width="12" height="14"><path d="M12 21C8.1 21 5.5 18.4 5.5 14.8C5.5 11.2 8.5 9.2 9.5 5.5C12.2 7.1 12.9 9.8 12.5 11.5C13.5 11.1 14.3 10 14.5 8.7C16.2 10.3 18.5 12.3 18.5 14.8C18.5 18.4 15.9 21 12 21Z"/></svg><b class="num">${n}</b></span>`:''}`;
}
export const photoLabel=days=>'Change your photo'+(days>0?`. ${days} day streak`:'');
// 1,240 and 12.5K: three numbers always fit beside the photo.
export const shortCount=n=>{const v=Math.max(0,Math.floor(Number(n)||0));return v<10000?v.toLocaleString('en-IN'):(Math.floor(v/100)/10)+'K';};
export function profileStatsHTML(posts,crew,level){
  const one=(n,w)=>`<span class="k-pstat"><b class="num">${n}</b> ${w}${n===1?'':'s'}</span>`;
  if(level==null) return `<div class="k-pstats">${one(posts,'post')}${one(crew,'crew member')}</div>`;
  // v5.0 (Figma 10.1): numbers over small words. v5.8.1 (owner): three of them, no boxes, evenly spaced.
  const col=(v,w)=>`<span class="kf-pnum"><b class="num">${esc(String(v))}</b><small>${w}</small></span>`;
  return `<div class="kf-pnums">${col(shortCount(posts),posts===1?'post':'posts')}${col(shortCount(crew),'crew')}${col(level||0,'level')}</div>`;
}
