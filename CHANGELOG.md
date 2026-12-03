# Changelog

All notable changes to KinnFit. Newest first.

## v4.0.0-alpha.8 - 3 Dec 2026 (P7 safety, moderation, support: F13, F14, branch release/v4.0.0, NOT live)
Rules publish needed: yes. No new index (My reports and the queue use single-field queries). No new network origin. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- Safety centre (You > Settings > Privacy and safety, and Help): India helplines with tap-to-call (112, 1930, 1098, 181, 14416) and cybercrime.gov.in, "Before you meet" tips, how reporting works, the Grievance Officer card with the 24 hour and 15 day promises and the Data Protection Board route. Readable offline. The Grievance Officer address is one constant (`GRIEVANCE_EMAIL` in ui4/safety.js, **owner decision**); until it is set the screens show a marked placeholder and fall back to the contact address.
- Report flow: reasons now include hate or discrimination, self-harm or eating-disorder risk and intimate images shared without consent; child sexual abuse or exploitation stays first. An urgent reason shows 112, 1098 or 1930 and cybercrime.gov.in before sending. After sending: a reference (for example K7F2Q), a timeline preview, View my reports, and Block. The same sentence "You already reported this." and a 20-a-day limit (kept on the phone). The old sheet in app.js (feed, story and comment reports) shares the reasons, the urgent panel and the sending code.
- My reports and a report's status page: Received, In review, Action taken or No violation found with dates, the outcome in plain words, Withdraw (confirm), Block. Tapping the owner's notice in Alerts opens it.
- Owner report queue (Owner dashboard > Open the report queue): child-safety reports first, then other urgent reasons, then by age; filters Open, Urgent, Overdue (over 24 h), Closed, All; search by reference; a review page with the reporter's copy and note, **Check what is stored now** (the real stored item, not the reporter's copy), Remove it (confirm), outcomes In review, Action taken, No violation found, Need more info, Reopen. An outcome writes a `report_update` notice to the reporter in the same batch.
- Suspension: the owner disables the account in the Firebase console (no Admin SDK on the free plan), then taps **Mark as suspended** (writes `suspended/{uid}`) or **Lift the suspension**. The suspended person sees a suspended screen with Contact us, Download my data, Delete my account and Log out. Checked once when the app opens and at most every 20 minutes while it is in front.
- Privacy checkup (five steps, no new data): who can find you, messages and nudges, location and runs, partner sharing, alerts. Uses the existing switches; the last-done date stays on the phone.
- Challenges: report or block a member or the challenge itself (More on each leaderboard row), the creator can remove a member (P6-04), and titles and names from other apps are masked with the same word filter the create form already used.
### Rules
- reports: typed fields, `at` is the server time when sent (SEC-16), status must be `open` on create; only the owner may update `status` (open, reviewing, actioned, dismissed), `outcome` (action, none, info), `hist` (up to 12 entries) and `upd`. The reporter reads their own report and can still withdraw it.
- notifs: the owner may create or re-send a `report_update` notice to anyone (id ends with the owner uid, ref `rep:<id>`); nobody else can use that kind.
- suspended/{uid}: written only by the owner (not for themself), read by that person and the owner. While it exists the person is refused on: posts, reactions, comment counts going up, comments, chats, group names and nicknames, group invites and accepts, plans (create and edit), messages and reactions, friend requests and friendships, invite links, partner requests, notices, Club create, join, join the waiting line, host edits, requests to join and Club chat, and challenge create, invite, accept and scores. Leaving, removing yourself, deleting your own things, reports, feedback and your own profile stay open, so account deletion and the data export always work. Reads are not checked.
- The check sits once per path: on the Club summary only when a count goes up (joins always raise one), on the host's detail edits, and not on leaves. The Club join, leave and promote batches were re-tested.
- The owner can read one reported item by its id (post, comment, message, group, Club message, challenge); there is no listing.
- challenges: the creator can remove one member while it runs (`members` and `nope`, 20 at most); a removed person cannot be invited or accept an old invite.
### Fixed
- LC-11 (new report reasons), LC-14 (feedback contact off by default), SEC-16 (typed report fields and server time), P6-04 (creator can remove a member).
### Notes
- Tests: 14 new rules tests (tests/rules/core.test.js, 152 in the file) and 27 unit tests (tests/unit/p7.test.js). test:rules now also runs the P5 and P6 unit tests, which were left out.
- The old owner-dashboard report buttons and the old report sheet stay in app.js until P8.
- A fully offline report is not queued: sending needs internet and keeps the note.
## v4.0.0-alpha.7 - 3 Dec 2026 (P6 progress, challenges, couples, alerts: F6, F10, F11, branch release/v4.0.0, NOT live)
Rules publish needed: yes. No new index (challenge lists use single-field array-contains). Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- Progress (You > Progress): streak card with streak passes, ranges 7 days, 30 days, 90 days, 1 year (older logs load once), charts for weight (dots plus 7-day average), calories against the target range, protein, workouts and runs, a one-sentence summary for each, "Show as table", stat cards under 4 points, personal records (best lift per exercise, longest run, fastest pace). Existing data only; nothing new is stored.
- Streak passes: 1 earned per 7 logged days in a row (hold 2), used on their own for a missed day, worked out from the day logs. Home shows a note when one was used.
- Challenges with friends (workouts, active minutes, distance, logging days; steps are not offered, the app has no step counter): create (7, 14 or 30 days), invite friends one at a time, accept or decline in Challenges or Alerts, leaderboard from each member's own score, leave, creator ends it (members get a notice), 3 active at most. Each member's app writes only its own daily totals, at most every 20 seconds and only when they change.
- Couples: couple card on You (LC-15), ask page with six switches (food, water, sleep, workouts, activities, weight; all off by default) and a live "will see" line, incoming page where the other person picks what to share back, couple page showing only shared categories with "Not shared" tags, couple streak (days you both logged), sharing settings (switches, pause, unlink with a neutral notice), cancel a pending request. Turning a category off or pausing clears it from the shared days already written.
- Alerts: inbox with Needs you (friend, partner, group, challenge and Club join requests), New and Earlier, per-alert read state and More (mark read or unread, delete with Undo, turn off the type, mute the person for 24 hours or always, report), collapsed reactions, Mark all read, phone notifications banner. Opening Alerts no longer marks everything read. Club notices from non-friends keep their name and phrase; report outcome notices are shown (P7 creates them).
- Notification settings: device status, Pause all (1 hour or until tomorrow), per-type switches, reminders per day (none, one, two) with times, quiet hours (default 10 pm to 7 am), muted people. Stored on users/{uid}.alerts and sent to the push Worker with the subscription (docs/worker-alerts-patch.md, Worker change not deployed). Switches also keep the old pushOff list, so type switches work on today's Worker.
- Reminders that skip when you have already logged: local to the device, shown on Home within 3 hours of their time, never in quiet hours.
### Rules
- challenges/{id} (invite, accept with a free slot and an inviter who is still in and not blocked, decline, leave, end), challenges/{id}/scores/{uid} (own score, members only, while it runs, bounded), chalslots/{uid}, chal_invite, chal_accept and chal_end notices, owner-only rd flag on notices, partner_end notice, share/{uid} cats (six switches) and paused, shared days limited to the switches that are on, fcats on partner requests.
### Fixed
- LC-15: the couple card is shown on You and the accept toast points to it.
### Notes
- Added tests/unit/p5.test.js to the test:rules script (it was left out in alpha.6).
## v4.0.0-alpha.6 - 2 Dec 2026 (P5 Clubs: F9, branch release/v4.0.0, NOT live)
Rules publish needed: yes (also publishes firestore.indexes.json: new huddles index cell + v + when). Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- Clubs tab: Discover (area pill with Near me or an India-wide area list, distance, when, all 9 kinds, list or map), My Clubs (Going, Hosting, Requested, Past for 90 days). Cards and map circles show only the approximate area, time, kind, counts and host first name. "No Clubs within 10 km yet" has Host and Widen search; location blocked falls back to the area picker; map failure falls back to the list.
- Club page before joining (approximate area, "Exact spot shared after you join", safety strip), safety card once per account, join, "You're in" with the exact spot (Open in Maps, Copy, map preview), going list with Report and Block, Add to calendar (.ics), Leave with confirm and 8 s Undo, ask-to-join with pending state and Cancel, full Clubs get a waiting list (the person who leaves promotes the first in line and tells them).
- Hosting: host rules, three steps and a review (public places only, pin moved by map or buttons, public-place check, "People see: ..." preview, 30 min to 60 days, payment words refused), join requests (Let in, Decline, More), remove people (told, cannot rejoin), edit with the spot locked once people joined, time changes notify everyone going, cancel with a reason that notifies everyone going, waiting or asking, "Cancelled by host" view with similar Clubs.
- Club chat for people going only, closes 24 hours after the Club; More offers Report, Block, and Remove message for the host.
- After the Club: private answer (great, OK, not good, I didn't go; did the host show up; report), one per person; owner dashboard can count them (collection group read).
### Rules (SEC-04, SEC-09, TS-09 follow-up)
- New-shape Club (v 2): public summary in huddles/{id}; exact spot, note, going, names, removed and waiting lists in huddles/{id}/private/detail, readable by people going and the host. Counts and lists change in one batch and each document checks the other (getAfter).
- Discovery lists need v 2, a limit of 50 and a cell from users/{uid}.hcells (at most 9). Host limit of 3 upcoming Clubs through hostslots/{uid}. New Club notice kinds (club_cancel, club_time, club_removed, club_declined, club_in, club_promo). after/{uid} feedback. Club chat closed 24 h after.
- Old-shape Clubs: old rules stay for them (join, leave, host edits, chat) so people in them keep working until they expire (60 days at most). They can no longer be created and cannot be found by list. Cached 3.x apps cannot create or discover Clubs until they update.
- Tests that changed on purpose: "STORE-02 new Clubs cannot be women-only or charge a fee" now creates the new shape (the old-shape create is closed).
### Fixed
- LC-16: leftover fee text removed. TS-09 follow-up, SEC-04, SEC-09 (host limit enforced in rules).
## v4.0.0-alpha.5 - 30 Nov 2026 (P4 Crew and Chats: F7, F8, branch release/v4.0.0, NOT live)
Rules publish needed: yes. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- Crew tab with four segments: Friends (Active now strip, labelled search, Close friends, All friends, birthdays strip, Blocked people), Requests (Received: Preview, Accept, Decline, More with Block and Report; Sent: Cancel with Undo, "expires in N days", expired ones can be removed), Chats (group invites strip, All / Friends / Groups / Clubs filters, search, unread badges, muted icon, empty state) and Groups. Empty crew shows "No crew yet" with Add friend, Share my @username and Invite link.
- Add a friend by exact @username with idle, searching, found, not found ("No one has @x. Check the spelling." also for someone you blocked), yourself, already friends, request pending, daily limit (20, client-side) and offline states. A private account shows only name and @username to non-friends.
- Friend profile (stats, Message, Cheer, Nudge, recent posts, "keeps their activity private", "taking a break"), friend menu (Close friend, Ask to be partners, Mute, Remove friend, Report, Block), remove-friend confirm with an 8 s Undo before it commits, block screen listing every effect with "Also report" and "Remove from groups I admin", Blocked people with Unblock, Birthdays (today and next 14 days, Wish then "Wished", never the year), My code with a real QR code (own encoder, no library) and Share.
- Invite links (F7-07, replaces the old auto-request for invite links, F1-G9): invites/{token} with owner, expiry (24 hours, 7 or 30 days), uses (1, 5 or 25), on/off and a use count; manage screen (create, copy, share, turn off with confirm, expired / used / off states). Opening a link shows "Asha invited you" and Add sends a NORMAL request that the inviter must accept (LC-05 stays closed); expired, off, used-up, own and blocked-inviter links say "This invite isn't available". Old ?add=CODE links open the same preview and never auto-request.
- Chats (F8): 1-to-1 conversation with day separators, message states (sending, queued offline, failed with retry), reply, reactions, copy, report (full reason list), delete for me, delete for everyone (confirm plus 8 s Undo), blurred incoming photos with Tap to view, photo preview before sending (1-to-1 only), "no longer friends" and "you blocked" banners in place of the composer, load earlier messages, per-chat mute.
- Group chats (SEC-17): New group (name, friends) invites instead of adding; invite card with Accept / Decline / Block / Report; group info (members and roles, Invited with Revoke, Add people, Make admin, Remove with confirm and a notice, rename, nickname, Mute, Report group, Leave); the last admin picks a new admin first; messages from someone you blocked collapse with Show.
- Plans (F8-10, F8-11, F8-12): create and edit (title, day, time, place with "Public places only" help, reminder choice) with inline errors that match the rules, plan card with I'm in, detail with going list, Add to calendar (.ics with an alarm), Open in Maps, Can't make it with Undo, edit (creator), cancel (creator or admin, confirm, notice posted in the chat), Coming up list (Today / This week / Later), and an in-app reminder banner on Home when a plan you joined is about to start (no scheduled push on the free plan).
- Blocking a Club host leaves their Clubs; a Club you both attend asks first (LC-18).

### Rules (publish needed: yes)
- New invites/{token}: owner-made, expiry at most 30 days, uses 1/5/25, owner can only switch off; anyone verified reads by token; a visitor can only raise uses by exactly 1, in the same batch as their request (getAfter); blocked either way is refused. A request may carry inv (a token string) only if the token is live and belongs to the person asked; the old boolean inv: true is still refused.
- Requests: a request older than 30 days can't be accepted into friends; the receiver can decline silently (declined: true); the sender can't clear a declined request to re-send for 30 days.
- Groups: invited list. An admin invites ONE friend at a time (up to 20 pending, 30 people in all, not blocked) together with a ginvites/{chat}_{uid} card; the invitee alone moves themself from invited to members (within 14 days, inviter not blocked) or declines; an admin can take an invite back; the old direct admin-add into members is closed; the last admin can't leave; admin-remove keeps one admin. Invitees can't read the chat.
- Plans (SEC-08): title 1-40, place up to 60, when from 15 minutes ago to 90 days ahead on create and on edit; edited bool; at must be the server time. Messages may carry a reply preview (rt up to 100, rf) and reactions (rx, own entry only). New notification kinds group_invite, plan_new, plan_change, plan_cancel. 1-to-1 messages and plans are refused when either side has blocked.
- 32 new rules tests; 21 failed against the alpha.4 rules (20 new plus the changed TS-06 test). Old clients: cached apps can still send requests, chat and join Clubs; they can no longer add people to a group directly (the point of SEC-17), can't post plans with times more than 15 minutes in the past, and can't use new invites.

### Known gaps
- The public card still carries streak, minutes and last-active to any verified person (US-034 AC3 needs the public/crew card split; the private-account screen only hides them). "Member since" and mutual friends are not shown for the same reason.
- No ended flag, so "End group for everyone" is not built (US-043 AC3, needs owner approval, PRD open question 10). The 20-requests-a-day limit is a client check, not in the rules. Invite links never auto-accept (the "Accept automatically" option of US-036 is not built, on purpose).
- Muting a chat only hides its unread count; push still arrives (the Worker would need to read the setting). The old chat screen and Crew markup stay in app.js until P8.

## v4.0.0-alpha.4 - 30 Nov 2026 (P3 logging: food, water, sleep, weight, workouts, runs, activities, branch release/v4.0.0, NOT live)
Rules publish needed: yes. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- The centre Log sheet now has seven tiles (Food, Workout, Run, Weight, Water, Sleep, Share a win) that open the new screens, plus a row for Log an activity. A workout or run in progress reads "Back to your workout" / "Back to your run"; Share a win says "Needs internet" offline. New code: ui4/p3.js (router), p3f.js (food and health), p3w.js (workouts), p3r.js (runs), log.js (pure rules, unit tested), kit.js and core/pages.js (full-screen page plus bottom sheet with focus return, inert background, Esc), core/ctx.js.
- Food (F3): day diary with a macros hero, four meals, previous/next day and a calendar (edit up to 30 days back, plan up to 7 ahead), search with All / Recent / Favourites / Mine, a no-result state (Add it yourself, prefilled, or Quick add calories), portion sheet (amount, serving or grams, meal, live macro preview, favourite), add with a 5 s Undo, edit or move an entry, remove with an 8 s Undo, copy a meal or a whole day with one Undo, custom dish with inline checks (kcal 1 to 4,999, macros cannot add up to more than the calories), edit and delete your dishes with Undo, a nutrition breakdown, and a day-complete moment (toast and a badge, confetti only if reduced motion is off).
- Water (glasses, goal 8, stops at 20, check plus text at goal, Undo, today or yesterday), sleep (bed and wake times or hours, quality, empty by default, 0 to 14 h, Clear with Undo) and weight (7-day trend, sparkline, private note, a confirm when a weigh-in differs from the last one by 3 kg or 5 percent; the limits are WEIGHT_JUMP in ui4/log.js, an open PRD question).
- Offline queue: every logging screen shows a chip with the count of logs waiting to sync ("2 logs waiting to sync", "Saving 1 log", "All saved"), a sync sheet that explains, an offline banner, and a Home banner. Everything is saved on the phone first.
- Workouts (F4): hub (Start empty workout, Repeat last, routines with last-done date, Log a past workout, History, Warm-up, Interval timer, Rest timer), routine preview, builder (reorder, remove), live workout with a timer bar, set rows prefilled from last time, tick to log (each ticked set is saved to its day at once), "Add the weight you lifted." inline error, New best badge, rest timer pill and sheet (-15, +15, Skip, vibration and optional sound, digits only under reduced motion, "Keep KinnFit open to hear the timer"), add and create exercise, exercise detail with history (cards under 4 sessions, a chart from 4), finish check for unticked sets, discard confirm that says how many sets go, a summary (time, sets, volume, new bests) with a Share switch that is OFF by default, Save as routine, history and past-set edit/delete with Undo, and resume after the app closes (the active workout is saved to localStorage on every change; Home shows a banner).
- Runs and activities (F5): start screen (type, GPS state, Voice updates, Keep screen on, Hide start and end of shared map), a location primer before the browser prompt, a blocked screen with platform steps, Track time only and Log it manually, a finding-GPS state, a dark live screen (distance, time, pace, kcal, Pause/Resume, Lock with Hold to unlock, GPS-lost banner "GPS signal lost. Still timing.", offline note), finish confirm ("Finish your run? 5.2 km in 31:08"), a short-run sheet (Save anyway, Save as timed activity, Discard), a summary with splits and a Your route / Shared copy switch, route privacy (200, 300, 500 or 1000 m), a run card (Share picture, Post to crew; nothing posts on its own), history and detail with Delete (8 s Undo), a manual activity log (kind, 15/30/45/60 or typed minutes, date, start time, intensity, estimated kcal; 5 to 600 min, no future start) and a saved moment with Undo. An interrupted run is offered back on Home so what was recorded can be saved.

### Rules (publish needed: yes)
- `users/{uid}/days/{day}` (SEC-02, US-017): `water` number 0-60, `sleep` 0-24, `weight` 20-500, `food` list at most 150, `sets` 400, `acts` 60, `wk` 12, `wnote` string at most 200, `sleepd` map {bed, wake, q 1-5}, at most 30 fields. Other fields are still allowed, so v3.13.1 apps keep working.
- New owner-only `users/{uid}/routes/{id}` for the raw run path and the trimmed shareable copy (flat whole-number lists, each at most 12,000 numbers). The partner share view `share/{uid}` is unchanged: sleep detail, weight notes, workout names and routes are deliberately not shared.
- 10 new rules tests (7 of them failed against the v3.13.1 rules) and 24 new unit tests.

### Fixed
- LC-03 and LC-04 (food add and remove use the day on screen, also in the older You > Food screen), LC-07 (no auto-posts from logging a set: first set, new best and rep records), LC-22 (30 routines, never dropped, clear message), TS-14 (route trimmed before the shareable copy is saved), SEC-02 rules part.
- The older "Track me" launcher and the old Log tiles now open the new screens.

### Known gaps
- The old You > Today / Food / Gym screens and the old run layer are still in app.js and are deleted in P8. The weight-jump limits (3 kg or 5 percent) need a product decision.
- Runs saved before 4.0 keep their untrimmed route inside the day log; they show on the new detail screen but the "Shared copy" is empty for them. Deleting such a run removes the route.
- The Live Run screen draws the route as a simple line (no map tiles) to save battery and work offline; summary and detail do the same. No new network origin was added.
- Web apps cannot ring or buzz in the background, so the rest and interval timers need KinnFit open (the screen says so). iOS has no Background Sync; queued logs upload the next time the app is open and online.
- Run recovery after the app closes saves the recorded points, it cannot keep tracking while closed.
## v4.0.0-alpha.3 - 30 Nov 2026 (P2 Home, feed and stories, branch release/v4.0.0, NOT live)
Rules publish needed: yes. Internal milestone of the single v4.0.0 release; nothing here ships until go-live.

### Added
- New Home (src/ui4/p2.js, feed.js, story.js): date and greeting, Chats and bell, stories bar (your story with +, friends with new or seen rings), a dark "Today" hero (Eat, Move, Protein, Water rings with the numbers in text, streak), a crew strip, All / Wins / Workouts filter, one feed, "You're all caught up", first-run checklist ("Your crew starts here") when there are no friends, "Quiet day", a skeleton while loading, a feed error card with Retry, and an offline banner with the time the feed was last updated. "Missing from the crew" is removed everywhere.
- Feed cards by kind (run, workout, meal, win, photo) with reactions, comment count, an audience label and, on your own posts only, "Seen by N". Post detail with comments and a composer; comment actions (you delete your own, a post owner deletes any with 8 s Undo, others can Report, Hide or Block; blocked people collapse with Show).
- Audience on every post, share-a-win and story: Crew, Close friends, Only me (`aud`). Close friends screen (from You and Crew), mirrored to `public/{uid}/close/{friendUid}`; removing or blocking a friend drops them from it.
- Share a win: Show numbers switch (off by default, numbers left out of the post), caption word-filter error that keeps the text, posts first and keeps the form on failure, "Save without posting" (the only option offline), "Discard this post?" confirm, "Posted" toast with 5 s Undo. The camera never opens by itself.
- Own post menu (edit caption, change audience, share picture, reactions and seen by, delete with confirm and 8 s Undo) and friend post menu (shout-out, hide posts, report, block).
- Story viewer: progress bars, visible Pause/Play, press-and-hold pause, no auto-advance under reduced motion, reply (sent as a DM), reactions, More (mute, report, block), own story with Seen by, Comments, Share picture and a Delete confirm that says how many comments go too.
- Shout-outs (preset plus optional note, 3 a day per friend) and nudges (one per friend per day, from any device, see Rules). Weekly recap card on Sat, Sun and Mon from local data; weight appears only if the person switches it on.

### Rules (publish needed: yes)
- `events.aud` is `crew` | `close` | `me`; missing = crew. `me` is owner only; `close` is the owner plus friends with a `public/{owner}/close/{friend}` doc. Reactions, "seen", the comment count and comments follow the audience. Only the owner writes the close list; only friends can be added; a member can read their own entry only.
- Notifications: the id must end with the sender's uid (SEC-06, LC-13); only the original sender can replace or delete their note. A nudge has the id `nudge_<UTC y-m-d>_<uid>`, so one per friend per day holds on every device, it cannot be edited, deleted for 2 days, or sent to someone who turned nudges off. This replaces a `lastNudge` map on the sender's stats doc, which a client could simply reset.
- 18 new rules tests (66 rules and unit tests total with the 17 new unit tests).

### Fixed
- LC-12 stories pause. LC-13 / SEC-06 notification overwrite. LC-19 failed reactions roll back. LC-07 partly (see bugs/BUGS.md).

### Known gaps
- Feed queries now filter on `aud` because rules are not filters. They need a composite index (`aud` + `at`); until it exists the app falls back to a larger query. Posts written by apps older than 4.0 have no `aud`; each owner's new app adds `aud: crew` to them the first time it opens, until then other new apps do not see them.
- Old cached apps send notification ids without the uid and are refused until they update.
- The old story viewer functions (`*Old` in app.js) are unused and are deleted in P8. Push for nudges needs a Worker change.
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
