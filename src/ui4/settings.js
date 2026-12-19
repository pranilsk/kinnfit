// KinnFit 4.0 Settings (F12-05 to F12-15): home, edit profile, @username, privacy and safety, appearance, help, about.
// Account, security, your data, break and delete pages are in ui4/account.js. Pure markup: ui4/p1.js owns the state.
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {field,withError,banner,btn,switchRow,radios,navRow,group,page} from './core/forms.js';
import {usernameProblem} from './setup.js';
import {grievanceContact,GRIEVANCE_ACK,GRIEVANCE_RESOLVE} from './safety.js';

export const PARENT={home:null,profile:'home',username:'profile',privacy:'home',account:'home',email:'account',password:'account',data:'home',break:'data',delete:'account',appearance:'home',help:'home',about:'help',legal:'about'};
const yes=b=>b?'On':'Off';
const fmtDate=ms=>new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
// A row that opens a ui4 page (Safety centre, My reports, Privacy checkup in ui4/p7.js) through the shared page stack.
const kcRow=(ic,label,sub,k)=>`<button type="button" class="k-row is-link" data-act="kc" data-kc="${k}">${icon(ic,22)}<span class="k-row-main">${esc(label)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="k-row-end">${icon('chevron',20)}</span></button>`;

// ---- F12-05 Settings home (v5.0 Monochrome, Figma 10.3) ----
// Search box, then You / People / App. Rows: icon in a round well, label, an optional small line under it, a value on the right.
// Edit profile lives on Profile; Blocked people and Sharing and nudges live inside Privacy and safety; About and legal inside Help.
const setRow=(k4,ic,label,sub,value,data)=>`<button type="button" class="kcr-row kf-press kf-setrow" data-act="${k4==='kc'?'kc':k4==='k2'?'k2':'k4'}"${k4==='kc'||k4==='k2'?'':` data-k4="${k4}"`}${data||''} data-find="${esc((label+' '+(sub||'')).toLowerCase())}"><span class="kf-well" aria-hidden="true">${icon(ic,20)}</span><span class="kcr-pt"><b>${esc(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${value?`<span class="kf-setval">${esc(value)}</span>`:''}<span class="kcr-chev" aria-hidden="true">${icon('chevron',20)}</span></button>`;
const setGroup=(title,inner)=>`<section class="kcr-sec kf-setgroup" aria-label="${esc(title)}"><div class="kcr-sechead"><h2>${esc(title)}</h2></div><div class="kcr-list">${inner}</div></section>`;
function home(c){
  const priv=(c.private?'Private':'Public')+(c.blocked?' · '+c.blocked+' blocked':'');
  return page('Settings',
    `<div class="kf-searchfield kf-setsearch">${icon('search',18)}<label class="k-sr" for="setq">Search settings</label><input class="k-input" id="setq" type="search" placeholder="Search settings" autocomplete="off" data-setfind="1"></div><p class="k-help kf-setnone" role="status" hidden>No setting matches that.</p>`
    +setGroup('You',
      setRow('go','lock','Account and security',c.email,'',' data-sec="account"')
      +setRow('legacy','flag','Goals and targets','Plan, calories and protein','',' data-sec="plan"')
      +setRow('legacy','scale','Body and BMI','','',' data-sec="body"'))
    +setGroup('People',
      setRow('me','share','Share my profile','Send your @username to a friend','','').replace('data-act="k4" data-k4="me"','data-act="shareuser"')+
      setRow('go','ban','Privacy and safety',priv,'',' data-sec="privacy"')
      +setRow('k2','users','Close friends','',String(c.closeN||0),' data-k2="closeopen"'))
    +setGroup('App',
      setRow('kc','bell','Notifications','',c.pushOn?'On':'Off',' data-kc="alsetfromset"')
      +setRow('go','sun','Units and display','',c.units||'km · kg',' data-sec="appearance"')
      +setRow('go','download','Your data',c.away?'On a break':'Download, break or delete','',' data-sec="data"')
      +setRow('go','info','Help, feedback and legal','','',' data-sec="help"')
      +(c.isOwner?setRow('owner','settings','Owner dashboard','',''):''))
    +`<p class="kf-setver">KinnFit ${esc(c.version)}</p>`
    ,'closeset');
}

