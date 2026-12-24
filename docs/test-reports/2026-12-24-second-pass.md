# KinnFit 6.2.0: second test pass, a different method (24 Dec 2026, night, after the first report)
**Update: the 6 high bugs are fixed (your "Fix the 6 first"), each with a test; the rest is still for our talk.** Nothing is live. Rules publish needed: **yes**.
- New method: 14 testing agents (one of them pressing buttons live in the local copy) each walked whole journeys across the app (not just the 6.2.0 changes), plus the button robot on the 8 areas it did not reach last night.
- New problems: 120 listed. I checked 20 myself in the code (marked ✔). The rest are the agents' reading, not yet checked.
- High, checked: a story reply stays in the box after sending, so it can go twice; a slim person who picks "Lose fat" is stuck at setup; a restored run stops counting distance after Resume; a new routine with an old name silently replaces it; Back in the routine builder loses it; 18+ is only checked when the profile is made, not when someone messages, joins or comments.
- Security: no critical or high finding; 2 medium (event push spam in communities, fake cheer notices from strangers).
- Safety and privacy: exact event meeting pin goes to anyone who joins; "Who viewed" is not in the privacy page; deleting an account leaves your story views on friends' stories.
- One 6.2.0 slip: the new run outline ignores "Hide start and end" (owner-only, never shared, but it should follow your choice).
- Nothing here blocks the 6.2.0 pull request; most are old. Suggested first 7 fixes are at the end.

---

## 0. The six high bugs: fixed (24 Dec 2026)
| Bug | Was | Now | Test |
|---|---|---|---|
| BUG-090 (E1) | A story reply stayed in the box, so a second tap sent it again | The box empties after "Reply sent" | v620 unit test: fails before, passes after |
| BUG-091 (S1) | "See my targets" did nothing for Lose fat at a low weight, or with no date of birth | Both messages show on that screen | v620 unit test |
| BUG-092 (T1) | A restored run stopped counting after Resume | GPS starts again on Resume; the time the app was closed adds no distance | v620 unit test |
| BUG-093 (G1) | A new routine with an old name replaced it silently | Refused: "You already have a routine called …", at the name field | v620 unit test; one old test expected the replacing and now expects the refusal |
| BUG-094 (G2) | Back in the routine builder lost it | "Leave without saving?" when something was started or changed | v620 unit test |
| BUG-095 (TS1) | 18+ checked only when the profile was made | Requests, new chats, comments, hosting and joining events, and joining or asking to join communities need your own private document (it can only be made with an adult date of birth) and no child's date in it. Older accounts with no date still work, so nobody is locked out. | rules test: fails on the old rules, passes on the new; 38 older rules tests now give their made-up people a private document |

**Rules publish needed: yes** (BUG-095). Push Worker deploy needed: no. Checks: all pass (lint, syntax 84 of 84 files, 927 of 927 tests including the rules tests). Robots: rules (1,597 tries), 20 people, fast taps, awkward input and two people: all clean, nothing new.

## 0b. "Fix all the bugs" (owner, night of 24 Dec): what got done before the stop
Fixed, each with a test that fails before and passes after (tests/unit/v620b.test.js, rules tests in tests/rules/core.test.js):
- F1 "Send request" to someone who asked you says "You are now friends" only when it really saved.
- F2 Accept stops when the save failed; a second tap while saving does nothing.
- F3 A remove friend that could not be saved says "Couldn't remove" and the friend comes back, instead of failing silently.
- F5 An expired or declined request of yours no longer makes you friends when they ask.
- K5 The first Esc in a typed story reply keeps the text. K6 A double tap on the audience Save saves once.
- E3 The empty post hint says "Write something, or add a photo or an achievement." (words alone post fine).
- E4 While posting, only the overlay's Cancel shows. E6 The host no longer gets "You're in" for their own event.
- E9 A story says "Adding to your story…" and "Added to your story." E11 Undo keeps the usual toast time (the unused 5000 removed).
- P4 The run outline in History follows "Hide start and end".
- P2 Account deletion now removes your story views and comment stamps on other people's posts.
- X1 Community events, and their notices to members, only from someone the community lets host (rules).
- X2 Someone who is not a friend can send a cheer notice only for a cheer they really gave (rules).
- Checks after this round: gates pass (lint, syntax, 942 of 942 tests); quick robots clean (rules 1,597 tries, 20 people, fast taps, awkward input, two people), nothing new.
- Three older tests checked the old exact text or the old behaviour (the post hint, the outline from the untrimmed route, the comment stamp line); they now check the new one with the same purpose.

