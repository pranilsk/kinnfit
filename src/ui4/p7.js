// KinnFit 4.0 P7 controller, part 1 (people): Safety centre (F13-07), the report flow (F13-01 to F13-03), My reports and a report's status timeline (F13-04, F13-05),
// and the Privacy checkup. The owner's queue is in p7o.js, data in p7x.js, pure logic in safety.js. app.js calls init(api) once.
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {confirmDialog} from './core/dialog.js';
import {clip} from './crew.js';
import * as SF from './safety.js';
import {REG, st, S, SO, online, ls, push, pop, draw, closeAll, closeSheet, act, btn, ghost, small, ibtn, banner, empty, page, sheet, err, offlineNote, navRow, openReport} from './p4x.js';
import * as X from './p7x.js';
import {A, rs, me, toast, dt, statusChip} from './p7x.js';
import {openSettings as openAlertSettings} from './p6a.js';
import * as PO from './p7o.js';

export function init(api) { X.X7.A = api; }
export function start() { try { X.startWatch(d => A().suspendedNow(d)); } catch (e) { /* signed out */ } return () => X.stopWatch(); }
export function reset() { X.reset(); }
export {openReport};
export const closePages = closeAll;
export const ownerSummary = PO.ownerSummary;
export const readQueue = (n) => X.readQueue(n); // D-06: the dashboard counts read the same reports as the queue

const callLink = (n, label) => `<a class="k-link" href="${SF.telHref(n)}" aria-label="Call ${esc(label || n)}">${esc(n)}</a>`;

