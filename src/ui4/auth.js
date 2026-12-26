// KinnFit 4.0 sign-up and sign-in screens (F1-02 to F1-10, F1-18). Pure markup and validators: no Firebase, no app state.
// ui4/p1.js owns the state (view.su, view.lg, view.rs) and calls these with it. Everything the user types is escaped.
import {icon} from './icons.js';
import {kfMark} from './brand.js';
import {cornerHTML,stateRing,fieldDone} from '../ui6/lap.js';
import {esc,validDay,ageOn,today} from './core/format.js';
import {field,withError,stepHeader,banner,btn} from './core/forms.js';
import {grievanceContact,GRIEVANCE_ACK,GRIEVANCE_RESOLVE} from './safety.js';

// ---- the three lines shown on the "We've updated our terms" screen (LC-10). Edit when TERMS_VERSION changes. ----
export const TERMS_CHANGES=[
  'New: communities. Anyone signed in sees a community’s (or club’s) name, house rules and rough area; members see the meeting point, first names, posts and chat. The owner picks who can post and join. Your phone number is never shown.',
  'Complaints are now resolved within 7 days, and intimate images shared without consent are acted on within 2 hours.',
  'New: Discover. Only when you switch on “Public in {your city}” for a post, other members in your city see your first name, your city and the post’s words for 30 days. Never your area, photo or numbers.',
  'New: levels and XP worked out from what you log (private to you), a monthly report made as a PDF on your phone, and event check-in and pace groups that the host and the people going can see.'
];

export const mmss=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
// ---- validators (pure, unit-testable) ----
export function validEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e||'').trim()); }
// 0 = too short, 1 = okay, 2 = good, 3 = strong. Never blocks anything above 8 characters; it is a hint.
export function pwStrength(pw){
  pw=String(pw||''); if(pw.length<8) return {level:0,label:pw.length?'Too short: use at least 8 characters':'Use at least 8 characters'};
  let k=0; if(/[a-z]/.test(pw)&&/[A-Z]/.test(pw)) k++; if(/\d/.test(pw)) k++; if(/[^A-Za-z0-9]/.test(pw)) k++; if(pw.length>=12) k++; if(pw.length>=16) k++;
  if(/^(.)\1+$/.test(pw)||/^(password|12345678|qwertyui|11111111)/i.test(pw)) return {level:1,label:'Easy to guess: add another word'};
  const level=k>=3?3:k>=1?2:1;
  return {level,label:['','Okay: a longer phrase is stronger','Good','Strong'][level]};
}
// Full-date age check from three typed parts. Returns {ok, dob} or {err, minor}. The hint about the minimum age is not shown before this runs.
export function checkDob(d,m,y,ref){
  d=String(d||'').trim(); m=String(m||'').trim(); y=String(y||'').trim();
  if(!d||!m||!y) return {err:'Enter your day, month and year of birth.'};
  if(!/^\d{1,2}$/.test(d)||!/^\d{1,2}$/.test(m)||!/^\d{4}$/.test(y)) return {err:'Use numbers: for example 14, 03 and 1995.'};
  const dob=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  if(!validDay(dob)) return {err:'That date doesn’t exist. Check the day and month.'};
  const age=ageOn(dob,ref||today());
  if(age<0||age>100||+y<1900) return {err:'Check your year of birth.'};
  if(age<18) return {minor:true,dob};
  return {ok:true,dob,age};
}
// The 24 h lock after an under-18 date (kept on this device only; nothing about the person is stored).
const LOCK_KEY='kinn-u18-until';
export const lockUnderage=ls=>ls.set(LOCK_KEY,String(Date.now()+24*3600e3));
export const underageLocked=ls=>{const t=+ls.get(LOCK_KEY)||0;if(t&&t<Date.now()){ls.del(LOCK_KEY);return false;}return t>Date.now();};