// ---- F12-02 Edit profile ----
function profile(c,st){
  const e=st.err||{};
  return page('Edit profile',`${st.msg?banner(st.ok?'ok':'error',st.msg):''}
    <form class="k-stack" data-k4form="profile" novalidate>
    <div class="k-row k-row--static"><span class="k-row-main">Photo<small>Your photo is shown to your crew. Others see your emoji or initial.</small></span><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="k4" data-k4="legacy" data-sheet="avatar">Change</button></div>
    ${field(withError({id:'pf-name',label:'First name',value:st.name,autocomplete:'given-name',maxlength:40,k4in:'pf.name',required:true},e.name))}
    <fieldset class="k-dob"><legend class="k-help">Date of birth. Used for your targets and to confirm you’re 18 or over.</legend>
      ${field({id:'pf-d',label:'Day',value:st.d,inputmode:'numeric',maxlength:2,k4in:'pf.d',placeholder:'DD'})}${field({id:'pf-m',label:'Month',value:st.m,inputmode:'numeric',maxlength:2,k4in:'pf.m',placeholder:'MM'})}${field({id:'pf-y',label:'Year',value:st.y,inputmode:'numeric',maxlength:4,k4in:'pf.y',placeholder:'YYYY'})}
    </fieldset>
    <span class="k-error" role="alert"${e.dob?'':' hidden'}>${e.dob?icon('alert',16)+'<span>'+esc(e.dob)+'</span>':''}</span>
    ${navRow('go','user','@'+(c.username||'username'),'Change',' data-sec="username"')}
    <button type="submit" class="k-btn k-btn--primary"${st.busy?' disabled':''}>${st.busy?'Saving…':'Save'}</button></form>`,'back');
}

// ---- F12-04 Change @username ----
function username(c,st){
  const cool=c.usernameNext&&c.usernameNext>Date.now();
  const p=st.val?usernameProblem(st.val):'';
  const same=st.val===c.username;
  const msg=cool?'':!st.val?'':p?p:same?'That’s your current name.':st.state==='checking'?'Checking…':st.state==='taken'?'@'+st.val+' is taken. Try another.':st.state==='offline'?'Needs internet to check this name.':st.state==='ok'?'@'+st.val+' is available.':'';
  const bad=!!p||st.state==='taken'||st.state==='offline';
  return page('Change @username',`
    <p class="k-help">Current: <b>@${esc(c.username||'')}</b></p>
    ${cool?banner('warn','You can change it again on '+fmtDate(c.usernameNext)+'.'):banner('info','Your old @username will be free for others to take. You can change it once every 30 days.')}
    ${st.msg?banner('error',st.msg):''}
    <form class="k-stack" data-k4form="username" novalidate>
    <div class="k-field"><label class="k-label" for="un-v">New @username</label><span class="k-at"><span aria-hidden="true">@</span><input class="k-input" id="un-v" value="${esc(st.val)}" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" data-k4in="un.val" aria-describedby="un-m"${bad?' aria-invalid="true"':''}${cool?' disabled':''}></span>
    <span class="${bad?'k-error':'k-help'}" id="un-m" role="status">${esc(msg)}</span><span class="k-help">3-20 letters, numbers or _.</span></div>
    ${c.offline?'<p class="k-help" role="status">Needs internet.</p>':''}
    <button type="submit" class="k-btn k-btn--primary"${cool||bad||!st.val||same||st.busy||c.offline?' disabled':''}>${st.busy?'Saving…':'Save @username'}</button></form>`,'back');
}

