# Changelog

All notable changes to KinnFit. Newest first.

## v4.0.0-alpha.1 - 30 Nov 2026 (P0 foundation, branch release/v4.0.0, NOT live)
Rules publish needed: no. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- 4.0 design tokens (--k-*) and components (.k-*) in light and dark, an SVG icon set (src/ui4/icons.js), core modules (src/ui4/core/), the new tab bar Home, Crew, + Log, Clubs, You, a Log sheet, and system-state screens (offline, update, error, too many tries, logged out, verify email, not found, confirm dialog, toasts).
- Update banner: a new service worker now waits and the app offers Reload (held back during a live run, workout or typed message).

### Fixed
- LC-01 pinch-zoom no longer blocked by script. LC-02 `<main>` no longer aria-live. LC-17 retired People-nearby code removed.

## v3.13.1 - 30 Nov 2026 (security fixes)
Rules publish needed: yes.

### Security
- Forced friendship closed (LC-05): a friend request could carry an "invite" flag that made the other person's app accept it automatically, so knowing someone's username was enough. The flag is gone and the rules refuse it; invite-link requests now wait for the person to accept. Only two people adding each other connect automatically.
- Partners see only what's shared (LC-06): a linked partner could read your whole private profile and every daily log, including run routes. Partners now read a separate shared view with food, water, sleep, workouts and activities, plus weight only if you turn it on. Your profile, birthday, body details and routes stay private. Ending the partnership or deleting your account removes the shared view.

## v3.13.0 - 29 Nov 2026 (app store readiness)
Rules publish needed: yes.

### Removed (would need paid services to run safely)
- Women-only Clubs: gender can't be verified for free. Existing ones show "self-declared, not verified" until they end; the rules refuse new ones.
- Club entry fees and "how to pay" text. Existing fees show "Never pay before you meet" until they end; the rules refuse new fees.
- Photos in group chats. Photos stay in 1-to-1 chats and posts (rules enforced).
- The "inactive accounts are deleted after 12 months" promise.

### Safety
- 18+ checked on the full birth date on the server (TS-05).
- Reserved usernames (admin, support, kinnfit, official, ...) can't be claimed (TS-08).
- "Before you meet" safety card before the first Club join (TS-03).
- The meeting point can't move once others have joined (TS-09).
- New report reason "Child sexual abuse or exploitation", first in the list; child-safety section in the guidelines.
- Sign-up consent names the Community guidelines and their zero-tolerance rule.

### Privacy
- Accounts are private by default (only crew sees posts); birthday sharing is off by default. Anyone who never chose public becomes private (TS-11, PR-05).
- Privacy Policy: Grievance Officer with 24-hour acknowledgement and 15-day resolution, Data Protection Board link, "Delete your account" section that works without the app, retention text matches what happens.
- Owner dashboard: "Delete reports older than 12 months".

### Fixes
- "Seen by" shows the time instead of "NaN undefined" (BUG-003).
- Pinch-to-zoom works again; inputs are 16 px so iPhones don't auto-zoom (BUG-001).
- Bigger tap areas for Report, Seen by, Show me and the story + (UX-01).
- Retired People nearby code no longer writes to the database (CODE-01).
- robots.txt added.

## v3.12.0 - 29 Nov 2026 (moderation and blocking)
Rules publish needed: yes.

### Safety
- Blocking now works on the server, in both directions: a blocked person can't send a friend request, notification, comment or reaction, can't be added to your groups, and can't join or ask to join your Clubs (TS-06). Existing blocks count straight away.
- Word filter: messages, Club chat messages, comments and names with objectionable words can't be sent, and such words from others are masked (TS-18).
- Report button on other people's feed posts (TS-16).

### Moderation
- Owner dashboard: each report has "Check content" (shows what is stored now, not the reporter's copy), "Remove it" and "Close report". The rules let the owner delete reported posts, comments, chat and Club messages, and Clubs (TS-17). Suspending an account stays in the Firebase console.

## v3.11.1 - 28 Nov 2026 (security, safety and privacy)
Rules publish needed: yes.

### Security
- Fixed stored XSS: a story's comment count is now always shown as a number, and the rules reject non-numeric counts (SEC-01).
- Couple page now converts and escapes a partner's water and sleep values (SEC-02).

### Safety
- Report added to comments, stories and friend profiles; titles match what is reported; new reasons (under 18 first, threats, sexual content, scam, impersonation); screenshot tip before blocking (TS-01).
- People nearby data closed in the rules (the feature was already retired); owners can only delete their old entry (TS-02).

### Privacy
- Account deletion now also removes your chat and Club chat messages, your last-message preview, your username and reports you sent (PR-02).
- Privacy Policy names OpenFreeMap, Google Fonts and all push services; deletion and report retention text corrected (PR-01).
- New breach runbook in docs/BREACH-RUNBOOK.md (PR-03).