// ---------------- the report sheet (F13-01 to F13-03) ----------------
// Reasons with the urgent ones first. A reason that is urgent shows 112, 1930 and cybercrime.gov.in before anything is sent. The panel is swapped in place
// (not a full redraw), so the keyboard stays on the radio the person just chose.
export function urgentHTML(label) {
  if (!SF.isUrgent(label)) return '';
  const child = SF.isChildSafety(label);
  return `<div class="k-banner k-banner--warn" role="status">${icon('alert', 20)}<span class="k-banner-main"><span>${child ? 'If a child is in danger, call ' + callLink('112', 'emergency 112') + ' or CHILDLINE ' + callLink('1098', 'CHILDLINE 1098') + ' now. We treat these reports first.'
    : 'If someone is in immediate danger, call ' + callLink('112', 'emergency 112') + '. You can also report online at <a class="k-link" href="' + SF.CYBER_URL + '" target="_blank" rel="noopener">cybercrime.gov.in</a> or call ' + callLink('1930', 'cyber crime helpline 1930') + '.'}</span></span></div>`;
}
const isUid = u => SF.uidOk(String(u || '')) && u !== me();
function reportForm(s) {
  return sheet(s.title || 'Report', `<div class="k7-quote">${esc(clip(s.text, 200))}</div>
    <p class="k-help">Reports are private${isUid(s.about) ? ' and the person is never told it was you' : ''}. We look at every report within ${SF.GRIEVANCE_ACK} and remove people who break the <a class="k-link" href="guidelines.html" target="_blank" rel="noopener">community guidelines</a>.</p>
    <div id="kcurgent">${urgentHTML(s.reason)}</div>
    <fieldset class="k3-fs"><legend class="k-label">Why are you reporting this?</legend>${SF.REASONS.map(r => `<label class="k-opt"><input type="radio" name="kcrr" value="${esc(r.label)}" data-kcin="rreason"${s.reason === r.label ? ' checked' : ''}><span class="k-opt-main"><b>${esc(r.label)}</b></span></label>`).join('')}</fieldset>
    <div class="k-field"><label class="k-label" for="kcrnote">Anything else? (optional)</label><textarea class="k-input" id="kcrnote" rows="3" maxlength="1000" data-kcin="rnote">${esc(st.f.rnote || '')}</textarea></div>
    ${s.err ? err(s.err) : ''}<button type="button" class="k-btn k-btn--primary" ${act('sendreport')}${s.busy ? ' disabled' : ''}>${s.busy ? 'Sending…' : 'Send report'}</button>${!online() ? offlineNote() : ''}`);
}
function reportSent(s) {
  const ref = s.sent.ref, blk = isUid(s.about) && !(S().blocked || []).includes(s.about);
  return sheet('Report sent', `<div class="k7-sent"><span class="k-empty-ic" aria-hidden="true">${icon('check', 32)}</span><h3>Thanks. We got your report ${esc(ref)}.</h3>
    <ol class="k7-tl k7-tl--soft"><li class="is-done"><b>Received</b><small>Now</small></li><li><b>We review it</b><small>Within ${SF.GRIEVANCE_ACK}</small></li><li><b>We tell you what we decided</b><small>Within ${SF.GRIEVANCE_RESOLVE}, in My reports and Alerts</small></li></ol>
    <div class="k4-stack">${btn('View my reports', 'rsentview')}${blk ? ghost('Block ' + (SO().pubs[s.about] && SO().pubs[s.about].name ? SO().pubs[s.about].name.split(' ')[0] : 'this person'), 'rsentblock') : ''}${ghost('Done', 'sheetclose')}</div></div>`);
}
REG.sheets.report = s => (s.sent ? reportSent(s) : reportForm(s));
REG.inputs.rreason = v => {
  if (st.sheet) st.sheet.reason = v;
  const w = document.getElementById('kcurgent'); if (w) morph(w, urgentHTML(v));
};
REG.clicks.sendreport = async () => {
  const s = st.sheet; if (!s || s.busy || s.sent) return;
  if (!s.reason) { s.err = 'Pick a reason first.'; draw(); return; }
  const blocked = X.blockReason(s); if (blocked) { s.err = blocked; draw(); return; }
  if (!online()) { s.err = 'Needs internet. Your note is kept here.'; draw(); return; }
  s.busy = true; s.err = ''; draw();
  try {
    const id = await X.sendReport({chat: s.chat, msg: s.msg, about: s.about, text: s.text, reason: s.reason, note: st.f.rnote});
    st.f.rnote = ''; s.busy = false; s.sent = {id, ref: SF.refOf(id)}; draw(); try { A().announce('Report sent. Your reference is ' + s.sent.ref); } catch (e) { /* ignore */ }
  } catch (e) { console.warn('report', e); s.busy = false; s.err = 'Couldn’t send the report. Your note is kept. Try again.'; draw(); }
};
REG.clicks.rsentview = () => { closeSheet(); openMyReports(); };
REG.clicks.rsentblock = () => { const s = st.sheet, u = s && s.about; closeSheet(); if (u && REG.clicks.block) REG.clicks.block({dataset: {uid: u}}); };

// v4.6.0 (LEGAL-1): a short reminder of the rules every 3 months, on Home. Kept on this phone; the first one is 90 days from now.
const RULES_EVERY = 90 * 864e5, rulesKey = () => 'kinn-rulesat-' + me();
export function rulesBanner(now = Date.now()) {
  const at = +ls.get(rulesKey()) || 0; if (!at) { ls.set(rulesKey(), String(now)); return ''; }
  return now - at < RULES_EVERY ? '' : banner('', 'shield', '<b>A quick reminder.</b> Be kind, no selling, nothing illegal. If someone breaks the rules we remove what they posted and can close their account.', '<a class="k-btn k-btn--ghost k-btn--small is-auto" href="guidelines.html" target="_blank" rel="noopener">Read the rules</a>' + small('OK', 'rulesok'));
}
REG.clicks.rulesok = () => { ls.set(rulesKey(), String(Date.now())); A().render(); };

export const openMyReports = () => { push({p: 'myreps'}); X.loadMine(true); };
export function openMyReport(id) { push({p: 'myrep', id}); X.loadMine(false); }

