// KinnFit 4.0 P1 controller: sign-up, sign-in, re-consent, onboarding and the F12 settings screens.
// The markup lives in auth.js, setup.js, settings.js and account.js; this file holds the state and the actions.
// app.js calls init(api) once with the few things it needs (Firebase wrapper, state getters, toast, render); the modules never touch
// app.js internals directly. Click handlers use data-act="k4" data-k4="name"; typing uses data-k4in="key"; forms use data-k4form="name".
import * as AUTH from './auth.js';
import * as SETUP from './setup.js';
import * as SET from './settings.js';
import * as ACC from './account.js';
import {loadLegal} from './legal.js';
import {updatePasswordREST} from './identity.js';
import {confirmDialog} from './core/dialog.js';
import {esc,validDay,ageOn,today,num} from './core/format.js';
import {setFindMe} from '../ui6/newp.js'; // v5.2.0: Suggest me to people on KinnFit
import * as START from '../ui6/start.js'; // v6 start: one-screen sign-up and the new onboarding (START-01…05)

let A=null;               // api from app.js
let tick=null;            // 1 s ticker for resend countdowns
export function init(api){ A=api; START.init(api); } // v6 start: hand the same api to ui6/start.js
const view=()=>A.view;
const online=()=>A.online();
const SU=()=>{ const v=view(); if(!v.su) v.su=newSu(); return v.su; };

// ---------------- state factories ----------------
function newSu(email){
  return {step:1,name:'',email:email||A.ls.get('kinn-prefill-email')||'',pw:'',d:'',m:'',y:'',cTerms:false,bday:true,pub:true,mail:false,err:{},msg:'',busy:false};
}
const withTimeout=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r('timeout'),ms||8000))]);
function focusSoon(sel){ setTimeout(()=>{const el=document.querySelector(sel);if(el){try{el.focus({preventScroll:false});}catch(e){}}},30); }
// Move focus to the first invalid field so keyboard and screen-reader users land on the problem.
function focusInvalid(){ setTimeout(()=>{const el=document.querySelector('[aria-invalid="true"]');if(el)try{el.focus();}catch(e){}},40); }

// ---------------- what app.js asks for ----------------
export function authHTML(){
  const v=view();
  if(v.suspended&&v.suspDel&&A.getU()) return AUTH.unavailableHTML({deleting:true,susp:true,err:v.fd&&v.fd.err,busy:v.fd&&v.fd.busy});
  if(v.suspended) return AUTH.unavailableHTML({email:A.supportEmail(),signedIn:!!(A.getU()&&v.suspendedIn),ban:v.banned===true});
  if(v.finishDelete) return AUTH.unavailableHTML({deleting:true,err:v.fd&&v.fd.err,busy:v.fd&&v.fd.busy});
  const m=v.authMode;
  if(m==='u18'||(m==='signup'&&AUTH.underageLocked(A.ls))) return AUTH.notEligibleHTML();
  if(m==='signup') return START.signup(); // v6 start: START-02 Create account on one screen
  if(m==='forgot') return AUTH.resetHTML(v.rs||(v.rs={email:'',cool:0}),!online());
  return AUTH.loginHTML(v.lg||(v.lg={email:A.ls.get('kinn-prefill-email')||'',pw:'',fails:0}),!online());
}
export const welcomeHTML=()=>START.welcome(); // v6 start: START-01 (invite banner, offline state)
export const wantWelcome=()=>START.wantWelcome(); // v6 start
export const setupPending=()=>{const U=A&&A.getU();return !!U&&START.pendingFor(U.uid);}; // v6 start: resume Join a community / Find your crew
export function verifyHTML(){
  const v=view(), U=A.getU();
  return AUTH.verifyHTML(U.email,{msg:v.authMsg,ok:v.authOk,cool:coolLeft(v.resendUntil)});
}
export function reconsentHTML(){ const rc=view().rc||{}; return AUTH.reconsentHTML({off:!online(),ok:rc.ok,busy:rc.busy,msg:rc.msg}); }
export const breakPromptHTML=()=>AUTH.breakEndHTML();
export function setupHTML(){
  if(START.isStep(view().setup.step)) return START.setupHTML(); // v6 start: START-03…05
  const s=view().setup, steps=SETUP.stepsFor(A.isStandalone());
  let T=null,capped=false; if(s.step==='targets'){try{T=A.targets();}catch(e){}}
  const code=A.getSocial().myCode, link=code?(window.KNative?window.KNative.origin():location.origin)+'/?add='+code:'';
  const kinds=A.pushKinds;
  return SETUP.setupHTML(s,steps,{T,link,canShare:!!navigator.share,kinds,ok:A.pushOK(),needsInstall:A.pushNeedsInstall(),denied:window.Notification&&Notification.permission==='denied',ios:A.isIOS(),canInstall:!!A.getInstallEvt()});
}
export const settingsHTML=()=>{
  const sh=view().sheet; if(!sh||sh.type!=='settings4') return '';
  const c=ctx(), sec=sh.sec;
  if(sec==='account') return ACC.accountPage(c);
  if(sec==='email') return ACC.emailPage(c,sh.st);
  if(sec==='password') return ACC.passwordPage(c,sh.st);
  if(sec==='data') return ACC.dataPage(c,sh.st);
  if(sec==='break') return ACC.breakPage(c,sh.st);
  if(sec==='delete') return ACC.deletePage(c,sh.st);
  return SET.settingsPage(sec,c,sh.st);
};
function ctx(){
  const S=A.getS(), U=A.getU()||{};
  const next=S.usernameChangedAt?S.usernameChangedAt+30*864e5:0;
  return {email:U.email||'',emailVerified:!!U.emailVerified,name:(S.profile&&S.profile.name)||'',username:S.username||'',private:S.private!==false,strangers:S.strOff!==true,findMe:(S.flags||{}).findMe!=='n',shareBday:S.shareBday===true,showCity:S.hideCity!==true,theme:S.theme||'auto',
    away:S.away===true,blocked:(S.blocked||[]).length,closeN:(S.closeFriends||[]).length,units:'km · kg',pushOn:A.pushOn(),usernameNext:next>Date.now()?next:0,offline:!online(),version:A.VERSION,isOwner:A.isAdminUser(),
    contactEmail:A.supportEmail(),standalone:A.isStandalone(),lastExport:A.ls.get('kinn-last-export')||'',checkAt:+(A.ls.get('kinn-checkup-'+(U.uid||''))||0)||0};
}
const coolLeft=t=>t&&t>Date.now()?Math.ceil((t-Date.now())/1000):0;

