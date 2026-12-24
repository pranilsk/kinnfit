// KinnFit 4.0 P7 logic (F13, F14): pure functions, no DOM and no Firebase, so they are unit-tested in tests/unit/p7.test.js.
// Report reasons and priority, the report status timeline, the owner queue (sort, filter, counts), what a reported item's stored path is,
// the owner's outcome patch and notice text, the India helplines, the Grievance Officer contact and the privacy checkup steps.

// ---------------- The Grievance Officer address ----------------
// Owner decision (3 Dec 2026): use the app's contactEmail (config.js) as the Grievance contact. Leave this empty to keep that; set a role address here
// (for example grievance@kinnfit.com through Cloudflare Email Routing) to override it on the Safety centre, Help and the suspended screen.
export const GRIEVANCE_EMAIL = '';
export const GRIEVANCE_ACK = '24 hours';
export const GRIEVANCE_RESOLVE = '7 days';
const EMAIL_RE = /^[^@\s[\]]+@[^@\s[\]]+\.[A-Za-z]{2,}$/;
export const isRealEmail = v => EMAIL_RE.test(String(v || ''));
// {email, placeholder, label, fallback, own}. email is the address to show: the Grievance address once the owner sets it, otherwise the general contact address
// (fallback), otherwise ''. placeholder is always false now (kept so older callers still work). own = the dedicated Grievance address is set.
export function grievanceContact(fallback) {
  const real = isRealEmail(GRIEVANCE_EMAIL), fb = isRealEmail(fallback) ? String(fallback) : '';
  const email = real ? GRIEVANCE_EMAIL : fb;
  return { email, placeholder: false, label: email, fallback: fb, own: real };
}

// ---------------- India helplines (owner to check the numbers before go-live) ----------------
export const HELPLINES = [
  { id: 'emergency', number: '112', name: 'Emergency', note: 'Police, fire and ambulance. Free, from any phone in India.' },
  { id: 'cyber', number: '1930', name: 'Cyber crime helpline', note: 'Mainly for online money fraud: call straight away. Report online abuse, blackmail and intimate images shared without consent at cybercrime.gov.in.', url: 'https://cybercrime.gov.in' },
  { id: 'child', number: '1098', name: 'CHILDLINE', note: 'For a child who is in danger or needs help. Also reachable through 112.' },
  { id: 'women', number: '181', name: 'Women helpline', note: 'Support for women in distress. Also reachable through 112.' },
  { id: 'mind', number: '14416', name: 'Tele-MANAS', note: 'Free mental health support, 24 hours a day, in 20 languages. Also 1800-891-4416.' }
];
export const telHref = n => 'tel:' + String(n).replace(/[^0-9+]/g, '');
export const CYBER_URL = 'https://cybercrime.gov.in';
export const DPB_URL = 'https://dpbi.gov.in'; // checked 3 Dec 2026 (dpb.gov.in does not resolve)

// ---------------- report reasons (LC-11) ----------------
// Child sexual abuse or exploitation stays first (Google Play child-safety standards). urgent = show the 112 / 1930 panel before details.
// Labels are stored on the report (the rules cap a reason at 40 characters), and the first eleven are the labels older apps used.
export const REASONS = [
  { label: 'Child sexual abuse or exploitation', urgent: true, child: true },
  { label: 'Intimate images shared without consent', urgent: true },
  { label: 'Threats or violence', urgent: true },
  { label: 'Self-harm or eating-disorder risk', urgent: true },
  { label: 'This person is under 18', urgent: true, child: true },   // review fix: shows the child-safety panel (112, CHILDLINE 1098) and sorts at priority 0, ahead of ordinary reports
  { label: 'Harassment or bullying' },
  { label: 'Hate or discrimination' },
  { label: 'Sexual content or nudity' },
  { label: 'Scam, money or selling' },
  { label: 'Pretending to be someone else' },
  { label: 'Body shaming' },
  { label: 'Unsafe health advice' },
  { label: 'Spam' },
  { label: 'Something else' }
];
export const REASON_LABELS = REASONS.map(r => r.label);
const reasonOf = label => REASONS.find(r => r.label === label) || null;
export const isUrgent = label => !!(reasonOf(label) || {}).urgent;
export const isChildSafety = label => !!(reasonOf(label) || {}).child;
// 0 = child safety, 1 = other urgent reasons, 2 = everything else (also reasons from older apps that are not in the list).
export const reasonPrio = label => (isChildSafety(label) ? 0 : isUrgent(label) ? 1 : 2);
export const URGENT_TEXT = 'If someone is in immediate danger, call 112. You can also report online at cybercrime.gov.in or call 1930.';
export const CHILD_TEXT = 'If a child is in danger, call 112 or CHILDLINE 1098 now. We treat these reports first.';