const shell=(inner,cls)=>`<div class="k-auth${cls?' '+cls:''}"><a class="k-wordmark" href="./" aria-label="KinnFit home" tabindex="-1">kinnfit</a>${inner}</div>`;
// The login pages (The Lap): a way back, the ring in the corner, the question, the fields, and the buttons at the bottom.
const page=(back,ring,inner)=>`<div class="k-auth lap-auth">${ring==null?'':cornerHTML(ring)}<div class="lap-auth-top">${back?`<button type="button" class="k-iconbtn" data-act="k4" data-k4="${back}" aria-label="Back">${icon('back',24)}</button>`:''}</div>${inner}</div>`;
const part=list=>list.filter(Boolean).length/list.length;
const isMail=v=>fieldDone({type:'email',value:v});
const legal=()=>`<p class="k-legalnote"><button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="terms">Terms</button><button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="privacy">Privacy</button><button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="guidelines">Community guidelines</button></p>`;
const offNote=off=>off?`<p class="k-help" role="status">You’re offline. Your details are still here.</p>`:'';

// ---- F1-02 Welcome (v5.0 Monochrome, Figma 1.2): one screen. Hero photo, the Lap mark, the line, two buttons. ----
export function welcomeHTML(){
  return `<div class="k-auth kf-welcome" id="welcome"><img class="kf-welcome-photo" src="img/welcome-hero.jpg" alt="" width="390" height="540" decoding="async" fetchpriority="high">
    <section class="kf-welcome-body">${kfMark(28)}<h1 tabindex="-1">Move with your people.</h1><p>Log runs, lifts and meals. Your crew cheers you on.</p>
    <div class="kf-welcome-act"><button type="button" class="k-btn k-btn--primary is-auto kf-btn-s" data-act="k4" data-k4="wgo" data-mode="signup">Create account</button><button type="button" class="k-btn k-btn--ghost is-auto kf-btn-s kf-btn-text" data-act="k4" data-k4="wgo" data-mode="signin">Log in</button></div>
    ${legal()}</section></div>`;
}