// ---------------- re-consent / break gates ----------------
export const needsReconsent=u=>!!u&&String(u.termsVersion||'')<A.TERMS_VERSION;
export function afterRender(){
  if(!A) return;
  const v=view();
  // Countdowns (resend email, resend reset link) tick once a second and update only their button.
  const need=(v.screen==='verify'&&coolLeft(v.resendUntil)>0)||(v.screen==='auth'&&v.authMode==='forgot'&&v.rs&&coolLeft(v.rs.until)>0);
  if(need&&!tick) tick=setInterval(tickCool,1000); if(!need&&tick){clearInterval(tick);tick=null;}
  if(v.focusH1){ v.focusH1=false; focusSoon('.k-h1,.k-empty h1'); }
}
function tickCool(){
  const v=view();
  if(v.screen==='verify'){const n=coolLeft(v.resendUntil),b=document.getElementById('resendbtn');if(b){b.disabled=n>0;b.textContent=n>0?'Resend in '+AUTH.mmss(n):'Resend email';}if(!n){clearInterval(tick);tick=null;}return;}
  if(v.rs){const n=coolLeft(v.rs.until);v.rs.cool=n;const b=document.getElementById('rsbtn');if(b){b.disabled=n>0||!online();b.textContent=n>0?'Send again in '+AUTH.mmss(n):'Send again';}if(!n){clearInterval(tick);tick=null;}}
}

// ---------------- typing ----------------
// v5.0 (Figma 10.3): "Search settings" hides the rows and groups that don't match. Nothing is saved.
export function filterSettings(root,q){
  q=String(q||'').trim().toLowerCase(); let any=false;
  root.querySelectorAll('.kf-setgroup').forEach(g=>{let n=0;g.querySelectorAll('[data-find]').forEach(r=>{const on=!q||r.dataset.find.includes(q);r.hidden=!on;if(on)n++;});g.hidden=!n;if(n)any=true;});
  const none=root.querySelector('.kf-setnone'); if(none) none.hidden=any;
  return any;
}
export function input(e){
  const t=e.target; if(t&&t.dataset&&t.dataset.setfind){filterSettings(t.closest('.k-page')||document,t.value);return;}
  if(!t||!t.dataset||!t.dataset.k4in) return;
  const key=t.dataset.k4in, v=view(), val=t.type==='checkbox'?t.checked:t.value;
  // A new keystroke clears the field's old error.
  if(t.id){ t.removeAttribute('aria-invalid'); const er=document.getElementById(t.id+'-e'); if(er) er.hidden=true; }
  const [grp,k]=key.split('.');
  if(grp==='su'){ const su=SU(); su[k]=val; if(su.err) delete su.err[k==='cTerms'?'terms':k];
    if(k==='pw') paintStrength('su-st',val);
    if(k==='cTerms'){ const b=document.querySelector('[data-k4form="su3"] button[type="submit"]'); if(b) b.disabled=!val||!online()||su.busy; const er=document.getElementById('su-terms-e'); if(er&&val) er.hidden=true; } }
  else if(grp==='lg'){ (v.lg||(v.lg={fails:0}))[k]=val; }
  else if(grp==='rs'){ (v.rs||(v.rs={}))[k]=val; }
  else if(grp==='fd'){ (v.fd||(v.fd={}))[k]=val; }
  else if(grp==='rc'){ (v.rc||(v.rc={}))[k]=val; const b=document.querySelector('[data-k4form="reconsent"] button[type="submit"]'); if(b) b.disabled=!val||!online(); }
  else if(grp==='set'){ const s=v.setup; if(!s) return; s[k]=val; if(k==='uname'){ s.uname=SETUP.slug(val); if(t.value!==s.uname) t.value=s.uname; checkNameSoon('set'); } }
  else if(grp==='pf'||grp==='un'||grp==='ce'||grp==='cp'||grp==='dl'){
    const sh=v.sheet; if(!sh||sh.type!=='settings4') return; sh.st=sh.st||{}; sh.st[k]=val;
    if(grp==='un'){ sh.st.val=SETUP.slug(val); if(t.value!==sh.st.val) t.value=sh.st.val; checkNameSoon('un'); }
    if(grp==='cp'&&k==='nw') paintStrength('cp-st',val);
    if(grp==='dl'){ const b=document.querySelector('[data-k4form="delete"] button[type="submit"]'); if(b) b.disabled=!(sh.st.txt==='DELETE'&&sh.st.pw)||!online(); }
  }
  else if(grp==='ap'&&k==='theme'){ A.setTheme(val); }
}
function paintStrength(id,pw){
  const s=AUTH.pwStrength(pw), el=document.getElementById(id); if(!el) return;
  el.textContent=s.label; const box=el.closest('.k-strength'); if(box) box.dataset.level=s.level;
}
// Live @username check (debounced). Paints the message and the submit button in place, so typing is never interrupted.
let nameT=null, nameSeq=0;
function checkNameSoon(kind){
  clearTimeout(nameT);
  const st=kind==='set'?view().setup:view().sheet&&view().sheet.st; if(!st) return;
  const name=kind==='set'?st.uname:st.val;
  // The browser also sends a change event when the field loses focus (a tap on Continue). Same name = nothing to re-check.
  if(st.checkedName===name&&st.state&&st.state!=='checking') return;
  st.checkedName=name; const seq=++nameSeq; st.state='';
  const p=name?SETUP.usernameProblem(name):'';
  if(!name||p||name===(A.getS().username||'')){ paintName(kind); return; }
  if(!online()){ st.state='offline'; paintName(kind); return; }
  st.state='checking'; paintName(kind);
  nameT=setTimeout(async()=>{
    try{ const r=await A.fb.get('usernames/'+name); if(seq!==nameSeq) return; st.state=r&&r.uid&&r.uid!==A.getU().uid?'taken':'ok'; }
    catch(e){ if(seq!==nameSeq) return; st.state='offline'; }
    paintName(kind);
  },350);
}
function paintName(kind){
  const id=kind==='set'?'sc-un-m':'un-m', el=document.getElementById(id); if(!el) return;
  const st=kind==='set'?view().setup:view().sheet.st, name=kind==='set'?st.uname:st.val, p=name?SETUP.usernameProblem(name):'';
  const cur=A.getS().username||'';
  const msg=!name?'':p?p:name===cur?'That’s your current name.':st.state==='checking'?'Checking…':st.state==='taken'?'@'+name+' is taken. Try another.':st.state==='offline'?'Needs internet to check this name.':st.state==='ok'?'@'+name+' is available.':'';
  const bad=!!p||st.state==='taken'||st.state==='offline';
  el.textContent=msg; el.className=bad?'k-error':'k-help';
  const inp=document.getElementById(kind==='set'?'sc-un':'un-v'); if(inp){ if(bad) inp.setAttribute('aria-invalid','true'); else inp.removeAttribute('aria-invalid'); }
  const form=document.querySelector('[data-k4form="'+(kind==='set'?'setcrew':'username')+'"]'), b=form&&form.querySelector('button[type="submit"]');
  if(b) b.disabled=bad||!name||name===cur||st.state==='checking'||!!st.busy||!online();
}