// ---------------- Safety centre (F13-07) ----------------
const TIPS = ['Meet only in busy public places.', 'Tell a friend where you are going and when.', 'Never pay anyone or share bank details. Clubs are free.', 'Leave any time. Report or block anyone from the Club page.', 'You do not have to share your location, a photo or your number.'];
const row = (ic, label, sub, k, d) => navRow(ic, label, sub, k, d);
REG.clicks.safety = () => push({p: 'safety'});
REG.views.safety = () => {
  const g = SF.grievanceContact(A().supportEmail());
  const contact = !g.email
    ? '<p class="k-help">Email us using the address in the Privacy Policy.</p>'
    : `<p><a class="k-link k-link--row" href="mailto:${esc(g.email)}?subject=${encodeURIComponent('Grievance (KinnFit v' + A().VERSION + ')')}">${esc(g.email)}</a></p>`;
  return page('Safety centre', `<div class="k4-body k7-body">
    <p class="k7-lead">You can report anything that feels wrong. Reports are private, and the person is never told it was you.</p>
    <section class="k-card k7-emerg" aria-labelledby="k7h1"><h2 id="k7h1">If someone is in danger</h2>
      <div class="k-list">${SF.HELPLINES.map(h => `<a class="k-row is-link k7-help" href="${SF.telHref(h.number)}" aria-label="Call ${esc(h.name)}, ${esc(h.number)}"><span class="k7-num num">${esc(h.number)}</span><span class="k-row-main">${esc(h.name)}<small>${esc(h.note)}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></a>`).join('')}</div>
      <a class="k-btn k-btn--ghost" href="${SF.CYBER_URL}" target="_blank" rel="noopener">${icon('link', 20)}cybercrime.gov.in</a></section>
    <h3 class="k-group-title">Before you meet</h3>
    <ul class="k7-tips">${TIPS.map(t => `<li>${icon('shield', 18)}<span>${esc(t)}</span></li>`).join('')}</ul>
    <h3 class="k-group-title">How reporting works</h3>
    <ol class="k7-steps"><li>Open the More menu on a post, comment, message, profile, Club, group or challenge and choose Report.</li><li>We acknowledge it within ${SF.GRIEVANCE_ACK}, and we aim to decide within ${SF.GRIEVANCE_RESOLVE}. Reports about children and intimate images come first.</li><li>You see each step in My reports and get an alert when we decide. The person is never told who reported them.</li></ol>
    <div class="k-list">${row('flag', 'My reports', 'What happened to each report', 'myreps')}${row('lock', 'Privacy checkup', 'Five quick questions about who sees what', 'chk')}${row('ban', 'Blocked people', 'Manage who you blocked', 'blockedlist')}</div>
    <section class="k-card" aria-labelledby="k7h2"><h2 id="k7h2">Grievance Officer</h2>${contact}
      <p class="k-help">We acknowledge every complaint within ${SF.GRIEVANCE_ACK} and resolve it within ${SF.GRIEVANCE_RESOLVE}. If you are not happy with our answer you can complain to the <a class="k-link" href="${SF.DPB_URL}" target="_blank" rel="noopener">Data Protection Board of India</a>.</p></section>
    <p class="k-help"><a class="k-link" href="guidelines.html" target="_blank" rel="noopener">Community guidelines</a> · <a class="k-link" href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p></div>`);
};
REG.clicks.myreps = () => openMyReports();
REG.clicks.blockedlist = () => push({p: 'blocked'});