// ---- F12-06 Privacy and safety ----
function privacy(c){
  return page('Privacy and safety',`
    <div class="k-list">${kcRow('lock','Privacy checkup',c.checkAt?'Last done '+fmtDate(c.checkAt):'Five quick questions about who sees what','chk')}${kcRow('shield','Safety centre','Helplines, how reporting works, who to contact','safety')}${kcRow('flag','My reports','See what happened to your reports','myreps')}</div>
    <div class="k-list">${switchRow('swprivate','Private account',c.private,'On: only your crew sees your posts and achievements. Off: anyone on KinnFit can, on Discover, with your city. Food, weight and daily logs are always private.')}
    ${c.private?'':switchRow('swcity','Show my city on posts',c.showCity,'Your public posts show your city, like Bengaluru. Never your area or exact place. You can also hide it on one post.')}
    ${switchRow('swfind','Suggest me to people on KinnFit',c.findMe,'On for everyone. Your first name and photo show in People you may know, so people can send you a friend request. You choose who to accept. Your posts stay private if your account is private.')}
    ${switchRow('swbday','Show my birthday',c.shareBday,'Day and month only, never the year.')}</div>
    <h2 class="k-group-title">How it works today</h2>
    <div class="k-list">
      <div class="k-row k-row--static"><span class="k-row-main">Who can send me requests<small>Anyone who has your @username or invite link can send a request. You accept or decline. Nobody is added automatically.</small></span></div>
      <div class="k-row k-row--static"><span class="k-row-main">Who can add me to groups<small>Only your own friends can add you to a group chat.</small></span></div>
      <div class="k-row k-row--static"><span class="k-row-main">Active status<small>Your crew sees whether you moved today. Hiding this isn’t available yet.</small></span></div>
      <div class="k-row k-row--static"><span class="k-row-main">Routes<small>Only you can see your run routes. They are never sent to friends or partners.</small></span></div>
      <div class="k-row k-row--static"><span class="k-row-main">Profile photo<small>Your crew sees your photo. Other members see your first name and photo in People you may know, unless you switch that off above.</small></span></div>
    </div>
    <div class="k-list">${navRow('legacy','ban','Blocked people',c.blocked?String(c.blocked):'None',' data-sheet="blocked"')}${navRow('legacy','share','Sharing and nudges','',' data-sec="sharing"')}</div>
    <p class="k-help">Need help or want to report something? Open the Safety centre or Help and feedback.</p>`,'back');
}

// ---- F12-11 Units and display (v5.0 Monochrome: one dark look, so the theme choice is gone) ----
function appearance(c){
  return page('Units and display',`
    <p class="k-help">KinnFit has one dark look. Text size and reduced motion follow your phone settings.</p>
    <div class="k-list"><div class="k-row k-row--static"><span class="k-row-main">Units<small>KinnFit uses kilograms, centimetres and kilometres.</small></span></div>
    ${c.standalone?'':navRow('legacy','plus','Add to home screen','',' data-sheet="install"')}</div>`,'back');
}

// ---- F14-01 Help and feedback (short answers) ----
const FAQ=[
 ['Who can see my food and weight?','Only you. Your crew sees your first name, whether you moved today and the achievements you post. A partner you link sees only the categories you choose.'],
 ['How do I delete my account?','You > Settings > Account and security > Delete account. You can download your data first, or take a break instead.'],
 ['What if I lose my phone?','Your logs are saved to your account. Log in on a new phone with your email and password. Changing your password signs your old phone out.'],
 ['Notifications on iPhone','Add KinnFit to your Home Screen (Share, then Add to Home Screen), open it from the icon, then turn notifications on in Settings.'],
 ['Is it safe to meet people from a Club?','Meet in a public place, tell someone where you are going, and leave if you feel unsafe. You can report or block anyone.'],
 ['How do I report something?','Open the More menu on a post, comment, message, profile, Club or group and choose Report. You get a reference and can follow it in Safety centre > My reports.']
];
function help(c){
  const mail=c.contactEmail, gr=grievanceContact(mail);
  return page('Help and feedback',`
    <div class="k-list">${FAQ.map((q,i)=>`<details class="k-faq"><summary>${esc(q[0])}</summary><p>${esc(q[1])}</p></details>`).join('')}</div>
    <div class="k-list">${kcRow('shield','Safety centre','Helplines, reporting and how to reach us','safety')}${navRow('legacy','chat','Send feedback','We read everything',' data-sheet="feedback"')}${navRow('go','flag','About and legal','v'+c.version,' data-sec="about"')}
    ${mail?`<a class="k-row is-link" href="mailto:${esc(mail)}?subject=${encodeURIComponent('KinnFit help (v'+c.version+')')}">${icon('mail',22)}<span class="k-row-main">Email us<small>We reply within 24 hours</small></span><span class="k-row-end">${icon('chevron',20)}</span></a>`:''}</div>
    <section class="k-card"><b>Grievance Officer</b>${gr.email?`<a class="k-link k-link--row" href="mailto:${esc(gr.email)}">${esc(gr.email)}</a>`:''}<span class="k-help">${gr.email?'':'Email us using the address in the Privacy Policy. '}We acknowledge within ${GRIEVANCE_ACK} and resolve within ${GRIEVANCE_RESOLVE}. If someone is in immediate danger, call 112.</span></section>`,'back');
}