// ---------------- submit ----------------
export async function submit(name,form,e){
  e.preventDefault();
  const v=view();
  if(name==='su1') return su1();
  if(name==='su2') return su2();
  if(name==='su3') return su3();
  if(name==='login') return login();
  if(name==='reset') return resetPw();
  if(name==='reconsent') return reconsent();
  if(name==='finishdel') return finishDelete();
  if(name==='setbody') return setBody();
  if(name==='setcrew') return setCrew();
  if(name==='profile') return saveProfile();
  if(name==='username') return saveUsername();
  if(name==='email'){ const sh=v.sheet; sh.st.msg='Changing your email in the app is coming soon. For now, email us from your current address and we’ll help.'; sh.st.ok=false; return redraw(); }
  if(name==='password') return changePassword();
  if(name==='delete') return deleteSubmit();
}

// ---- sign up ----
function su1(){
  const su=SU(), e={}; su.msg='';
  su.name=su.name.trim(); su.email=su.email.trim();
  if(!su.name) e.name='Enter your first name.'; else if(A.badName(su.name)) e.name=SETUP.nameHint(su.name)||'Please use your own first name.'; // D-03: say what the server would refuse
  if(!AUTH.validEmail(su.email)) e.email='That email address doesn’t look right.';
  if(su.pw.length<8) e.pw='Use at least 8 characters for your password.';
  su.err=e;
  if(!online()) su.msg='No internet. Your details are still here.';
  if(!Object.keys(e).length&&online()){ if(AUTH.underageLocked(A.ls)){view().authMode='u18';A.render();return;} su.step=2; view().focusH1=true; }
  A.render(); if(Object.keys(e).length) focusInvalid();
}
function su2(){
  const su=SU(); su.msg=''; su.err={};
  const r=AUTH.checkDob(su.d,su.m,su.y);
  if(r.minor){
    // Nothing is saved. The typed values are wiped and sign-up stays locked on this device for 24 hours.
    AUTH.lockUnderage(A.ls); view().su=null; view().authMode='u18'; view().focusH1=true; A.render(); return;
  }
  if(!r.ok){ su.err={dob:r.err}; A.render(); const f=document.getElementById('su-d'); if(f) f.setAttribute('aria-invalid','true'); focusSoon('#su-d'); return; }
  su.dobOk=r.dob; su.step=3; view().focusH1=true; A.render();
}
async function su3(){
  const su=SU(); if(su.busy) return; su.msg=''; su.err={};
  if(!su.cTerms){ su.err={terms:1}; A.render(); focusSoon('#su-terms'); return; }
  if(!online()){ su.msg='No internet. Your details are still here.'; A.render(); return; }
  const dob=su.dobOk||(AUTH.checkDob(su.d,su.m,su.y).dob); if(!dob){ su.step=2; A.render(); return; }
  su.busy=true; A.render();
  const fb=A.fb;
  try{
    const u=await fb.signUp(su.email,su.pw,su.name);
    const doc={termsVersion:A.TERMS_VERSION,termsAcceptedAt:fb.now(),adult:true,dob,createdAt:fb.now(),
      consent:{terms:true,version:A.TERMS_VERSION,at:fb.now(),showBirthday:!!su.bday,publicProfile:!!su.pub,productEmail:!!su.mail},
      shareBday:!!su.bday,private:!su.pub,marketing:!!su.mail};
    let inv=null; try{inv=sessionStorage.getItem('kinn-add')||A.ls.get('kinn-add');}catch(x){} if(inv) doc.inviteCode=String(inv).slice(0,12);
    A.ls.set('kinn-dob-'+u.uid,dob); // v5.3.1: per account, so another account on this phone never gets it
    try{ await withTimeout(fb.set('users/'+u.uid,doc,true),8000); }catch(x){}
    const email=su.email; view().su=null; A.ls.del('kinn-prefill-email'); view().authMsg=''; view().resendUntil=Date.now()+60000; view().verifyEmail=email; if(view().screen==='verify') A.render();
  }catch(err){
    su.busy=false; const c=(err&&err.code)||'';
    if(c.includes('email-already-in-use')){ su.step=1; su.err={email:'used'}; }
    else if(c.includes('invalid-email')){ su.step=1; su.err={email:'That email address doesn’t look right.'}; }
    else if(c.includes('weak-password')){ su.step=1; su.err={pw:'Use at least 8 characters for your password.'}; }
    else if(c.includes('network')) su.msg='No internet. Your details are still here.';
    else if(c.includes('too-many-requests')) su.msg='Too many tries. Wait a few minutes and try again. Your details are still here.';
    else su.msg='Something went wrong. Your details are still here. Check your connection and try again.';
    view().focusH1=true; A.render(); if(Object.keys(su.err).length) focusInvalid();
  }
}

