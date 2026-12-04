// KinnFit 4.0 account screens (F12-08 to F12-14): account and security, change email, change password,
// your data, take a break, and the delete-account steps. Pure markup; ui4/p1.js owns the state and the actions.
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {field,withError,banner,btn,navRow,page} from './core/forms.js';
import {pwStrength} from './auth.js';

// What deleting removes. The list is the single source for the step-1 copy (LC-08: group messages ARE deleted).
export const DELETE_GONE='your profile, logs, posts, comments, messages you sent (including in group chats), plans, events you host, clubs you own, your place and messages in clubs you joined, posts you made public in your city, friends and partner link';
export const DELETE_KEPT='Reports other people made about you are kept for up to 12 months, so we can act on them.';
export const DELETE_STEPS=['Your logs','Chats and messages','Friends and requests','Posts and comments','Events, alerts and reports','Profile and sign-in'];

const offLine=off=>off?'<p class="k-help" role="status">Needs internet.</p>':'';

// ---- F12-08 Account and security ----
export function accountPage(c){
  return page('Account and security',`
    <div class="k-list">
      <div class="k-row k-row--static">${icon('mail',22)}<span class="k-row-main">${esc(c.email)}<small>${c.emailVerified?'Verified':'Not verified yet'}</small></span></div>
      ${navRow('go','mail','Change email','',' data-sec="email"')}
      ${navRow('go','key','Change password','',' data-sec="password"')}
      ${navRow('go','user','@'+(c.username||'username'),'Change',' data-sec="username"')}
    </div>
    <section class="k-card" aria-label="Devices"><b>This device</b><span class="k-help">You’re logged in here. KinnFit only lists this device. To log out every other device, change your password.</span>
      ${btn('Log out','logout',{cls:'k-btn--ghost',icon:'logout'})}</section>
    <h2 class="k-group-title">Your data</h2>
    <div class="k-list">${navRow('go','download','Download my data','',' data-sec="data"')}${navRow('go','moon','Take a break',c.away?'On':'',' data-sec="break"')}</div>
    <div class="k-list">${navRow('go','trash','Delete account','',' data-sec="delete"').replace('class="k-row','class="k-row k-row--danger')}</div>`,'back');
}

// ---- F12-09 Change email. fb.js has no verifyBeforeUpdateEmail yet, so the link can't be sent from the app. ----
export function emailPage(c,st){
  const e=st.err||{};
  return page('Change email',`
    <p>Current email: <b>${esc(c.email)}</b></p>
    ${banner('info','We’ll switch to the new email after you tap the link we send there. Your old email keeps working until then.')}
    ${banner('warn','Changing your email in the app is coming soon. Sending the confirmation link needs a library update that isn’t in this version. Until then, email us from your current address and we’ll help.')}
    ${st.msg?banner(st.ok?'ok':'error',st.msg):''}
    <form class="k-stack" data-k4form="email" novalidate>
    ${field(withError({id:'ce-pw',label:'Current password',type:'password',autocomplete:'current-password',k4in:'ce.pw',value:st.pw,required:true},e.pw))}
    ${field(withError({id:'ce-new',label:'New email',type:'email',autocomplete:'email',k4in:'ce.email',value:st.email,required:true,inputmode:'email',autocapitalize:'none'},e.email))}
    <button type="submit" class="k-btn k-btn--primary">Send link</button></form>
    ${c.contactEmail?`<p class="k-center"><a class="k-link" href="mailto:${esc(c.contactEmail)}?subject=${encodeURIComponent('Change my KinnFit email')}">Email us to change it</a></p>`:''}`,'back');
}

// ---- F12-10 Change password ----
export function passwordPage(c,st){
  const e=st.err||{}, s=pwStrength(st.nw);
  return page('Change password',`
    ${st.msg?banner(st.ok?'ok':'error',st.msg):''}
    <form class="k-stack" data-k4form="password" novalidate>
    ${field(withError({id:'cp-cur',label:'Current password',type:'password',autocomplete:'current-password',k4in:'cp.cur',value:st.cur,required:true},e.cur))}
    ${field(withError({id:'cp-new',label:'New password',type:'password',autocomplete:'new-password',k4in:'cp.nw',value:st.nw,required:true,help:'Use at least 8 characters.'},e.nw))}
    <div class="k-strength" data-level="${s.level}" aria-live="polite"><span class="k-strength-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="k-strength-text" id="cp-st">${esc(s.label)}</span></div>
    ${banner('info','Changing your password also logs you out of your other devices, within about an hour. This device stays logged in. KinnFit can only list this device.')}
    ${offLine(c.offline)}
    <button type="submit" class="k-btn k-btn--primary"${st.busy||c.offline?' disabled':''}>${st.busy?'Saving…':'Save new password'}</button></form>`,'back');
}