// ---- F1-03 to F1-05: sign up in three steps, the fourth (verify) is verifyHTML ----
export function signupHTML(su,off){
  const e=su.err||{}, busy=su.busy;
  if(su.step===1){
    const emailErr=e.email==='used'?{msg:'This email already has an account.',html:'This email already has an account. <button type="button" class="k-linkbtn" data-act="k4" data-k4="useemail">Log in</button> or <button type="button" class="k-linkbtn" data-act="k4" data-k4="useemailreset">reset your password</button>.'}:e.email?{msg:e.email}:null;
    const st=pwStrength(su.pw);
    return shell(`${stepHeader(1,4,'Sign up progress','toauth')}
      <h1 class="k-h1">Create your account</h1>
      ${su.msg?banner('error',su.msg):''}
      <form class="k-stack" data-k4form="su1" novalidate>
      ${field(withError({id:'su-name',label:'First name',value:su.name,autocomplete:'given-name',maxlength:40,k4in:'su.name',required:true,help:'Only your first name is shown to your crew.'},e.name))}
      ${field(withError({id:'su-email',label:'Email',type:'email',value:su.email,autocomplete:'email',k4in:'su.email',required:true,inputmode:'email',autocapitalize:'none'},emailErr&&emailErr.msg,emailErr&&emailErr.html))}
      ${field(withError({id:'su-pw',label:'Password',type:'password',value:su.pw,autocomplete:'new-password',k4in:'su.pw',required:true,help:'8 or more characters. A short phrase is easiest to remember.'},e.pw))}
      <div class="k-strength" data-level="${st.level}" aria-live="polite"><span class="k-strength-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="k-strength-text" id="su-st">${esc(st.label)}</span></div>
      ${offNote(off)}
      <button type="submit" class="k-btn k-btn--primary"${off||busy?' disabled':''}>Continue</button></form>
      <p class="k-center">Already have an account? <button type="button" class="k-linkbtn" data-act="k4" data-k4="toauth">Log in</button></p>${legal()}`);
  }
  if(su.step===2){
    return shell(`${stepHeader(2,4,'Sign up progress','suback')}
      <h1 class="k-h1">When were you born?</h1>
      ${su.msg?banner('error',su.msg):''}
      <form class="k-stack" data-k4form="su2" novalidate>
      <fieldset class="k-dob"><legend class="k-help">We use your date of birth to confirm you can join and to set your targets.</legend>
        ${field({id:'su-d',label:'Day',value:su.d,inputmode:'numeric',maxlength:2,autocomplete:'bday-day',k4in:'su.d',placeholder:'DD'})}
        ${field({id:'su-m',label:'Month',value:su.m,inputmode:'numeric',maxlength:2,autocomplete:'bday-month',k4in:'su.m',placeholder:'MM'})}
        ${field({id:'su-y',label:'Year',value:su.y,inputmode:'numeric',maxlength:4,autocomplete:'bday-year',k4in:'su.y',placeholder:'YYYY'})}
      </fieldset>
      <span class="k-error" id="su-dob-e" role="alert"${e.dob?'':' hidden'}>${e.dob?icon('alert',16)+'<span>'+esc(e.dob)+'</span>':''}</span>
      <button type="submit" class="k-btn k-btn--primary">Continue</button></form>${legal()}`);
  }
  // step 3: consent
  const canGo=su.cTerms&&!off&&!busy;
  const sw=(k,label,sub,on)=>`<div class="k-row k-row--static"><span class="k-row-main"><span id="sw-${k}">${esc(label)}</span><small>${esc(sub)}</small></span><button type="button" class="k-switch" role="switch" aria-checked="${on?'true':'false'}" aria-labelledby="sw-${k}" data-act="k4" data-k4="suswitch" data-key="${k}"><i></i></button></div>`;
  return shell(`${stepHeader(3,4,'Sign up progress','suback')}
    <h1 class="k-h1">Your agreement</h1>
    ${su.msg?banner('error',su.msg):''}
    <form class="k-stack" data-k4form="su3" novalidate>
    <label class="k-check"><input type="checkbox" id="su-terms" data-k4in="su.cTerms"${su.cTerms?' checked':''}${e.terms?' aria-invalid="true" aria-describedby="su-terms-e"':''}><span>I agree to the <button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="terms">Terms</button>, <button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="privacy">Privacy Policy</button> and <button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="guidelines">Community guidelines</button>, including zero tolerance for abuse, harassment, hate and sexual content. Accounts that break them are removed.</span></label>
    <span class="k-error" id="su-terms-e" role="alert"${e.terms?'':' hidden'}>${icon('alert',16)}<span>Tick this box to create your account.</span></span>
    <p class="k-help">KinnFit stores your food, workout, weight, water and sleep logs to run the app. Only you see them unless you choose to share.</p>
    <h2 class="k-h2">Optional. You can change these any time.</h2>
    <div class="k-list">${sw('bday','Show my birthday to my crew','Day and month only, never the year.',su.bday)}${sw('pub','Make my profile public','Off means only your crew sees your posts and achievements.',su.pub)}${sw('mail','Email me occasional product news','No sharing of your email.',su.mail)}</div>
    ${offNote(off)}
    <button type="submit" class="k-btn k-btn--primary" data-k4="create"${canGo&&!busy?'':' disabled'}>${busy?'Creating account…':'Create account'}</button></form>${legal()}`);
}

// ---- F1-06 Not eligible. Nothing is saved; the form is gone, the date can't be edited back. ----
export function notEligibleHTML(){
  return shell(`<section class="k-empty k-state" aria-labelledby="kst">${stateRing('shield')}
    <h1 id="kst">KinnFit is for adults</h1><p>Sorry, you can’t create an account. If you think this is a mistake, contact us.</p>
    <div class="k-dialog-actions" style="width:100%;max-width:320px">${btn('Close','u18close',{cls:'k-btn--ghost'})}</div>${legal()}</section>`);
}

// ---- F1-07 Verify your email ----
export function verifyHTML(email,o){
  o=o||{}; const cool=o.cool>0;
  return page(null,null,`<section class="lap-mid" aria-labelledby="kst">${stateRing('mail',{dot:true,size:120,ic:36})}
    <h1 class="k-h1" id="kst">Check your inbox</h1>
    <p>Tap the link we sent to <b>${esc(email)}</b>. Look in Spam or Promotions too.</p>
    <p class="k-help" id="vwait" role="status">Waiting for you to tap the link…</p>
    ${o.msg?`<div style="width:100%">${banner(o.ok?'ok':'error',o.msg)}</div>`:''}</section>
    <div class="lap-foot">${btn("I've verified my email",'verified')}
      <button type="button" class="k-linkbtn" id="resendbtn" data-act="k4" data-k4="resend"${cool?' disabled':''}>${cool?'Resend in '+mmss(o.cool):'Resend email'}</button>
      <span class="lap-foot-row"><button type="button" class="k-linkbtn" data-act="k4" data-k4="changeemail">Change email</button><button type="button" class="k-linkbtn" data-act="signout">Log out</button></span></div>`);
}