Not fixed (the 06:30 stop came first; still open, nothing parked about them): T4 dish edit offline, C4 community leave order, S3 and S4 camera, E2 focus after posting, E5 "Viewed by" focus and sizes, E7 small tap targets, E12, the agent-read mediums in section 4, the lows in section 5, G3 to G10, F4, F6 to F8, W2 to W7.

## 0d. Recheck (24 Dec 2026, branch fix/v6.2.2)
Every fix above was checked again: F3 did not work on screen; BUG-095, E4, P4, T5, G8 and X3 were only partly done. All seven are finished in 6.2.2 (BUG-096 to BUG-101, BUG-103). Details: `docs/test-reports/2026-12-24-recheck.md`.

## Parked for the owner (product choices or new features, not built)
**24 Dec 2026: the owner approved all 15 ("All 15 are good"). Built in 6.3.0 (branch feature/v6.3.0, CHANGELOG):** W7 the Admin label follows the sender's current role; C3 creator-only admin removal; TS6 no change; TS8 new "Let people who aren't friends comment and cheer" switch (on by default); G7 "You" row with "50+"; "Show numbers" on by default; TS2 no change; TS4 pin rounded to about 100 m; TS3 suspend closes events and communities; P3 stories carry exp, the owner turns on the TTL policy (SETUP.txt); P1 privacy line; C2 block removes from your communities; E8 whole photo over a blurred copy; E10 Cancel event at the bottom of Edit; L1 to L10 billing with a Rs 500 budget alert (owner step, SETUP.txt) and app error reporting (L3). The other L items stay open.
- W7 A removed member's posts and messages stay (still marked "admin" if they were one): delete them on removal, or keep them?
- C3 A group admin can remove another admin, even the creator: intended, or creator-only?
- TS6 The "20 friend requests a day" limit is checked only on the phone: a server limit needs a daily counter (more writes).
- TS8 A public account cannot turn off strangers' comments and cheers: a new switch?
- G7 The leaderboard shows the top 50 with no "You" row when you rank lower: add one?
- "Show numbers" switch on a new post is off by default: keep it, or turn it on like every other sharing switch?
- TS2 People you may know lists private accounts by default: hide private accounts, or keep the defaults-on rule?
- TS4 "Use my location" event pin is exact to about 1 m: coarser pin, pin shown near start time, or approve each joiner?
- TS3 Suspending someone leaves their events and communities live: needs a new admin list and a close-on-suspend step.
- P3 Stories are deleted only when the poster reopens the app: a server clean-up (TTL policy, a Firebase setting) or change the 24 h wording.
- P1 "Who viewed my story" is not on the privacy page: the wording and the "last updated" date are yours to approve.
- C2 Blocking does not touch communities though the block screen says they won't see your posts: remove them from your communities, or change the words?
- E8 The story viewer crops photos that are not tall: fit the whole photo (bars) or keep filling the screen?
- E10 "Cancel event" as a visible button next to Edit: move it into a menu?
- L1 to L10 Growth and limits (free plan runs out at about 160 busy visits a day, push Worker phone cap, no error reporting, Discover reads): plan and cost choices.

## 0c. v6.2.1 "fix remaining bugs" (24 Dec 2026, branch fix/v6.2.1, not live)
Fixed, each with a test that fails before and passes after: T4, C4, S3, S4, E2, E5, E7, E12, T11, A1, A3, D6, P5, K1, T5, G3, G4, G5, G8, G9, F6, F8, W5, T7, X3.
Not fixed:
- Push Worker items W2, W3, W4 (a failed phone blocks a community notice; call budget; the same 40 phones left out): Worker changes that need their own Worker deploy and a check on real phones. Left for a separate change.
- Not proven, need a real phone or a repeat first: K2, S2, S5, T2, T3, C1, C5, F4, G6, W3, W6, and G10 (could not repeat "the name cannot be cleared").
- Lows not reached in the time: K3, K4, K7, S6, S7, T6, T8 (already refused with a message in the portion sheet), T9, T10, C6 to C9, A4 to A8, A10, A11, D7, D8, X4 to X6, TS9, TS10, P8 to P10, D2 to D5 (city feed is off).
- E7: the "Add" pills (36 px) and the post's community name (32 px) keep the app's set button style; the others are 44 px now.
- Three older tests checked exact old text (strike ban line, back handler window, comment stamp); they now check the same purpose in the new code.

