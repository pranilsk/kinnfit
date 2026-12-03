// KinnFit 4.0 core: pure helpers for escaping, dates and numbers. No DOM, no state, no side effects.
// Moved out of app.js with no behaviour change.
export const esc = s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dayKey = d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
export const addDays = (k,n)=>{const [y,m,d]=k.split('-').map(Number);return dayKey(new Date(y,m-1,d+n));};
export const today = ()=>dayKey(new Date());
export const fmt = n=>Math.round(n).toLocaleString('en-IN');
export const r1 = n=>Math.round(n*10)/10;
// Numbers typed with a comma (72,4) are read as 72.4.
export const num = v=>parseFloat(String(v==null?'':v).trim().replace(',','.'));
export const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const short = k=>{const [,m,d]=k.split('-').map(Number);return d+' '+MON[m-1];};
export function validDay(k){const d=new Date(k+'T00:00');return !isNaN(d)&&dayKey(d)===k;}
export function ageOn(dob,ref){const d=new Date(dob+'T00:00'),r=new Date((ref||today())+'T00:00');let a=r.getFullYear()-d.getFullYear();let bm=d.getMonth(),bd=d.getDate();if(bm===1&&bd===29&&!validDay(r.getFullYear()+'-02-29'))bd=28;const m=r.getMonth()-bm;if(m<0||(m===0&&r.getDate()<bd))a--;return a;}
export function fmtTime(sec){sec=Math.round(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
export function ago(ms){const m=Math.round((Date.now()-ms)/60000);return m<1?'now':m<60?m+'m':Math.floor(m/60)+'h';}
