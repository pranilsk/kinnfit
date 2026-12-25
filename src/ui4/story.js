// KinnFit 4.0 P2: the story viewer (F2-02 friend's story, F2-03 your story). Pure markup and timing helpers; p2.js owns the state and timers.
// Accessible by design: a visible Pause/Play button, press-and-hold pause, progress bars with a text position, and under
// prefers-reduced-motion stories never advance on their own (the person taps Next).
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {pic} from './core/photo.js';
import {AUD,audOf,REACTS,REACT_NAMES,reactPicker} from './feed.js';

export const STORY_MS=6000;
export const HOLD_MS=250;

// Move through the queue. state = {order:[uid], g:{uid:[ev]}, ui, si}. Returns the new position or null at the end.
export function advance(st,d){
  let ui=st.ui, si=st.si+d;
  const len=u=>(st.g[st.order[u]]||[]).length;
  if(si>=len(ui)){ui++;si=0;if(ui>=st.order.length) return null;}
  else if(si<0){ if(ui>0){ui--;si=len(ui)-1;} else si=0; }
  return {ui,si};
}
// Time left on the current bar after a pause: elapsed counts only while playing.
// v6.3.0 (E8): a photo is "wide" (shown whole, not cropped) when it is less than 1.5 times as tall as it is wide.
export const wideShot=(w,h)=>w>0&&h>0&&h/w<1.5;
// D-45 (STC-7, SCG-4): the "who viewed" badge. A failed read says so ("!"), and the 500-row read limit is shown as "500+", never as the total.
export const VIEWS_LIMIT=500;
export function viewBadge(v){
  const n=v&&v.list?v.list.length:0;
  if(v&&v.err&&!n) return {text:'!',label:'Couldn’t load who viewed your story. Open to try again'};
  const t=n>=VIEWS_LIMIT?VIEWS_LIMIT+'+':String(n);
  return {text:n?t:v&&v.loaded?'0':'…',label:n?'Viewed by '+t+(n===1?' person':' people')+'. See who':'Who viewed your story'};
}
export function remaining(total,elapsed){return Math.max(0,total-Math.max(0,elapsed));}
// D-22 (MF-1): a late timer must not make a story longer than its bar. Each tick adds the real time since the last one, but only while
// the story is running; time spent paused or hidden is never added, and one long gap (a frozen phone) counts as at most `cap` ms.
export function tickStep(last,now,run,cap=1000){
  if(!run||!last) return {last:now,add:0};
  return {last:now,add:Math.max(0,Math.min(now-last,cap))};
}

