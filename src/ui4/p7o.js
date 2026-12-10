// KinnFit 4.0 P7 controller, part 2 (owner): the report queue (F13-08, F13-09) and a report's review page (F13-10). Only the owner reaches these (the rules say so too).
// Child-safety reports sort first; the page shows the reporter's copy and, on tap, what is stored now; outcomes tell the reporter; "Mark as suspended" writes suspended/{uid}.
import {morph} from './core/morph.js'; // speed 1.3: lists change in place
import {icon} from './icons.js';
import {esc} from './core/format.js';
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
REG.clicks.oqfilter = b => { rs.q.filter = b.dataset.f; draw(); };
const listHTML = () => {
  const q = rs.q, now = Date.now(), rows = SF.filterQueue(q.rows, q.filter, now, q.search);
  if (q.loading && !q.rows.length) return '<div class="k-skel k-skel--block"></div><div class="k-skel k-skel--block"></div>';
  if (q.err && !q.rows.length) return banner('error', 'alert', esc(q.err), small('Try again', 'oqrefresh'));
  if (!rows.length) return empty('check', q.search ? 'No match' : q.filter === 'open' ? 'No open reports' : 'Nothing here', q.search ? 'No report has that reference.' : q.filter === 'open' ? 'You are all caught up.' : 'No reports in this list.');
  return `<div class="k-list" role="list">${rows.map(r => {
    const child = SF.isChildSafety(r.reason), urgent = !child && SF.reasonPrio(r.reason) === 1, over = SF.isOverdue(r, now);
    return `<button type="button" class="k-row is-link k7-rep" role="listitem" ${act('orep', {id: r.id})}><span class="k-row-main">${esc(r.reason || 'Report')}${child ? ' <span class="k7-tag k7-tag--child">Child safety</span>' : urgent ? ' <span class="k7-tag">Urgent</span>' : ''}${over ? ' <span class="k7-tag k7-tag--late">Over 24 h</span>' : ''}<small>${esc(SF.surfaceOf(r))} · ${esc(SF.refOf(r.id))} · waiting ${esc(SF.ageText(r.at, now) || '?')}</small></span>${statusChip(r.status)}<span class="k-row-end">${icon('chevron', 20)}</span></button>`;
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
    <p class="k-help">Shows the newest 100 reports. Reports older than 12 months can be deleted from the dashboard.</p></div>`, {right: ibtn('refresh', 'Refresh the queue', 'oqrefresh')});
};
// Typing in the search box swaps only the list, so the keyboard and caret stay put.
REG.inputs.oqsearch = v => { rs.q.search = v; const el = document.getElementById('oqlist'); if (el) morph(el, listHTML()); };