## 1. How this pass was different
- Last night: robots plus a QA team reading only the 6.2.0 changes.
- Tonight: each agent took one part of the app and followed what a person does, end to end:
  - screens: Kin, posts and stories; Track, food, gym and progress; sign-up, setup, settings, camera and Back.
  - data: chats, groups, communities and events; profile, account and deletion; admin, reports and Discover.
  - whole app: security (all 1,477 lines of database rules, XSS, headers, service worker, secrets), trust and safety, privacy law (DPDP Act 2023 and Rules 2025), growth and limits.
- Robots: the button robot on owner, admin, member, track, progress, profile, settings and host (results in section 7).
- ✔ = I read the code myself and the problem is real. "unproven" = the agent itself was not sure. Everything else is an agent's code reading I have not repeated.

## 2. High (checked)
| # | Where | What happens | Fix (small) |
|---|---|---|---|
| ✔ S1 | Setup, "A little about you" | Someone who picked "Lose fat" with a low weight for their height taps "See my targets": nothing happens, no message. The message exists but is only drawn on the goal step. Same if no date of birth is stored (that message is drawn nowhere). | Show the goal and date-of-birth messages on this step too |
| ✔ E1 | Story | A reply stays in the box after "Reply sent" (seen live), so a second tap sends it again. Same in 6.1.0. | Clear the box before the redraw |
| ✔ G1 | Gym | A new routine with the same name as an old one replaces it silently. | Refuse or ask |
| ✔ G2 | Gym | Back in the routine builder throws the routine away without asking. | Ask "Leave without saving?" |
| ✔ T1 | Track | App closes mid-run, you reopen, the run is restored and paused. Tap Resume: it says Live, the clock runs, but GPS never restarts, so distance stays frozen and no "GPS lost" warning shows. | Restart GPS on Resume when it is off |
| ✔ TS1 | Age (rules) | 18+ is checked only when the profile is created. A minor who makes an account outside the app can send friend requests, start chats, host or join events and comment. Widens E-04. | Add the 18+ check to those rules (rules change) |

## 3. High or medium, for your decision (checked)
| # | Where | What happens | Choice |
|---|---|---|---|
| ✔ TS4 | Events | "Use my location" saves the meeting pin to about 1 m, and the default event lets anyone join and see it. | Round it to about 100 m, or show the pin only near the start time, or default to "I approve each person" |
| TS2 | People you may know | Private accounts are listed by default, and the list can be paged through to collect names; the public card is readable by strangers. | Leave on (your defaults-on rule), or list only public accounts |
| TS3 | Moderation | Suspending someone leaves their upcoming events and communities live, and you cannot list them. | Let the owner account list them and close them on suspend (rules change) |
| P1 / TS7 | Who viewed my story | Not in the privacy page, and viewers of a public story are not told. | Add a line to privacy.html (and the date); optionally limit to friends |
| P2 / A2 | Account deletion | Your views on friends' stories (and comment-wait stamps) stay after you delete your account. Rules already allow deleting them; the app never does. | Remember them and delete them on account deletion |
| P3 | Stories | Stories are deleted only when the poster opens the app again; the privacy page says 24 hours. | Database expiry (owner setting) or change the wording |