// ---- F1-08 Log in ----
export function loginHTML(lg,off){
  const fails=lg.fails||0;
  const hint=fails>=3?`Wrong tries so far: ${fails}. After a few more, log in pauses for a few minutes. You can reset your password instead.`:'';
  return page('towelcome',part([isMail(lg.email),!!lg.pw]),`<h1 class="k-h1">Welcome back</h1>
    ${lg.msg?banner('error',lg.msg):''}
    <form class="k-stack" data-k4form="login" novalidate>
    ${field(withError({id:'li-email',label:'Email',type:'email',value:lg.email,autocomplete:'email',k4in:'lg.email',required:true,inputmode:'email',autocapitalize:'none'},lg.errEmail))}
    ${field(withError({id:'li-pw',label:'Password',type:'password',value:lg.pw,autocomplete:'current-password',k4in:'lg.pw',required:true},lg.errPw))}
    <button type="button" class="k-linkbtn lap-forgot" data-act="k4" data-k4="toforgot">Forgot password?</button>
    ${hint?`<p class="k-help" role="status">${esc(hint)}</p>`:''}
    ${offNote(off)}
    <div class="lap-foot"><button type="submit" class="k-btn k-btn--primary"${off||lg.busy?' disabled':''}${lg.busy?' aria-busy="true"':''}>${lg.busy?'Checking…':'Log in'}</button>
    <button type="button" class="k-linkbtn" data-act="k4" data-k4="tosignup">Create an account</button></div></form>`);
}

// ---- F1-09 Reset password (neutral message: never says whether an account exists) ----
export function resetHTML(rs,off){
  const cool=rs.cool>0;
  if(rs.sent&&!rs.err) return page('toauth',null,`<section class="lap-mid" aria-labelledby="kst">${stateRing('check',{done:true,size:120,ic:40})}<h1 class="k-h1" id="kst">Check your inbox</h1>
    <p role="status">If an account exists for that email, a reset link is on its way. Look in Spam too.</p>${rs.msg?banner('error',rs.msg):''}</section>
    <form data-k4form="reset" novalidate><input type="hidden" id="rs-email" data-k4in="rs.email" value="${esc(rs.email)}"><div class="lap-foot"><button type="button" class="k-btn k-btn--primary" data-act="k4" data-k4="toauth">Back to log in</button>
    <button type="submit" class="k-linkbtn" id="rsbtn"${off||cool||rs.busy?' disabled':''}>${cool?'Send again in '+mmss(rs.cool):'Send again'}</button></div></form>`);
  return page('toauth',part([isMail(rs.email)]),`<h1 class="k-h1">Reset your password</h1>
    ${rs.msg?banner('error',rs.msg):''}
    <form class="k-stack" data-k4form="reset" novalidate>
    <p class="k-help">We’ll send a link to set a new one.</p>
    ${field(withError({id:'rs-email',label:'Email',type:'email',value:rs.email,autocomplete:'email',k4in:'rs.email',required:true,inputmode:'email',autocapitalize:'none'},rs.err))}
    ${offNote(off)}
    <div class="lap-foot"><button type="submit" class="k-btn k-btn--primary" id="rsbtn"${off||cool||rs.busy?' disabled':''}${rs.busy?' aria-busy="true"':''}>${cool?'Send again in '+mmss(rs.cool):'Send reset link'}</button></div></form>`);
}

