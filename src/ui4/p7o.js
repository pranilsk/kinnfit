// KinnFit 4.0 P7 controller, part 2 (owner): the report queue (F13-08, F13-09) and a report's review page (F13-10). Only the owner reaches these (the rules say so too).
// Child-safety reports sort first; the page shows the reporter's copy and, on tap, what is stored now; outcomes tell the reporter; "Mark as suspended" writes suspended/{uid}.
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import {icon} from './icons.js';
import {esc} from './core/format.js';
import {pic} from './core/photo.js'; // v4.5.0: the reported photo in the review
import {confirmDialog} from './core/dialog.js';
import {clip} from './crew.js';
import * as SF from './safety.js';
import {REG, online, push, draw, act, btn, ghost, small, ibtn, chip, banner, empty, field, page, offlineNote, copyText} from './p4x.js';
import * as X from './p7x.js';
import {rs, toast, dt, statusChip} from './p7x.js';

const FILTER_LABEL = {open: 'Open', urgent: 'Urgent', overdue: 'Overdue', closed: 'Closed', all: 'All'};

// A short block for the owner dashboard (app.js vAdmin): counts from the reports it already loaded, and the way into the queue.
export function ownerSummary(rows) {
  if (!Array.isArray(rows)) return '';
  const c = SF.queueCounts(rows, Date.now());
  const bits = [['Open', c.open], ['Urgent', c.urgent], ['Overdue', c.overdue]].map(x => `<span class="k7-count${x[1] && x[0] !== 'Open' ? ' is-hot' : ''}"><b class="num">${x[1]}</b> ${x[0]}</span>`).join('');
  return `<div class="k7-counts" role="group" aria-label="Report counts">${bits}</div>${c.child ? `<p class="k7-childnote" role="status">${icon('alert', 16)} ${c.child} child-safety ${c.child === 1 ? 'report is' : 'reports are'} waiting. They are shown first.</p>` : ''}
    <button type="button" class="k-btn k-btn--primary" data-act="kc" data-kc="oq">${icon('flag', 20)}Open the report queue</button>`;
}

// ---------------- queue ----------------
REG.clicks.oq = () => { push({p: 'oq'}); X.loadQueue(true); };
REG.clicks.oqrefresh = () => X.loadQueue(true);
REG.clicks.oqolder = () => X.queueOlder(); // D-06
REG.clicks.oqfilter = b => { rs.q.filter = b.dataset.f; draw(); };
const listHTML = () => {
  const q = rs.q, now = Date.now(), rows = SF.filterQueue(q.rows, q.filter, now, q.search);
  if (q.loading && !q.rows.length) return '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  if (q.err && !q.rows.length) return banner('error', 'alert', esc(q.err), small('Try again', 'oqrefresh'));
  if (!rows.length) return empty('check', q.search ? 'No match' : q.filter === 'open' ? 'No open reports' : 'Nothing here', q.search ? 'No report has that reference.' : q.filter === 'open' ? 'You are all caught up.' : 'No reports in this list.');
  return `<div class="k-list" role="list">${rows.map(r => {
    const child = SF.isChildSafety(r.reason), urgent = !child && SF.reasonPrio(r.reason) === 1, over = SF.isOverdue(r, now);
    return `<button type="button" class="k-row is-link k7-rep" role="listitem" ${act('orep', {id: r.id})}><span class="k-row-main">${esc(r.reason || 'Report')}${child ? ' <span class="k7-tag k7-tag--child">Child safety</span>' : urgent ? ' <span class="k7-tag">Urgent</span>' : ''}${over ? ' <span class="k7-tag k7-tag--late">Late</span>' : ''}<small>${esc(SF.surfaceOf(r))} · ${esc(SF.refOf(r.id))} · waiting ${esc(SF.ageText(r.at, now) || '?')}</small></span>${statusChip(r.status)}<span class="k-row-end">${icon('chevron', 20)}</span></button>`;
  }).join('')}</div>`;
};
REG.views.oq = () => {
  const q = rs.q, c = SF.queueCounts(q.rows, Date.now());
  const n = { open: c.open, urgent: c.urgent, overdue: c.overdue, closed: c.closed, all: q.rows.length };
  return page('Report queue', `<div class="k4-body">${offlineNote()}
    <div class="k-chips" role="group" aria-label="Filter reports">${SF.FILTERS.map(f => chip(FILTER_LABEL[f] + ' ' + n[f], 'oqfilter', q.filter === f, {f})).join('')}</div>
    ${c.child ? `<p class="k7-childnote" role="status">${icon('alert', 16)} ${c.child} child-safety ${c.child === 1 ? 'report' : 'reports'} first in the list.</p>` : ''}
    ${field('oqsearch', 'Find by reference', {value: q.search, k: 'oqsearch', max: 12, ph: 'For example K7F2Q'})}
    <div id="oqlist" aria-live="polite">${listHTML()}</div>
    <p class="k-help">Shows every open report and the newest ${q.more || 100} of the rest. Reports older than 12 months can be deleted from the dashboard.</p>${(q.more || 100) < 500 ? small('Show older', 'oqolder') : ''}</div>`, {right: ibtn('refresh', 'Refresh the queue', 'oqrefresh')});
};
// Typing in the search box swaps only the list, so the keyboard and caret stay put.
REG.inputs.oqsearch = v => { rs.q.search = v; const el = document.getElementById('oqlist'); if (el) morph(el, listHTML()); };