## 4. Medium (checked ✔ or agent reading)
**Screens**
- ✔ K6 Change audience: a double tap on Save saves twice.
- ✔ K5 Story: Esc throws away a typed reply.
- K1 Story viewer: focus jumps to the top after Next, Previous or a cheer (screen readers, keyboards).
- K2 Kin offline: photo posts show as "Shared a moment 📸" text tiles (unproven).
- S2 Sign-up and setup: phone Back leaves the app instead of going one step back (unproven, needs a real phone).
- ✔ S3 Camera refused, then Post/Story switch: the "Camera is off" message goes, and the shutter does nothing.
- ✔ S4 Camera stays on for up to 60 s after picking from the gallery (on phones, leaving for the picker may already switch it off).
- S5 Android: cancelling the photo picker may leave the camera gone (unproven).

**Track, food, gym**
- ✔ T4 Editing or deleting one of "My foods" while offline can lose the dish (saved in two steps).
- T2 A paused run that is restored counts the pause as moving time (unproven).
- T3 Double tap on Start can leave GPS and a timer running after the run ends (unproven).
- T5 A connection change redraws the form and loses typed text.

**Chats, groups, communities, events**
- ✔ C4 Leaving a community deletes your posts first; if the leave then fails you lost them and are still in.
- ✔ C2 Blocking does not touch communities. If you own one, the person you blocked stays a member and keeps reading your posts and chat, although the block screen says they won't see your posts (related to E-06). A community they own is hidden from you.
- C1 You cannot leave a full event when the first person waiting is blocked with you (unproven).
- C3 A group admin can remove another admin, even the creator (unproven: maybe intended).
- C5 Event join or leave can hang if the connection drops mid-save (unproven).

**Account and profile**
- A1 Account deletion removes only your last 300 comments.
- A3 Switching to Private can say "Private" while the public card stays public, if that write is refused.

**Admin and moderation**
- D6 A strike and a ban are two separate saves: the second can fail and you are told no strike was recorded.

**Security (all are rules changes)**
- ✔ X1 Any community member can add an event whatever the "who may add events" setting, then ring every member's phone, again and again (create, notify, cancel).
- ✔ X2 A stranger can fill a public account's inbox with fake "cheered your post" notices in their own words.

**Safety**
- TS6 The "20 friend requests a day" limit is only on the phone.
- TS8 A public account cannot stop strangers' comments and cheers.

**Privacy (text or code)**
- ✔ P4 / TS11 (6.2.0) The run outline ignores "Hide start and end". Owner-only and never sent to a partner (checked), but it should follow the choice.
- P5 Data download misses bio, link, stories and views, outlines and blocked names.
- P6 / P7 Privacy page: how to withdraw each use, and how fast data requests are answered.

## 5. Low (agent reading; short)
- Screens: K3 a failed post can fail silently if another sheet opened; K4 a late photo replaces an open sheet; K7 cheer button read out twice; S6 camera switch 36 px and gallery link small; S7 "Create account" greyed out with no reason.
- Track and food: T6 changing the date replaces a typed weight; T7 Finish twice can throw; T8 an amount of 0 is ignored silently; T9 Undo on a past set can add it twice; T10 a workout left overnight comes back with a 26-hour timer; T11 the run's Back says "Your run keeps going" but stays.
- Chats and events: C6 an empty group can be revived with no admin; C7 removing someone may skip the notice; C8 a sender could read "declined" in the data; C9 the host's approve and promote have no retry.
- Account: A4 profile save always rewrites name and birth date and says saved before it is; A5 18th birthday before 05:30 IST; A6 birth date editable later; A7 delete order can strand data; A8 deletion says done even if steps failed; A10 a rename leaves the old name in "people you may know"; A11 rare re-creation during deletion.
- Admin: D7 suspend says done while Discover cleanup failed; D8 three accounts can hide any Discover post.
- Security: X3 request, group and invite names can say "KinnFit Support" (also TS5); X4 post and chat times can be set in the future; X5 a quoted reply can be made up; X6 home cells can be changed to scan all events worldwide.
- Safety: TS9 no wait after someone declines a group invite; TS10 a blocked person can join an event you attend.
- Privacy: P8 nominee process; P9 / TS12 under-18 lock is per device; P10 log retention not stated.
- City feed (D2 to D5): four problems, but the city feed makes no copies today (BUG-084), so they matter only if you switch it back on.

