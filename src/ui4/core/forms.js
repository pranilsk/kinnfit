// KinnFit 4.0 core: small form and page helpers shared by the sign-up, setup and settings screens (P1).
// Pure markup. Every control is a real <button>, <input> or <label>; interactions use data-act="k4" data-k4="name"
// (clicks) or data-k4in="key" (typing), which ui4/p1.js handles. User text is always escaped.
import {icon} from '../icons.js';
import {esc} from './format.js';

// Text field with a visible label, optional help text and an inline error that is tied to the input (aria-describedby).
export function field(o){
  const id=o.id, hid=id+'-h', eid=id+'-e';
  const desc=[o.help?hid:'',o.error?eid:''].filter(Boolean).join(' ');
  const pw=o.type==='password';
  const input=`<input class="k-input" id="${id}" name="${esc(o.name||id)}" type="${esc(o.type||'text')}"${o.autocomplete?` autocomplete="${esc(o.autocomplete)}"`:''}${o.inputmode?` inputmode="${esc(o.inputmode)}"`:''}${o.maxlength?` maxlength="${o.maxlength}"`:''}${o.k4in?` data-k4in="${esc(o.k4in)}"`:''} value="${esc(o.value||'')}"${o.placeholder?` placeholder="${esc(o.placeholder)}"`:''}${o.required?' required':''}${o.error?' aria-invalid="true"':''}${desc?` aria-describedby="${desc}"`:''}${o.disabled?' disabled':''}${o.autocapitalize?` autocapitalize="${o.autocapitalize}"`:''} spellcheck="false">`;
  const wrapped=pw?`<span class="k-pw">${input}<button type="button" class="k-iconbtn k-pw-btn" data-act="k4" data-k4="pwtoggle" data-for="${id}" aria-pressed="false" aria-label="Show password">${icon('eye',22)}</button></span>`:input;
  return `<div class="k-field"><label class="k-label" for="${id}">${esc(o.label)}</label>${wrapped}${o.help?`<span class="k-help" id="${hid}">${esc(o.help)}</span>`:''}<span class="k-error" id="${eid}" role="alert"${o.error?'':' hidden'}>${o.error?icon('alert',16)+'<span>'+o.errorHTML+'</span>':''}</span></div>`;
}
// An error message may contain a safe link button (built by the caller), so it is passed already escaped as errorHTML.
export function withError(o,msg,html){ return Object.assign({},o,msg?{error:true,errorHTML:html||esc(msg)}:{}); }

// Step header: Back, "Step n of N", and a progress bar (role=progressbar so screen readers hear the position).
export function stepHeader(n,total,title,backK4){
  return `<div class="k-stephead">${backK4?`<button type="button" class="k-iconbtn" data-act="k4" data-k4="${backK4}" aria-label="Back">${icon('back',24)}</button>`:'<span style="width:44px"></span>'}
    <span class="k-stepno"><span class="sr">Step </span>${n} of ${total}</span><span style="width:44px"></span></div>
    <div class="k-progress" role="progressbar" aria-label="${esc(title||'Progress')}" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" aria-valuetext="Step ${n} of ${total}"><span style="width:${Math.round(n/total*100)}%"></span></div>`;
}
export function banner(kind,msg,extra){
  const ic=kind==='ok'?'check':kind==='warn'?'alert':kind==='error'?'alert':'info';
  return `<div class="k-banner${kind&&kind!=='info'?' k-banner--'+kind:''}" role="${kind==='error'?'alert':'status'}">${icon(ic,20)}<span class="k-banner-main"><span>${esc(msg)}</span>${extra||''}</span></div>`;
}
export const btn=(label,k4,o)=>{o=o||{};return `<button type="${o.submit?'submit':'button'}" class="k-btn ${o.cls||'k-btn--primary'}"${k4?` data-act="k4" data-k4="${k4}"`:''}${o.data||''}${o.disabled?' disabled':''}>${o.icon?icon(o.icon,20):''}${esc(label)}</button>`;};
// A switch row: label, optional small text, role=switch button.
export function switchRow(k4,label,on,sub,o){
  o=o||{};
  return `<div class="k-row k-row--static"><span class="k-row-main"><span id="sw-${k4}${o.key||''}">${esc(label)}</span>${sub?`<small>${esc(sub)}</small>`:''}</span><button type="button" class="k-switch" role="switch" aria-checked="${on?'true':'false'}" aria-labelledby="sw-${k4}${o.key||''}" data-act="k4" data-k4="${k4}"${o.data||''}${o.disabled?' disabled':''}><i></i></button></div>`;
}
// Radio group built from real radio inputs. items = [[value,label,sub],...]
export function radios(name,legend,items,cur,k4in){
  return `<fieldset class="k-radios"><legend class="k-label">${esc(legend)}</legend>${items.map(it=>`<label class="k-opt"><input type="radio" name="${name}" value="${esc(it[0])}" data-k4in="${k4in}"${String(cur)===String(it[0])?' checked':''}><span class="k-opt-main"><b>${esc(it[1])}</b>${it[2]?`<small>${esc(it[2])}</small>`:''}</span></label>`).join('')}</fieldset>`;
}
// A navigation row (chevron). value is the current setting, shown on the right.
export function navRow(k4,ic,label,value,data){
  return `<button type="button" class="k-row is-link" data-act="k4" data-k4="${k4}"${data||''}>${ic?icon(ic,22):''}<span class="k-row-main">${esc(label)}</span>${value?`<span class="k-row-val">${esc(value)}</span>`:''}<span class="k-row-end">${icon('chevron',20)}</span></button>`;
}
export const group=(title,inner)=>`<section class="k-group" aria-label="${esc(title)}"><h2 class="k-group-title">${esc(title)}</h2><div class="k-list">${inner}</div></section>`;
// Full-screen page used by Settings. Header with Back, title; focus lands on the title when it opens.
export function page(title,body,backK4){
  return `<div class="k-page" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head">${backK4?`<button type="button" class="k-iconbtn" data-act="k4" data-k4="${backK4}" aria-label="${backK4==='closeset'?'Close settings':'Back'}">${icon(backK4==='closeset'?'close':'back',24)}</button>`:''}<h1 id="kpt" tabindex="-1">${esc(title)}</h1></header><div class="k-page-body">${body}</div></div>`;
}
