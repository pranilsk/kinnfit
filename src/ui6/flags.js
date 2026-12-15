// KinnFit v6 feature switches. Features that need an outside partner, a payment gateway, a server job or a legal
// review are built but stay OFF until the owner turns them on here (and publishes the matching rules).
// Owner preview: an admin can add ?preview=pods,saferun to the URL to see one on their own phone only.
export const FLAGS = Object.freeze({
  organiser: false,   // P4 · web dashboard for gyms and clubs (ORG-01…07) and the phone quick view (ORGM-05)
  gymPage: false,     // P4 · branded gym page and free-trial leads (ORGM-01, ORGM-02)
  paidEvents: false,  // P4 · paid events, checkout, tickets (ORGM-03, ORGM-04) · needs a payment gateway + KYC
  today: false,       // P5 · Today in Bengaluru (TODAY-01/02) · needs the server cache job for air/weather/parks
  pods: false,        // P5 · Pods (POD-01…04)
  safeRun: false,     // P5 · Safe Run and SOS (SAFE-01…05, ORG-S1) · needs a verification partner + legal review
  showUp: false,      // P5 · Show-up deposits and perks (SHOW-01…03, ORG-S2) · needs a gateway + legal review
  office: false,      // P5 · Office crews (OFF-01/02, OFF-ADMIN)
});
export const FLAG_NAMES = Object.keys(FLAGS);
let preview = new Set();
// Called once at start with the URL and whether the signed-in person is an owner (config.js admins).
export function initPreview(search, isAdmin){
  preview = new Set();
  if(!isAdmin) return preview;
  const m = /[?&]preview=([a-z,]+)/i.exec(String(search||''));
  if(m) m[1].split(',').map(s=>s.trim()).forEach(n=>{ const k=FLAG_NAMES.find(f=>f.toLowerCase()===n.toLowerCase()); if(k) preview.add(k); });
  return preview;
}
export function on(name){ return FLAGS[name] === true || preview.has(name); }
