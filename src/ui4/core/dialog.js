// KinnFit 4.0 core: the one confirm pattern (F15-05).
// confirmDialog({title, body, confirmLabel, cancelLabel, danger}) resolves true when confirmed, false otherwise.
// Rules: the title names the action and object ("Cancel Sunday 5k?"), the body states the consequence,
// buttons are verb + object, and first focus lands on the SAFE button. Esc and the scrim cancel; Tab is trapped;
// focus returns to the control that opened it. Use it only for actions that cannot be undone or that affect other people.
import {esc} from './format.js';
export function confirmDialog(o){
  const opener=document.activeElement;
  return new Promise(resolve=>{
    const host=document.createElement('div');
    host.innerHTML=`<div class="k-scrim" data-k="scrim" style="z-index:100"></div>
      <div class="k-dialog" role="alertdialog" aria-modal="true" aria-labelledby="kdt" aria-describedby="kdb">
        <h2 id="kdt">${esc(o.title)}</h2><p id="kdb">${esc(o.body||'')}</p>
        <div class="k-dialog-actions">
          <button type="button" class="k-btn ${o.danger?'k-btn--danger':'k-btn--primary'}" data-k="ok">${esc(o.confirmLabel||'Confirm')}</button>
          <button type="button" class="k-btn k-btn--ghost" data-k="no">${esc(o.cancelLabel||'Keep it')}</button>
        </div></div>`;
    document.body.appendChild(host);
    const ok=host.querySelector('[data-k="ok"]'), no=host.querySelector('[data-k="no"]');
    const onKey=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done(false);return;}
      if(e.key==='Tab'){const f=[ok,no],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}
    };
    function done(v){document.removeEventListener('keydown',onKey,true);host.remove();try{if(opener&&opener.focus)opener.focus();}catch(e){}resolve(v);}
    document.addEventListener('keydown',onKey,true);
    ok.addEventListener('click',()=>done(true)); no.addEventListener('click',()=>done(false));
    host.querySelector('[data-k="scrim"]').addEventListener('click',()=>done(false));
    no.focus(); // the safe button gets first focus
  });
}
