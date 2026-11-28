---
name: kinnfit-secure
description: Phase 6 of KinnFit development - three read-only reviews in parallel (security-engineer for rules/CSP/XSS/auth, trust-safety-reviewer for age, location, contact and reports, privacy-compliance for DPDP Act and policy text) and a merged blocker list. Use before every release and on any rules, auth, location, chat or personal-data change.
---

# Phase 6 - Secure

1. Collect the change set: files changed since the last release, and the story impact blocks.
2. Run these three agents in parallel (they only read):
   - `security-engineer`: `src/firestore.rules` (narrow grants, field validation, no list leaks), `src/_headers` CSP, innerHTML/XSS in app.js, auth flows, App Check status, secrets in `src/`.
   - `trust-safety-reviewer`: its checklist on the changed social, location and messaging surfaces.
   - `privacy-compliance`: new personal data, deletion and export, whether privacy.html and terms.html still match.
3. Merge findings into one table: severity, owner agent, file:line, fix. File medium and low items in `bugs/BUGS.md`.
4. Blockers go back to Build (`kinnfit-build` or `fix-bug`), then re-run this phase.
5. Standing items to check each release: App Check key still empty? (recommend enabling); the admin email matches in rules and config (the gate checks this); Google Cloud browser key restricted to kinnfit.com.

Exit gate: `BLOCKERS: 0` from all three reviewers.
