# Product Requirements: KinnFit v4.0.0

_Owner: product-manager. Status: draft for owner review, 30 Nov 2026. Baseline: live v3.13.1._
_Sources: `docs/REDESIGN-PLAN.md` (release model, phases), `docs/UX-LIFECYCLES.md` (lifecycles, screen IDs), `docs/REDESIGN-4.0.md` (Figma guide), `docs/STORE-READINESS.md`, `bugs/BUGS.md`._

**How to read this file.** Stories are grouped by feature area F1-F15. Screen IDs (for example F9-05) are the stable IDs in `docs/UX-LIFECYCLES.md`. The Figma file numbers some extra screens differently (for example re-consent is F1-18 in the spec and F1-21 in Figma); the spec IDs win. "Closes" lists the bug IDs a story fixes (a story is done only when the bug's test passes). "Rules" = needs a `src/firestore.rules` change, so the release summary must say "Rules publish needed: yes". Priority is MoSCoW for the single v4.0.0 release.

## Problem

Adults in India who want to get fitter usually track in one app, chat in another and meet people through a third. Tracking alone is easy to drop, and the social options carry real risks: strangers who can force a friendship, meetups that publish a home address, health data shared more widely than people realise, and no clear way to report abuse or learn what happened. Live v3.13.1 fixed the worst of this, but an audit (22 lifecycle bugs LC-01 to LC-22, open SEC/TS/PR items) found gaps in consent, safety, accessibility and data accuracy. Store review (Apple 1.2/4.2, Play UGC and child-safety policies) also requires visible, working safety tools.

## Goals

1. **Private by default, shared by choice.** Nothing is posted, shown or shared that the person did not choose. No dark patterns.
2. **Social that is safe.** Friendship, group, Club and couple links need consent from both sides; blocking and reporting work everywhere; reporters see an outcome.
3. **Fast, accurate tracking** of food, workouts, runs, water, sleep and weight for any date, offline-first.
4. **One consistent, accessible design** (Figma redesign, 157 spec screens, light and dark, 44 px targets, WCAG 2.2 AA, pinch-zoom allowed).
5. **Stay on the free plan:** Firebase Spark and Cloudflare free tier only.
6. **Ready for store review** (Android first, then iOS) by closing the blockers in `docs/STORE-READINESS.md` that belong to the web app.

## Target users

All users are adults aged 18 and over, living in India (English UI; Indian foods, units and helplines).

| Persona | Goal | Context | Key frustration |
|---|---|---|---|
| **Asha, 27, office worker** (Bengaluru) | Build a habit with friends | Logs meals and walks on the phone, uses WhatsApp for plans | Trackers feel lonely; wants cheering without being watched |
| **Rohan, 31, gym regular** | Log sets fast, see PRs, run with a crew | Trains 4 days a week, hosts a Sunday run | Apps that auto-post his numbers or lose a workout when the app closes |
| **Meera, 36, privacy-careful beginner** | Lose weight without exposure | Shares only with 2 close friends; shy about weight | Not knowing who sees what; fear of strangers and pressure |
| **Karan and Divya, couple** | Support each other's goals | Share a phone plan and routines | All-or-nothing sharing; no easy way to stop |
| **Owner/moderator (Pranil)** | Keep the community safe, alone, on the free plan | Reviews reports in the owner dashboard | No queue, no timers, no suspend path in-app |

## Non-goals (v4.0.0)

- **No teen mode or under-18 accounts.** Under-18 sign-up is blocked with a neutral screen.
- **No paid services and no Cloud Functions** (stay on Spark). Anything needing a server job is done in the client, in rules, or by the owner from the dashboard.
- **No Club fees, payments or payment text.** Clubs are free.
- **No women-only (or any gender-gated) Clubs**; the app cannot verify sex.
- **No photos in group chats**; photos stay in 1-to-1 chats and crew-only posts (no image moderation on Spark).
- No People nearby (retired), no contact-book upload, no ads, no public leaderboard.
- No grace period before account deletion; deletion is immediate, preceded by export and "Take a break" (owner to confirm, see Open questions).
- No scheduled push reminders; reminders use in-app banners, calendar files (.ics) and local device notifications.
- No native Android/iOS store builds in this release (P9 follows after go-live); no tablet or landscape layouts; no Health Connect or HealthKit import.
- No automatic photo moderation, no ID or gender verification, no in-app suspension (owner uses the Firebase console plus a `suspended/{uid}` marker).

## Success metrics

KinnFit has no product analytics today (Cloudflare Web Analytics is blocked by CSP, CSP-03). Metrics must come from aggregate counts the owner dashboard can compute from Firestore without per-user tracking, or from a measured beta. Targets below are proposals for the owner to confirm; baselines are not yet measured.

| Metric | Definition | Target (proposed) |
|---|---|---|
| Activation | Share of verified sign-ups who finish setup and log one food, workout or activity within 48 h | 60% |
| D7 retention | Share of a sign-up week's accounts with at least one log or app-open on day 7 (+/- 1 day) | 35% |
| D30 retention | Same, day 30 (+/- 3 days) | 20% |
| Weekly active crews | Crews of 3 or more mutual friends where at least 2 members logged or reacted in the week, as a share of accounts with 3+ friends | 30% |
| Club attendance | "Went" answers divided by members who answered the after-Club check (F9-17), over ended Clubs | 60%, with at least 40% of members answering |
| Report response time | Share of reports acknowledged (status `received` shown to reporter) instantly and moved out of "received" by the owner within 24 h; child-safety reports always within 24 h | 95% within 24 h, 100% for child safety |
| Safety | Reports resolved within 15 days (policy promise) | 100% |
| Quality gate | Browser smoke tests, rules tests and gates pass; zero open Must bugs at go-live | Pass |
| Free-plan headroom | Peak daily Firestore reads against the 50,000 limit | Under 70% (owner alert at 70%) |
| Accessibility | No script blocks zoom; all tap targets at least 44 px; text contrast at least 4.5:1 in light and dark | 100% of checked screens |

## User stories and acceptance criteria

Common rules for every story (not repeated): all tracking works offline; actions that need the server show "Needs internet" when offline and keep entered values; every list has empty, loading, error and offline states; blocked people (either direction) are removed from lists and cannot contact the user (P9).

---

### F1 Auth and onboarding

### US-001: Create an account with a neutral age gate
Must. Screens F1-02, F1-03, F1-04, F1-06. Closes: F1-G1 (TS-05 client side), LC-17 (nearby leftovers at login). Rules: no (full-date 18+ check already live).
As a new adult user, I want a short three-step sign-up so that I can join without confusion.
- AC1: Given I am on F1-03/04, when I enter an email already in use, then I see an inline error under the field with a link to log in or reset, and my other values are kept.
- AC2: Given I enter a date of birth under 18 (full-date compare), when I continue, then I see F1-06 "KinnFit is for adults", no account is written, and sign-up is locked on this device for 24 h even if I go back and change the date.
- AC3: Given I am offline, when I open sign-up, then Continue is disabled with "Needs internet" and the welcome slides still work.
- AC4: Given I view F1-04, then no text hints the minimum age before the date is entered.

### US-002: Give separate, specific consent
Must. Screen F1-05 (opens F14-04 for "Read"). Closes: PR-04, TS-19 (follow-up), F1-G12. Rules: no.
As a new user, I want to agree to each purpose separately so that I know what I am consenting to.
- AC1: Given I reach F1-05, then three unticked boxes show: Terms and Guidelines (required, includes zero tolerance for abuse), health-log storage (required), product email (optional).
- AC2: Given either required box is unticked, when I look at Create account, then it is disabled; ticking both enables it and the optional box stays untouched.
- AC3: Given I tap "Read", then the document opens inside the app with a back button and my ticks are kept.
- AC4: Given account creation succeeds, then the terms version and each consent choice are stored with the account.

### US-003: Verify my email
Must. Screen F1-07. Closes: F1-G11. Rules: no.
As a new user, I want clear verification so that I can unlock social features.
- AC1: Given I tapped the link in my inbox, when the app next checks (about every 4 s), then it continues to setup without a manual refresh.
- AC2: Given I tap Resend, then a 60 s countdown disables the button and a confirmation shows; Firebase throttling shows "Too many tries. Wait a few minutes."
- AC3: Given I tap "Change email", then I return to F1-03 with the email kept.
- AC4: Given I am unverified, when I open any social feature (crew, chats, Clubs), then I see a verify-email gate; tracking still works.

### US-004: Log in, reset password, and see a suspended state
Must. Screens F1-08, F1-09, F1-10. Closes: LC-20, F1-G4. Rules: no.
As a returning user, I want to log in or recover access, and understand if my account is blocked.
- AC1: Given wrong credentials, when I log in, then I see "Email or password is wrong" inline, with no hint of which one.
- AC2: Given I request a reset for any email, then the same neutral message appears whether or not an account exists (no enumeration), and Resend waits 60 s.
- AC3: Given my account is disabled in the Firebase console, when I log in, then F1-10 "This account is suspended" shows the Grievance Officer contact and Log out, not a raw error code.
- AC4: Given a deletion was interrupted, when I log in, then F1-10 offers "Finish deleting".

### US-005: Set up targets and privacy without hidden defaults
Must. Screens F1-11 to F1-17. Closes: LC-07 (copy), LC-17, F1-G7, F1-G10, F1-G13. Rules: no.
As a new user, I want setup that uses only what I tell it so that my targets and privacy are right.
- AC1: Given I am in setup, then a step counter ("Step 2 of 5"), Back and resume-where-I-left are available, and name and date of birth are never asked again.
- AC2: Given F1-12, then height, weight and activity start empty; sex offers "Prefer not to say" (average formula); height outside 120-230 cm or weight outside 30-300 kg shows an inline error.
- AC3: Given F1-13, when I type a username, then availability is checked live; reserved names (admin, kinnfit, support) and invalid characters are refused with a reason.
- AC4: Given F1-14, then Private account is on, birthday is off, workout sharing is "Ask each time", and "Food and weight numbers are always private" is stated.
- AC5: Given F1-15 and I deny notifications, then setup continues and the copy points to Settings.
- AC6: Given F1-16, then the starter challenge switch is off and nothing is posted automatically; welcome copy does not claim friends "never see the numbers".

### US-006: Accept updated terms
Must. Screen F1-18. Closes: LC-10, F1-G5. Rules: no.
As an existing user, I want to review changed terms so that my consent stays valid.
- AC1: Given my stored terms version differs from the app's, when I log in, then F1-18 shows a three-line summary and I cannot reach the app until I tick and tap "Agree and continue".
- AC2: Given I choose Log out, then no data changes and the prompt returns at next login.
- AC3: Given I am offline, then Agree is disabled with "Needs internet".

---

### F2 Home feed and stories

### US-007: See my crew's activity on Home
Must. Screen F2-01. Closes: LC-17 (stale nearby copy), F2-G7, F2-G10. Rules: no.
As a user, I want one feed of what my crew chose to share.
- AC1: Given I have no friends, then I see "Your crew starts here" with Add friends and Share my @username; no mention of nearby.
- AC2: Given I have friends but nothing new, then I see "Quiet day"; the "Missing from the crew" inactivity broadcast does not exist anywhere.
- AC3: Given the feed fails to load, then I see "Couldn't load your feed. Try again." with Retry; offline shows cached items and "Needs internet" on react and comment.
- AC4: Given filter chips All / Wins / Workouts, when I pick Workouts, then only workout items show.

### US-008: Share a win only when I choose
Must. Screens F2-05, F2-06, F2-11. Closes: LC-07, F2-G1, F2-G9. Rules: yes (audience and number fields).
As a user, I want explicit control over every share so that nothing is posted silently.
- AC1: Given I finish a workout, run, PR or level, when my setting is "Ask each time", then I am offered "Share with your crew" and Not now keeps it private; "Never" never offers; "Always" posts with numbers hidden unless I chose "Show numbers".
- AC2: Given the composer, then it shows the audience chip ("Crew" lock; "Public" only on public accounts) and photos are always crew only; closing with text asks "Discard this post?".
- AC3: Given a post fails, then the form and text are kept with Retry; offline offers "Save without posting" only.
- AC4: Given "Include my invite link" is off by default, when I turn it on, then the link is an expiring token (US-036), never my permanent friend code.
- AC5: Given the camera or photos are blocked, then I can still post without a photo and see "How to allow".

### US-009: Watch stories with control
Must. Screens F2-02, F2-03. Closes: LC-12, F2-G3, F2-G4. Rules: no.
As a user, I want stories I can pause and mute.
- AC1: Given a story is playing, then a visible Pause button, press-and-hold pause and progress bars exist; with reduced motion on, stories never auto-advance.
- AC2: Given I reply in the footer, then it is sent as a DM (so block and report apply).
- AC3: Given I choose Mute Asha's stories, then they disappear with an Undo snackbar and Asha is not told.
- AC4: Given my own story with comments, when I tap Delete, then a confirm states "Its 3 comments will be deleted too."; a removed story shows "This story was removed."

### US-010: React and comment safely
Must. Screens F2-07, F2-08. Closes: LC-19, F2-G6, F2-G8. Rules: no.
As a user, I want reactions and comments that behave predictably.
- AC1: Given I react and the write fails, then the emoji rolls back and "Couldn't react. Try again." shows.
- AC2: Given I delete my comment, then it is hidden at once with Undo for 8 s before it is committed; a post owner can delete others' comments the same way.
- AC3: Given a comment contains a filtered word, then it is refused with an inline message and my text is kept.
- AC4: Given a comment is from a blocked person, then it is collapsed with "Show".
- AC5: Given Seen by on my own post, then times show correctly (no "NaN").

### US-011: Use one menu on every post
Must. Screen F2-04. Closes: F2-G4, F2-G11. Rules: no.
As a user, I want Mute, Report and Block on others' posts, and Edit/Delete on mine.
- AC1: Given someone else's post, then the menu offers Mute, Report post, Block; Report opens F13-01.
- AC2: Given my own post, when I Delete, then it disappears with Undo for 8 s and is committed afterwards (comments included).
- AC3: Given a deep link to a deleted post, then I see F15-06 "no longer available" with a way back.

### US-012: Send shout-outs and nudges with consent
Should. Screens F2-09, F2-10. Closes: F2-G10. Rules: no (cap is per account in the client).
As a user, I want to cheer a friend without nagging.
- AC1: Given a friend who allows nudges, when I nudge, then it sends once; a second nudge to the same friend the same day shows "You nudged Asha today. Try again tomorrow." even from another device.
- AC2: Given a friend who turned nudges off or blocked me, then the Nudge action is absent.
- AC3: Given I send a shout-out, then I get "Shout-out sent to Asha."; offline disables it.

---

### F3 Food logging

### US-013: Log anything from one sheet
Must. Screen F3-01. Closes: none (navigation). Rules: no.
As a user, I want one Log button so that I can log food, workout, run, weight, water, sleep or a win.
- AC1: Given I tap the centre Log button, then F3-01 opens with seven tiles over the current tab.
- AC2: Given a workout or run is in progress, then its tile reads "Back to your workout/run".
- AC3: Given I am offline, then tracking tiles work and the Share a win tile shows "Needs internet".

### US-014: Log food for the day I am viewing
Must. Screens F3-02, F3-03, F3-04. Closes: LC-03, LC-04, F3-G3, F3-G4. Rules: no.
As a user, I want every food action to use the date on screen so that past and planned days are correct.
- AC1: Given I view Tue 26 Nov, when I add a dish from search, then it is saved to 26 Nov, the sheet title reads "Lunch, Tue 26 Nov", and today's log is unchanged.
- AC2: Given a past or planned day, when I remove an item, then that item is removed from that day's log with Undo for 8 s.
- AC3: Given I tap a logged item, then F3-04 opens in edit mode to change quantity or meal.
- AC4: Given no match for "khichdi bowl", then "Add it yourself" opens the custom form with the name prefilled; the search field has a visible label.
- AC5: Given I am offline, then logging works and the header shows a sync state.

### US-015: Copy meals and manage my own dishes
Should. Screens F3-05, F3-06, F3-07. Closes: F3-G7. Rules: no.
As a user, I want to repeat meals and keep custom dishes.
- AC1: Given Copy meals with yesterday empty, then "Nothing logged on Mon 25 Nov." shows and Copy is disabled.
- AC2: Given I copy 6 items, then they land on the chosen date and one Undo reverses all of them.
- AC3: Given a custom dish with kcal outside 1-4,999 or no name, then an inline error shows and the dish is not saved.
- AC4: Given I delete a custom dish, then it leaves search with Undo and past logs keep it.

### US-016: Log water and sleep for the right day
Should. Screens F3-08, F3-09. Closes: F3-G5. Rules: no.
As a user, I want water and sleep without guessed values.
- AC1: Given Sleep, then the field is empty (no 7 h guess), defaults to "Last night", and values outside 0-14 h show an inline error.
- AC2: Given Water, then I can set today or yesterday; the counter stops at 20 and shows a check at goal (not colour alone).
- AC3: Given Clear on sleep, then the entry is removed.

### US-017: Validate daily-log data in the rules
Should. Screens: none (data integrity). Closes: SEC-02 (rules part). Rules: yes.
As the owner, I want the server to reject malformed daily logs so that stored data cannot carry scripts or absurd values.
- AC1: Given a write to `days/{date}` with a non-numeric `water` or `sleep`, when it is sent, then the emulator rules test is denied.
- AC2: Given valid numbers within range, then the write is allowed, and a client built for v3.13.1 can still write its old shape.

---

### F4 Gym workouts

### US-018: Start and manage routines
Must. Screens F4-01, F4-07. Closes: LC-22, F4-G1, F4-G2. Rules: no.
As a lifter, I want to start fast and keep routines.
- AC1: Given Workout home, then "Start empty workout", "Repeat last", routines with last-done date and "Log a past workout" show.
- AC2: Given I have 30 routines and save another, then I see "You can keep 30 routines. Delete one to add another." and nothing is dropped.
- AC3: Given I delete a routine, then it disappears with Undo; with no routines I see "Save your routine, like Push day, and start it in one tap."

### US-019: Log sets and never lose an active workout
Must. Screen F4-02. Closes: F4-G5. Rules: no.
As a lifter, I want my workout to survive closing the app.
- AC1: Given I have logged 3 sets and close or reload the app (or the day changes), when I reopen it, then the workout is still active with elapsed time and sets, and a banner shows on Home.
- AC2: Given a weighted exercise with 0 kg, when I log a set, then "Add the weight you lifted." shows inline.
- AC3: Given I beat my best, then a "New best" badge shows, confetti runs only if reduced motion is off, and nothing is posted.
- AC4: Given I tap Back, then the workout keeps running and the screen says "Tap Finish to end it"; Discard needs a confirm that states how many sets will be deleted.
- AC5: Given a set or exercise row, when I delete it, then it goes with Undo.

### US-020: Rest timer I can rely on
Should. Screen F4-05. Closes: F4-G7. Rules: no.
As a lifter, I want a rest timer that tells me when it ends.
- AC1: Given I log a set, then the rest pill starts and -15, +15 and Skip work.
- AC2: Given the timer ends in the foreground, then it vibrates and plays a sound if enabled, and shows "Rest done. Next set."
- AC3: Given reduced motion, then digits only (no animated ring).
- AC4: Given the app is in the background on the web, then the screen warns "Keep KinnFit open to hear the timer."

### US-021: Finish with a summary and a share choice
Must. Screen F4-06. Closes: F4-G3, F4-G6, LC-07. Rules: no.
As a lifter, I want a recap before anything is shared.
- AC1: Given I tap Finish with sets logged, then I see duration, exercises, sets, volume and PRs, and a share block following my setting; the session stores start and end time.
- AC2: Given Finish with 0 sets, then "End without saving?" is asked.
- AC3: Given sharing is posted and the post fails, then the workout is still saved and "Share" can be retried; offline disables sharing.
- AC4: Given "Save as routine", then it respects the 30 limit (US-018).

### US-022: Log past workouts and browse history
Should. Screens F4-03, F4-04, F4-08, F4-09, F4-10. Closes: F4-G4, F4-G8. Rules: no.
As a lifter, I want to add a forgotten workout and review progress.
- AC1: Given "Log a past workout", then I pick a date and start time, no timers run, and the session saves on that date (not today).
- AC2: Given an exercise with under 4 sessions, then stat cards replace the chart; Remove from my list has Undo.
- AC3: Given History with no sessions, then "Your workouts will show here."
- AC4: Given the timer or warm-up, then reduced motion removes animated figures.

---

### F5 Activities and runs

### US-023: Quick-log any activity
Must. Screen F5-01. Closes: F5-G8. Rules: no.
As a user, I want to log a walk or class after the fact.
- AC1: Given kind, duration chips (15/30/45/60) and a start time, when I Add, then the activity saves on that date with an Undo.
- AC2: Given a duration outside 5-600 min or a start in the future, then an inline error shows and nothing saves.
- AC3: Given offline, then it saves on the phone and syncs later.

### US-024: Start GPS tracking with a clear permission flow
Must. Screens F5-02, F5-03. Closes: F5-G4, F5-G5. Rules: no.
As a runner, I want to know why location is needed and still track if I decline.
- AC1: Given location is not yet allowed, when I tap Start, then the primer explains "only while you track" before the system prompt.
- AC2: Given I deny or it is blocked, then I see platform steps and "Track time only", which still records a timed activity.
- AC3: Given GPS is weak, then the accuracy chip says "Weak GPS. Wait a moment or start anyway."
- AC4: Given "Keep screen on" (on by default), then the Wake Lock is requested while tracking.

### US-025: Track live and finish safely
Must. Screens F5-04, F5-05. Closes: F5-G1, F5-G2. Rules: no.
As a runner, I want a reliable live screen and no accidental finish.
- AC1: Given a live run, when I press Back, then tracking continues with "Your run is still going. Tap Finish to end it."
- AC2: Given I tap Finish, then "Finish your run? 5.2 km in 31:08" with Finish / Keep going appears.
- AC3: Given a run under 60 m (skipping under 15 s), then I can "Save as timed activity" or Discard; nothing is dropped silently.
- AC4: Given GPS is lost, then "GPS signal lost. Still timing." shows; given offline, the route is still recorded and the map says "unavailable offline".
- AC5: Given Lock is on, then taps are ignored until "Hold to unlock".

### US-026: Keep routes private and trimmed
Must. Screens F5-06, F5-07, F5-08. Closes: TS-14, F5-G3, F5-G6. Rules: no (partners lose route access via US-056).
As a runner, I want my home address protected.
- AC1: Given a saved run with route privacy 200 m (or 500 m), then the stored shareable route excludes the first and last 200 m (500 m) and the untrimmed path is not stored for sharing.
- AC2: Given I delete an activity, then it goes with Undo for 8 s.
- AC3: Given I share the run, then the shared map uses the trimmed route only and follows my sharing setting.
- AC4: Given the map fails, then the stats show without it.

### US-027: Add a badge to a photo without dragging
Could. Screen F5-09. Closes: F5-G7 (WCAG 2.5.7). Rules: no.
As a user, I want to place a stats badge by buttons as well as by drag.
- AC1: Given the editor, then move, Smaller, Bigger and corner-preset buttons exist, each 44 px.
- AC2: Given "Post to story", then a line says "Only your crew will see it" and I confirm.
- AC3: Given an oversized image, then an error shows and nothing is posted.

---

### F6 Progress and goals

### US-028: See today at a glance
Must. Screen F6-01. Closes: F6-G8. Rules: no.
As a user, I want one daily dashboard.
- AC1: Given Today, then four rings show numbers and text (for example "1,240 of 1,850-2,050 kcal"); over target is stated in text, not colour only.
- AC2: Given nothing is logged, then "Start with breakfast or a walk." shows.
- AC3: Given a tip card, when I tap "Not helpful", then it is replaced.
- AC4: Given a past day, then each section's quick action logs to that day.

### US-029: Review progress over any range
Should. Screen F6-02. Closes: F6-G3. Rules: no.
As a user, I want 7 days to 1 year of trends.
- AC1: Given the range selector, then 7 days, 30 days, 90 days and 1 year work for Activity, Gym and Calories.
- AC2: Given any chart, then a one-sentence summary and "Show as table" exist; fewer than 4 points show stat cards.
- AC3: Given older data fails to load, then "Couldn't load older logs. Try again." shows; offline shows cached data.

### US-030: Log, edit and delete weigh-ins for any date
Must. Screens F6-03, F6-04. Closes: F6-G1, F6-G2. Rules: no.
As a user, I want an accurate weight history.
- AC1: Given Add weigh-in, then the kg field is empty (no value-looking placeholder) and accepts 30-300 with a decimal; otherwise "Enter your weight in kg between 30 and 300, for example 72.4."
- AC2: Given I pick a past date that already has a weigh-in, then "Replace 72.8 kg on 24 Nov?" is asked.
- AC3: Given I delete a weigh-in, then Undo shows; a change of more than a set threshold from the last entry asks me to confirm (threshold set in design).

### US-031: Understand and edit my targets
Must. Screens F6-05, F6-06. Closes: F6-G6. Rules: no.
As a user, I want safe, explained targets.
- AC1: Given Plan and targets under You > Goals, then "How this is calculated" and "These are estimates, not medical advice" show.
- AC2: Given inputs that would give calories below the safe minimum, then the app blocks that target and explains why.
- AC3: Given Edit body and goal, then a live preview shows the new target before Save; unsaved edits ask "Discard changes?".

### US-032: Join challenges without being posted or ranked
Should. Screens F6-07, F6-08. Closes: F6-G4, F6-G5. Rules: no.
As a user, I want challenges and a leaderboard on my terms.
- AC1: Given I clear a level, then F6-08 offers Share with crew / Not now; nothing posts automatically.
- AC2: Given "Show me here" is off (default follows my workout-sharing choice), then I am absent from the crew leaderboard and the caption says "Only your crew sees this leaderboard."
- AC3: Given a blocked person, then they never appear on my leaderboard.

### US-033: Starter challenge, birthday goal and weekly recap
Could. Screens F6-09, F6-10, F6-11. Closes: LC-17, F6-G7. Rules: no.
As a user, I want optional motivation features.
- AC1: Given the starter challenge card, then it is opt-in, tasks are healthy only (no "check notifications" or nearby tasks), and Stop has Undo.
- AC2: Given no date of birth, then the birthday goal says "Add your date of birth in Edit profile to use this."
- AC3: Given a quiet week, then the recap says "A lighter week. Rest counts too."; "Turn off recaps" works.

---

### F7 Crew

### US-034: Find a friend by exact @username
Must. Screens F7-02, F7-03. Closes: F7-G3, F7-G4. Rules: yes (public/crew card split).
As a user, I want to add people on purpose.
- AC1: Given an exact @username, then a preview shows avatar (photo only if public or a friend), first name, @username, member since and mutual friends, with Send request.
- AC2: Given an unknown name, or a person who blocked me or whom I blocked, then both show "No one has @asha_runs. Check the spelling."
- AC3: Given a private account that is not my friend, then streak, minutes, last-active time and birthday are not readable by me (rules test).
- AC4: Given I have sent 20 requests today, then "You've sent 20 requests today. Try again tomorrow." shows and the rules refuse a 21st.
- AC5: Given my own @username or an existing friend, then the result says so with no Send action.

### US-035: Handle requests with consent and cool-off
Must. Screen F7-06. Closes: F7-G2. Rules: yes.
As a user, I want to accept, decline or cancel requests.
- AC1: Given a received request, then I can Preview, Accept, Decline, Block or Report; Accept makes us friends and both see "You and Asha are now friends."
- AC2: Given I decline, then the sender sees nothing, and the rules refuse a new request from them for 30 days.
- AC3: Given a sent request, when I Cancel, then it disappears with Undo; unanswered requests expire after 30 days.
- AC4: Given I am offline, then Accept and Decline are disabled with "Needs internet".

### US-036: Invite by expiring link, never auto-friend
Must. Screen F7-07 (and the invite landing in F7-03). Closes: LC-05 (v3.13.1 fix kept and extended), F2-G9. Rules: yes (`invites/{token}`).
As a user, I want to invite someone without opening myself to strangers.
- AC1: Given I create a link, then I choose 24 h or 7 days, 1 or 5 uses, and "Accept automatically" is off by default; the list shows expiry and uses with Copy, Share and Revoke (Undo).
- AC2: Given someone opens a live link while signed in, then F7-03 shows "Asha invited you" and Add sends a normal request tagged with the link; nothing is added until it is accepted (or until the inviter made an auto-accept link).
- AC3: Given an expired, revoked, used-up or blocked-inviter link, then the visitor sees "This invite isn't available" and nothing is written; a request flagged `inv` without a valid token is refused by the rules (rules test).
- AC4: Given a signed-out visitor, then the link is remembered and offered after setup (US-005); the inviter is never auto-friended during sign-up.

### US-037: See and manage a friend
Must. Screens F7-04, F7-05. Closes: F7-G5, F7-G10. Rules: no.
As a user, I want one place for everything about a friend.
- AC1: Given a friend profile, then Message, Shout-out, Nudge (if allowed) and More show; stats appear only if the friend shares them ("Asha keeps her activity private.").
- AC2: Given I choose Remove friend, then the friend disappears at once with Undo for 8 s and the removal commits afterwards.
- AC3: Given a friend who is taking a break, then the profile shows "Asha is taking a break."

### US-038: Block with clear effects
Must. Screen F7-08. Closes: LC-18, F7-G6, TS-06 (group follow-up), F8-G11. Rules: yes (block checks on invites, group invites, plans, Club joins).
As a user, I want blocking to stop all contact everywhere.
- AC1: Given the block screen, then bullets explain the effects, "Also report Asha" and "Remove Asha from groups I admin" (on) are offered, and "Blocked Asha. Undo" shows after.
- AC2: Given I block a Club host, then I leave all their Clubs; given I block an attendee of a Club we both attend, then I am asked "You're both going to Sunday 5k. Leave the Club?"
- AC3: Given a blocked person's messages in a shared group, then they show as "Message from someone you blocked" with Show.
- AC4: Given a blocked person tries to send a request, invite, comment, reaction or Club join, then the rules deny it and I am not told.

### US-039: Crew home and birthdays
Should. Screens F7-01, F7-09. Closes: F7-G8 (area list moves to US-046). Rules: no.
As a user, I want to see my crew and celebrate birthdays.
- AC1: Given an empty crew, then "No crew yet. Add friends by @username or invite link." shows with three actions.
- AC2: Given a search with no match, then "No one in your crew matches 'ro'." shows; the search field is labelled.
- AC3: Given friends who share their birthday (off by default), then today and the next 14 days show, never the year, with Wish (sends a DM) then "Wished".

---

### F8 Chats and plans

### US-040: Reliable messaging
Must. Screens F8-01, F8-02, F8-03. Closes: LC-21, F8-G4, F8-G6, F8-G12. Rules: no.
As a user, I want my messages delivered or clearly retryable.
- AC1: Given I send a message and it fails, then the text stays visible with "Not sent. Tap to retry" and is not lost.
- AC2: Given I am offline, then messages queue with a clock ("Sends when you're back online") and send in order when back.
- AC3: Given we are no longer friends, then a banner replaces the composer and old messages stay readable.
- AC4: Given a draft, then it is kept per chat; no chats shows "Message a friend or start a group."

### US-041: Message actions and safer DM photos
Should. Screens F8-04, F8-05. Closes: F8-G3, F8-G5, F8-G10. Rules: no.
As a user, I want clear control over messages and photos.
- AC1: Given my message, when I choose Delete for everyone, then a confirm states "Asha won't see this message anymore.", and an 8 s Undo precedes the commit.
- AC2: Given a photo I picked, then a preview with Send / Choose another / Cancel shows before it is sent; photos send only in 1-to-1 chats.
- AC3: Given an incoming photo, then it is blurred with "Tap to view" and Report.

### US-042: Groups by invite and accept
Must. Screens F8-06, F8-09. Closes: SEC-17, F8-G1. Rules: yes (`invited` list, accept and decline transitions).
As a user, I want to join groups only when I agree.
- AC1: Given I create a group, then I am the only member; chosen friends appear as Invited and see F8-09 with the inviter, member count and Accept / Decline / Block inviter.
- AC2: Given I have not accepted, then I cannot read the messages; after Accept I see only messages sent from then on (rules test).
- AC3: Given an invite older than 14 days, or revoked, then it is unavailable; a group has at most 20 pending invites and 30 members.
- AC4: Given a blocked inviter, then I never see the invite.

### US-043: Manage a group
Should. Screens F8-07, F8-08. Closes: F8-G2, F8-G3, F8-G11. Rules: yes (`ended` flag).
As an admin or member, I want safe group controls.
- AC1: Given I leave, then a confirm shows "You'll need a new invite to come back."; the last admin must name a new admin first.
- AC2: Given an admin removes a member, then a confirm shows and the person is told.
- AC3: Given an admin ends the group, then it becomes read-only for everyone.
- AC4: Given "Report group", then F13-01 opens for the group; photos are not available in groups.

### US-044: Plans with valid times and notices
Must. Screens F8-10, F8-11. Closes: SEC-08, F8-G7, F8-G9. Rules: yes.
As a member, I want plans that people can trust.
- AC1: Given the plan composer, when the time is more than 15 min in the past or more than 90 days ahead, then an inline error shows ("Pick a time from now on.") and the rules refuse the same values.
- AC2: Given a plan is created, edited or cancelled, then members get an alert; cancel needs a confirm and tells everyone going.
- AC3: Given "Add to calendar", then an .ics file downloads with the plan's time and place.
- AC4: Given I choose "Can't make it", then I am out with Undo; offline disables creating plans.

### US-045: See what is coming up and get reminded
Should. Screen F8-12. Closes: F8-G8. Rules: no.
As a user, I want one list of upcoming plans and Clubs.
- AC1: Given plans and Clubs I am going to, then they are grouped Today / This week / Later with Add to calendar.
- AC2: Given a plan starts within the reminder window while the app is open, then an in-app banner shows; no scheduled push is promised.
- AC3: Given nothing planned, then "Nothing planned yet. Make a plan in a chat or join a Club." shows.

---

### F9 Clubs

### US-046: Discover Clubs by area only
Must. Screens F9-01, F9-02, F9-03. Closes: SEC-04, F9-G1, F9-G12, F9-G15, F7-G8. Rules: yes (public summary vs private detail; cell filter required).
As a user, I want to find nearby Clubs without exposing anyone's exact location.
- AC1: Given Discover, then each card shows title, kind, day and time, approximate area, "about N km", spots left, host first name and join mode; no exact spot and no attendee names.
- AC2: Given a list query without an area filter, then the rules deny it; a public summary holds rounded coordinates (about 0.01 degrees).
- AC3: Given location is blocked, then F9-03 lets me pick from an India-wide area list; given the map fails, then I see the list ("The map didn't load.").
- AC4: Given nothing within 10 km, then "No Clubs within 10 km yet. Be the first." with Host; filters cover all 9 kinds; a blocked host's Clubs are hidden.

### US-047: Read a Club page and the safety card
Must. Screens F9-04, F9-05. Closes: LC-16, F9-G13. Rules: no.
As a user, I want to decide to join with the facts and safety advice.
- AC1: Given a Club I have not joined, then I see "Exact spot shared after you join", host stats, spots left and no fee text anywhere, including the footer.
- AC2: Given my first join on this account (not device), when I tap I'm in, then F9-05 shows five tips and 112 before the join completes; it can be re-read from the Safety centre.
- AC3: Given states full / started / cancelled / ended / removed, then the page says so and the action is disabled with a reason.

### US-048: Join, wait or be approved
Must. Screens F9-06, F9-13, F9-18. Closes: F9-G5, F9-G7. Rules: yes (waitlist transitions).
As a user, I want to join or ask to join and get an answer.
- AC1: Given an open Club with a spot, when I join, then I see the exact spot (map, Open in Maps, Copy), attendees (tap > Report, Block) and Add to calendar.
- AC2: Given approve mode, when I ask, then "Request sent" shows with Cancel; the host sees F9-13 and a decline tells me "Your request for Sunday 5k wasn't accepted."
- AC3: Given a full Club, then I can join a waitlist and am promoted when someone leaves, and told.
- AC4: Given I leave, then a confirm shows and Undo works for 8 s while a spot is free.
- AC5: Given a friend's invite link, then F9-18 shows "Asha invited you"; an unavailable Club shows "This Club isn't available."

### US-049: Chat with Club members
Should. Screen F9-07. Closes: F9-G6. Rules: no.
As a member, I want a members-only chat.
- AC1: Given I am a member, then I can message; non-members cannot read or write (rules test).
- AC2: Given any message, then More offers Report and Block; the host also gets Remove message.
- AC3: Given the Club ended 7 days ago, then the chat shows "This chat closed 7 days after the Club." and is read-only; text only, no photos.

### US-050: Host a Club safely
Must. Screens F9-19, F9-08 to F9-11. Closes: SEC-09 (host limit), F9-G2, F9-G8, F9-G14. Rules: yes (3 upcoming per host).
As a host, I want a guided flow that keeps me and guests safe.
- AC1: Given my first time, then F9-19 states Clubs are free, public and not for selling or homes, and I tick before continuing.
- AC2: Given the pin is at my current location, then "Is this a public place?" asks me to confirm; a preview chip shows "People see: Near Cubbon Park"; the pin can be moved with buttons as well as by drag.
- AC3: Given a start under 30 min ahead or over 60 days ahead, then an inline error shows; a name or note with payment words or filtered words is refused ("Clubs are free. Don't ask for payments.").
- AC4: Given I already host 3 upcoming Clubs, then Publish is blocked with a message and the rules refuse a 4th.
- AC5: Given my full name, then only my first name is public.

### US-051: Manage and edit my Club
Must. Screens F9-12, F9-14. Closes: TS-09 (follow-up), F9-G3. Rules: yes.
As a host, I want to manage people and edit safely.
- AC1: Given others have joined, then the meeting point is locked with the reason shown; I must cancel and create a new Club to move it.
- AC2: Given I change date or time, then everyone going is told "Time changed to 7:30 am. Still going?" with I'm still in / Leave.
- AC3: Given I remove an attendee, then a confirm shows, the person is told, and cannot rejoin.
- AC4: Given an edit, then an "Edited" tag shows; room for more people can be raised when full.

### US-052: Cancel a Club with notice
Must. Screen F9-15. Closes: F9-G4. Rules: yes (notification kinds).
As a host, I want to cancel and tell everyone.
- AC1: Given I cancel, then reason chips and an optional 140-character message show who will be told, and a confirm precedes it.
- AC2: Given the cancel completes, then everyone going and everyone who asked gets an alert, and the Club shows "Cancelled by host" for 24 h.
- AC3: Given I am offline, then Cancel is disabled with "Needs internet".

### US-053: My Clubs and the after-Club check
Should. Screens F9-16, F9-17. Closes: F9-G9, F9-G11. Rules: yes (`feedback` one per user per Club).
As a user, I want my Club history and a way to close the loop.
- AC1: Given My Clubs, then segments Going / Hosting / Requested / Past exist, each with its own empty message; Past is kept 90 days.
- AC2: Given the day after a Club, then I can answer Went or Didn't make it, thank the host, or Report a problem; I can answer once.
- AC3: Given I am a host, then "Host again" copies the Club with a new date.
- AC4: Given answers, then only counts reach the owner dashboard; individual answers are not shown to the host.

---

### F10 Couples

### US-054: Ask a partner with itemised consent
Must. Screens F10-01, F10-02. Closes: F10-G1, F10-G4, F10-G6, PR-09. Rules: yes (couple mirror).
As a user, I want to share only what I choose with a partner.
- AC1: Given F10-01, then it lists what is never shared (messages, routes or location, settings, block list).
- AC2: Given F10-02, then every category switch is off; Send is disabled with "Pick at least one thing to share."; a preview line shows "Rohan will see: Food, Weight (7-day average)."
- AC3: Given a pending request, then I can Cancel with Undo; it expires after 14 days.
- AC4: Given a declined request, then a new one is refused for 30 days.

### US-055: Accept with my own choices
Must. Screen F10-03. Closes: F10-G1. Rules: yes.
As the requested partner, I want to decide what I share back.
- AC1: Given an incoming request, then I see exactly what Asha will share and my own switches (all off by default, possibly none).
- AC2: Given I Accept, then both are told "You're linked"; given Decline or Block, then no details are revealed and blocking ends it silently.
- AC3: Given I already have a partner, then "Unlink your current partner first." shows.

### US-056: See the couple page, only what is shared
Must. Screen F10-04. Closes: LC-06 (kept, tested again), LC-15, F10-G3. Rules: yes.
As a partner, I want a shared view with nothing extra.
- AC1: Given an active link, then the page shows only categories each person shared, with "Not shared" chips for the rest; a partner can read nothing under the other's `users/{uid}`, `days` or routes (rules test).
- AC2: Given the couple card on You, then it is present and the accept toast points to it.
- AC3: Given loading fails, then "Couldn't load Asha's logs. Try again."; offline shows the cached view with "Updated 10 min ago".

### US-057: Change or end sharing at any time
Must. Screens F10-05, F10-06. Closes: F10-G2, F10-G5. Rules: yes.
As a partner, I want to stop whenever I like.
- AC1: Given I toggle a category or Pause my sharing, then the partner stops seeing it at once.
- AC2: Given Unlink with a confirm, then the mirror is deleted and the other person gets "Asha ended partner sharing."
- AC3: Given either of us unfriends or blocks the other, then the link ends immediately with no reason shown.

---

### F11 Notifications

### US-058: One inbox I can act in
Must. Screens F11-01, F11-02. Closes: LC-13 (UI side), F11-G2, F11-G4, F11-G7. Rules: no.
As a user, I want to see and act on everything in one place.
- AC1: Given Alerts, then "Needs you" items (friend, group, Club, partner requests, host join requests) are answerable inline.
- AC2: Given an item, then it has its own unread state (dot and bold, not colour alone), Mark as read/unread, Delete with Undo, Turn off this kind, and Mute this person (24 h or always).
- AC3: Given similar items, then they collapse ("Asha and 3 others reacted to your win"); "Mark all read" works.
- AC4: Given nothing, then "You're all caught up."; first run shows "Alerts show up when friends react, comment or invite you."; friends' workouts are not in this list.

### US-059: Notification integrity
Must. Screens: none (data). Closes: SEC-06, LC-13, SEC-12 (partly). Rules: yes.
As a user, I want no one to overwrite my alerts.
- AC1: Given a friend creates a notification, then its id includes the sender and it is create-only (rules test: update by another uid denied).
- AC2: Given two friends send a Club invite, then I receive both.
- AC3: Given owner-only kinds (`report`, `safety`), then only the owner can create them; names are checked with the name rule.

### US-060: Control what reaches my phone
Should. Screen F11-03. Closes: F11-G5. Rules: no.
As a user, I want fine control.
- AC1: Given settings, then I see device status (On / Blocked / Not supported / iPhone: add to home screen first), per-kind switches, reminders per day (0, 1, 2) and Pause all (1 h or until tomorrow).
- AC2: Given quiet hours (default 10 pm to 7 am, editable), then no phone notification is sent then; items still land in Alerts.
- AC3: Given I mute a kind or person, then it stops phone delivery from the Worker.

### US-061: Notification primer and safe deep links
Should. Screen F11-04. Closes: SEC-13, F11-G6. Rules: no.
As a user, I want to be asked in context and never be sent off-site.
- AC1: Given I join my first plan or Club, then I am offered "Want a reminder before plans?"; Not now is respected and not repeated that session.
- AC2: Given notifications are blocked, then platform steps are shown.
- AC3: Given a push tap with a URL on another origin, then it opens Home or Alerts instead (same-origin only).
- AC4: Given a link to something deleted, then F15-06 "no longer available" shows.

---

### F12 Profile and settings

### US-062: Profile hub and editing
Must. Screens F12-01, F12-02, F12-03. Closes: F12-G7, F12-G9. Rules: no.
As a user, I want to manage how I appear.
- AC1: Given You, then name, @username, privacy pill, stats and segments Progress / Goals / Achievements show; with no achievements, "Your achievements live here." shows.
- AC2: Given a photo, then it is visible to my crew only on private accounts; others see emoji or initial; Remove photo has Undo; avatar swatches have named labels.
- AC3: Given a filtered or empty name, then an inline error shows.

### US-063: Change my @username
Should. Screen F12-04. Closes: F12-G8, F1-G6. Rules: yes (cooldown field).
As a user, I want to change my handle occasionally.
- AC1: Given a new handle, then availability, reserved names and rules show live; a warning says the old one becomes free.
- AC2: Given I changed it within 30 days, then the cooldown date shows ("You can change it again on 28 Dec.") and the rules refuse another change.
- AC3: Given offline, then Save is disabled.

### US-064: Privacy and sharing controls
Must. Screens F12-06, F12-07. Closes: F12-G2, PR-05 (kept), LC-07. Rules: no.
As a user, I want clear privacy switches.
- AC1: Given I turn Private account off, then a confirm says "Anyone on KinnFit can see your posts and achievements. Photos, food and weight stay private."; turning it on is instant.
- AC2: Given the controls, then I can set who can send requests, show when I'm active, show my birthday (off by default), crew leaderboard, and route privacy (200 m or 500 m).
- AC3: Given sharing defaults, then workouts, PRs, runs and levels are each Ask / Always / Never, and "We never share food, weight, water or sleep." is stated.

### US-065: Change email and password in the app
Must. Screens F12-08, F12-09, F12-10. Closes: F12-G1. Rules: no.
As a user, I want to manage credentials without logging out.
- AC1: Given Change email, then I confirm my password, enter the new email and get a link there; a pending banner with Cancel shows until verified; the old email works until then.
- AC2: Given Change password, then current password is required and a weak (under 8 characters) password is refused inline; other devices are signed out afterwards, and the screen says this device only is listed.
- AC3: Given wrong password, email in use, or too many tries, then each has its own message and inputs are kept.
- AC4: Given offline, then both are disabled.

### US-066: Download my data or take a break
Must. Screens F12-12, F12-13. Closes: PR-11, F12-G3. Rules: yes (`away` flag).
As a user, I want my data and a reversible pause.
- AC1: Given Download, then a progress state runs and the file (readable text plus JSON) includes logs, posts, comments, messages I sent, plans, Clubs and reports I filed; a test covers every user collection.
- AC2: Given Start break, then my profile is hidden from search, lists and Clubs, my posts leave the feed, reminders pause, and friends see "Taking a break".
- AC3: Given I log in during a break, then "End your break?" is offered.

### US-067: Delete my account completely
Must. Screen F12-14. Closes: LC-08, LC-09, F12-G3, F12-G4, B8 of store readiness. Rules: no.
As a user, I want deletion that works and is honest.
- AC1: Given step 1, then it lists what is deleted (including group messages I sent) and what is kept (reports about me, up to 12 months), with "Download my data first" and "Take a break instead".
- AC2: Given step 2, when my password is wrong or the typed text is not DELETE, then Delete stays disabled with an error.
- AC3: Given step 3 fails part-way, then `deleting: true` stays, the message says it will finish next time I open KinnFit, and F1-10 offers "Finish deleting".
- AC4: Given done, then I am signed out and my username is free; the terms and privacy pages give the path "You > Settings > Your data > Delete account" and a web deletion route.

### US-068: Findable settings, appearance and legal
Should. Screens F12-05, F12-11, F12-15. Closes: F12-G5, F12-G6, LC-09 (path). Rules: no.
As a user, I want settings grouped and deep-linkable.
- AC1: Given Settings, then groups Account, Privacy and safety, Notifications, Appearance, Your data, Help and feedback, About, plus Owner dashboard for the owner only; rows show current values.
- AC2: Given Appearance, then Automatic / Light / Dark is a radio group; text size and reduced motion follow the phone.
- AC3: Given About, then Terms, Privacy, Guidelines (in-app), licences, What's new and version show.

---

### F13 Safety and moderation

### US-069: Report anything in two steps
Must. Screens F13-01, F13-02. Closes: LC-11, SEC-16, SEC-09 (report caps), F13-G3, F13-G4. Rules: yes.
As a user, I want to report content or people quickly.
- AC1: Given the More menu on any post, story, comment, message, profile, Club, Club chat message or group, then Report exists.
- AC2: Given the reasons, then child sexual abuse or exploitation is first, and intimate images without consent, threats, self-harm, under-18, harassment, hate, sexual content, scam, impersonation, body shaming, unsafe health advice, spam and other follow.
- AC3: Given an urgent reason, then a panel shows 112, 1930 and cybercrime.gov.in before details.
- AC4: Given F13-02, then "Also block" and (for chats) "Include the last 10 messages" (on, explained) are offered; the reported person is never told.
- AC5: Given a duplicate report on the same item, then "You already reported this." shows; a 21st report in a day is refused; the rules require typed fields and `at == request.time`.
- AC6: Given I am offline, then the report is saved and sent later.

### US-070: Know what happened to my report
Must. Screens F13-03, F13-04, F13-05. Closes: F13-G1, F13-G2. Rules: yes (`status`, `outcome`, `ref` fields).
As a reporter, I want acknowledgement and an outcome.
- AC1: Given I send a report, then I see a reference ("K7F2"), "Received now", "We review within 24 hours".
- AC2: Given My reports, then each shows status Received / In review / Action taken / No violation found / Closed with dates; I can Withdraw (confirm).
- AC3: Given the owner changes the status, then my app shows it on next open and raises an alert; only the owner can write status (rules test).

### US-071: Blocked people and Safety centre
Must. Screens F13-06, F13-07. Closes: F13-G7, F13-G9. Rules: no.
As a user, I want help and control in one place.
- AC1: Given Blocked people, then names come from a snapshot taken when I blocked (never "Someone"); Unblock has a confirm explaining we won't be friends again.
- AC2: Given the Safety centre, then it shows 112, 1930, cybercrime.gov.in, "Before you meet" tips, how reporting works, the Grievance Officer contact with "acknowledge in 24 h, resolve in 15 days", and the Data Protection Board route.
- AC3: Given offline, then the Safety centre is readable from cache.

### US-072: Owner works a report queue
Must. Screens F13-08 to F13-11. Closes: TS-17 (follow-up), TS-12, F13-G6, PR-07 (kept). Rules: yes.
As the owner, I want a prioritised queue and an audit trail.
- AC1: Given the queue, then child-safety reports sort first, then by age, with filters Open / Overdue (over 24 h) / Urgent / Closed and search by reference.
- AC2: Given a review, then I see the reporter's note, the stored snapshot versus "Stored now", can Remove content (confirm), set an outcome and an internal note, and copy the user id with the suspension steps.
- AC3: Given Close, then status becomes `closed` (not deleted); the 12-month purge button still deletes old reports.
- AC4: Given a non-owner, then none of this is readable (rules test).

### US-073: Suspend an account on the free plan
Must. Screens F13-10, F1-10. Closes: F13-G8, LC-20. Rules: yes (`suspended/{uid}`).
As the owner, I want to suspend an abusive account.
- AC1: Given I disable the user in the Firebase console and tap "Mark as suspended", then `suspended/{uid}` is written.
- AC2: Given a suspended user with a still-valid session, then write paths are denied by the rules and the app shows F1-10 (reads stay cheap).
- AC3: Given a suspended user logs in, then they see F1-10 with the Grievance Officer contact.

---

### F14 Feedback and support

### US-074: Get help in the app
Should. Screen F14-01. Closes: F14-G4. Rules: no.
As a user, I want answers and a human contact.
- AC1: Given the Help hub, then 5-8 answers (privacy, deleting my account, Club safety, notifications on iPhone, lost data), Contact support with a prefilled subject and app version, and the Grievance Officer card show.
- AC2: Given offline, then answers are readable from cache.
- AC3: Given the support address is not yet set, then the copy shows "[support email]" and a release check blocks go-live until it is (see Open questions).

### US-075: Send feedback with opt-in contact
Should. Screens F14-02, F14-03. Closes: LC-14, PR-10, F14-G1, F14-G2, F14-G3. Rules: no.
As a user, I want to send feedback and see it arrived.
- AC1: Given the form, then "You can email me about this" is off by default and "Attach app details" (version, screen, online status) is on and explained.
- AC2: Given I have sent 5 today on this account (from any device), then "You've sent 5 today. Send more tomorrow." shows.
- AC3: Given sending fails, then the text is kept with Retry; offline queues it; the thank-you screen lists my history (type, date, status).

### US-076: Read legal pages inside the app
Should. Screen F14-04. Closes: F14-G5, F1-G12. Rules: no.
As a user, I want to read terms without leaving the app.
- AC1: Given Terms, Privacy or Guidelines, then they open in an in-app viewer with back, last-updated date, contents links and 16 px text; "Open in browser" is optional.
- AC2: Given offline, then the cached copy opens.
- AC3: Given the privacy page, then it names every processor and the deletion route.

---

### F15 System states

### US-077: Accessible app shell and navigation
Must. Screen F15-01. Closes: LC-01, LC-02, BUG-001, BUG-002, F15-G1, F15-G2, F15-G8, F15-G9. Rules: no.
As a user, I want a shell that works with zoom and screen readers.
- AC1: Given a phone, when I pinch to zoom, then it zooms (no script cancels `gesturestart` or two-finger `touchmove`).
- AC2: Given any render, then `<main>` is not an `aria-live` region and announcements go through one status region.
- AC3: Given the tab bar Home / Crew / Log / Clubs / You, then labels are always visible, badges are in the accessible name ("Crew, 3 new"), it hides in full-screen flows and the keyboard, and a skip link exists.
- AC4: Given a back action, then it closes the top layer first; on Home "Press back again to leave KinnFit"; a live run or active workout never closes on back.
- AC5: Given the CSP, then no `'unsafe-inline'` script is needed (splash timeout moved to a file).
- AC6: Given any control, then it has a visible 3 px focus ring and a target of at least 44 px.

### US-078: Loading and offline that tell the truth
Must. Screens F15-02, F15-03. Closes: F15-G5. Rules: no.
As a user, I want to know what works offline.
- AC1: Given content over 300 ms, then skeletons show; after 10 s "Still loading. Check your connection." with Retry.
- AC2: Given I go offline, then a banner says "You're offline. Logs save on this phone and sync when you're back."; on reconnect "Back online. Syncing..." then "All changes saved".
- AC3: Given an action that needs the server, then it is disabled with "Needs internet", not a generic failure.
- AC4: Given the header, then the sync indicator shows Saving / Offline / Synced as icon and text.

### US-079: Consistent undo and confirm
Must. Screens F15-04, F15-05. Closes: F15-G4, F15-G10. Rules: no.
As a user, I want reversible actions to be reversible and dangerous ones confirmed.
- AC1: Given a reversible action, then it applies at once and a snackbar offers Undo for 8 s (pauses on touch or focus); a new action commits the previous one.
- AC2: Given an irreversible or other-affecting action, then a dialog names the action and consequence, buttons are verb + object, and initial focus is on the safe button.
- AC3: Given a screen reader, then snackbars are announced via the status region.

### US-080: Friendly errors and a busy state
Must. Screens F15-06, F15-08. Closes: F15-G6, F15-G7. Rules: no.
As a user, I want errors in plain words.
- AC1: Given a failure, then I see a field, card or full-screen message with Retry, "Report a problem" (prefilled with the error code) and Log out; raw technical text never shows.
- AC2: Given a deleted item or lost access, then "This post was deleted" or "You're no longer in this group" shows with a way back.
- AC3: Given Firestore reports quota exhausted, then F15-08 says tracking still works and social features may not load; tracking continues locally.
- AC4: Given the owner dashboard, then usage against the daily read limit is visible, with an alert at 70%.

### US-081: Safe app updates
Should. Screen F15-07. Closes: F15-G3. Rules: no.
As a user, I want updates that never interrupt a workout.
- AC1: Given a new version is waiting, then a banner "A new version of KinnFit is ready. Reload to update." with Reload / Later shows.
- AC2: Given a live run, active workout or a composer with text, then the banner is held until it ends.
- AC3: Given old cached clients, then rules still accept the old data shapes until the old UI is deleted (rules tests cover both shapes).

---

## Story counts

| Area | Stories | Story IDs |
|---|---|---|
| F1 Auth and onboarding | 6 | US-001 to US-006 |
| F2 Home feed and stories | 6 | US-007 to US-012 |
| F3 Food logging | 5 | US-013 to US-017 |
| F4 Gym workouts | 5 | US-018 to US-022 |
| F5 Activities and runs | 5 | US-023 to US-027 |
| F6 Progress and goals | 6 | US-028 to US-033 |
| F7 Crew | 6 | US-034 to US-039 |
| F8 Chats and plans | 6 | US-040 to US-045 |
| F9 Clubs | 8 | US-046 to US-053 |
| F10 Couples | 4 | US-054 to US-057 |
| F11 Notifications | 4 | US-058 to US-061 |
| F12 Profile and settings | 7 | US-062 to US-068 |
| F13 Safety and moderation | 5 | US-069 to US-073 |
| F14 Feedback and support | 3 | US-074 to US-076 |
| F15 System states | 5 | US-077 to US-081 |
| **Total** | **81** | |

## Bugs and items not covered by a story

These need no product behaviour and are owner or release steps. They stay in `bugs/BUGS.md`.

| ID | Item | Who |
|---|---|---|
| SEC-14, SEC-15 | Admin email in public bundle; Firebase SDK and MapLibre updates | firebase-engineer, pwa-engineer |
| SEC-18, SEC-19 | Leave `SETUP.txt` and `firestore.rules` out of the upload; turn on HSTS | Owner (Cloudflare) |
| CSP-03 | Turn Cloudflare Web Analytics off, or allow it and name it in the privacy page | Owner |
| PR-13, PR-15 | Update `legalUpdated`; fill breach runbook contacts and log retention | Owner |
| PR-14, TS-12, TS-13, TS-15 | Optional nominee route; report evidence disclosure; nearby TTL; area counts | Backlog |
| STORE-01 | Android TWA and iOS Capacitor builds | P9, after v4.0.0 |
| App Check (SEC-09) | Turn on reCAPTCHA v3 App Check, monitor a day, enforce | Owner |

## Release and rollout requirements

- One release (v4.0.0): milestones P0-P8 on `release/v4.0.0`, owner reviews on a Cloudflare preview, then `/kinnfit-secure`, merge, deploy workflow (publishes rules), upload site zip, live check, tag.
- Rules accept old and new shapes so cached older apps keep working; rollback is the v3.13.1 zip plus v3.13.1 rules.
- Every story with "Rules: yes" ships with emulator rules tests (allowed and denied cases, old and new shapes); release summary says "Rules publish needed: yes".
- Quality gate: `powershell -File loops/run-gates.ps1` exits 0 and the Playwright smoke tests pass (sign up, log food, each tab, dark mode, 375 px).

## Open questions

Owner decisions still pending. Nothing below has been decided; stories assume the "proposed" answer where one is noted.

1. **Grievance Officer and support email address.** Which role mailbox (for example `grievance@kinnfit.com` or `support@kinnfit.com` via Cloudflare Email Routing)? Copy shows "[support email]" until set; US-074 blocks go-live on it. Also confirm the owner is the named Grievance Officer. Affects US-004, US-071, US-074.
2. **Beta testers for the preview and the Play closed test.** Who, and how many, will review the v4.0.0 preview (plan suggests at least 3 days of use)? Google Play also needs 12 or more testers for 14 days later. Need names or a recruiting plan, and consent to be contacted.
3. **Account deletion grace period.** Proposed: none on Spark (immediate, resumable deletion plus Take a break). Confirm. Affects US-066, US-067.
4. **Reminders.** Proposed: calendar files, in-app banners and local device notifications only. Or approve scheduled Worker push (needs a credential and an ADR)? Affects US-044, US-045, US-061.
5. **Report outcomes.** Proposed: in-app status plus an alert when the reporter's app opens. Or owner-written notifications (needs the `report` notification kind)? Affects US-070.
6. **Public accounts.** Keep them, with photos always crew-only (proposed)? Affects US-008, US-064.
7. **Crew leaderboard default.** Follow the workout-sharing choice (proposed) or always off? Affects US-032.
8. **Club history retention.** 90 days with an owner purge button (proposed)? Affects US-053.
9. **India area list.** Which cities and areas ship first in the static list? Affects US-046, US-050.
10. **"End group for everyone"** needs an `ended` flag in the rules. Approve? Affects US-043.
11. **Starter challenge.** Keep it (opt-in, healthy tasks only, as written) or drop it? Affects US-033.
12. **Success-metric targets and measurement.** Confirm the proposed targets, and approve counting method (aggregate counts from the owner dashboard, no per-user analytics) or allow a privacy-reviewed analytics tool. Baselines for D7/D30 do not exist yet.
13. **Weight-jump threshold** for the "confirm big change" check (US-030) and the **safe-minimum calorie** values (US-031): who signs off (owner, or a qualified reviewer)? Build status (alpha.4): the weigh-in confirm uses 3 kg or 5 percent from the last weigh-in as a placeholder, set in one place (`WEIGHT_JUMP` in src/ui4/log.js); the safe-minimum values are untouched.
14. **Language.** English only for v4.0.0 (assumed). Add Hindi or other Indian languages later?
15. **Counsel review** of Grievance Officer timelines, NCII takedown and DPDP consent wording (marked "verify with counsel" in BUGS.md).