// ---- log in ----
async function login(){
  const v=view(), lg=v.lg||(v.lg={fails:0}); if(lg.busy) return;
  lg.msg=''; lg.errEmail=''; lg.errPw='';
  const email=String(lg.email||'').trim();
  if(!AUTH.validEmail(email)){ lg.errEmail='Enter the email you signed up with.'; A.render(); focusInvalid(); return; }
  if(!lg.pw){ lg.errPw='Enter your password.'; A.render(); focusInvalid(); return; }
  if(!online()){ lg.msg='No internet. Your details are still here.'; A.render(); return; }
  lg.busy=true; A.render();
  try{ await A.fb.signIn(email,lg.pw); lg.busy=false; lg.fails=0; lg.pw=''; }
  catch(err){
    lg.busy=false; const c=(err&&err.code)||'';
    if(c.includes('user-disabled')){ v.suspended=true; }
    else if(c.includes('too-many-requests')){ v.tooMany=true; }
    else if(c.includes('network')) lg.msg='No internet. Your details are still here.';
    else if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')||c.includes('invalid-email')){ lg.fails=(lg.fails||0)+1; lg.msg='Email or password is wrong. Try again or reset your password.'; }
    else lg.msg='Something went wrong. Check your connection and try again.';
    A.render();
  }
}
// ---- reset password: the same message whether or not an account exists ----
async function resetPw(){
  const v=view(), rs=v.rs||(v.rs={}); if(rs.busy||coolLeft(rs.until)>0) return;
  rs.err=''; rs.msg=''; const email=String(rs.email||'').trim();
  if(!AUTH.validEmail(email)){ rs.err='That email address doesn’t look right.'; A.render(); focusInvalid(); return; }
  if(!online()){ rs.msg='No internet. Your details are still here.'; A.render(); return; }
  rs.busy=true; A.render();
  try{ await A.fb.resetPw(email); rs.sent=true; }
  catch(err){ const c=(err&&err.code)||''; if(c.includes('user-not-found')) rs.sent=true; else if(c.includes('network')) rs.msg='No internet. Your details are still here.'; else if(c.includes('too-many-requests')) rs.msg='Too many tries. Wait a few minutes and try again.'; else if(c.includes('invalid-email')) rs.err='That email address doesn’t look right.'; else rs.sent=true; }
  rs.busy=false; if(rs.sent){ rs.until=Date.now()+60000; rs.cool=60; } A.render();
}

// ---- re-consent ----
async function reconsent(){
  const v=view(), rc=v.rc||(v.rc={}); if(rc.busy||!rc.ok) return;
  if(!online()){ rc.msg='You’re offline. Connect, then try again.'; A.render(); return; }
  rc.busy=true; rc.msg=''; A.render();
  try{
    // Review fix: keep a record of what was agreed and when: consent.version and consent.at (merged into the sign-up consent map) plus a short history (version and time, 10 at most).
    const u0=A.getU(), prev=(A.getS().consentHist||[]).filter(h=>h&&typeof h.v==='string'&&typeof h.at==='number').slice(-9), nowMs=Date.now();
    const hist=prev.concat([{v:A.TERMS_VERSION,at:nowMs}]);
    const r=await withTimeout(A.fb.set('users/'+u0.uid,{termsVersion:A.TERMS_VERSION,termsAcceptedAt:A.fb.now(),consent:{version:A.TERMS_VERSION,at:A.fb.now()},consentHist:hist},true),8000);
    if(r==='timeout') throw new Error('timeout');
    A.getS().consentHist=hist; v.reconsent=false; v.rc=null; A.render(); A.afterConsent();
  }catch(e){ rc.busy=false; rc.msg='Couldn’t save. Check your connection and try again.'; A.render(); }
}