// ---------------- review one report ----------------
const rev = id => rs.rev[id] || (rs.rev[id] = {chk: null, checking: false, susp: undefined, busy: '', who: undefined});
// v4.4.0 (audit security 4): the account this report acts on is the author of the reported item, read from the item itself.
// Only when the item is gone (or has no author) does it fall back to the account the reporter named, and the panel says so.
const target = (r, v) => v.who || (SF.uidOk(r.about) ? r.about : '');
REG.clicks.orep = b => {
  const id = b.dataset.id, r = X.queueRow(id); if (!r) return;
  const v = rev(id); push({p: 'orep', id});
  if (v.who === undefined) X.reportedAuthor(r).then(w => {
    v.who = w || ''; const t = target(r, v);
    if (t) X.suspendedDoc(t).then(d => { v.susp = d || null; draw(); }); else v.susp = null;
    draw();
  });
};
const copyBtn = (v, label) => `<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('ocopy', {v})} aria-label="Copy ${esc(label)}">${icon('copy', 18)}Copy</button>`;
REG.clicks.ocopy = async b => { toast((await copyText(b.dataset.v)) ? 'Copied.' : 'Couldn’t copy. Select it and copy by hand.'); };
REG.views.orep = t => {
  const r = X.queueRow(t.id); if (!r) return page('Report', `<div class="k4-body">${empty('flag', 'Report not found', 'It may have been deleted.', btn('Back', 'back'))}</div>`);
  const v = rev(r.id), now = Date.now(), path = SF.reportPath(r), child = SF.isChildSafety(r.reason), uid = v.who === undefined ? '' : target(r, v), named = !!uid && !v.who;
  let stored;
  if (!path) stored = '<p class="k-help">This report does not point to one stored item (for example a profile report from an alert).</p>';
  else if (v.checking) stored = '<div class="k-skel k-skel--block"></div>';
  else if (!v.chk) stored = `<p class="k-help">Stored at <code>${esc(path)}</code></p>${btn('Check what is stored now', 'ocheck', {d: {id: r.id}, cls: 'k-btn--ghost'})}`;
  else if (v.chk.err) stored = banner('error', 'alert', 'Couldn’t read it (' + esc(v.chk.err) + '). If this says permission-denied, publish the latest firestore.rules.') + ghost('Try again', 'ocheck', {d: {id: r.id}});
  else if (v.chk.gone) stored = banner('', 'info', 'Already gone. It was removed or never saved.');
  else if (v.chk.removed) stored = banner('ok', 'check', 'Removed.');
  else if (v.chk.kept) stored = banner('ok', 'check', 'Kept. It shows again and can’t be hidden by reports any more.');
  else stored = `${v.chk.hidden ? banner('warn', 'flag', 'Hidden after ' + v.chk.flags + ' reports. Only its author can see it until you decide.') : v.chk.flags ? `<p class="k-help">${v.chk.flags} of ${SF.HIDE_AT} reports so far.</p>` : ''}${v.chk.ok ? '<p class="k-help">You kept this before.</p>' : ''}<p class="k-label">Stored now</p><div class="k7-quote">${esc(clip(v.chk.text, 600))}</div>${v.chk.photo ? `<img class="k7-photo" src="${pic(v.chk.photo)}" alt="The reported photo" width="300" height="300">` : ''}${SF.flaggable(r.chat, path) && (v.chk.hidden || v.chk.flags) ? btn('Keep it (show again)', 'okeep', {d: {id: r.id}, cls: 'k-btn--ghost'}) : ''}${SF.removable(path) ? btn('Remove it', 'oremove', {d: {id: r.id}, cls: 'k-btn--danger'}) : '<p class="k-help">A profile, group or challenge is handled by suspending the person, not by deleting it here.</p>'}`;
  let susp;
  if (v.who === undefined) susp = '<div class="k-skel k-skel--line"></div>';
  else if (!uid) susp = '<p class="k-help">No account id on this report, so there is nobody to suspend from here.</p>';
  else {
    const on = v.susp;
    susp = `<p class="k-label">${named ? 'Account the reporter named' : 'Author of the reported item'}</p>${named ? '<p class="k-help">The item is gone or has no author, so this is the reporter’s claim. Check it in the Firebase console first.</p>' : ''}<div class="k7-uid"><code>${esc(uid)}</code>${copyBtn(uid, 'user id')}</div>
      ${on === undefined ? '<div class="k-skel k-skel--line"></div>' : on ? banner('warn', 'ban', on.ban ? 'This account is banned (2 strikes). Only you can lift it.' : 'This account is marked as suspended.') + btn(on.ban ? 'Lift the ban' : 'Lift the suspension', 'ounsusp', {d: {id: r.id}, cls: 'k-btn--ghost'})
        : `<ol class="k7-steps">${SF.SUSPEND_STEPS.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${btn('Mark as suspended', 'osusp', {d: {id: r.id}, cls: 'k-btn--danger'})}`}`;
  }
  const outs = [['reviewing', 'In review'], ['action', 'Action taken'], ['none', 'No violation found'], ['info', 'Need more info'], ['reopen', 'Reopen']];
  return page('Review ' + SF.refOf(r.id), `<div class="k4-body">${offlineNote()}
    <div class="k-block k7-hero"><span class="k7-ref">Reference ${esc(SF.refOf(r.id))} · waiting ${esc(SF.ageText(r.at, now) || '?')}</span><h2>${esc(r.reason || 'Report')}</h2>
      <div class="k7-row">${child ? '<span class="k7-tag k7-tag--child">Child safety</span>' : ''}${statusChip(r.status)}<span class="k7-surface">${esc(SF.surfaceOf(r))}</span></div></div>
    <h3 class="k-group-title">What the reporter sent (their copy, unchecked)</h3><div class="k7-quote">${esc(clip(r.text, 600))}</div>${r.note ? `<p class="k-help">Reporter’s note: ${esc(clip(r.note, 600))}</p>` : '<p class="k-help">No note.</p>'}
    <p class="k-help">Reporter <code>${esc(r.by || '')}</code> · sent ${esc(dt(r.at))}${r.upd ? ' · last change ' + esc(dt(r.upd)) : ''}</p>
    <h3 class="k-group-title">The stored content</h3>${stored}
    <h3 class="k-group-title">Suspension</h3>${susp}
    <h3 class="k-group-title">Decision</h3><p class="k-help">Action taken, No violation and Need more info also send the reporter a notice.</p>
    <div class="k4-stack">${outs.map(o => `<button type="button" class="k-btn ${r.status && ((o[0] === 'action' && r.status === 'actioned') || (o[0] === 'none' && r.status === 'dismissed') || (o[0] === 'reviewing' && r.status === 'reviewing' && !r.outcome)) ? 'k-btn--primary' : 'k-btn--ghost'}" ${act('ores', {id: r.id, k: o[0]})}${v.busy ? ' disabled' : ''}>${esc(o[1])}</button>`).join('')}</div></div>`);
};
REG.clicks.ocheck = async b => {
  const r = X.queueRow(b.dataset.id); if (!r) return; const v = rev(r.id); v.checking = true; draw();
  v.chk = await X.checkStored(r); v.checking = false; draw();
};
REG.clicks.oremove = async b => {
  const r = X.queueRow(b.dataset.id), v = r && rev(r.id); if (!r || !v || !v.chk || !v.chk.path) return;
  // v4.5.0 (owner): removing a post is a strike against its author; the 2nd strike bans the account.
  const post = SF.flaggable(r.chat, v.chk.path); if (post && v.who === undefined) { toast('Still checking who wrote it. Try again in a moment.'); return; }
  const who = v.who || '';
  const ok = await confirmDialog({title: 'Remove this content?', body: 'It is deleted for everyone and cannot be brought back. The report stays.' + (post && who ? ' The author gets a strike; 2 strikes ban the account.' : ''), confirmLabel: 'Remove content', cancelLabel: 'Keep it', danger: true}); if (!ok) return;
  if (post && who) {
    const res = await X.removeWithStrike(v.chk.path, who, r.id); if (!res.ok) { if (res.gone) { v.chk.removed = true; draw(); } return; }
    v.chk.removed = true; if (res.ban) v.susp = {ban: true};
    toast(res.ban ? 'Removed. That was their 2nd strike: the account is marked banned. To stop them signing in, disable the account in the Firebase console (Authentication → Users).' : res.n ? 'Removed. Strike ' + res.n + ' of ' + SF.BAN_AT + '.' : 'Removed.'); draw(); return;
  }
  if (await X.removeStored(v.chk.path)) { v.chk.removed = true; toast('Removed.'); draw(); }
};
REG.clicks.okeep = async b => {
  const r = X.queueRow(b.dataset.id), v = r && rev(r.id); if (!r || !v || !v.chk || !v.chk.path) return;
  const ok = await confirmDialog({title: 'Keep this post?', body: 'It shows again for everyone who could see it, and reports can’t hide it again.', confirmLabel: 'Keep and show', cancelLabel: 'Cancel'}); if (!ok) return;
  if (await X.keepStored(v.chk.path)) { v.chk.kept = true; toast('Kept. It shows again.'); draw(); }
};
REG.clicks.ores = async b => { b = { dataset: { ...b.dataset } }; // a redraw can reuse the button for someone else
 
  const r = X.queueRow(b.dataset.id), v = r && rev(r.id); if (!r || !v || v.busy) return;
  if (!online()) { toast('Needs internet.'); return; }
  v.busy = b.dataset.k; draw();
  const ok = await X.resolve(r, b.dataset.k); v.busy = '';
  if (ok) toast(b.dataset.k === 'reopen' ? 'Report reopened.' : b.dataset.k === 'reviewing' ? 'Marked in review.' : 'Saved. The reporter has been told.');
  draw();
};
REG.clicks.osusp = async b => {
  const r = X.queueRow(b.dataset.id); if (!r) return;
  const v = rev(r.id), who = target(r, v); if (!who || v.who === undefined) return;
  const ok = await confirmDialog({title: 'Mark this account as suspended?', body: 'Account ' + who + (v.who ? ' (author of the reported item). ' : ' (named by the reporter; the item could not be checked). ') + 'Do this after you disable the account in the Firebase console. They will see a suspended screen and cannot post, message or join anything, and their public card is removed. They can still download or delete their data.', confirmLabel: 'Mark as suspended', cancelLabel: 'Not yet', danger: true}); if (!ok) return;
  if (await X.markSuspended(who, r.id)) { v.susp = {}; toast('Marked as suspended.'); draw(); }
};
REG.clicks.ounsusp = async b => {
  const r = X.queueRow(b.dataset.id); if (!r) return;
  const v = rev(r.id), who = target(r, v); if (!who) return;
  const ok = await confirmDialog({title: 'Lift this suspension?', body: 'Account ' + who + '. They can post and message again once you also enable the account in the Firebase console.', confirmLabel: 'Lift suspension', cancelLabel: 'Keep it', danger: false}); if (!ok) return;
  if (await X.unsuspend(who)) { v.susp = null; toast('Suspension lifted. Enable the account in the Firebase console too.'); draw(); }
};
