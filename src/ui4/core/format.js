// KinnFit 4.0 core: pure helpers for escaping, dates and numbers. No DOM, no state, no side effects.
// Moved out of app.js with no behaviour change.
export const esc = s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dayKey = d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
// v4.2.7 speed: a redraw works out the same dates thousands of times (streaks look back 180 days), so answers are remembered.
const addMemo = new Map();
export const addDays = (k,n)=>{n=+n; const key=k+'|'+n; let v=addMemo.get(key); if(v!==undefined) return v; const [y,m,d]=k.split('-').map(Number); v=dayKey(new Date(y,m-1,d+n)); if(addMemo.size>20000) addMemo.clear(); addMemo.set(key,v); return v;};
export const today = ()=>dayKey(new Date());
// Speed 2.1: one number formatter, made once (toLocaleString built a new one for every number on screen).
const NF = new Intl.NumberFormat('en-IN');
export const fmt = n=>NF.format(Math.round(n));
export const r1 = n=>Math.round(n*10)/10;
// Numbers typed by people (D-14). "1,200" is 1200 (comma = thousands separator, owner rule), "72,4" is 72.4,
// and anything with extra text ("12abc", "7:30", "1e3") is NaN so the screen can say so instead of saving a wrong number.
const NUM_GROUPED = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/, NUM_PLAIN = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;
export const num = v=>{
  if(typeof v==='number') return v;
  const s=String(v==null?'':v).trim();
  if(NUM_GROUPED.test(s)) return parseFloat(s.replace(/,/g,''));
  if(NUM_PLAIN.test(s) && (s.match(/,/g)||[]).length<=1) return parseFloat(s.replace(',','.'));
  return NaN;
};
// Whole numbers only (targets, reps, counts): 5.5, 72,4 and 1e3 are NaN.
export const int = v=>{const n=num(v);return Number.isInteger(n)?n:NaN;};
export const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const short = k=>{const [,m,d]=k.split('-').map(Number);return d+' '+MON[m-1];};
export function validDay(k){const d=new Date(k+'T00:00');return !isNaN(d)&&dayKey(d)===k;}
export function ageOn(dob,ref){const d=new Date(dob+'T00:00'),r=new Date((ref||today())+'T00:00');let a=r.getFullYear()-d.getFullYear();let bm=d.getMonth(),bd=d.getDate();if(bm===1&&bd===29&&!validDay(r.getFullYear()+'-02-29'))bd=28;const m=r.getMonth()-bm;if(m<0||(m===0&&r.getDate()<bd))a--;return a;}
export function fmtTime(sec){if(typeof sec!=='number'||!isFinite(sec))return '--';sec=Math.max(0,Math.round(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
// "5m", "3h", "2d" ('' for a missing or bad time, so no "NaNh" reaches a screen). Days start after 48 hours.
export function ago(ms){if(!(ms>0))return '';const m=Math.round((Date.now()-ms)/60000);if(!isFinite(m))return '';return m<1?'now':m<60?m+'m':m<2880?Math.floor(m/60)+'h':Math.floor(m/1440)+'d';}
// D-41: one plural helper. plural(1,'day') = "1 day", plural(2,'person','people') = "2 people". The count is shown with en-IN grouping.
export const plural = (n,one,many)=>fmt(n)+' '+(Math.round(n)===1?one:(many||one+'s'));
// D-41: cut text at n characters without leaving half an emoji (a lone high surrogate) at the end.
export const cut = (s,n)=>{const t=String(s==null?'':s).slice(0,n);return /[\uD800-\uDBFF]$/.test(t)?t.slice(0,-1):t;};
// Profile link (public card): https only, no spaces, quotes or angle brackets, at most 100 characters (matches firestore.rules).
export const LINK_RE = /^https:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(\/[!#-;=?-~]*)?$/;
// '' = no link, null = not a link we can accept, otherwise the cleaned link (https:// added when no scheme was typed).
export function cleanLink(v){let s=String(v==null?'':v).trim();if(!s)return '';if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;return s.length<=100&&LINK_RE.test(s)?s:null;}
export const linkLabel = u=>String(u||'').replace(/^https:\/\//,'').replace(/^www\./,'').replace(/\/$/,'');
export const cleanBio = v=>cut(String(v==null?'':v).replace(/\s+/g,' ').trim(),150);
// Bio and link under a name on a profile. The link is checked again here, opens in a new tab and passes no referrer.
export function bioLinkHTML(bio,link){
  const b=cleanBio(bio), l=typeof link==='string'&&link.length<=100&&LINK_RE.test(link)?link:'';
  if(!b&&!l) return '';
  return `<div class="k-bio">${b?`<p class="k-bio-text">${esc(b)}</p>`:''}${l?`<a class="k-bio-link" href="${esc(l)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(linkLabel(l))}<span class="k-sr"> (opens another site)</span></a>`:''}</div>`;
}
// KinnFit D-15: reads that say whether they worked. A read that fails must never be drawn as "none" or "caught up".
// readRows(promise) -> { ok: true, rows } | { ok: false, rows: [], err }      (a list read: fb.list / fb.query)
// readDoc(promise)  -> { ok: true, doc } | { ok: false, doc: null, err }      (a single document read: doc is null when it does not exist)
// Pass the promise (or a function that returns one). Only the helper decides how a failure looks, so every screen answers the same way.
const run = p => { try { return Promise.resolve(typeof p === 'function' ? p() : p); } catch (e) { return Promise.reject(e); } };
export const readRows = p => run(p).then(r => ({ ok: true, rows: Array.isArray(r) ? r : [] }), err => ({ ok: false, rows: [], err }));
export const readDoc = p => run(p).then(d => ({ ok: true, doc: d == null ? null : d }), err => ({ ok: false, doc: null, err }));
// KinnFit D-39: close a page only if it is still the one on top. After an await the person may have pressed Back, and a plain
// pop() would then close the page they went back to. popIf(top, pop, page, id) pops and returns true only when top().p === page
// (and top().id === id when an id is given); otherwise it does nothing and returns false. p4x.js exports it bound as popIf(page, id).
export function popIfTop(top, pop, page, id) {
  const t = top();
  if (!t || t.p !== page) return false;
  if (id !== undefined && id !== null && t.id !== id) return false;
  pop(); return true;
}
