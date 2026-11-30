# Changelog

All notable changes to KinnFit. Newest first.

## v4.0.0-alpha.2 - 30 Nov 2026 (P1 sign-up and account, branch release/v4.0.0, NOT live)
Rules publish needed: yes. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- Sign-up in 4 steps with a progress bar: account (name, email, password with show/hide and strength), date of birth (full-date 18+ check; under 18 saves nothing and locks sign-up on the device for 24 h), one required agreement for Terms, Privacy and Community guidelines with three optional switches that start OFF (show birthday, public profile, product emails), then verify email (60 s resend countdown, "Change email"). Typed values are kept on every error, including offline and "email already has an account".
- Log in with specific errors and a wrong-tries hint, reset password with a neutral "If an account exists" message and a 60 s wait, a suspended-account screen (LC-20), and an "unfinished delete" screen with Finish deleting.
- Onboarding (7 steps): goal, body and activity (nothing pre-filled), your targets ("not medical advice"), find your crew (@username with live check, share link, QR placeholder), notifications primer (choose types before the browser prompt), starter challenge (off by default), install help. Nothing is posted on the person's behalf.
- Re-consent (LC-10): "We've updated our terms" with a short change list; the app is unreachable until the person agrees. Download my data, Delete account and Log out are offered. TERMS_VERSION is now 2026-11-30, so every existing account sees it once.
- Settings rebuilt as full-screen pages: home, edit profile, @username (reserved and taken errors, once per 30 days), privacy and safety (private account asks before going public), account and security, change password, change email (screen only), appearance, your data, take a break, delete account, help, about and an in-app viewer for Terms, Privacy and Guidelines.
- Take a break: an `away` flag on the private doc and the public card. While on, other apps hide the person from crew lists, search, friend requests and Club lists, and reminders pause. An "End your break?" prompt appears at next sign-in.
- Delete account in two steps with the confirm dialog, a progress checklist, and a `deleting: true` marker so an interrupted delete can be finished. Log out asks first and waits for pending saves.
- Change password in the app (current password, strength text). It uses the Identity Toolkit REST call (src/ui4/identity.js) because the Firebase bundle src/fb.js does not export updatePassword, then signs in again on this device; other devices are signed out within about an hour.
- "Prefer not to say" for sex uses the average of the two calorie formulas.

### Rules (publish needed: yes)
- `public/{uid}.away` (bool) is allowed.
- `users/{uid}.usernameChangedAt` limits @username changes to one per 30 days: it must equal the server time on the same write that changes the handle, cannot be set any other way, and a new handle can't be claimed inside the window. Old apps never write it, so they keep working.
- 7 new rules tests (38 total).

### Fixed
- LC-08 delete-account copy now says group messages you sent are deleted. LC-09 terms and privacy pages point to You > Settings > Account and security > Delete account. LC-10 re-consent. LC-20 suspended screen.

### Known gaps
- Change email only shows the screen: fb.js has no verifyBeforeUpdateEmail and the bundle must be rebuilt (or the same REST approach used) before it can send the link.
- Away users are hidden by other apps (client side). The public card stays readable by id, as before.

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