// ---- F1-10 Account unavailable (LC-20). Suspended, or a deletion that did not finish. ----
export function unavailableHTML(o){
  o=o||{}; const g=grievanceContact(o.email), mail=g.email||g.fallback; // the Grievance Officer address while it is set, else the app's contact address
  if(o.deleting){
    const susp=!!o.susp; // v4.0.0-alpha.8: a suspended person can still delete their account (they keep the right to leave)
    return shell(`<section class="k-empty k-state" aria-labelledby="kst">${stateRing('alert')}
      <h1 id="kst">${susp?'Delete your account':'Deleting your account isn’t finished'}</h1><p>${susp?'Enter your password to delete your account and everything in it. This can’t be undone.':'Some of your data is still waiting to be deleted. Enter your password to finish. This can’t be undone.'}</p>
      <form class="k-stack" data-k4form="finishdel" style="width:100%;max-width:320px" novalidate>
      ${field(withError({id:'fd-pw',label:'Password',type:'password',autocomplete:'current-password',required:true,k4in:'fd.pw'},o.err))}
      <button type="submit" class="k-btn k-btn--danger"${o.busy?' disabled':''}>${o.busy?'Deleting…':susp?'Delete my account':'Finish deleting'}</button>
      ${susp?'<button type="button" class="k-btn k-btn--ghost" data-act="suspdelcancel">Cancel</button>':'<button type="button" class="k-btn k-btn--ghost" data-act="signout">Log out</button>'}</form></section>`);
  }
  const mailto=mail?'mailto:'+esc(mail)+'?subject='+encodeURIComponent('Suspended account'):'';
  return shell(`<section class="k-empty k-state" aria-labelledby="kst">${stateRing('shield')}
    <h1 id="kst">${o.ban?'This account is banned':'This account is suspended'}</h1>
    <p>${o.ban?'Two of its posts were removed for breaking our Community guidelines, so it can no longer use KinnFit.':'It broke our Community guidelines.'} If you think this is a mistake, email our Grievance Officer${mail?` at <a class="k-link" href="${mailto}">${esc(mail)}</a>`:' (see our Privacy Policy for the address)'}. We reply within ${GRIEVANCE_ACK} and resolve complaints within ${GRIEVANCE_RESOLVE}.</p>
    <div class="k-dialog-actions" style="width:100%;max-width:320px">${mail?`<a class="k-btn k-btn--primary" href="${mailto}">Contact us</a>`:''}${o.signedIn?'<button type="button" class="k-btn k-btn--ghost" data-act="suspexport">Download my data</button><button type="button" class="k-btn k-btn--ghost" data-act="suspdelete">Delete my account</button>':''}<button type="button" class="k-btn k-btn--ghost" data-act="signout">Log out</button></div>
    <span class="k-code">Code: ${o.ban?'banned':'suspended'}</span></section>`);
}

// ---- F1-18 Re-consent (LC-10) ----
export function reconsentHTML(o){
  o=o||{}; const off=o.off;
  return shell(`<h1 class="k-h1">We’ve updated our terms</h1>
    <p>Here’s what changed:</p>
    <ul class="k-changes">${TERMS_CHANGES.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <p><button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="terms">Read the full Terms</button> and <button type="button" class="k-linkbtn" data-act="k4" data-k4="legal" data-doc="privacy">Privacy Policy</button></p>
    ${o.msg?banner('error',o.msg):''}
    <form class="k-stack" data-k4form="reconsent" novalidate>
    <label class="k-check"><input type="checkbox" id="rc-ok" data-k4in="rc.ok"${o.ok?' checked':''}><span>I agree to the updated Terms and Privacy Policy.</span></label>
    ${off?'<p class="k-help" role="status">You’re offline. Connect, then try again.</p>':''}
    <button type="submit" class="k-btn k-btn--primary"${off||o.busy||!o.ok?' disabled':''}>${o.busy?'Saving…':'Agree and continue'}</button></form>
    <div class="k-stack"><p class="k-help">Prefer not to agree? You can download your data or delete your account.</p>
    ${btn('Download my data','rcexport',{cls:'k-btn--ghost'})}${btn('Delete my account','rcdelete',{cls:'k-btn--ghost'})}
    ${btn('Log out','rclogout',{cls:'k-btn--ghost'})}</div>`);
}

// ---- Take a break: shown at login when the account is still on a break (US-066 AC3) ----
export function breakEndHTML(){
  return shell(`<section class="k-empty k-state" aria-labelledby="kst">${stateRing('moon')}
    <h1 id="kst">End your break?</h1><p>Your profile is hidden and your reminders are paused. End your break to show up for your crew again.</p>
    <div class="k-dialog-actions" style="width:100%;max-width:320px">${btn('End my break','breakend')}${btn('Stay on break','breakstay',{cls:'k-btn--ghost'})}</div></section>`);
}