// ---------------- My reports (F13-04) and one report (F13-05) ----------------
REG.views.myreps = () => {
  let body;
  if (rs.mineLoading && !rs.mine.length) body = '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  else if (rs.mineErr && !rs.mine.length) body = banner('error', 'alert', esc(rs.mineErr), small('Try again', 'repreload'));
  else if (!rs.mine.length && !rs.mineAt && !online()) body = empty('wifi-off', 'You are offline', 'Your reports show here when you are back online.');
  else if (!rs.mine.length) body = empty('flag', 'No reports yet', 'When you report something, you will see what happened to it here.', btn('Open Safety centre', 'safety'));
  else body = `<div class="k-list">${rs.mine.map(r => `<button type="button" class="k-row is-link k7-rep" ${act('myrep', {id: r.id})}><span class="k-row-main">${esc(r.reason || 'Report')}<small>${esc(SF.surfaceOf(r))} · ${esc(SF.refOf(r.id))} · ${esc(dt(r.at))}</small></span>${statusChip(r.status)}<span class="k-row-end">${icon('chevron', 20)}</span></button>`).join('')}</div>`;
  return page('My reports', `<div class="k4-body">${offlineNote()}${body}<p class="k-help">We look at every report within ${SF.GRIEVANCE_ACK}. Reports are kept for up to 12 months.</p></div>`, {right: ibtn('refresh', 'Refresh', 'repreload')});
};
REG.clicks.repreload = () => X.loadMine(true);
REG.clicks.myrep = b => openMyReport(b.dataset.id);
REG.views.myrep = t => {
  const r = X.mineById(t.id);
  if (!r) return page('Report', `<div class="k4-body">${rs.mineLoading ? '<div class="k-skel k-skel--block"></div>' : empty('flag', 'Report not found', 'You may have withdrawn it.', btn('My reports', 'back'))}</div>`);
  const tl = SF.timeline(r), st0 = SF.statusOf(r), out = SF.outcomeText(r.outcome, st0), ref = SF.refOf(r.id), blk = isUid(r.about) && !(S().blocked || []).includes(r.about);
  const steps = tl.map((x, i) => `<li class="is-done${i === tl.length - 1 ? ' is-now' : ''}"><b>${esc(x.label)}</b><small>${esc(dt(x.at))}</small></li>`).join('')
    + (st0 === 'open' ? `<li><b>We review it</b><small>Within ${SF.GRIEVANCE_ACK}</small></li>` : '') + (st0 === 'open' || st0 === 'reviewing' ? `<li><b>We decide</b><small>Within ${SF.GRIEVANCE_RESOLVE}</small></li>` : '');
  return page('Report ' + ref, `<div class="k4-body">
    <div class="k-block k7-hero"><span class="k7-ref">Reference ${esc(ref)}</span><h2>${esc(r.reason || 'Report')}</h2>${statusChip(r.status)}</div>
    ${out ? banner(st0 === 'actioned' ? 'ok' : '', st0 === 'actioned' ? 'check' : 'info', esc(out)) : ''}
    <h3 class="k-group-title">What happened</h3><ol class="k7-tl" aria-label="Status timeline">${steps}</ol>
    <h3 class="k-group-title">What you reported</h3><div class="k7-quote">${esc(clip(r.text, 400))}</div>${r.note ? `<p class="k-help">Your note: ${esc(clip(r.note, 300))}</p>` : ''}
    <div class="k4-stack">${blk ? ghost('Block this person', 'repblock', {d: {id: r.id}}) : ''}${ghost('Withdraw report', 'repwithdraw', {d: {id: r.id}, cls: 'k-btn--ghost k7-danger'})}${ghost('Safety centre', 'safety')}</div>
    <p class="k-help">Withdrawing deletes your report. We may keep a copy of reported content if the law or safety needs it.</p></div>`);
};
REG.clicks.repblock = b => { const r = X.mineById(b.dataset.id); if (r && REG.clicks.block) REG.clicks.block({dataset: {uid: r.about}}); };
REG.clicks.repwithdraw = async b => {
  const r = X.mineById(b.dataset.id); if (!r) return;
  const ok = await confirmDialog({title: 'Withdraw this report?', body: 'We will not look at it any more. You can report again later.', confirmLabel: 'Withdraw report', cancelLabel: 'Keep it', danger: true}); if (!ok) return;
  if (await X.withdraw(r)) { pop(); toast('Report withdrawn.'); }
};