// ---- finish an interrupted delete (F1-10) ----
async function finishDelete(){
  const v=view(), fd=v.fd||(v.fd={}); if(fd.busy) return;
  if(!fd.pw){ fd.err='Enter your password.'; A.render(); return; }
  fd.busy=true; fd.err=''; A.render();
  const r=await A.deleteAccount(fd.pw,()=>{});
  fd.busy=false; if(r&&r.err) fd.err=r.err; A.render();
}

// ---------------- setup ----------------
const SAVE=()=>'kinn-setup-'+A.getU().uid;
export function startSetup(){
  const v=view(), U=A.getU(); let s=null;
  try{ s=JSON.parse(A.ls.get('kinn-setup-'+U.uid)||'null'); }catch(e){}
  s=Object.assign({step:'goal',goal:'',sex:'',h:'',w:'',act:'',tw:'',uname:'',starter:false,pushOff:[]},s||{});
  s.err={}; s.state=''; s.busy=false;
  if(!s.uname){ const first=SETUP.slug(String(A.myName()).split(' ')[0]); s.uname=first.length>=3?first:''; }
  v.setup=s;
  START.prepSetup(s); // v6 start: About you → Join a community → Find your crew; claims the @username picked at sign-up
}
function persistSetup(){
  const s=view().setup; if(!s||['notif','starter','install'].includes(s.step)) return;
  const {goal,sex,h,w,act,tw,uname,starter,step}=s;
  // The first screens only: body numbers stay out of storage once the profile is saved to the account.
  A.ls.set(SAVE(),JSON.stringify({goal,sex,h,w,act,tw,uname,starter,step:step==='targets'||step==='crew'?'body':step}));
}
function setStep(step){ const s=view().setup; s.step=step; s.err={}; persistSetup(); view().focusH1=true; A.render(); window.scrollTo(0,0); A.announce('Step '+(SETUP.stepsFor(A.isStandalone()).indexOf(step)+1)); if(step==='crew'&&s.uname) checkNameSoon('set'); }
function nextStep(){ const steps=SETUP.stepsFor(A.isStandalone()), s=view().setup, i=steps.indexOf(s.step); if(i>=steps.length-1) return finishSetup(); setStep(steps[i+1]); }
function setBody(){
  const s=view().setup, S=A.getS();
  const dob=A.getS().pendingDob||A.ls.get('kinn-dob-'+A.getU().uid)||'';
  s.err=SETUP.checkBody(s,A.bmiOf,A.minHealthyKg);
  if(!dob) s.err.dob='We need your date of birth. Log out and sign up again, or contact us.';
  if(Object.keys(s.err).length){ A.render(); focusInvalid(); return; }
  const name=A.myName();
  const p={name,dob,age:ageOn(dob),sex:s.sex,height:num(s.h),weight:num(s.w),activity:parseInt(s.act,10),goal:s.goal,targetWeight:s.tw?num(s.tw):null,pace:null};
  S.profile=p; setStep('targets');
}
async function setCrew(){
  const me0=A.getU().uid; // code review: read before the await, in case of a sign-out meanwhile
  const s=view().setup, S=A.getS(); if(s.busy) return; s.err={};
  const name=s.uname, p=SETUP.usernameProblem(name);
  if(p||s.state==='taken'){ A.render(); return; }
  if(!online()){ s.state='offline'; A.render(); return; }
  s.busy=true; A.render();
  let r;
  try{ r=(S.username&&S.username!==name)?await A.changeUsername(name):(S.username===name?{ok:true}:await A.claimFirstUsername(name)); }
  catch(e){ r={err:'Couldn’t save your @username. Try again.'}; }
  if(!r||r.err){ s.busy=false; s.state=/taken/.test(r&&r.err||'')?'taken':s.state; s.err.save=(r&&r.err)||'Couldn’t save your @username. Try again.'; A.render(); return; }
  // The profile is saved now. The starter challenge stays off until the person chooses it on the next steps.
  const p0=S.profile; S.challenge={v:2,hidden:true};
  A.saveUser({profile:p0,challenge:S.challenge}); S.weights[today()]=p0.weight; A.dayWrite(today(),{weight:p0.weight}); A.ls.del('kinn-dob-'+me0);
  A.forcePublish(); s.busy=false; nextStep();
}
function finishSetup(){
  const v=view(); A.ls.del(SAVE()); v.setup=null; v.tab='home'; A.render(); A.renderLayer(); A.toast('You’re all set. Log your first meal or workout.'); window.scrollTo(0,0);
}

