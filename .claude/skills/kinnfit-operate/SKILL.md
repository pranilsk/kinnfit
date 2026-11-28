---
name: kinnfit-operate
description: Phase 8 of KinnFit development - weekly health check of the live app - Firestore quota and usage, new reports and feedback (moderation queue), push Worker errors, client errors, uptime - written as a short health note with actions. Use for "how is KinnFit doing", moderation, or as a recurring /loop or scheduled task.
---

# Phase 8 - Operate

Read-only. Never delete content, ban users or change config; give the user exact console steps instead.

1. **Usage and quota** (Firebase connector): reads and writes versus the free-plan limits (50k reads, 20k writes, 20k deletes per day; 1 GiB stored). Flag anything above 70%.
2. **Moderation queue** (`trust-safety-reviewer` plus Firebase connector): new `reports` since the last note. For each report, give a recommended action. The user acts in the console:
   - Remove a message: Firestore > chats > {id} > messages > delete.
   - Ban: Authentication > Users > ⋮ > Disable account.
3. **Feedback** (`growth-analyst`): new `feedback` themes. Feed them to the next Discover phase.
4. **Edge** (Cloudflare observability connector): kinnfit-push Worker error rate and the last 24 h of exceptions. Pages deploy status.
5. **Client errors** (Sentry connector, if the user adds Sentry): top new issues since the last release.
6. Write `docs/health/YYYY-MM-DD.md`: green/amber/red per area, actions for the user, and new bugs (also added to `bugs/BUGS.md`).

Recurring: the user can run `/loop 7d /kinnfit-operate` or ask for a scheduled weekly task.