// ---- F12-12 Your data ----
export function dataPage(c,st){
  return page('Your data',`
    <p>Download a copy of what KinnFit holds about you: your logs, posts, comments, messages you sent, plans, events and reports you filed. You get a readable text file.</p>
    ${st.msg?banner(st.ok?'ok':'error',st.msg):''}
    ${offLine(c.offline)}
    ${btn(st.busy?'Preparing…':'Download my data','export',{icon:'download',disabled:st.busy||c.offline})}
    ${c.lastExport?`<p class="k-help">Last downloaded ${esc(c.lastExport)}.</p>`:''}
    <div class="k-list">${navRow('go','moon','Take a break','Hide your profile without deleting',' data-sec="break"')}</div>`,'back');
}

// ---- F12-13 Take a break ----
export function breakPage(c,st){
  return page('Take a break',`
    ${c.away?banner('ok','You’re on a break. Your profile is hidden.'):''}
    <p>Pause KinnFit without deleting anything.</p>
    <ul class="k-changes"><li>Your profile is hidden from search, crew lists, friend requests and events.</li><li>Your reminders pause.</li><li>Your data stays safe. Log in any time to come back.</li></ul>
    ${st.msg?banner(st.ok?'ok':'error',st.msg):''}
    ${offLine(c.offline)}
    ${c.away?btn('End my break','breakend',{disabled:c.offline}):btn('Start my break','breakstart',{disabled:c.offline})}`,'back');
}

// ---- F12-14 Delete account: step 1 what goes, step 2 password and DELETE, step 3 progress, step 4 done ----
export function deletePage(c,st){
  const step=st.step||1, e=st.err||{};
  if(step===1) return page('Delete account',`
    ${banner('warn','This can’t be undone.')}
    <p>We delete ${esc(DELETE_GONE)}.</p>
    <p class="k-help">${esc(DELETE_KEPT)}</p>
    <div class="k-stack">${btn('Download my data first','export',{cls:'k-btn--ghost',icon:'download'})}${btn('Take a break instead','breakinstead',{cls:'k-btn--ghost',icon:'moon'})}${btn('Continue','delnext',{cls:'k-btn--danger'})}</div>`,'back');
  if(step===2) return page('Delete account',`
    <form class="k-stack" data-k4form="delete" novalidate>
    <p>Enter your password and type <b>DELETE</b> to confirm.</p>
    ${field(withError({id:'dl-pw',label:'Password',type:'password',autocomplete:'current-password',k4in:'dl.pw',value:st.pw,required:true},e.pw))}
    ${field(withError({id:'dl-tx',label:'Type DELETE',value:st.txt,k4in:'dl.txt',autocapitalize:'characters',required:true},e.txt))}
    ${offLine(c.offline)}
    <button type="submit" class="k-btn k-btn--danger"${st.busy||c.offline||st.txt!=='DELETE'||!st.pw?' disabled':''}>Delete my account</button>
    <button type="button" class="k-btn k-btn--ghost" data-act="k4" data-k4="delback">Cancel</button></form>`,null);
  if(step===3){
    const p=st.prog||0;
    return `<div class="k-page" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head"><h1 id="kpt" tabindex="-1">Deleting your account</h1></header><div class="k-page-body">
      <p>Keep this page open. This takes a moment.</p>
      <ol class="k-checklist" role="status">${DELETE_STEPS.map((t,i)=>`<li class="${i<p?'is-done':i===p?'is-now':''}">${i<p?icon('check',18):i===p?'<span class="spin" aria-hidden="true"></span>':'<span class="k-dot"></span>'}<span>${esc(t)}</span></li>`).join('')}</ol>
      ${st.fail?banner('error',st.fail):''}${st.fail?btn('Try again','delretry'):''}</div></div>`;
  }
  return `<div class="k-page" role="dialog" aria-modal="true" aria-labelledby="kpt"><header class="k-page-head"><h1 id="kpt" tabindex="-1">Your account is deleted</h1></header><div class="k-page-body">
    <section class="k-empty"><span class="k-empty-ic" aria-hidden="true">${icon('check',32)}</span><p>Your account and data are gone, and your @username is free. Thanks for trying KinnFit.</p>${btn('Done','deldone')}</section></div></div>`;
}
