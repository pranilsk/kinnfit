// KinnFit 4.0 system states (F15): offline first open, update available, error, too many attempts,
// logged out, verify email, not found, service busy. Each function returns HTML built from k- components.
// Buttons use the app's data-act attributes, so the single click handler in app.js runs them.
import {icon} from './icons.js';
import {esc} from './core/format.js';

const state=(ic,title,body,actions,code)=>`<section class="k-empty k-state" aria-labelledby="kst">
  <span class="k-empty-ic" aria-hidden="true">${icon(ic,32)}</span>
  <h1 id="kst">${esc(title)}</h1><p>${esc(body)}</p>${actions||''}${code?`<span class="k-code">Code: ${esc(code)}</span>`:''}</section>`;
const btn=(cls,act,label,extra)=>`<button type="button" class="k-btn ${cls}" data-act="${act}"${extra||''}>${esc(label)}</button>`;
const stack=inner=>`<div class="k-dialog-actions" style="width:100%;max-width:320px">${inner}</div>`;

// F15-03: first open with no connection and nothing saved on this phone yet.
export function offlineFirstOpen(){
  return state('wifi-off',"You're offline",'KinnFit needs the internet the first time you open it. Connect to Wi-Fi or mobile data, then try again.',stack(btn('k-btn--primary','reload','Try again')));
}
// F15-06 full-screen error. The raw technical message is never shown; a short code is for support.
export function errorScreen(code){
  if(code&&String(code).includes('resource-exhausted')) return serviceBusy();
  return state('alert','Something went wrong','Something went wrong on our side. Your logs are safe on this phone. Try again.',
    stack(btn('k-btn--primary','reload','Try again')+btn('k-btn--ghost','signout','Log out')),code||'unavailable');
}
// F15-08 service busy (Spark daily limit).
export function serviceBusy(){
  return state('clock','KinnFit is very busy right now','Tracking still works and will sync later. Crew and Clubs may not load for a while.',stack(btn('k-btn--primary','reload','Try again later')),'busy');
}
// F1/F15: too many log-in attempts.
export function tooManyAttempts(){
  return state('lock','Too many tries','For your safety we paused log in for a few minutes. Wait, then try again, or reset your password now.',
    stack(btn('k-btn--primary','authmode','Reset password',' data-mode="forgot"')+btn('k-btn--ghost','authmode','Back to log in',' data-mode="signin"')));
}
// F15: session ended (expired or revoked).
export function loggedOut(){
  return state('logout','You were logged out','For your safety your session ended. Log in again to pick up where you left off. Your logs are saved.',stack(btn('k-btn--primary','authmode','Log in',' data-mode="signin"')));
}
// F1/F15: waiting for the email link.
export function verifyEmail(email,msg,ok){
  return `<section class="k-empty k-state" aria-labelledby="kst">
    <span class="k-empty-ic" aria-hidden="true">${icon('mail',32)}</span>
    <h1 id="kst">Check your inbox</h1>
    <p>We sent a link to <b>${esc(email)}</b>. Tap it, then come back here. Can't see it? Look in Spam or Promotions.</p>
    ${msg?`<div class="k-banner ${ok?'k-banner--ok':'k-banner--error'}" role="alert" style="text-align:left">${icon(ok?'check':'alert',20)}<span class="k-banner-main">${esc(msg)}</span></div>`:''}
    ${stack(btn('k-btn--primary','verified',"I've verified my email")+btn('k-btn--ghost','resend','Send the email again')+btn('k-btn--ghost','signout','Use a different email'))}</section>`;
}
// F15-06 not found / no longer available.
export function notFound(what){
  return state('search',"This isn't available any more",`${what||'This'} may have been deleted, or you may no longer have access to it.`,stack(btn('k-btn--primary','tab','Back to Home',' data-tab="home"')),'not-found');
}
// F15-07 update available. Shown as a banner above the page.
export function updateBanner(){
  return `<div class="k-banner" role="status">${icon('refresh',20)}<span class="k-banner-main"><b>A new version of KinnFit is ready</b><span>Reload to update.</span>
    <span class="k-banner-actions"><button type="button" class="k-btn k-btn--primary k-btn--small is-auto" data-act="updatereload">Reload</button><button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" data-act="updatelater">Later</button></span></span></div>`;
}
// F15-03 offline banner (P6), shown above the page when the connection drops.
export function offlineBanner(){
  return `<div class="k-banner k-banner--warn" role="status">${icon('wifi-off',20)}<span class="k-banner-main"><b>You're offline</b><span>Logs save on this phone and sync when you're back.</span></span></div>`;
}
// D-15: one Retry banner for "this list could not be read". A failed read must never look like "none": the screen shows this
// instead of "No requests" or "You're all caught up". `button` is the caller's own Try again button (it owns the click name).
export function retryBanner(msg,button){
  return `<div class="k-banner k-banner--error" role="alert">${icon('alert',20)}<span class="k-banner-main"><span>${esc(msg)}</span>${button?`<span class="k-banner-actions">${button}</span>`:''}</span></div>`;
}