function bars(list,si,o){
  return `<div class="k-sv-bars${o.manual?' is-manual':''}" aria-hidden="true">${list.map((_,i)=>`<span class="${i<si?'is-done':i===si?'is-cur':''}"><i${i===si&&!o.manual?` style="animation-duration:${STORY_MS}ms;animation-delay:-${o.elapsed||0}ms"`:''}></i></span>`).join('')}</div>`;
}
function content(c,o){
  if(c.removed) return `<div class="k-sv-card"><span class="k-sv-big">This story was removed.</span><button type="button" class="k-btn k-btn--volt k-btn--small is-auto" data-act="k2" data-k2="storynext">Next</button></div>`;
  // v6.3.0 (E8, owner): a blurred copy fills behind; a photo that isn't tall shows whole (p2.js fitStoryPhoto adds is-wide).
  if(c.photo) return `<img class="k-sv-bg" src="${pic(c.photo)}" alt="" aria-hidden="true" draggable="false"><img class="k-sv-photo" src="${pic(c.photo)}" alt="Photo from ${esc(c.name)}’s story" draggable="false">${c.card?`<div class="k-sv-overlay">${c.card.stat?`<span class="k-sv-stat">${esc(c.card.stat)}</span>`:''}${c.card.sub?`<span class="k-sv-sub">${esc(c.card.sub)}</span>`:''}</div>`:''}`;
  return `<div class="k-sv-card" style="--sv-bg:${esc(c.bg||'#FFC6B4')}"><span class="k-sv-ic" aria-hidden="true">${c.iconHTML||icon('trophy',48)}</span><span class="k-sv-big">${esc(c.card&&c.card.title?c.card.title:c.text)}</span>${c.card&&c.card.stat?`<span class="k-sv-stat">${esc(c.card.stat)}</span>`:''}${c.card&&c.card.sub?`<span class="k-sv-sub">${esc(c.card.sub)}</span>`:''}${c.note?`<span class="k-sv-note">“${esc(c.note)}”</span>`:''}</div>`;
}
function footMine(c,o){
  if(o.confirmDel) return `<div class="k-sv-confirm" role="alertdialog" aria-labelledby="k2sdt"><b id="k2sdt">Delete this story?</b><span>${c.nc?'Its '+c.nc+(c.nc===1?' comment':' comments')+' will be deleted too.':'This can’t be undone.'}</span><div class="k-sv-row"><button type="button" class="k-btn k-btn--ghost" data-act="k2" data-k2="storydelno">Keep story</button><button type="button" class="k-btn k-btn--danger" data-act="k2" data-k2="storydelyes">Delete story</button></div></div>`;
  // v6.2.0 (owner): who viewed your story, first in the row.
  const v=o.views, n=v&&v.list?v.list.length:0;
  const vb=viewBadge(v), seen=v?`<button type="button" class="k-btn k-btn--ghost k-btn--small" data-act="k2" data-k2="storyviews" aria-haspopup="dialog" aria-label="${esc(vb.label)}">${icon('eye',18)}${vb.text}</button>`:'';
  return `<div class="k-sv-row k-sv-row--wrap">${seen}<button type="button" class="k-btn k-btn--ghost k-btn--small" data-act="k2" data-k2="post" data-uid="${esc(c.uid)}" data-id="${esc(c.id)}">${icon('chat',18)}${c.nc?c.nc+(c.nc===1?' comment':' comments'):'Comments'}</button>
    ${c.canShare?`<button type="button" class="k-btn k-btn--ghost k-btn--small" data-act="k2" data-k2="sharepic" data-uid="${esc(c.uid)}" data-id="${esc(c.id)}">${icon('share',18)}Share picture</button>`:''}<button type="button" class="k-btn k-btn--ghost k-btn--small" data-act="k2" data-k2="storydel">${icon('trash',18)}Delete</button></div>`;
}
function footFriend(c,o){
  const off=!o.online, first=esc(String(c.name).split(' ')[0]);
  const my=c.myReaction||'';
  return `<form class="k-sv-reply" data-k2form="storyreply" data-uid="${esc(c.uid)}" novalidate><label class="k-sr" for="k2sr">Reply to ${first}</label><input class="k-input" id="k2sr" name="text" maxlength="280" autocomplete="off" placeholder="${off?'Needs internet':'Reply to '+first}" value="${esc(o.reply||'')}"${off?' disabled':''}${o.err?' aria-invalid="true"':''}><button type="submit" class="k-iconbtn k-send" aria-label="Send reply"${off?' disabled':''}>${icon('send',22)}</button></form>
    ${o.err?`<span class="k-error k-sv-err" role="alert">${icon('alert',16)}<span>${esc(o.err)}</span></span>`:''}
    <div class="k-sv-row">${reactPicker(REACTS.map(e=>`<button type="button" class="k-react" data-act="k2" data-k2="react" data-uid="${esc(c.uid)}" data-id="${esc(c.id)}" data-e="${e}" aria-pressed="${my===e}" aria-label="${REACT_NAMES[e]}${off?'. Needs internet':''}"${off?' aria-disabled="true"':''}><span aria-hidden="true">${e}</span></button>`).join(''),my,{dark:true})}
    <button type="button" class="k-iconbtn k-sv-more" data-act="k2" data-k2="storymenu" data-uid="${esc(c.uid)}" data-id="${esc(c.id)}" aria-label="More options for this story" aria-haspopup="dialog">${icon('more',24)}</button></div>`;
}
// o: {c (current story view model), pos, count, paused, manual, confirmDel, online, reply, err, mine, face}
export function storyViewerHTML(o){
  const c=o.c, label=c.mine?'Your story':c.name+'’s story', a=audOf({aud:c.aud});
  return `<div class="k-sv" role="dialog" aria-modal="true" aria-label="${esc(label)}, story ${o.pos+1} of ${o.count}" data-paused="${!!o.paused}">
    ${bars(o.list,o.pos,o)}
    <header class="k-sv-head">${o.face(c.uid,c.name)}<span class="k-sv-who"><b>${esc(c.mine?'Your story':c.name)}</b><span>${esc(c.when)}${c.mine?` · ${esc(AUD[a].label)}`:''}</span></span>
      ${o.manual?'':`<button type="button" class="k-iconbtn k-sv-btn" data-act="k2" data-k2="storypause" aria-pressed="${!!o.paused}" aria-label="${o.paused?'Play stories':'Pause stories'}">${icon(o.paused?'play':'pause',24)}</button>`}
      <button type="button" class="k-iconbtn k-sv-btn" data-act="k2" data-k2="storyclose" aria-label="Close stories">${icon('close',24)}</button></header>
    <div class="k-sv-body" data-k2hold="1"><button type="button" class="k-sv-zone is-left" data-act="k2" data-k2="storyprev" aria-label="Previous story"></button><button type="button" class="k-sv-zone is-right" data-act="k2" data-k2="storynext" aria-label="Next story"></button>${content(c,o)}</div>
    ${o.manual?`<p class="k-sv-hint">Stories don’t play on their own because Reduce motion is on. Tap Next.</p>`:''}
    ${o.paused&&!o.manual?`<p class="k-sv-hint" role="status">Paused</p>`:''}
    <footer class="k-sv-foot">${c.removed?'':c.mine?footMine(c,o):footFriend(c,o)}</footer></div>`;
}
export function storyMenuHTML(m,sheet){
  const first=String(m.name).split(' ')[0], data=` data-uid="${esc(m.uid)}" data-id="${esc(m.id)}"`;
  const row=(k2,ic,label,sub,cls)=>`<button type="button" class="k-row is-link${cls?' '+cls:''}" data-act="k2" data-k2="${k2}"${data}>${icon(ic,22)}<span class="k-row-main">${esc(label)}${sub?`<small>${esc(sub)}</small>`:''}</span></button>`;
  return sheet(first+'’s story',`<div class="k-list">${row('mute','eye','Mute '+first+'’s stories','You won’t see their posts or stories. They aren’t told.')}${row('report','flag','Report story')}${row('block','ban','Block '+first,'Removes them from your crew','k-row--danger')}</div>`);
}
