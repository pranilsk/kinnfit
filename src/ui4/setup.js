// KinnFit 4.0 onboarding (F1-11 to F1-17): goal, body and activity, your targets, find your crew, notifications primer,
// starter challenge, install help. Pure markup and validators; ui4/p1.js holds the state (view.setup).
// Name and date of birth come from sign-up and are never asked again. Nothing is pre-filled for body or activity.
import {icon} from './icons.js';
import {esc,num,fmt} from './core/format.js';
import {field,withError,stepHeader,banner,btn,switchRow,radios} from './core/forms.js';
import {i3d} from './art.js';
import {heightField} from './core/height.js';
import {kfTile,kfStat} from './kf.js';

export const GOAL_OPTS=[['lose','Lose fat','A gentle calorie deficit, protein first.'],['keep','Stay where I am','Keep my weight steady and stay active.'],['gain','Build muscle','A small surplus with plenty of protein.']];
export const ACT_OPTS=[['0','Mostly sitting','Desk job, little exercise'],['1','Light','Exercise 1 to 3 days a week'],['2','Moderate','Exercise 3 to 5 days a week'],['3','Very active','Exercise 6 to 7 days a week']];
// v2 option-card art (spec 04 and 06). The goal and activity data sets themselves are unchanged.
const GOAL_ART={lose:['fire','peach'],keep:['scale','sky'],gain:['muscle','rose']};
const ACT_ART=['chair','walk','dumbbell','bolt'];
const optCard=(g,on,art)=>`<button type="button" class="k-opt-card kf-optcard kf-press${on?' is-on':''}" role="radio" aria-checked="${on}" data-act="k4" data-k4="setgoal" data-v="${g[0]}">${kfTile(art[0],art[1],'m')}<span class="kf-optcard-text"><b>${esc(g[1])}</b><small>${esc(g[2])}</small></span>${on?`<span class="kf-optcard-check" aria-hidden="true">${icon('check',16)}</span>`:''}</button>`;
// Activity keeps its radio inputs (form data-k4in="set.act"); each option gains a 3D tile.
const actRadios=cur=>`<fieldset class="k-radios kf-optradios"><legend class="k-label">How active are you on a normal day?</legend>${ACT_OPTS.map((it,i)=>`<label class="k-opt kf-optcard"><input type="radio" name="act" value="${it[0]}" data-k4in="set.act"${String(cur)===it[0]?' checked':''}>${i3d(ACT_ART[i],40)}<span class="k-opt-main"><b>${esc(it[1])}</b><small>${esc(it[2])}</small></span></label>`).join('')}</fieldset>`;
export const RESERVED=/^(admin|administrator|root|system|staff|team|mod|moderator|support|help|helpdesk|official|security|safety|kinn|kinnfit)$/;
export const RESERVED_PART=/(kinnfit|admin|moderator|official|support)/;
// D-03 (mirrors okName in firestore.rules): drop separators and invisible format characters (soft hyphen, zero-width space,
// direction marks and overrides, word joiner, BOM) before comparing; U+200C/U+200D stay (they shape Indian scripts).
// Cyrillic or Greek lookalikes are not caught here or in the rules.
export const squash=s=>String(s==null?'':s).replace(/[\s._\-\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]+/g,'').toLowerCase();
export const IMPOSTER=/k[i1l]nnf[i1l]t|kinnteam|kinnsupport/;
// D-03 gap: the exact okName of firestore.rules (nameKey, nameFlat, the control/bidi class, ^kinn$, the lookalike and word
// lists), so a name the server would refuse ("K.i.n.n", a bidi mark anywhere, a line break) is refused here with a reason.
const R_KEY=/[\u200B\u2060\uFEFF\u00AD\u180E]/g, R_HIDDEN=/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/;
const rKey=n=>n.toLowerCase().replace(R_KEY,''), rFlat=n=>rKey(n).replace(/[ ._-]/g,'');
export function okNameRules(n){
  if(typeof n!=='string') return false; const f=rFlat(n);
  return n.length>0&&n.length<=40&&f.length>0&&!R_HIDDEN.test(n)&&!/^kinn$/.test(f)&&!/(k[i1l]nnf[i1l]t|kinnteam)/.test(f)
    &&!/(kinnfit|kinn ?team|(^|[^a-z])(official|admin|moderator|support)s?([^a-z]|$))/.test(rKey(n).replace(/[._-]/g,' '));
}
// The reason to show when okNameRules fails for something the person can't see; '' when there is no such reason.
export function nameHint(n){ n=String(n==null?'':n); if(R_HIDDEN.test(n)) return 'Remove line breaks and hidden text-direction marks from the name.'; if(n.length>40) return 'Use 40 characters or fewer.'; return ''; }