// ---------------- status, outcome, reference, timeline ----------------
export const STATUSES = ['open', 'reviewing', 'actioned', 'dismissed'];
export const STATUS_LABEL = { open: 'Received', reviewing: 'In review', actioned: 'Action taken', dismissed: 'No violation found' };
export const statusOf = r => (STATUSES.includes(r && r.status) ? r.status : 'open');
export const statusLabel = s => STATUS_LABEL[STATUSES.includes(s) ? s : 'open'];
export const isClosed = r => statusOf(r) === 'actioned' || statusOf(r) === 'dismissed';
export const OUTCOMES = ['action', 'none', 'info'];
// What the reporter reads. info = the owner needs more from them.
export function outcomeText(outcome, status) {
  if (outcome === 'action') return 'We removed the content or took action on the account. Thank you for telling us.';
  if (outcome === 'none') return 'We did not find a guideline violation. You can still block the person.';
  if (outcome === 'info') return 'We need a little more information. Email the Grievance Officer and quote your reference.';
  if (status === 'reviewing') return 'Someone is looking at your report now.';
  return '';
}
// A short reference the reporter can quote: the first five characters of the report id, upper case.
export const refOf = id => String(id || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase();
const ms = v => (typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : v && typeof v.seconds === 'number' ? v.seconds * 1000 : 0);
// The status changes of one report, oldest first: Received (the report's own time), then each entry the owner added.
export function timeline(r) {
  const out = [{ s: 'open', label: STATUS_LABEL.open, at: ms(r && r.at) }];
  const hist = Array.isArray(r && r.hist) ? r.hist : [];
  hist.forEach(h => { if (h && STATUSES.includes(h.s)) out.push({ s: h.s, label: STATUS_LABEL[h.s], at: ms(h.t) }); });
  const st = statusOf(r);
  if (st !== 'open' && !hist.some(h => h && h.s === st)) out.push({ s: st, label: STATUS_LABEL[st], at: ms(r && r.upd) });
  return out;
}

// ---------------- sending: duplicates and a daily limit (kept on this phone; the rules cannot count) ----------------
export const DAILY_REPORT_LIMIT = 20;
export const reportKey = o => [String(o.chat || ''), String(o.msg || ''), String(o.about || '')].join('|').slice(0, 300);
// sent = [{k, t}] of reports this phone sent. Returns '' when the report may be sent, or the words to show.
export function reportBlock(sent, key, now) {
  const list = Array.isArray(sent) ? sent : [];
  if (key && key !== '||' && list.some(x => x && x.k === key)) return 'You already reported this.';
  if (list.filter(x => x && now - x.t < DAY_MS).length >= DAILY_REPORT_LIMIT) return 'You have sent ' + DAILY_REPORT_LIMIT + ' reports today. Please try again tomorrow, or email the Grievance Officer.';
  return '';
}
// Add one, drop anything older than 30 days, keep the latest 100.
export const noteSentReport = (sent, key, now) => (Array.isArray(sent) ? sent : []).filter(x => x && now - x.t < 30 * DAY_MS).concat([{ k: key, t: now }]).slice(-100);
// What kind of thing a report is about, in words, for the owner queue.
export function surfaceOf(r) {
  const c = String((r && r.chat) || '');
  if (c === 'post') return 'Post'; if (c === 'discover') return 'Discover post'; if (c === 'comment') return 'Comment'; if (c === 'profile') return 'Profile'; if (c === 'group') return 'Group';
  if (c === 'kpost') return /\/messages\//.test(String(r.msg)) ? 'Community message' : 'Community post'; if (c === 'kclub') return 'Community';
  if (c === 'club' || c === 'huddle') return 'Club'; if (c.startsWith('hud:')) return 'Club message'; if (c === 'challenge') return 'Challenge'; if (c === '') return 'Alert';
  return 'Message';
}
// "5 min", "3 h", "2 d": how long a report has waited.
export function ageText(t, now) {
  const m = Math.max(0, Math.round((now - ms(t)) / 60000)); if (!ms(t)) return '';
  return m < 60 ? Math.max(1, m) + ' min' : m < 1440 ? Math.floor(m / 60) + ' h' : Math.floor(m / 1440) + ' d';
}

// ---------------- the owner's change, and the notice that goes with it ----------------
export const HIST_MAX = 12;
// kind: 'reviewing' | 'action' | 'none' | 'info' | 'reopen'. Returns {status, outcome (null = remove the field), hist, notice (text or '')}. nowMs is the time of the change.
export function resolution(kind, report, nowMs) {
  const map = { reviewing: ['reviewing', null], action: ['actioned', 'action'], none: ['dismissed', 'none'], info: ['reviewing', 'info'], reopen: ['open', null] };
  const m = map[kind]; if (!m) return null;
  const ref = refOf(report && report.id);
  const prev = Array.isArray(report && report.hist) ? report.hist.filter(h => h && STATUSES.includes(h.s)).map(h => ({ s: h.s, t: ms(h.t) })) : [];
  const hist = prev.concat([{ s: m[0], t: Math.round(nowMs) }]).slice(-HIST_MAX);
  const notice = kind === 'action' ? `Update on report ${ref}: we took action. Thank you for telling us.`
    : kind === 'none' ? `Update on report ${ref}: we did not find a guideline violation. You can still block the person.`
    : kind === 'info' ? `Report ${ref}: we need a little more information. Open My reports to see what to do.` : '';
  return { status: m[0], outcome: m[1], hist, notice };
}
// The notice document id: ends with the owner's uid (rule), one per report and outcome so a repeat replaces it.
export const noticeId = (reportId, kind, ownerUid) => `ru_${String(reportId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)}_${kind}_${ownerUid}`;
export const noticeRef = reportId => 'rep:' + String(reportId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);

// ---------------- the owner queue ----------------
export const DAY_MS = 864e5;
// v4.6.0: intimate images must be acted on within 2 hours (IT Rules, 20 Feb 2026), everything else is acknowledged within 24.
export const lateAfter = r => (r && r.reason === 'Intimate images shared without consent' ? 2 * 36e5 : DAY_MS);
export const isOverdue = (r, now) => statusOf(r) === 'open' && ms(r.at) > 0 && now - ms(r.at) > lateAfter(r);
export const isUrgentReport = r => !isClosed(r) && reasonPrio(r.reason) <= 1;
// Open first, closed last; child safety, then other urgent reasons, then the rest; within each, the one waiting longest first.
export function sortQueue(rows, now) {
  return rows.slice().sort((a, b) => (isClosed(a) ? 1 : 0) - (isClosed(b) ? 1 : 0) || reasonPrio(a.reason) - reasonPrio(b.reason)
    || (ms(a.at) || now) - (ms(b.at) || now) || String(a.id).localeCompare(String(b.id)));
}
export const FILTERS = ['open', 'urgent', 'overdue', 'closed', 'all'];
export function filterQueue(rows, filter, now, q) {
  let out = rows;
  if (filter === 'open') out = out.filter(r => !isClosed(r));
  else if (filter === 'urgent') out = out.filter(isUrgentReport);
  else if (filter === 'overdue') out = out.filter(r => isOverdue(r, now));
  else if (filter === 'closed') out = out.filter(isClosed);
  const s = String(q || '').trim().toUpperCase();
  if (s) out = out.filter(r => refOf(r.id).startsWith(s) || String(r.id).toUpperCase().includes(s));
  return sortQueue(out, now);
}
export function queueCounts(rows, now) {
  return { open: rows.filter(r => !isClosed(r)).length, urgent: rows.filter(isUrgentReport).length, overdue: rows.filter(r => isOverdue(r, now)).length, closed: rows.filter(isClosed).length, child: rows.filter(r => !isClosed(r) && isChildSafety(r.reason)).length };
}
// Where the reported thing lives. Report fields come from the reporter, so only known shapes are accepted, and the owner reads the stored copy at this path
// (not the reporter's quoted copy) before removing anything. Returns null when the report does not point at a single document.
const ID = /^[A-Za-z0-9_-]{1,128}$/;
export function reportPath(r) {
  const c = String((r && r.chat) || ''), m = String((r && r.msg) || '');
  if (c === 'post' && /^public\/[A-Za-z0-9_-]+\/events\/[A-Za-z0-9_-]+$/.test(m)) return m;
  if (c === 'comment' && /^public\/[A-Za-z0-9_-]+\/events\/[A-Za-z0-9_-]+\/comments\/[A-Za-z0-9_-]+$/.test(m)) return m;
  if ((c === 'huddle' || c === 'club') && ID.test(m)) return 'huddles/' + m;
  if (c === 'group' && ID.test(m)) return 'chats/' + m;
  if (c === 'challenge' && ID.test(m)) return 'challenges/' + m;
  if (c === 'profile' && ID.test(m)) return 'public/' + m;
  if (c.startsWith('hud:') && ID.test(c.slice(4)) && ID.test(m)) return 'huddles/' + c.slice(4) + '/messages/' + m;
  // v2 E5/E6: persistent clubs, their chat messages, and Discover city posts.
  if (c === 'kclub' && ID.test(m)) return 'clubs/' + m;
  if (c.startsWith('kclub:') && ID.test(c.slice(6)) && ID.test(m)) return 'clubs/' + c.slice(6) + '/messages/' + m;
  if (c === 'kpost' && /^clubs\/[A-Za-z0-9_-]+\/(posts|messages)\/[A-Za-z0-9_-]+$/.test(m)) return m; // v4.6.0
  if (c === 'city' && /^city\/[a-z]+(-[a-z]+)*\/posts\/[A-Za-z0-9_-]+$/.test(m)) return m;
  if (c === 'discover' && /^discover\/[A-Za-z0-9]+_[A-Za-z0-9_-]+$/.test(m)) return m; // v4.5.0
  if (!['profile', 'nearby', 'post', 'comment', 'huddle', 'club', 'group', 'challenge', 'kclub', 'kpost', 'city', 'discover'].includes(c) && ID.test(c) && ID.test(m)) return 'chats/' + c + '/messages/' + m;
  return null;
}
// Paths the owner may remove with one tap (a post, comment, message or Club). A person, a group or a challenge is handled with suspension, not deleted here.
export const removable = path => !!path && !/^(public\/[A-Za-z0-9_-]+|chats\/[A-Za-z0-9_-]+|challenges\/[A-Za-z0-9_-]+)$/.test(path);
// v4.5.0 (owner): reports that hide a post. Each person adds one flag; the 3rd hides it until the owner reviews it.
export const HIDE_AT = 3, BAN_AT = 2;
// Posts that can be flagged: a feed post or a Discover post.
export const flaggable = (chat, path) => (chat === 'post' && /^public\/[A-Za-z0-9_-]+\/events\/[A-Za-z0-9_-]+$/.test(path || ''))
  || (chat === 'kpost' && /^clubs\/[A-Za-z0-9_-]+\/(posts|messages)\/[A-Za-z0-9_-]+$/.test(path || '')) // v4.6.0: community posts and chat messages
  || (chat === 'discover' && /^discover\/[A-Za-z0-9]+_[A-Za-z0-9_-]+$/.test(path || ''));
// The update a reporter sends with their private flag document: the count goes up by one, and when theirs is the 3rd the
// post is hidden (a Discover copy also drops its words and photo). Reports stay anonymous: the post never says who.
// null when nothing should be sent (the owner already kept it).
export function flagUpdate(doc, discover, del) {
  if (!doc || doc.ok === true) return null;
  const nf = (Number.isInteger(doc.nf) ? doc.nf : 0) + 1, data = {nf};
  if (nf >= HIDE_AT && doc.hide !== true) { data.hide = true; if (discover) { data.text = ''; if (doc.photo) data.photo = del; } }
  return data;
}
// One strike per piece of content: a Discover copy counts as its original post.
export function strikeRef(path) {
  const m = /^discover\/([A-Za-z0-9]+)_([A-Za-z0-9_-]+)$/.exec(path || '');
  return (m ? 'public/' + m[1] + '/events/' + m[2] : String(path || '')).replace(/[^A-Za-z0-9_\/-]/g, '').slice(0, 120);
}
// Strikes after the owner removes content. The 2nd strike bans the account.
export function nextStrikes(cur, ref) {
  const refs = ((cur && cur.refs) || []).filter(r => r !== ref).concat([ref]).slice(-20);
  const n = refs.length;
  return {n, refs, ban: n >= BAN_AT};
}
// v6.3.0 (L3, owner): app error reports. cleanErr keeps only fixed, small fields and nothing about the person: the message
// with links, emails and long ids (account ids are 28 characters) taken out, at most 300 characters; src = file name and line,
// without the folder or any ?query; v = the app version. errGate(max) lets each different error through once, max in all.
export function cleanErr(msg, file, line, v) {
  const m = String(msg || '').replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, '<link>').replace(/\S+@\S+/g, '<email>').replace(/[A-Za-z0-9_-]{20,}/g, '<id>').replace(/\s+/g, ' ').trim().slice(0, 300);
  const f = String(file || '').replace(/[?#].*$/, '').split('/').pop().slice(0, 100), src = f ? (f + (+line ? ':' + (+line) : '')).slice(0, 120) : '';
  return m ? Object.assign({ m, v: String(v || '').slice(0, 12) }, src ? { src } : {}) : null;
}
export function errGate(max) { const seen = new Set(); return key => { if (seen.size >= max || seen.has(key)) return false; seen.add(key); return true; }; }
// A user id that is safe to use as a suspended/{uid} document id.
export const uidOk = v => typeof v === 'string' && /^[A-Za-z0-9]{6,128}$/.test(v);
export const SUSPEND_STEPS = ['Open the Firebase console, then Authentication, then Users.', 'Find the user id below and choose Disable account.', 'Come back here and tap Mark as suspended. The app then shows them a suspended screen, stops new posts and messages, and removes their public card.'];

// ---------------- privacy checkup (F13-?, uses only settings that already exist) ----------------
// c = {private, bday, away, noNudge, blocked (count), routeM (metres hidden), area ('' or name), linked (bool), paused, shares (text), pushOn, quiet (bool)}
export const CHECKUP_STEPS = ['find', 'dm', 'loc', 'partner', 'alerts'];
export function checkupStep(id, c) {
  c = c || {};
  if (id === 'find') return { id, title: 'Who can find you', why: 'People find you by your @username, your friend code or an invite link. They can only send a request; you decide.',
    items: [{ kind: 'switch', key: 'private', label: 'Private account', on: !!c.private, help: c.private ? 'Only your crew sees your posts and achievements.' : 'Anyone on KinnFit can see your posts and achievements.' },
      { kind: 'switch', key: 'bday', label: 'Show my birthday', on: !!c.bday, help: 'Day and month only, never the year.' },
      ...(c.away ? [{ kind: 'info', label: 'You are on a break', help: 'You are hidden from lists and Clubs until you end it.' }] : [])] };
  if (id === 'dm') return { id, title: 'Messages and nudges', why: 'Only your friends can message you or add you to a group, and you accept a group before you see it.',
    items: [{ kind: 'switch', key: 'nudge', label: 'Let my crew nudge me', on: !c.noNudge, help: 'A friendly “let’s move” nudge when you have been quiet.' },
      { kind: 'link', key: 'blocked', label: 'Blocked people', help: c.blocked ? c.blocked + ' blocked' : 'You have not blocked anyone', value: String(c.blocked || 0) }] };
  if (id === 'loc') return { id, title: 'Location and runs', why: 'KinnFit asks for your location only when you start a run or look at Clubs near you, and never in the background.',
    items: [{ kind: 'info', label: 'Shared runs hide the start and end', help: (c.routeM || 300) + ' m at each end. Your own copy of every route stays private.' },
      c.area ? { kind: 'switch', key: 'area', label: 'Count my workouts in ' + c.area, on: true, help: 'Only totals for the area are shown, never names.' }
        : { kind: 'info', label: 'Your area', help: 'Not set. Your workouts are not added to any area total.' }] };
  if (id === 'partner') return { id, title: 'Partner sharing', why: 'A linked partner sees only the things you switch on, and you can pause or end it any time.',
    items: c.linked ? [{ kind: 'info', label: c.paused ? 'Sharing is paused' : 'Your partner can see', help: c.paused ? 'Nothing is shared until you resume.' : (c.shares || 'Nothing yet') }, { kind: 'link', key: 'couple', label: 'Choose what you share', help: 'Food, water, sleep, workouts, activities, weight', value: '' }]
      : [{ kind: 'info', label: 'Not linked with anyone', help: 'Nothing is shared. You can link with a friend from the Couple card on You.' }] };
  if (id === 'alerts') return { id, title: 'Alerts', why: 'You choose which alerts reach this phone, when they are quiet, and who you mute.',
    items: [{ kind: 'info', label: 'Phone notifications', help: c.pushOn ? 'On for this phone.' : 'Off for this phone.' }, { kind: 'link', key: 'alerts', label: 'Mute, quiet hours and reminders', help: c.quiet ? 'Quiet hours are on.' : 'Quiet hours are off.', value: '' }] };
  return null;
}
// One line per step for the finish screen.
export function checkupSummary(c) {
  c = c || {};
  return [
    ['Account', c.private ? 'Private: only your crew sees your posts' : 'Public: anyone on KinnFit sees your posts'],
    ['Birthday', c.bday ? 'Day and month shown to your crew' : 'Hidden'],
    ['Nudges', c.noNudge ? 'Off' : 'Your crew can nudge you'],
    ['Blocked people', c.blocked ? String(c.blocked) : 'None'],
    ['Runs', 'Start and end hidden by ' + (c.routeM || 300) + ' m on shared maps'],
    ['Partner', c.linked ? (c.paused ? 'Linked, sharing paused' : 'Linked: ' + (c.shares || 'nothing shared')) : 'Not linked'],
    ['Alerts', (c.pushOn ? 'On' : 'Off') + (c.quiet ? ', quiet hours on' : '')]
  ];
}
export const checkupKey = uid => 'kinn-checkup-' + uid;
