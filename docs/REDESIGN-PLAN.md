# KinnFit 4.0: plan to build the redesign

Turns the Figma redesign ([file](https://www.figma.com/design/NtgG3zuZpdxX31Ox9TdyBa), 232 screens) and `docs/UX-LIFECYCLES.md` into working releases. Written 30 Nov 2026 against v3.13.1 (`app.js` 4,595 lines / 510 KB / 481 functions, `style.css` 1,144 lines, no build step, Firebase Spark plan, Cloudflare Pages).

## 0. Release model (owner decision, 30 Nov 2026): one release

Everything ships together as **v4.0.0**: one PR, one rules publish, one site zip. The phases below are **internal build milestones** on a single branch (`release/v4.0.0`), not separate public releases.

- Each milestone ends with gates, rules tests and browser tests passing on the branch, plus a commit. Nothing goes live in between.
- Before go-live, the owner reviews the whole app on a Cloudflare **preview deployment** of the branch. The new rules are tested on the emulator only; live rules stay at v3.13.1 until go-live.
- Go-live steps:
  1. Full `/kinnfit-secure`.
  2. Merge.
  3. Run the deploy workflow, which publishes the rules.
  4. Upload the v4.0.0 zip.
  5. Live check, then tag.
- Rules accept both old and new app data shapes, so cached old apps keep working.
- **Rollback:** re-upload the v3.13.1 zip and republish the v3.13.1 rules from the tag.
- The `ui4` flag is not needed for users. The new UI replaces the old one at go-live; old UI code is deleted in milestone P8 before release.

## 1. Approach

| Decision | Choice | Why |
|---|---|---|
| Rewrite or evolve? | **Evolve, area by area.** No big-bang rewrite. | The app is live with real users. Each phase ships on its own and can be rolled back. |
| Old and new UI side by side | **Build-time only.** During the build, new screens replace old ones on the branch; the owner tests on the preview link. | One release, as decided. |
| Code structure | **Split `app.js` into ES modules** (`src/ui4/*.js`), still no build step (`index.html` already uses `type="module"`). One module per area plus `core/` (state, store, router, sheet, toast, icons). | 510 KB in one file is the main risk for every change. Modules are cached separately, keeping updates small. |
| Styles | **`style.css` → tokens + components.** Add the 4.0 tokens (light/dark) and component classes from the design-system page; old classes stay until their screens are replaced. | Matches the Figma components 1:1. |
| Data | **Additive.** New fields and collections only; never rename or delete fields old clients still read until the old UI is gone. | Old cached app versions keep working during rollout. |
| Free plan | **No Cloud Functions.** Anything that needs a server job is redesigned to work from the client and rules, or from the owner dashboard (section 6). | Avoids the Blaze plan, as decided. |
| Who builds | `firebase-engineer` (rules + data) first, then `pwa-engineer` (UI), `ux-designer` (Opus, max) reviews against Figma, `qa-engineer` adds tests, `/kinnfit-secure` before each release. | Matches the phase skills already set up. |

## 2. Phases at a glance

| Phase | Release | Areas (Figma pages) | Main work | Rules change | Size* |
|---|---|---|---|---|---|
| P0 | 4.0.0-alpha | Foundation, F15 | Tokens, components, icons, `ui4` flag, new tab bar shell, module split of core, browser test harness; fix LC-01, LC-02 | No | 1.5 wk |
| P1 | 4.0.0 | F1, F12 | New sign-up stepper, re-consent, settings, change email/password, take a break, two-step delete | Small | 1.5 wk |
| P2 | 4.1.0 | F2 | Home, feed audience picker, stories pause, undo, recap | Yes | 1.5 wk |
| P3 | 4.2.0 | F3, F4, F5 | Log menu, food fixes, offline queue, workout resume, route privacy | Small | 2 wk |
| P4 | 4.3.0 | F7, F8 | Invite links, crew, group invites, admin hand-over, plans | Yes | 2 wk |
| P5 | 4.4.0 | F9 | Clubs: area-only discovery, waitlist, cancel notices, after-Club check | Yes | 2 wk |
| P6 | 4.5.0 | F6, F10, F11 | Challenges (invite/accept), streak passes, couples share choices, alerts mute/quiet hours | Yes | 2 wk |
| P7 | 4.6.0 | F13 | Safety centre, report status, privacy checkup, owner console, suspended screen | Yes | 1.5 wk |
| P8 | 4.7.0 | Clean-up | Make `ui4` default, delete old UI code, full accessibility pass | No | 1 wk |
| P9 | Store | Android TWA, then iOS Capacitor | See `docs/STORE-READINESS.md` §7 | No | 3-5 wk |

\*Working weeks for one developer with Claude doing most of the coding. About 14-16 weeks to P8.

## 3. Phase details

### P0 · Foundation (4.0.0-alpha)
- **Tokens and components:** add the light/dark tokens and components from `00 · Design system` to `style.css` (buttons, chips, fields with error/focus, cards, blocks, lists, sheets, toasts, banners, switches, segmented control, badges, skeletons, empty/error states). Text on page background uses `--primary-ink` (spec §2).
- **Icons:** one SVG icon module (24 px, 2 px stroke) replacing emoji action icons.
- **Shell:** new bottom bar Home · Crew · ⊕ Log · Clubs · You behind `ui4`; Chats from the Home header and Crew; Alerts from the bell. Router keeps deep links (`#/clubs/{id}`, `#/post/{uid}/{id}`).
- **Module split:** move state, Firestore helpers, sheet/toast/confirm, time/number helpers and icons out of `app.js` into `src/ui4/core/`. No behaviour change.
- **System states (F15):** offline first-open, update available, generic error, rate limit, logged out, quota read-only, not found, toasts, confirm pattern.
- **Bug fixes:** LC-01 (remove the pinch-zoom blocking script), LC-02 (`aria-live` only on a status region), LC-17 (nearby leftovers).
- **Tests:** add Playwright smoke tests against the local build with the Firestore/Auth emulators (sign up, log food, open each tab, dark mode, 375 px), run in the `checks` workflow.
- **Done when:** with `ui4` on, the shell, tokens and system states match Figma in light and dark; gates and new browser tests pass; nothing changes with `ui4` off.

### P1 · Sign-up and account (F1, F12) · 4.0.0
- **Screens:** F1-01 to F1-21, F12-01 to F12-17.
- **Logic:**
  - Sign-up as 4 steps with progress; full-date age check (already in rules).
  - Consent with optional switches off by default.
  - Re-consent when `TERMS_VERSION` changes (LC-10).
  - Verify-email gate for social features only.
- **Account:**
  - Change password (`updatePassword` is already in `fb.js`).
  - Change email needs `verifyBeforeUpdateEmail`: add it to the Firebase bundle (`fb.js` rebuild).
  - "Log out everywhere" works by changing the password, because the free plan can't list or revoke sessions. Show this device only.
  - Take a break: an `away` flag on the public card hides you from lists and Clubs.
  - Two-step delete, with export offered first; fix the copy bugs LC-08 and LC-09.
- **Rules:** `public.away` bool; `usernames` change limit (one change per 30 days via `users.usernameChangedAt`).
- **Tests:** rules for `away` and username cooldown; browser test for sign-up steps.

### P2 · Home, feed and stories (F2) · 4.1.0
- **Screens:** F2-01 to F2-20.
- **Logic:**
  - **Audience picker** per post: `aud: 'crew' | 'close' | 'me'`. Close friends is a `closeFriends` list on the owner's private doc, mirrored as `public/{uid}/close/{friendUid}` docs so rules can check it.
  - **Undo** after posting and deleting (5 s client timer before the delete call).
  - Stories get pause and no auto-advance under reduced motion (LC-12). Failed reactions roll back (LC-19).
  - Weekly recap card built from local data.
  - Shout-outs and nudges limited to 1 per friend per day (client plus a `lastNudge` map on the sender's stats doc).
- **Rules:** event read honours `aud` (`me` = owner only; `close` = owner or close-list docs; `crew` = owner, friends, or public profile). Notifications become create-only with sender-specific ids (SEC-06, LC-13).

### P3 · Logging: food, workouts, runs (F3, F4, F5) · 4.2.0
- **Screens:** F3-01 to F3-20, F4-01 to F4-20, F5-01 to F5-16.
- **Logic:**
  - **Log menu** behind the centre button.
  - **Food bugs LC-03 and LC-04:** use the shown date, not today.
  - **Food:** copy a previous meal; custom-food sanity checks; confirm big weight jumps.
  - **Offline:** a visible offline queue (count of unsynced items).
  - **Workouts:**
    - Resume after the app closes: active workout saved to `localStorage` every set.
    - Unticked-set check before finishing.
    - Share off by default; LC-22 routine cap message.
  - **Runs:**
    - Location primer, a manual-log fallback, and finding-GPS and GPS-lost states.
    - "Save anyway" for short runs.
    - Route privacy that trims the start and end of shared maps (TS-14): trimming is done before saving the shareable copy; the raw route stays private.
- **Rules:** validate day-log fields (SEC-02 rules part). The partner share view is already live from v3.13.1.

### P4 · Crew and chats (F7, F8) · 4.3.0
- **Screens:** F7-01 to F7-20, F8-01 to F8-20.
- **Logic:**
  - **Invite links:**
    - Stored at `invites/{token}` with owner, expiry (1, 7 or 30 days), active flag and a use count.
    - Opening one sends a normal request tagged with the link; it is never auto-accepted (builds on LC-05).
  - **Requests:** sent requests can be cancelled and expire after 30 days, enforced by a date check in the client and rules.
  - **Block screen** explains its effects; blocking a Club host leaves their Clubs (LC-18).
  - **Group invites (SEC-17):**
    - An admin adds to `invited: []`; the person accepts (moves into `members`) or declines.
    - Messages are hidden until they accept.
    - The last admin must hand over before leaving.
  - **Chats:** a failed message keeps its text with a retry (LC-21).
  - **Plans:** validation (SEC-08); a reminder via an `.ics` calendar file plus an in-app banner, because the free plan has no scheduled push; change and cancel notices.
- **Rules:**
  - `invites` collection
  - group `invited` list with accept/decline transitions
  - plan field validation
  - block checks on all of the above

### P5 · Clubs (F9) · 4.4.0
- **Screens:** F9-01 to F9-20.
- **Logic:**
  - **Discovery (SEC-04):** Clubs list only by area cell, showing approximate area, time, kind and counts.
  - **Exact details:** the meeting point and attendee names move to `huddles/{id}/private/detail`, readable only by people going and the host.
  - **Joining:** safety card (already live); waitlist (`waitlist: []`, promoted when someone leaves); host approve mode.
  - **Changes:** cancel with a reason notifies everyone; time changes notify going members; the venue lock is already live.
  - **After the Club:** a private check (thumbs, did the host show, report). Results go to the owner dashboard counts only.
  - Remove the fee text left in the footer (LC-16). Enforce the host limit of 3 upcoming Clubs in the rules.
- **Rules:** split huddle reads (public summary vs private detail); require a cell filter on list queries; waitlist transitions; `feedback` sub-docs, one per user per Club.
- **Data migration:** existing Clubs are short-lived (max 60 days). Ship the new shape, then let old ones expire; the old UI keeps reading the old fields until P8.

### P6 · Progress, challenges, couples, alerts (F6, F10, F11) · 4.5.0
- **Screens:** F6-01 to F6-16, F10-01 to F10-08, F11-01 to F11-08.
- **Logic:**
  - **Challenges:** `challenges/{id}` with creator, metric, target and dates. Members join only by accepting an invite. The leaderboard is computed from each member's share of daily totals (`challenges/{id}/scores/{uid}`, written by each member's own app).
  - **Streak passes:** earn 1 every 7 days, used automatically; shown on Home when used.
  - **Couples:** choose categories (built on v3.13.1 `share/`) with per-category switches, not just weight; couple streak.
  - **Alerts:**
    - Mute per type and per person; quiet hours, applied by the Worker before sending push.
    - Reminders that skip if you've already logged; they're local to the device.
    - Report outcome notices.
- **Rules:** `challenges` + `scores` (only members write their own score; invite and accept transitions).

### P7 · Safety, moderation, support (F13, F14) · 4.6.0
- **Screens:** F13-01 to F13-14.
- **Logic:**
  - **Safety centre:** helplines and the Grievance Officer.
  - **Reports:**
    - Report flow with extra reasons (LC-11).
    - Reports get `status` and `outcome`, set by the owner; the reporter sees a status timeline and gets a notice.
    - The owner queue sorts child-safety reports first and shows stored content, not the reporter's copy.
  - **Privacy checkup** wizard.
  - **Suspension:**
    - Disable the account in the Firebase console, then "Mark as suspended" writes `suspended/{uid}`.
    - The app shows the suspended screen, and the rules check `suspended` on write paths only, to keep reads cheap on the free plan.
  - Feedback contact off by default (LC-14).
- **Rules:** report status fields writable by the owner only; `suspended` collection readable by its owner; write paths deny when suspended.

### P8 · Clean-up (4.7.0)
- Make `ui4` the default, then remove the flag and the old UI code and classes.
- Run the full `ui-ux-pro-max` pre-delivery checklist on real phones: iPhone Safari and Android Chrome, largest text size, reduced motion, landscape and a screen reader.
- Update the status doc, Figma (mark shipped), CHANGELOG and help text.

## 4. Every release follows the same steps

1. `ux-designer` (Opus, max) confirms the screens and states against Figma and the spec.
2. `firebase-engineer` writes the rules changes **test-first** in `tests/rules/core.test.js`.
3. `pwa-engineer` builds the screens behind `ui4`; `qa-engineer` adds browser tests.
4. Gates, browser tests, then `/kinnfit-secure` (security, safety, privacy) with no blockers.
5. PR → checks → owner merges → deploy workflow publishes rules → owner uploads the site zip → live check → tag.
6. Beta testers use `ui4` for at least 3 days; then the area becomes default for everyone.

## 5. Bugs from the audit, by phase

| Phase | Bugs fixed |
|---|---|
| P0 | LC-01, LC-02, LC-17 |
| P1 | LC-08, LC-09, LC-10, LC-20 |
| P2 | LC-07, LC-12, LC-13 (SEC-06), LC-19 |
| P3 | LC-03, LC-04, LC-22, SEC-02 rules part, TS-14 |
| P4 | SEC-17, SEC-08, LC-18, LC-21 |
| P5 | SEC-04, LC-16, TS-09 follow-ups |
| P6 | LC-15 |
| P7 | LC-11, LC-14, SEC-16 |
| Done in v3.13.1 | LC-05, LC-06 (SEC-11) |

## 6. Free-plan (Spark) adjustments

| Design item | Problem on the free plan | How the plan does it instead |
|---|---|---|
| "Log out everywhere" / device list | The client can't list or revoke sessions | Show this device; changing the password signs other devices out |
| Plan and Club reminders by push | No scheduled server jobs | `.ics` calendar file, in-app banner, local device reminders |
| Challenge leaderboards | No server aggregation | Each member's app writes its own daily score doc; rules stop writing others' scores |
| Report outcome to reporter | No server trigger | The owner sets the status in the dashboard; the reporter's app shows it and posts a notice |
| Suspension | No Admin SDK | Firebase console disable + a `suspended/{uid}` doc |
| Photo moderation | Needs paid vision API | Photos stay limited (1-to-1 chats, crew posts) with report and remove |
| Quota | 50k reads, 20k writes a day | Rules checks are cached per request; P5 cell filter and P2 audience docs are sized for this; owner dashboard shows usage |

## 7. Risks and how they're handled

| Risk | Mitigation |
|---|---|
| Breaking the live app during a big change | `ui4` flag, additive data, one area per release, rollback = deploy previous tag |
| Old cached clients vs new rules | Rules accept old and new shapes until P8; every rules change ships with tests for both |
| Quota spikes from new reads | Measure reads per screen in P0 tests; owner dashboard alert at 70% |
| Design drift from Figma | `ux-designer` sign-off per phase; screenshots compared at 375 px light and dark |
| `app.js` merge conflicts | Module split in P0 before any area work |

## 8. Owner decisions needed before starting

1. Confirm the new look and navigation (Figma `00 · Design system` and F2).
2. OK the beta group for `ui4` (who, and how many).
3. Agree there's no account-deletion grace period on the free plan (spec §8).
4. Agree reminders use calendar files and in-app notices (no scheduled push).
5. Name a Grievance Officer contact address (for example `grievance@kinnfit.com` via Cloudflare Email Routing).
6. Fill `docs/PRD.md` user stories, or let the product-manager agent draft them from this plan.

## 9. Go-live checklist (collected during the build)

| # | Step | Who | Added |
|---|---|---|---|
| 1 | Grant **Cloud Datastore Index Admin** to `github-deploy@kinn-d90ff` (the deploy now publishes `firestore.indexes.json` too) | Owner or Claude in the console | P2 |
| 2 | Run the deploy workflow (publishes rules + indexes) **before** testing posting on the preview, because new posts carry `aud` | Owner | P2 |
| 3 | Test a real password change with a test account on the preview (REST path, ADR 0001) | Owner + Claude | P1 |
| 4 | Expect everyone to see the re-consent screen once (TERMS_VERSION 2026-11-30) | Info | P1 |
| 5 | For about a week, friends won't see pre-4.0 posts until each owner opens the new app, which tags their old posts `aud: crew` | Info | P2 |
| 6 | Old cached apps can't send notifications until they update (new id format) | Info | P2 |
| 7 | The deploy also publishes the new daily-log rules (types and size caps on `users/{uid}/days` plus the private `users/{uid}/routes` collection). Publish before testing logs on the preview. Cached 3.x apps keep working (old shapes pass) | Owner (deploy workflow) | P3 |
| 8 | Decide the weigh-in confirm limits (placeholder: 3 kg or 5 percent, `WEIGHT_JUMP` in `src/ui4/log.js`) | Owner | P3 |
| 9 | Runs saved before 4.0 keep their untrimmed route in the day log. Decide whether to leave them, or add a one-off clean-up in P8 | Owner | P3 |
| 10 | Real-phone checks before go-live: location prompt and blocked flow on iPhone Safari (Home Screen app) and Android Chrome, Wake Lock while tracking, vibration and sound at the end of rest, a workout resumed after the app is swiped away, logs queued in airplane mode and uploaded after | Owner + Claude | P3 |
| 11 | The deploy also publishes the P4 rules (invites, request expiry and decline, group invites, plan checks, message replies and reactions). **Cached 3.x apps can no longer add people to a group directly** (the old admin-add is closed on purpose, SEC-17); they can still chat, send requests and join Clubs | Owner (deploy workflow) | P4 |
| 12 | Test on the preview with two real test accounts: send a request from an invite link and accept it; invite to a group and accept; block a Club host; download a plan .ics on iPhone and Android and check the alarm | Owner + Claude | P4 |
| 13 | Scan the "My code" QR with a real phone camera (verified only by an independent decode in tests, not a camera) | Owner | P4 |
| 14 | Decide: the public/crew card split (US-034 AC3), the ended flag for "End group" (PRD question 10), and a rules-side 20-requests-a-day counter | Owner | P4 |
| 16 | The deploy also publishes the P5 rules and the new huddles index (cell, v, when). **Cached 3.x apps can no longer create or discover Clubs** (SEC-04 closed on purpose); old Clubs stay usable for their people until they expire (60 days at most). Publish rules and indexes before testing Clubs on the preview | Owner (deploy workflow) | P5 |
| 17 | Test Clubs on the preview with three real test accounts: host, join (exact spot appears), full then waiting list and promotion, approve mode, edit time and cancel notices, Club chat, after-Club answer; check a phone location prompt and blocked flow | Owner + Claude | P5 |
| 18 | The push Worker may read `huddles/{id}.going` for hjoin, hok and hask messages; new Clubs have no going list on the public document. Ask the cloudflare-engineer to read the private detail or use the notice text | Owner + cloudflare-engineer | P5 |
| 19 | Decide: host stats (Clubs hosted) on the Club page need a counter that does not exist yet; the Club note is always members only; Share link and Remind me were not built (the .ics carries a 1 hour alarm) | Owner | P5 |
| 21 | The deploy also publishes the P6 rules (challenges, scores, chalslots, chal_* notices, the rd flag on notices, per-category couple sharing with paused and fcats, partner_end). **Cached 3.x apps keep working with their old share shape** (weight-only cats, all four other categories shared). Publish before testing challenges and couples on the preview | Owner (deploy workflow) | P6 |
| 22 | Ask the cloudflare-engineer to apply `docs/worker-alerts-patch.md` (read `alerts` from /sub and /status: muted people, quiet hours, pause, type switches; optional chal push). Not deployed; until then mutes by type work through the old `off` list, but per-person mute, quiet hours and pause do nothing on the phone | Owner + cloudflare-engineer | P6 |
| 23 | Test on the preview with three test accounts: create a challenge, invite, accept from Alerts, see the leaderboard after logging, leave, end; link as partners with different switches, turn weight off and check the partner no longer sees it, pause, unlink; mute a person and check quiet hours with the Worker patch live | Owner + Claude | P6 |
| 24 | Decide: the 30-day cool-off and 14-day request expiry for partner links (P6-01), whether a creator may remove a challenge member (P6-04), and whether the one-year Progress range (reads up to 185 older logs once) is acceptable for quota | Owner | P6 |
| 25 | The deploy also publishes the P7 rules (typed reports with status and outcome set only by the owner, `report_update` notices, `suspended/{uid}`, the suspension check on posts, comments, reactions, chats, messages, plans, requests, Clubs, challenges and notices, owner read-by-id of a reported item, the challenge `nope` list). **Cached 3.x apps keep reporting** (an old report with no status still passes; its `at` must be the server time, which they send). A suspended person on a 3.x app gets errors, not the suspended screen. Publish before testing reports on the preview | Owner (deploy workflow) | P7 |
| 26 | Decide and set: the Grievance Officer address (`GRIEVANCE_EMAIL` in `src/ui4/safety.js`; until it is real the Safety centre shows a marked placeholder and the contact address from `config.js` is the fallback), check the helpline numbers there (112, 1930, 1098, 181, 14416), and confirm the owner may open one reported item by its id (P7-01). Do this before go-live | Owner | P7 |
| 27 | Test on the preview with three test accounts: report a post and a profile (a child-safety reason shows the 112 and 1098 panel), follow it in My reports, work the owner queue (child safety first, Check stored content, Action taken sends the reporter a notice in Alerts), report a challenge member and remove one as the creator, run the Privacy checkup, then disable a test account in the Firebase console and Mark as suspended: the suspended screen, Download my data and Delete my account must work, then lift it | Owner + Claude | P7 |
| 28 | Suspension runbook: Firebase console > Authentication > find the user id > Disable account, then Owner dashboard > Report queue > review > Mark as suspended. To lift: Enable account, then Lift the suspension. Disabling alone ends their session within about an hour; the marker stops new posts, messages and joins at once and shows the suspended screen the next time the app opens or within about 20 minutes | Owner | P7 |
| 29 | Quota: every app open reads `suspended/{me}` once (and again at most every 20 minutes while the app is in front); each checked write adds one rules lookup. Watch the dashboard usage after go-live (P7-04) | Owner | P7 |
| 15 | Upload the v4.0.0 site zip, check live, tag v4.0.0 | Owner + Claude | Plan |