// The visible list of steps. The install step is dropped when KinnFit is already on the home screen.
export const stepsFor=standalone=>['goal','body','targets','crew','notif','starter'].concat(standalone?[]:['install']);

// Same limits as Edit profile: height 120-230 cm, weight 30-300 kg. Returns {err:{field:msg}} or {ok,profile}.
export function checkBody(s,bmiOf,minHealthyKg){
  const err={}, h=num(s.h), w=num(s.w), tw=s.tw?num(s.tw):null;
  if(!['m','f','x'].includes(s.sex)) err.sex='Choose one. “Prefer not to say” uses an average formula.';
  if(!(h>=120&&h<=230)) err.h='Enter your height, between 120 and 230 cm (4 ft 0 in to 7 ft 6 in). For example 5 ft 9 in or 175 cm.';
  if(!(w>=30&&w<=300)) err.w='Enter your weight in kilograms, between 30 and 300. For example 72.4.';
  if(s.act===''||s.act==null||!['0','1','2','3'].includes(String(s.act))) err.act='Pick how active you are.';
  if(tw!=null&&!(tw>=30&&tw<=300)) err.tw='Enter a target weight in kilograms, or leave it empty.';
  if(!Object.keys(err).length){
    if(s.goal==='lose'&&bmiOf(w,h)<18.5) err.goal='Your weight is already at the low end of healthy for your height, so Lose fat isn’t available. Go back and choose another goal.';
    else if(tw&&s.goal==='lose'&&tw<minHealthyKg(h)) err.tw='That target would be underweight for your height. The lowest healthy target is '+minHealthyKg(h)+' kg.';
    else if(tw&&s.goal==='lose'&&tw>=w) err.tw='To lose fat, your target should be below your current weight.';
    else if(tw&&s.goal==='gain'&&tw<=w) err.tw='To build muscle, your target should be above your current weight.';
  }
  return err;
}
// Username check that mirrors firestore.rules (3-20 of a-z 0-9 _, not reserved). Returns '' when fine, else the reason.
export function usernameProblem(n){
  n=String(n||'');
  if(!/^[a-z0-9_]{3,20}$/.test(n)) return n.length<3?'Use at least 3 characters.':n.length>20?'Use 20 characters or fewer.':'Use only lowercase letters, numbers or _.';
  if(RESERVED.test(n)||RESERVED_PART.test(n)||IMPOSTER.test(squash(n))) return 'That name is reserved.';
  return '';
}
export const slug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9_]+/g,'').slice(0,20);

const wrap=(s,steps,inner,backK4)=>{const i=steps.indexOf(s.step)+1;
  return `<div class="k-auth k-setup">${stepHeader(i,steps.length,'Setup progress',backK4)}${inner}</div>`;};
const nav=(label,k4,o)=>`<div class="k-stack">${btn(label,k4,{disabled:o&&o.disabled})}${o&&o.skip?`<button type="button" class="k-btn k-btn--ghost" data-act="k4" data-k4="${o.skip[0]}">${esc(o.skip[1])}</button>`:''}</div>`;