// ---- F12-15 About and legal ----
function about(c){
  return page('About and legal',`
    <div class="k-list">${['terms','privacy','guidelines'].map(d=>`<button type="button" class="k-row is-link" data-act="k4" data-k4="legal" data-doc="${d}"><span class="k-row-main">${{terms:'Terms of Use',privacy:'Privacy Policy',guidelines:'Community guidelines'}[d]}</span><span class="k-row-end">${icon('chevron',20)}</span></button>`).join('')}
    <a class="k-row is-link" href="maplibre-LICENSE.txt" target="_blank" rel="noopener"><span class="k-row-main">Licences<small>MapLibre GL and OpenFreeMap</small></span><span class="k-row-end">${icon('chevron',20)}</span></a></div>
    <section class="k-card"><b>What’s new</b><span class="k-help">Version ${esc(c.version)}: whatever you tap now lights up at once and shows when it is busy, Food, Gym, Run, Chats and sheets now update in place (faster, nothing flashes), new chat messages appear without redrawing the chat, a lighter look on phones, people you blocked can no longer see your posts, saving no longer redraws the whole screen (smoother on phones), Club chat messages now ping phones, choosing no reminders really means none, reminders arrive at the right time in UK winter time, "Keep screen on" works again after switching apps, people you blocked can no longer see your card, updates can no longer leave the app stuck on the logo, photos can't be saved with long-press or right-click, the Kin feed with photos redraws much faster on phones, taps react at once on phones, Log food opens search with the keyboard up, height in feet and inches, Comment opens just the comments in a sheet from the bottom, the text box sits on the keyboard in chats and comments, comments show as soon as you send, publishing an event no longer gets stuck, club chats are in Chats, posts open on top of profiles, bigger buttons and text, maps show again, no flicker on Kin, faster opening and less lag, a bio and link on your profile, post and crew counts, posts on other people’s profiles (private accounts show a lock), 24-hour stories, and posts that stay on your profile.</span></section>
    <p class="k-help k-center">KinnFit v${esc(c.version)}</p>`,'back');
}

// ---- In-app legal viewer (F14-04): the fetched page text, already sanitised by legal.js ----
function legal(c,st){
  return page(st.title||'Legal',st.loading?`<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--line"></div><div class="k-skel k-skel--line"></div>`:st.err?banner('error','Couldn’t load this page. Check your connection and try again.')+btn('Try again','legalretry'):`<article class="k-legal">${st.html}</article><p class="k-center"><a class="k-link" href="${esc(st.file)}" target="_blank" rel="noopener">Open in browser</a></p>`,'back');
}

export function settingsPage(sec,c,st){
  st=st||{};
  switch(sec){
    case 'profile': return profile(c,st);
    case 'username': return username(c,st);
    case 'privacy': return privacy(c);
    case 'appearance': return appearance(c);
    case 'help': return help(c);
    case 'about': return about(c);
    case 'legal': return legal(c,st);
    default: return home(c);
  }
}
