---
name: kinnfit-define
description: Phase 2 of KinnFit development - turn a chosen bet into PRD user stories with Given/When/Then acceptance criteria plus a KinnFit impact block (Firestore data, rules change, location, safety, privacy, quota). Use after Discover or when the user describes a KinnFit feature.
---

# Phase 2 - Define

1. Run the `write-prd` skill (product-manager) to add `US-NNN` stories to `docs/PRD.md`.
2. Add this impact block under each story:
   ```
   Impact
   - Firestore: new/changed collections and fields, or "none"
   - Rules publish needed: yes/no
   - Personal data: fields added (weight, DOB, location cell, photos, messages...)
   - Location/visibility: who can find or see the user
   - Safety: can strangers contact or see this? report path?
   - Quota: extra reads/writes per active user per day (free plan: 50k reads, 20k writes per day)
   - Offline: works offline? cached in sw.js?
   ```
3. If personal data or visibility changes, ask the `privacy-compliance` agent for a quick review of the story only.
4. Put unresolved questions in PRD Open Questions and ask the user.
5. Optional: if the user wants a shareable spec, publish the story as a Claude Doc.

Exit gate: every story has testable criteria, a filled impact block, and no blocking open question.
