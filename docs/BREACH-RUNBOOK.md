# KinnFit personal-data breach runbook

_Owner: the KinnFit operator. Draft 28 Nov 2026 (PR-03). Not legal advice: confirm every deadline with counsel against the DPDP Rules 2025 text._

A **personal-data breach** is any unauthorised access, change, loss, sharing or destruction of personal data: for example Firestore rules that leak users' logs or messages, a compromised owner Google account, a leaked VAPID private key or Cloudflare token, or a bug that shows one person's data to another.

## First hour: contain
1. **Stop the leak.**
   - Leaking rules: publish the last good rules from `releases/vPREV/firestore.rules` (Firebase console > Firestore Database > Rules > Publish).
   - Bad site code: re-upload `releases/vPREV/` to Cloudflare Pages.
   - Compromised account: change the Google password, revoke sessions, and check Firebase project members (IAM).
   - Leaked secret: rotate it (`npx.cmd wrangler secret put …`) and revoke old tokens in the Cloudflare dashboard.
2. **Preserve evidence. Don't delete anything yet.** Screenshot the bad rules or settings, note the times, and export the Worker logs (Cloudflare observability). Firebase Auth users list and Cloud audit logs (Google Cloud console > Logging) if available.
3. **Start an incident note** at `docs/incidents/YYYY-MM-DD.md`. Keep it private, outside the public site, and record every action with its time.

## Within 24 hours: assess
- What data (logs, messages, DOB, location cells, photos, emails), how many people, which uids, and since when.
- Is it still exposed? Could it cause harm (stalking, embarrassment, scams)?

## Without delay: tell the people affected
Email each affected user (Firebase Auth email) in plain language: what happened, when, what data, what you've done, what they should do (for example change their password, watch for phishing), and how to contact you (`contactEmail` in `src/config.js`).

## Within 72 hours: report to the Data Protection Board of India
- Give the Board a notice describing the breach promptly, and a detailed report **within 72 hours of becoming aware** (or a longer period the Board allows on request).
- The detailed report should cover the facts, timing, cause, nature and extent, likely impact, actions taken, the measures to prevent it happening again, and the notices sent to users.
- Use the Board's official portal or channel. Confirm the current process before an incident; it isn't recorded here yet.

## After: fix and learn
- Add a rules test in `tests/rules/` that reproduces the leak, fix it, run `loops/run-gates.ps1`, and release through `kinnfit-release`.
- Update the status doc's Risks and Change log, and `bugs/BUGS.md`.
- Keep the incident note and logs for at least one year (verify the retention period with counsel).

## If an order or complaint arrives (IT Rules, as changed from 20 Feb 2026; see docs/design/communities/RULES-CHECK.md)
- **Court or government order to take something down:** remove it within **3 hours** of receiving it. Check it is genuine, record when it arrived and when you acted.
- **Intimate or fake intimate image reported:** remove it within **2 hours**. The reports screen marks these Late after 2 hours.
- **Any other complaint:** say you have it within 24 hours, decide within **7 days**.
- **A lawful written request for information from an agency:** answer within **72 hours**. Ask for legal advice first.
- Keep a copy of what was removed, privately, where the law asks for it (180 days). Ask a lawyer how this fits with someone deleting their account.

## Contacts to fill in now (not after an incident)
| Role | Who | How |
|---|---|---|
| Decision maker | KinnFit operator | (fill in) |
| Legal counsel | (fill in) | (fill in) |
| Data Protection Board channel | (look up and fill in) | (fill in) |