// ---------------- profile, username, password, delete ----------------
function saveProfile(){
  const sh=view().sheet, st=sh.st, S=A.getS(); if(st.busy) return; st.err={}; st.msg='';
  const name=String(st.name||'').trim();
  if(!name) st.err.name='Enter your first name.'; else if(A.badName(name)) st.err.name=SETUP.nameHint(name)||'Please use your own first name.';
  const r=AUTH.checkDob(st.d,st.m,st.y); if(!r.ok) st.err.dob=r.minor?'KinnFit is for people aged 18 and over.':r.err;
  if(Object.keys(st.err).length){ redraw(); focusInvalid(); return; }
  S.profile=Object.assign({},S.profile,{name,dob:r.dob,age:r.age});
  A.saveUser({dob:r.dob,profile:{name,dob:r.dob,age:r.age}}); A.forcePublish();
  st.ok=true; st.msg='Profile saved.'; redraw(); A.render();
}
async function saveUsername(){
  const sh=view().sheet, st=sh.st; if(st.busy) return; st.msg='';
  if(!online()){ st.state='offline'; redraw(); return; }
  st.busy=true; redraw();
  const r=await A.changeUsername(st.val);
  st.busy=false;
  if(r&&r.ok){ A.toast('Your @username is now @'+r.name+'.'); st.val=''; st.state=''; back(); A.render(); return; }
  st.msg=(r&&r.err)||'Couldn’t change your @username. Try again.'; if(r&&r.taken) st.state='taken'; redraw();
}
async function changePassword(){
  const sh=view().sheet, st=sh.st, U=A.getU(); if(st.busy) return; st.err={}; st.msg=''; st.ok=false;
  if(!st.cur) st.err.cur='Enter your current password.';
  if(String(st.nw||'').length<8) st.err.nw='Use at least 8 characters.';
  else if(st.nw===st.cur) st.err.nw='Choose a different password from your current one.';
  if(!online()){ st.msg='You’re offline. Connect, then try again.'; }
  if(Object.keys(st.err).length||st.msg){ redraw(); focusInvalid(); return; }
  st.busy=true; redraw();
  try{
    try{ await A.fb.reauth(st.cur); }catch(e){ const c=(e&&e.code)||''; st.busy=false; if(c.includes('too-many')) st.msg='Too many tries. Wait a few minutes and try again.'; else if(c.includes('network')) st.msg='No internet. Your details are still here.'; else st.err.cur='That password isn’t right.'; redraw(); focusInvalid(); return; }
    const tok=await A.fb.idToken();
    await updatePasswordREST(A.CFG.firebase.apiKey,tok,st.nw);
    // Firebase revoked the old refresh token (this is what logs the other devices out), so sign in again here with the new password.
    try{ await A.fb.signIn(U.email,st.nw); }catch(e){ st.busy=false; A.toast('Password changed. Log in again with your new password.'); await A.signOut(); return; }
    st.busy=false; st.cur=''; st.nw=''; st.ok=true; st.msg='Password changed. Your other devices will be logged out within about an hour.'; redraw();
  }catch(e){
    st.busy=false; const c=(e&&e.code)||'';
    if(c.includes('weak')) st.err.nw='Use at least 8 characters.';
    else if(c.includes('network')) st.msg='No internet. Your details are still here.';
    else if(c.includes('timeout')) st.msg='That took too long. Check your connection, then try again. Your password may not have changed.'; // D-49
    else if(c.includes('too-many')) st.msg='Too many tries. Wait a few minutes and try again.';
    else if(c.includes('recent-login')) st.err.cur='For safety, enter your current password again.';
    else st.msg='Couldn’t change your password ('+(c||'unknown')+'). Try again.';
    redraw(); focusInvalid();
  }
}
async function deleteSubmit(){
  const sh=view().sheet, st=sh.st; if(st.busy) return; st.err={};
  if(!st.pw){ st.err.pw='Enter your password.'; redraw(); focusInvalid(); return; }
  if(st.txt!=='DELETE'){ st.err.txt='Type DELETE in capital letters.'; redraw(); focusInvalid(); return; }
  if(!online()){ redraw(); return; }
  const ok=await confirmDialog({title:'Delete your account for good?',body:'This can’t be undone. Your data is deleted straight away and your @username is freed.',confirmLabel:'Delete my account',cancelLabel:'Keep my account',danger:true});
  if(!ok) return;
  runDelete();
}
async function runDelete(){
  const sh=view().sheet, st=sh.st; st.step=3; st.prog=0; st.fail=''; st.busy=true; redraw(); focusSoon('#kpt');
  const r=await A.deleteAccount(st.pw,i=>{st.prog=i;redraw();});
  st.busy=false;
  if(r&&r.ok){ st.step=4; st.pw=''; redraw(); focusSoon('#kpt'); return; }
  if(r&&r.wrongPassword){ st.step=2; st.err={pw:'That password isn’t right.'}; redraw(); focusInvalid(); return; }
  st.fail=(r&&r.err)||'Some data couldn’t be deleted yet. We’ll finish the next time you open KinnFit, or email us.'; redraw();
}

// ---------------- settings navigation ----------------
function openSettings(sec,opts){
  const v=view(); const S=A.getS();
  const st=stateFor(sec);
  if(v.sheet&&v.sheet.type==='settings4'&&opts&&opts.push){ v.sheet.stack=(v.sheet.stack||[]).concat([v.sheet.sec]); v.sheet.sec=sec; v.sheet.st=st; }
  else v.sheet={type:'settings4',sec,st,stack:[],from:(opts&&opts.from)||''};
  redraw(); focusSoon('#kpt'); const l=document.querySelector('.k-page'); if(l) l.scrollTop=0;
}
function stateFor(sec){
  const S=A.getS();
  if(sec==='profile'){ const dob=(S.profile&&S.profile.dob)||''; const [y,m,d]=dob?dob.split('-'):['','','']; return {name:(S.profile&&S.profile.name)||'',d:d?String(+d):'',m:m?String(+m):'',y:y||'',err:{}}; }
  if(sec==='username') return {val:'',state:''};
  if(sec==='password') return {cur:'',nw:''};
  if(sec==='delete') return {step:1,pw:'',txt:''};
  return {};
}
function back(){
  const sh=view().sheet; if(!sh) return;
  if(sh.stack&&sh.stack.length){ const sec=sh.stack.pop(); sh.sec=sec; sh.st=sh.keep&&sh.keep[sec]||stateFor(sec); redraw(); focusSoon('#kpt'); return; }
  if(sh.sec!=='home'&&!sh.from){ sh.sec='home'; sh.st={}; redraw(); focusSoon('#kpt'); return; }
  closeSettings();
}
function closeSettings(){ view().sheet=null; A.renderLayer(); }
// Re-render the settings layer and keep the cursor where it was.
export function redraw(){
  const a=document.activeElement, id=a&&a.id, pos=a&&a.selectionStart;
  A.renderLayer();
  if(id){ const el=document.getElementById(id); if(el&&el!==document.activeElement){ try{el.focus({preventScroll:true}); if(pos!=null&&el.setSelectionRange)el.setSelectionRange(pos,pos);}catch(e){} } }
}
async function openLegal(doc,fromAuth){
  const v=view();
  if(v.sheet&&v.sheet.type==='settings4'){ v.sheet.stack=(v.sheet.stack||[]).concat([v.sheet.sec]); v.sheet.sec='legal'; v.sheet.st={loading:true,title:(AUTH&&doc)?doc:'',doc}; }
  else v.sheet={type:'settings4',sec:'legal',st:{loading:true,doc},stack:[],from:'auth'};
  const sh=v.sheet; redraw(); focusSoon('#kpt');
  try{ const r=await loadLegal(doc,A.CFG); if(view().sheet!==sh) return; sh.st={title:r.title,file:r.file,html:r.html,doc}; }
  catch(e){ if(view().sheet!==sh) return; sh.st={err:true,doc,title:'Legal'}; }
  redraw(); focusSoon('#kpt');
}

