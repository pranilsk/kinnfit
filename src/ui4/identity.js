// KinnFit 4.0: password change through the Firebase Identity Toolkit REST API.
// Why this exists: the hand-built SDK bundle src/fb.js does NOT export updatePassword (or verifyBeforeUpdateEmail), and fb.js
// is minified output that must not be hand-edited. This module is additive: it sends the documented REST request with the
// signed-in person's own ID token. The caller re-signs in afterwards (fb.signIn), because Firebase revokes the old refresh
// token when a password changes; that also signs every OTHER device out (within about an hour, when its ID token expires).
// No new network origin: connect-src already allows https://*.googleapis.com.
const BASE='https://identitytoolkit.googleapis.com/v1/accounts:update';

// Map Identity Toolkit error messages to the same auth/* codes the app's authError() already understands.
export function mapIdentityError(msg){
  const m=String(msg||'');
  if(/^WEAK_PASSWORD/.test(m)) return 'auth/weak-password';
  if(/CREDENTIAL_TOO_OLD|TOKEN_EXPIRED|INVALID_ID_TOKEN|LOGIN_AGAIN/.test(m)) return 'auth/requires-recent-login';
  if(/TOO_MANY_ATTEMPTS/.test(m)) return 'auth/too-many-requests';
  if(/USER_DISABLED/.test(m)) return 'auth/user-disabled';
  return 'auth/internal-error';
}
// D-49: at most ms (15 s) for the request; then auth/timeout instead of spinning for ever.
export async function updatePasswordREST(apiKey,idToken,newPassword,fetchFn,ms=15000){
  const f=fetchFn||fetch, ac=typeof AbortController==='function'?new AbortController():null; let timedOut=false;
  const t=setTimeout(()=>{ timedOut=true; if(ac) ac.abort(); },ms);
  let r;
  try{
    r=await f(BASE+'?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken,password:newPassword,returnSecureToken:true}),signal:ac?ac.signal:undefined});
  }catch(e){ const err=new Error(timedOut?'timeout':'network'); err.code=timedOut?'auth/timeout':'auth/network-request-failed'; throw err; }
  finally{ clearTimeout(t); }
  let j={}; try{ j=await r.json(); }catch(e){}
  if(!r.ok){ const msg=(j&&j.error&&j.error.message)||'UNKNOWN'; const err=new Error(msg); err.code=mapIdentityError(msg); throw err; }
  return j;
}
