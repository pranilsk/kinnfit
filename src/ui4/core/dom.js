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