// ---------------- Privacy checkup ----------------
const STEPS = SF.CHECKUP_STEPS;
REG.clicks.chk = () => push({p: 'chk', i: 0});
const swBtn = (key, label, on) => `<button type="button" id="chk-sw-${esc(key)}" class="k-switch" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${act('chkswitch', {key})}><i></i></button>`;
const chkRow = it => {
  if (it.kind === 'switch') return `<div class="k-row k-row--static"><span class="k-row-main">${esc(it.label)}<small>${esc(it.help)}</small></span>${swBtn(it.key, it.label, it.on)}</div>`;
  if (it.kind === 'link') return `<button type="button" class="k-row is-link" id="chk-ln-${esc(it.key)}" ${act('chklink', {key: it.key})}><span class="k-row-main">${esc(it.label)}<small>${esc(it.help)}</small></span><span class="k-row-end">${icon('chevron', 20)}</span></button>`;
  return `<div class="k-row k-row--static"><span class="k-row-main">${esc(it.label)}<small>${esc(it.help)}</small></span></div>`;
};
REG.views.chk = t => {
  const i = t.i || 0, close = {backIcon: 'close', backLabel: 'Close checkup'};
  if (i >= STEPS.length) {
    const rows = SF.checkupSummary(X.ctxChk());
    return page('All done', `<div class="k4-body k7-chk"><div class="k7-sent"><span class="k-empty-ic" aria-hidden="true">${icon('check', 32)}</span><h2>Your privacy checkup is done</h2><p>Here is where things stand. You can change any of this in Settings.</p></div>
      <div class="k-list">${rows.map(r => `<div class="k-row k-row--static"><span class="k-row-main">${esc(r[0])}<small>${esc(r[1])}</small></span></div>`).join('')}</div>
      <div class="k4-stack">${btn('Done', 'chkdone')}${ghost('Back to the last question', 'chkprev')}</div></div>`, close);
  }
  const s = SF.checkupStep(STEPS[i], X.ctxChk());
  return page('Privacy checkup', `<div class="k4-body k7-chk"><p class="k7-stepno" id="chkno">Step ${i + 1} of ${STEPS.length}</p>
    <div class="k7-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${i + 1}" aria-labelledby="chkno"><i style="width:${Math.round((i + 1) / STEPS.length * 100)}%"></i></div>
    <h2>${esc(s.title)}</h2><p>${esc(s.why)}</p><div class="k-list">${s.items.map(chkRow).join('')}</div>
    <div class="k7-nav">${i > 0 ? ghost('Back', 'chkprev') : '<span></span>'}${btn(i === STEPS.length - 1 ? 'Finish' : 'Next', 'chknext')}</div></div>`, close);
};
const stepTo = i => { const t = st.stack[st.stack.length - 1]; if (t && t.p === 'chk') { t.i = i; draw(); } };
REG.clicks.chknext = () => { const t = st.stack[st.stack.length - 1]; if (!t) return; const n = (t.i || 0) + 1; if (n >= STEPS.length) ls.set(SF.checkupKey(me()), String(Date.now())); stepTo(n); };
REG.clicks.chkprev = () => { const t = st.stack[st.stack.length - 1]; if (t) stepTo(Math.max(0, Math.min(STEPS.length - 1, (t.i || 0) - 1))); };
REG.clicks.chkdone = () => { pop(); toast('Privacy checkup saved.'); };
REG.clicks.chkswitch = b => {
  const k = b.dataset.key, c = X.ctxChk(), a = A();
  if (k === 'private') a.setPrivate(!c.private); else if (k === 'bday') a.setBirthday(!c.bday); else if (k === 'nudge') a.setNudge(!c.noNudge); else if (k === 'area') a.clearArea();
  draw();
};
REG.clicks.chklink = b => {
  const k = b.dataset.key;
  if (k === 'blocked') push({p: 'blocked'});
  else if (k === 'alerts') openAlertSettings();
  else if (k === 'couple') { closeAll(); const v = A().view; v.sheet = null; try { A().renderLayer(); } catch (e) { /* none */ } v.tab = 'couple'; A().render(); }
};