## 5a. Parts nobody had read: a third round (24 more)
**Gym, challenges, Lap**
- ✔ G1 (high) A new routine with the same name as an old one silently replaces it ("Saved", no warning, no Undo) (log.js:128-129).
- ✔ G2 (high) Back in the routine builder throws away a half-built routine without asking (p3w.js:106).
- G3 (medium) The interval timer and the keep-screen-awake lock can keep running after Workout closes (unproven path).
- G4 (medium) The Lap streak celebration ignores the phone Back button.
- G5 (medium) Challenge Leave and Delete have no double-tap guard; Delete can close the wrong page; a failed delete leaves an empty board.
- G6 (medium, unproven) Leaving a challenge can be undone by a save already on its way.
- G7 (low-medium) The leaderboard shows the top 50 and no "You" row if you rank lower.
- G8 to G10 (low) Interval and past-workout forms lose typed values; a past workout today accepts a future time; the routine name cannot be cleared.

**Friends, Inbox, messages**
- ✔ F1 (medium) Tapping Send request on someone who already asked you: if the accept fails you still see "You are now friends." (p4.js:152).
- ✔ F3 (medium) Removing a friend can fail silently; they come back after a reload (app.js:1186 swallows the error, so the "Couldn't remove" message never shows).
- ✔ F5 (low-medium) An old expired request of yours makes you friends automatically when that person later asks you, without you seeing their request (app.js:584).
- F2 (medium, unproven) Double tap on Accept shows "friends" and then "Couldn't accept".
- F4 (medium, unproven) Tapping Message right after opening the app can say "You need to be friends first" for a friend.
- F6 to F8 (low) "Mark read" says "All caught up." while requests wait; the first-time Inbox empty state can show to people with friends; a failed Mark read is silent.

**Communities and the push Worker**
- W2 (medium) If one phone fails during a community notice, nobody gets it, and a retry within the hour is ignored (Worker deploy).
- W3 (medium, unproven) A community of about 200 may go over the Worker's free call budget, so the notice is dropped (Worker deploy).
- W4 (low) Over 40 phones, the same members are always the ones left out (Worker deploy).
- W5 (medium) Owner settings saved from a second phone with an old copy undo changes made on the first phone (p8c.js:155).
- W6 (low-medium, unproven) If the owner turns on Slow chat while you have the chat open, your message is stuck on "Tap to retry" until you reload.
- W7 (low-medium) A removed member's posts and messages stay, still marked "admin" if they were one.
- Checked and not a bug: "a blocked person still rings your phone": blocks are already sent to the Worker as permanent mutes (alerts.js:71).