// ---------------- clicks ----------------
export async function click(name,b,e){
  const v=view(), d=b.dataset;
  switch(name){
    // password show / hide: no re-render, so the typed value and the cursor stay
    case 'pwtoggle':{ const i=document.getElementById(d.for); if(!i) return; const show=i.type==='password'; i.type=show?'text':'password'; b.setAttribute('aria-pressed',String(show)); b.setAttribute('aria-label',show?'Hide password':'Show password'); A.announce(show?'Password shown':'Password hidden'); return; }
    case 'legal': e.preventDefault(); return openLegal(d.doc);
    case 'legalretry': return openLegal(v.sheet.st.doc||'terms');
    // welcome
    case 'wnext': v.welcome=Math.min(2,(v.welcome||0)+1); return A.render();
    case 'wback': v.welcome=Math.max(0,(v.welcome||0)-1); return A.render();
    case 'wgo': A.ls.set('kinn-welcomed','1'); v.authMode=d.mode; v.authMsg=''; v.focusH1=true; return A.render();
    case 'towelcome': v.showWelcome=true; return A.render(); // The Lap: the arrow on Log in
    case 'toauth': v.authMode='signin'; v.suspended=false; v.focusH1=true; return A.render();
    case 'tosignup': v.authMode='signup'; v.focusH1=true; return A.render();
    case 'toforgot': v.authMode='forgot'; v.focusH1=true; return A.render();
    case 'useemail': v.lg=Object.assign(v.lg||{fails:0},{email:SU().email,pw:''}); v.authMode='signin'; v.focusH1=true; return A.render();
    case 'useemailreset': v.rs={email:SU().email}; v.authMode='forgot'; v.focusH1=true; return A.render();
    case 'suback': { const su=SU(); su.step=Math.max(1,su.step-1); su.msg=''; su.err={}; v.focusH1=true; return A.render(); }
    case 'suswitch': { const su=SU(), k=d.key; su[k]=!su[k]; b.setAttribute('aria-checked',String(!!su[k])); return; }
    case 'u18close': v.authMode='signin'; v.focusH1=true; return A.render();
    // verify email
    case 'verified': b.disabled=true; await A.checkVerified(false); b.disabled=false; return;
    case 'resend': {
      if(coolLeft(v.resendUntil)>0) return;
      try{ await A.fb.resendVerify(); v.authMsg='Sent again. It can take a minute to arrive. Check Spam too.'; v.authOk=true; }
      catch(err){ const c=(err&&err.code)||''; v.authMsg=c.includes('too-many')?'Too many tries. Wait a few minutes.':c.includes('network')?'No internet. Try again when you’re back online.':'Couldn’t send it. Try again in a minute.'; v.authOk=false; }
      v.resendUntil=Date.now()+60000; A.render(); return; }
    case 'changeemail': {
      const U=A.getU(), email=U.email;
      // D-49: ask first; this removes the account that was just made.
      if(!(await confirmDialog({title:'Change your email?',body:'The account you just made with '+email+' is removed, and you sign up again with the right address.',confirmLabel:'Change email',cancelLabel:'Keep this email'}))) return;
      A.ls.set('kinn-welcomed','1'); A.ls.set('kinn-prefill-email',email);
      // The account was only just made and nothing else is stored, so remove it and let them sign up again with the right address.
      try{ await withTimeout(A.fb.del('users/'+U.uid),4000); await A.fb.deleteAuthUser(); v.authMode='signup'; v.su=newSu(email); v.authMsg=''; v.focusH1=true; A.render(); }
      catch(err){ v.authMsg='Couldn’t change the email. Check your connection and try again.'; v.authOk=false; A.render(); } // D-49: stay; a retry finishes it
      return; }
    // break prompt at login
    case 'breakstay': v.breakAsked=true; try{sessionStorage.setItem('kinn-break-asked','1');}catch(x){} v.breakPrompt=false; return A.render();
    // re-consent extras
    case 'rcexport': return A.exportData();
    case 'rcdelete': v.sheet={type:'settings4',sec:'delete',st:{step:2,pw:'',txt:''},stack:[],from:'reconsent'}; v.sheet.st.step=1; redraw(); focusSoon('#kpt'); return;
    case 'rclogout': return A.safeSignOut();
    // setup
    case 'setgoal': { const s=v.setup; s.goal=d.v; s.err={}; persistSetup(); A.render(); focusSoon('[data-k4="setgoal"][aria-checked="true"]'); return; }
    case 'setnext': {
      const s=v.setup;
      if(s.step==='goal'&&!s.goal) return;
      if(s.step==='starter'){ const S=A.getS(); S.challenge=s.starter?{start:today(),v:2}:{v:2,hidden:true}; A.saveUser({challenge:S.challenge}); }
      return nextStep(); }
    case 'setback': { const steps=SETUP.stepsFor(A.isStandalone()), s=v.setup, i=steps.indexOf(s.step); if(s.step==='targets') return setStep('body'); if(i>0) setStep(steps[i-1]); return; }
    case 'setkind': { const s=v.setup, k=d.key, off=s.pushOff||[]; s.pushOff=off.includes(k)?off.filter(x=>x!==k):off.concat([k]); b.setAttribute('aria-checked',String(!s.pushOff.includes(k))); return; }
    case 'setpush': { const s=v.setup; A.getS().pushOff=s.pushOff||[]; A.saveUser({pushOff:A.getS().pushOff}); await A.enablePush(); return nextStep(); }
    case 'setstarter': { const s=v.setup; s.starter=!s.starter; b.setAttribute('aria-checked',String(!!s.starter)); return; }
    case 'setinstall': await A.installNow(); return;
    case 'setdone': return finishSetup();
    case 'copylink': { const code=A.getSocial().myCode; if(!code) return; const link=(window.KNative?window.KNative.origin():location.origin)+'/?add='+code; try{ await navigator.clipboard.writeText(link); A.toast('Link copied.'); }catch(x){ A.toast('Couldn’t copy. Press and hold the link to copy it.'); } return; }
    case 'sharelink': { const code=A.getSocial().myCode; if(!code) return; try{ await navigator.share({title:'Join me on KinnFit',url:(window.KNative?window.KNative.origin():location.origin)+'/?add='+code}); }catch(x){} return; }
    // settings
    case 'go': return openSettings(d.sec,{push:true});
    case 'back': return back();
    case 'closeset': return closeSettings();
    case 'legacy': { const sec=d.sec, sheet=d.sheet; if(sheet==='blocked'&&A.openBlocked){A.openBlocked();return;} v.sheet=sec?{type:'settings',sec}:{type:sheet}; A.renderLayer(); return; }
    case 'owner': v.sheet=null; v.tab='admin'; A.renderLayer(); return A.render();
    case 'swprivate': {
      const S=A.getS();
      if(S.private!==false){ const ok=await confirmDialog({title:'Make your account public?',body:'Anyone on KinnFit can see your posts, including their photos and your city (never your area), and your achievements. Your food, weight and daily logs stay private.',confirmLabel:'Make public',cancelLabel:'Keep private'}); if(!ok) return; }
      A.setPrivate(S.private===false); return redraw(); }
    case 'swfind': { const on=(A.getS().flags||{}).findMe==='n'; const ok=await setFindMe(on); A.toast(ok?(on?'People on KinnFit can now find you.':'You’re no longer suggested to people.'):'Couldn’t save. Check your connection and try again.'); return redraw(); } // v5.2.0
    case 'swbday': A.setBirthday(!(A.getS().shareBday===true)); return redraw();
    case 'swstr': A.setStrangers(A.getS().strOff===true); return redraw(); // v6.3.0 (TS8)
    case 'swcity': { const S=A.getS(); S.hideCity=S.hideCity!==true; A.saveUser({hideCity:S.hideCity}); return redraw(); } // v5.0.2 (owner)
    case 'logout': return doLogout();
    case 'export': { const sh=v.sheet; if(sh&&sh.st) {sh.st.busy=true;sh.st.msg='';redraw();} try{ await A.exportData(); A.ls.set('kinn-last-export',new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})); if(sh&&sh.st){sh.st.ok=true;sh.st.msg='Your files were downloaded.';} }catch(x){ if(sh&&sh.st){sh.st.ok=false;sh.st.msg='Couldn’t prepare your data. Try again.';} } if(sh&&sh.st){sh.st.busy=false;redraw();} return; }
    case 'breakstart': return setAway(true);
    case 'breakend': if(v.breakPrompt){ v.breakPrompt=false; v.breakAsked=true; await setAway(false); return A.render(); } return setAway(false);
    case 'breakinstead': return openSettings('break',{push:true});
    case 'delnext': v.sheet.st.step=2; redraw(); focusSoon('#dl-pw'); return;
    case 'delback': v.sheet.st.step=1; v.sheet.st.err={}; redraw(); return;
    case 'delretry': return runDelete();
    case 'deldone': v.sheet=null; A.renderLayer(); return A.render();
  }
}
async function setAway(on){
  const sh=view().sheet, st=sh&&sh.st; if(st){ st.msg=''; }
  if(!online()){ if(st){ st.msg='You’re offline. Connect, then try again.'; redraw(); } return; }
  try{ await A.setAway(on); if(st){ st.ok=true; st.msg=on?'Your break has started. Your profile is hidden.':'Welcome back. Your profile is visible again.'; } A.toast(on?'You’re on a break.':'Your break has ended.'); }
  catch(e){ if(st){ st.ok=false; st.msg='Couldn’t save. Check your connection and try again.'; } }
  if(sh&&view().sheet===sh) redraw(); A.render();
}
async function doLogout(){
  const ok=await confirmDialog({title:'Log out of KinnFit?',body:'You’ll need your email and password to log in again. Anything still saving will finish first.',confirmLabel:'Log out',cancelLabel:'Stay logged in'});
  if(!ok) return;
  A.safeSignOut(); // waits for saves, warns if some never reached the cloud (v4.4.0)
}
export const _test={newSu,coolLeft};