// ---- renderers ----
export function setupHTML(s,steps,ctx){
  const e=s.err||{}, k=s.step;
  const back=steps.indexOf(k)>0?'setback':null;
  if(k==='goal') return wrap(s,steps,`<h1 class="k-h1">What’s your main goal?</h1><p class="k-help">We’ll set your daily calories and protein around this. You can change it any time in Goals.</p>
    <div class="k-stack" role="radiogroup" aria-label="Goal">${GOAL_OPTS.map(g=>optCard(g,s.goal===g[0],GOAL_ART[g[0]])).join('')}</div>
    ${e.goal?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(e.goal)}</span></span>`:''}
    ${nav('Continue','setnext',{disabled:!s.goal})}`,back);
  // v6.2.0 (BUG-091): the goal and date-of-birth checks run on this step too, so their messages show here, next to the button
  if(k==='body') return wrap(s,steps,`<h1 class="k-h1">A little about you</h1><p class="k-help">Used only to calculate your calorie and protein targets.</p>
    <p class="kf-lockline">${i3d('lock',24)}<span>Only you see your body stats. They are never shared with your crew.</span></p>
    <form class="k-stack" data-k4form="setbody" novalidate>
    ${radios('sex','Sex for the formula',[['f','Female'],['m','Male'],['x','Prefer not to say','Uses an average of the two formulas']],s.sex||'','set.sex')}
    ${e.sex?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(e.sex)}</span></span>`:''}
    ${heightField({id:'sb-h',value:s.h,k4in:'set.h',error:e.h?icon('alert',16)+'<span>'+esc(e.h)+'</span>':''})}
    ${field(withError({id:'sb-w',label:'Weight (kg)',value:s.w,inputmode:'decimal',k4in:'set.w',required:true,maxlength:5},e.w))}
    ${actRadios(s.act==null?'':s.act)}
    ${e.act?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(e.act)}</span></span>`:''}
    ${field(withError({id:'sb-tw',label:'Target weight in kg (optional)',value:s.tw,inputmode:'decimal',k4in:'set.tw',maxlength:5,help:'Leave empty if you don’t have one.'},e.tw))}
    ${['goal','dob'].map(x=>e[x]?`<span class="k-error" role="alert">${icon('alert',16)}<span>${esc(e[x])}</span></span>`:'').join('')}
    <button type="submit" class="k-btn k-btn--primary">See my targets</button></form>`,back);
  if(k==='targets'){
    const T=ctx.T; if(!T) return wrap(s,steps,`<p>Loading…</p>`,back);
    return wrap(s,steps,`<h1 class="k-h1">Your daily plan is ready</h1><p class="k-help">Built from your goal, body and how active you are.</p>
      <section class="kf-hero kf-tint--peach kf-planhero" aria-label="Daily calories"><p class="kf-card-eyebrow">DAILY CALORIES</p><p class="kf-planhero-num"><span class="t-metric-l">${fmt(T.kLo)}–${fmt(T.kHi)}</span> <small>kcal</small></p><p class="t-footnote">A range, so a little over or under is fine.</p></section>
      <div class="kf-plantiles">${kfStat({label:'Protein',value:fmt(T.p),unit:'g a day',tone:'peach'})}</div>
      <p class="k-help">These are estimates, not medical advice. If you have a health condition, are pregnant, or are under a doctor’s care, ask them before changing how you eat.</p>
      ${T.capped?banner('warn','We kept your target above a safe minimum.'):''}
      ${nav('Looks good','setnext',{skip:['setback','Adjust targets']})}`,back);
  }
  if(k==='crew'){
    const p=usernameProblem(s.uname), st=s.unameState;
    const msg=!s.uname?'':p?p:st==='checking'?'Checking…':st==='taken'?'@'+s.uname+' is taken. Try another.':st==='offline'?'Needs internet to check this name.':st==='ok'?'@'+s.uname+' is available.':'';
    const bad=!!p||st==='taken'||st==='offline';
    const link=ctx.link||'';
    return wrap(s,steps,`<h1 class="k-h1">Find your crew</h1><p class="k-help">Pick your @username. Friends find you with it. 3-20 letters, numbers or _. You can change it later, once every 30 days.</p>
      <form class="k-stack" data-k4form="setcrew" novalidate>
      <div class="k-field"><label class="k-label" for="sc-un">@username</label><span class="k-at"><span aria-hidden="true">@</span><input class="k-input" id="sc-un" value="${esc(s.uname)}" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" data-k4in="set.uname" aria-describedby="sc-un-m"${bad?' aria-invalid="true"':''}></span>
      <span class="${bad?'k-error':'k-help'}" id="sc-un-m" role="status">${msg?esc(msg):''}</span></div>
      <section class="k-card" aria-label="Share your link"><b>Share your invite link</b><span class="k-help">${link?esc(link):'Your link appears once your account is ready.'}</span>
        <div class="k-chips">${btn('Copy link','copylink',{cls:'k-btn--ghost k-btn--small is-auto',icon:'link'})}${ctx.canShare?btn('Share','sharelink',{cls:'k-btn--ghost k-btn--small is-auto',icon:'share'}):''}</div>
        <div class="k-qr" role="img" aria-label="QR code coming soon">${icon('qr',40)}<span>QR code coming soon</span></div>
        <span class="k-help">Nobody is added automatically. People you invite send a request and you choose.</span></section>
      <button type="submit" class="k-btn k-btn--primary"${bad||!s.uname||s.busy?' disabled':''}>${s.busy?'Saving…':'Continue'}</button></form>
      ${e.save?banner('error',e.save):''}`,back);
  }
  if(k==='notif'){
    const kinds=ctx.kinds||[], off=s.pushOff||[];
    const note=ctx.needsInstall?'On iPhone, notifications work once KinnFit is on your home screen. The next steps show how.':ctx.denied?'Notifications are blocked for KinnFit. You can turn them on later in Settings.':!ctx.ok?'This browser can’t show notifications. You can still use KinnFit without them.':'';
    return wrap(s,steps,`<h1 class="k-h1">Stay in the loop</h1><p class="k-help">Choose what you want to hear about. Up to 2 gentle reminders a day, and nothing after 10 pm.</p>
      <div class="k-list">${kinds.map(x=>switchRow('setkind',x[1],!off.includes(x[0]),x[0]==='rem'?'Breakfast, water and move nudges':'',{key:x[0],data:` data-key="${x[0]}"`})).join('')}</div>
      ${note?banner('info',note):''}
      <div class="k-stack">${ctx.ok&&!ctx.needsInstall&&!ctx.denied?btn('Turn on notifications','setpush'):''}<button type="button" class="k-btn ${ctx.ok&&!ctx.needsInstall&&!ctx.denied?'k-btn--ghost':'k-btn--primary'}" data-act="k4" data-k4="setnext">${ctx.ok&&!ctx.needsInstall&&!ctx.denied?'Not now':'Continue'}</button></div>
      <p class="k-help">Your phone asks for permission only after you tap Turn on notifications.</p>`,back);
  }
  if(k==='starter') return wrap(s,steps,`<h1 class="k-h1">Try a 21-day starter challenge?</h1>
    <p>One small step a day to build the habit. Nothing is posted unless you choose.</p>
    <div class="k-list">${switchRow('setstarter','Start the 21-day starter challenge',!!s.starter,'You can stop any time.')}</div>
    ${nav('Continue','setnext')}`,back);
  // install
  const ios=ctx.ios;
  return wrap(s,steps,`<h1 class="k-h1">Add KinnFit to your home screen</h1><p class="k-help">It opens like an app and can send notifications.</p>
    <ol class="k-howto">${ios?`<li>Tap the <b>Share</b> button in Safari.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Open KinnFit from the new icon.</li>`:`<li>Tap the <b>⋮ menu</b> in your browser.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Open KinnFit from the new icon.</li>`}</ol>
    <div class="k-stack">${ctx.canInstall?btn('Install now','setinstall'):''}<button type="button" class="k-btn ${ctx.canInstall?'k-btn--ghost':'k-btn--primary'}" data-act="k4" data-k4="setdone">Done</button></div>`,back);
}