## 5b. Growth and limits (10 more; estimates marked "about")
Using last night's measured 318 reads and 53 writes per busy visit: the free Firestore plan (50,000 reads and 20,000 writes a day, from Firebase's quota page) runs out at about **160 busy visits a day**. At 1,000 people visiting daily that is about 6 times the free reads. Whether the project is on the free or the paid plan is not known from here.
- L1 (medium-high) The push Worker handles at most 40 phones every 15 minutes, so in the one-hour window for the "new people" note only about 160 phones per time zone get it; from about 200 users many miss it (worker.js:21, 386, 396).
- L2 (medium) The Worker reads every subscriber row every 15 minutes, with no limit (worker.js:393).
- L3 (medium) Failures nobody hears about: no app error reporting at all; Worker errors only go to its console; the weekly area counter swallows its errors. If the free reads run out, people see empty screens and you get no message.
- L4 (medium) One shared counter document per area and week takes every workout; in a busy city many writes collide and silently fail (app.js:1671, rules 523-525).
- L5 (low, 6.2.0) Story views: one write per viewer (a story seen by 300 people uses 1.5% of the free daily writes); the list shows at most 500; deleting a story removes at most 2,000 views. I checked the delete loop: it stops early only if every delete in a round fails, not after one failure as the agent said.
- L6 (medium) Discover reads 40 posts on every open (about 80% of the free reads at 1,000 opens a day).
- L7 (low-medium) Friends, requests and chats load with no limit: someone with 150 friends and 60 chats costs about 210 reads on open, most of the 318.
- L8 (low-medium) Each release makes every phone download about 105 files again; a failed install is invisible.
- L9 (low) Data download and account deletion read every saved route at once (500 runs = about 12 MB).
- L10 (low) The Worker's per-person rate limit is per server copy, so it does not really hold.
- Not knowable from here: the plan, the real daily read count, the number of push subscribers. Not load-tested against kinnfit.com on purpose (it would use up real people's daily quota).

## 6. Already known (found again, not counted)
- Report spam (SEC-09, P7-02): new detail is that the owner queue shows only the newest 100, so spam can hide a real report.
- Community chat block (REV-03, E-06), 18+ on clubs and city (E-04), the club pin near the owner (E-05).

## 7. Robots, area by area
- Button robot on owner, admin, member, track, progress, profile, settings and host (folder `.qa-runs/2026-12-24-01-51-51-buttons`, 10 minutes): 500 presses on 78 screens, no errors and no dead buttons. 295 screens were not reached in its time.
- Earlier tonight on the final code: rules (1,597 tries), 20 people, fast taps, awkward input, two people and the posting robot: all clean (section 3 of the overnight report).
- A live experience audit (an agent pressing buttons in the local copy and timing screens) follows.

### 7b. Live experience audit (local copy, phone size, made-up people, 40 minutes)
**Worked as intended, seen live:** "Posting…" appears in 38 ms; with the save held back for 25 s, Cancel then "Stop and discard" saved nothing (also after a reload); Undo removes the post; you land at the top of Kin with the new post. Story: the feed behind stayed at the same place and the mouse wheel did not move it; focus returns to the story ring on close. "Viewed by" opens in 64 ms. No script errors.

**Load times:** first paint 0.17 s; Kin cards 1.5 s (102 files, 2.9 MB, no offline cache in this copy); every tab 36 to 77 ms after that; the story opens in 62 ms.

**Found (12):**
- ✔ E1 (high, seen live; same code in 6.1.0) A story reply stays in the box after "Reply sent", so a second tap sends it again. The redraw reads the old text back from the box (p2.js:950, 1037).
- E2 (medium, 6.2.0 screens) Focus goes to the page top after posting, discarding, Undo, opening "Past walks and runs" and starting tracking.
- E3 (medium) "Write words only": "Add a photo or an achievement to post." stays up after you type, though a words-only post saves fine.
- E4 (medium, 6.2.0) Under "Posting…" the sheet's own Cancel still shows, dimmed: two Cancel buttons.
- E5 (medium, 6.2.0) "Viewed by": focus does not move into the sheet; the eye, Comments and Delete buttons are 36 px high and Delete sits next to Comments.
- E6 (medium) A host opening their own event the first time gets "You're in Sunday session." (p5x.js:169).
- E7 (medium) Small tap targets: cheer and comment 24 px wide on every card; "Share my week", "Edit goals", Filters, community chip, Inbox "Mark read".
- E8 (low) The story viewer crops photos that are not tall (a 3:4 photo lost about 40% of its width).
- E9 (low) Sharing a story says "Posting… Saving your post…" and "Posted to Crew."
- E10 (low) "Cancel event" is a visible button next to Edit (it does ask first).
- E11 (low) Undo toast lasts about 2 s as you chose; the code passes an unused 5000.
- E12 (low) The tracker's in-app Back puts focus on Close; the activity chip "Skip" reads like "skip this step" (Skipping?).
- **Your question:** the New post "Show numbers" switch is off by default ("Off by default" on screen). Is that a deliberate exception to "every sharing switch starts ON"?
- Not reached live: History with real routes (no routes in the made-up data), the story Delete confirmation, sending in Chats, Settings, offline, slow phone timings, small screens, light theme.

## 8. What was not covered
- Real phones, kinnfit.com, notifications, real GPS (as always).
- A third round covered what the first agents did not reach (section 5a). Still only partly read: notices rules, crew.js in full, the meal-box focus redraw, CSS for every screen.

## 9. Suggested first fixes (for our talk)
1. E1 story reply sent twice (one line).
2. S1 setup dead end (new users stuck; tiny fix).
3. T1 restored run stops counting (small fix).
4. TS1 18+ check on the other write rules (rules publish).
5. P4 outline follows "Hide start and end" (6.2.0, one line; could go into this pull request).
6. X1 and X2 push and inbox spam (rules publish).
7. P1 privacy page line for "Who viewed" before 6.2.0 goes live.
