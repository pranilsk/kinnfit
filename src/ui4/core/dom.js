// KinnFit 4.0 core: tiny DOM helpers, local storage wrapper and the single screen-reader status region.
export const $ = (s,el=document)=>el.querySelector(s);
export const ls = {get(k){try{return localStorage.getItem(k);}catch(e){return null;}}, set(k,v){try{localStorage.setItem(k,v);}catch(e){}}, del(k){try{localStorage.removeItem(k);}catch(e){}}};

// One small status region (#status in index.html) announces changes to screen readers.
// <main> is no longer aria-live, so re-rendering a screen does not re-read the whole page.
let announceT;
export function announce(msg){
  const el=document.getElementById('status'); if(!el) return;
  clearTimeout(announceT);
  el.textContent='';
  // A short delay makes sure the same message is announced again when repeated.
  announceT=setTimeout(()=>{el.textContent=String(msg==null?'':msg);},60);
}

// D-24: what a sheet or full page makes inert. A sheet makes #app inert (so Tab and screen readers stay inside it) but NOT the
// tab bar while Create is open, because the Create "x" lives in the tab bar and is the way out.
export function layerInert({full=false,sheet=false,create=false}={}){ return {app:!!(full||sheet), tabs:!!(full||(sheet&&!create))}; }
// D-24: Tab wraps inside an open dialog. `items` = focusable elements in order; returns the one to focus, or null to let the browser move on.
export function tabWrap(items,active,shift){
  const l=(items||[]).filter(Boolean); if(!l.length) return null;
  const i=l.indexOf(active);
  if(i<0) return shift?l[l.length-1]:l[0];
  if(shift&&i===0) return l[l.length-1];
  if(!shift&&i===l.length-1) return l[0];
  return null;
}
export const FOCUSABLE='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
// A dialog needs a name a screen reader can say: its own heading.
export function dialogName(sh){
  if(!sh||!sh.getAttribute||sh.getAttribute('role')!=='dialog'||sh.getAttribute('aria-label')||sh.getAttribute('aria-labelledby')) return;
  const h=sh.querySelector&&sh.querySelector('h1,h2'), t=h&&String(h.textContent||'').trim();
  if(t) sh.setAttribute('aria-label',t);
}