// ---------------- review one report ----------------
const rev = id => rs.rev[id] || (rs.rev[id] = {chk: null, checking: false, susp: undefined, busy: ''});
REG.clicks.orep = b => {
  const id = b.dataset.id, r = X.queueRow(id); if (!r) return;
  const v = rev(id); push({p: 'orep', id});
  if (SF.uidOk(r.about) && v.susp === undefined) X.suspendedDoc(r.about).then(d => { v.susp = d || null; draw(); });
};
const copyBtn = (v, label) => `<button type="button" class="k-btn k-btn--ghost k-btn--small is-auto" ${act('ocopy', {v})} aria-label="Copy ${esc(label)}">${icon('copy', 18)}Copy</button>`;
REG.clicks.ocopy = async b => { toast((await copyText(b.dataset.v)) ? 'Copied.' : 'Couldn’t copy. Select it and copy by hand.'); };
REG.views.orep = t => {
  const r = X.queueRow(t.id); if (!r) return page('Report', `<div class="k4-body">${empty('flag', 'Report not found', 'It may have been deleted.', btn('Back', 'back'))}</div>`);
  const v = rev(r.id), now = Date.now(), path = SF.reportPath(r), child = SF.isChildSafety(r.reason), uid = SF.uidOk(r.about) ? r.about : '';
  let stored;
  if (!path) stored = '<p class="k-help">This report does not point to one stored item (for example a profile report from an alert).</p>';
  else if (v.checking) stored = '<div class="k-skel k-skel--block"></div>';
  else if (!v.chk) stored = `<p class="k-help">Stored at <code>${esc(path)}</code></p>${btn('Check what is stored now', 'ocheck', {d: {id: r.id}, cls: 'k-btn--ghost'})}`;
  else if (v.chk.err) stored = banner('error', 'alert', 'Couldn’t read it (' + esc(v.chk.err) + '). If this says permission-denied, publish the latest firestore.rules.') + ghost('Try again', 'ocheck', {d: {id: r.id}});
  else if (v.chk.gone) stored = banner('', 'info', 'Already gone. It was removed or never saved.');
  else if (v.chk.removed) stored = banner('ok', 'check', 'Removed.');
  else stored = `<p class="k-label">Stored now</p><div class="k7-quote">${esc(clip(v.chk.text, 600))}</div>${SF.removable(path) ? btn('Remove it', 'oremove', {d: {id: r.id}, cls: 'k-btn--danger'}) : '<p class="k-help">A profile, group or challenge is handled by suspending the person, not by deleting it here.</p>'}`;
  let susp;
  if (!uid) susp = '<p class="k-help">No account id on this report, so there is nobody to suspend from here.</p>';
  else {
    const on = v.susp;
    susp = `<p class="k-label">Reported account</p><div class="k7-uid"><code>${esc(uid)}</code>${copyBtn(uid, 'user id')}</div>
      ${on === undefined ? '<div class="k-skel k-skel--line"></div>' : on ? banner('warn', 'ban', 'This account is marked as suspended.') + btn('Lift the suspension', 'ounsusp', {d: {id: r.id}, cls: 'k-btn--ghost'})
        : `<ol class="k7-steps">${SF.SUSPEND_STEPS.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${btn('Mark as suspended', 'osusp', {d: {id: r.id}, cls: 'k-btn--danger'})}`}`;
  }
  const outs = [['reviewing', 'In review'], ['action', 'Action taken'], ['none', 'No violation found'], ['info', 'Need more info'], ['reopen', 'Reopen']];
  return page('Review ' + SF.refOf(r.id), `<div class="k4-body">${offlineNote()}
    <div class="k-block k7-hero"><span class="k7-ref">Reference ${esc(SF.refOf(r.id))} · waiting ${esc(SF.ageText(r.at, now) || '?')}</span><h2>${esc(r.reason || 'Report')}</h2>
      <div class="k7-row">${child ? '<span class="k7-tag k7-tag--child">Child safety</span>' : ''}${statusChip(r.status)}<span class="k7-surface">${esc(SF.surfaceOf(r))}</span></div></div>
    <h3 class="k-group-title">What the reporter sent</h3><div class="k7-quote">${esc(clip(r.text, 600))}</div>${r.note ? `<p class="k-help">Reporter’s note: ${esc(clip(r.note, 600))}</p>` : '<p class="k-help">No note.</p>'}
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
  const ok = await confirmDialog({title: 'Remove this content?', body: 'It is deleted for everyone and cannot be brought back. The report stays.', confirmLabel: 'Remove content', cancelLabel: 'Keep it', danger: true}); if (!ok) return;
  if (await X.removeStored(v.chk.path)) { v.chk.removed = true; toast('Removed.'); draw(); }
};
REG.clicks.ores = async b => {
  const r = X.queueRow(b.dataset.id), v = r && rev(r.id); if (!r || !v || v.busy) return;
  if (!online()) { toast('Needs internet.'); return; }
  v.busy = b.dataset.k; draw();
  const ok = await X.resolve(r, b.dataset.k); v.busy = '';
  if (ok) toast(b.dataset.k === 'reopen' ? 'Report reopened.' : b.dataset.k === 'reviewing' ? 'Marked in review.' : 'Saved. The reporter has been told.');
  draw();
};
REG.clicks.osusp = async b => {
  const r = X.queueRow(b.dataset.id); if (!r) return;
  // v4.4.0 (audit security 4): suspend the person who wrote the item, not whoever the reporter named.
  const who = await X.reportedAuthor(r);
  if (!who) { toast('Could not tell who wrote this (it may be deleted). Check the account in the Firebase console before suspending.'); return; }
  const ok = await confirmDialog({title: 'Mark this account as suspended?', body: 'Do this after you disable the account in the Firebase console. They will see a suspended screen and cannot post, message or join anything, and their public card is removed. They can still download or delete their data.', confirmLabel: 'Mark as suspended', cancelLabel: 'Not yet', danger: true}); if (!ok) return;
  if (await X.markSuspended(who, r.id)) { rev(r.id).susp = {}; toast(who === r.about ? 'Marked as suspended.' : 'Marked as suspended: the person who wrote it (the report named someone else).'); draw(); }
};
REG.clicks.ounsusp = async b => {
  const r = X.queueRow(b.dataset.id); if (!r || !SF.uidOk(r.about)) return;
  const ok = await confirmDialog({title: 'Lift this suspension?', body: 'They can post and message again once you also enable the account in the Firebase console.', confirmLabel: 'Lift suspension', cancelLabel: 'Keep it', danger: false}); if (!ok) return;
  if (await X.unsuspend(r.about)) { rev(r.id).susp = null; toast('Suspension lifted. Enable the account in the Firebase console too.'); draw(); }
};
