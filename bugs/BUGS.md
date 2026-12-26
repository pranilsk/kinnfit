# Bug Backlog

The `bug-fix-loop` skill and `loops/bug-fix-loop.ps1` work top to bottom through **Open**.
Each entry needs a reproduction; the fixer writes a failing test from it first.

Format:

```
### BUG-NNN: <short title>
- Severity: critical | high | medium | low
- Found by: <role or person>, <date>
- Repro: <steps or failing command>
- Expected: <...>
- Actual: <...>
- Status: open | in-progress | fixed (<commit/test name>) | wont-fix (<reason>) | blocked (<question>)
```

## v6.0 test with 100 users (20 Dec 2026): open
Found on a local copy (real app, real rules, made-up people). Each one was repeated. Full report: docs/test-reports/2026-12-20-100-users-v6.md

### BUG-048: Nobody is told about join requests or approvals in "ask to join" communities
- **Severity:** high
- **Found by:** 100-user test
- **Repro:** 1. A asks to join an "ask" community. 2. The owner opens KinnFit and the Inbox. 3. The owner opens the community and approves A. 4. A opens Kin, Inbox and Club.
- **Expected:** the owner sees the request in the Inbox; A hears they are approved and sees "Join now".
- **Actual:** the owner's Inbox says "No requests waiting" until they open the community itself. A's Inbox stays empty and the card still says "Requested"; "You're approved. Join now" only shows inside the community page.
- **Where:** `src/ui4/p8.js` `kcapprove` (no notice), card state on Discover; `src/ui4/p6a.js` reads only requests already loaded.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-049: Double tap on Add sends a friend request to the next person too
- **Severity:** medium
- **Repro:** Kin > People you may know (or Add friends). Tap Add twice, 0.12 to 0.4 seconds apart. 6 of 6 tries.
- **Expected:** one request. **Actual:** two, to two people: the row moves up and the second tap lands on the next Add.
- **Where:** `src/ui4/p4.js` `sendreq`. Ignore a second tap for about 0.8 seconds, or keep the row in place as "Requested".
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-050: Saving your bio records a weigh-in and adds a streak day
- **Severity:** medium
- **Repro:** on a day with nothing logged, Edit profile, change only the bio, Save.
- **Expected:** only the bio changes. **Actual:** today gets the old weight as a new weigh-in and the streak went from 4 to 5.
- **Where:** `src/app.js` profile form submit (`dayWrite(today(),{weight…})`). Write it only when the weight changed.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-051: Name, bio and link cannot be saved once you reach your goal weight
- **Severity:** medium
- **Repro:** goal Lose fat, weight at or below target (or Build muscle, at or above). Edit the bio, Save.
- **Expected:** the bio saves. **Actual:** "To lose fat, your target should be below your current weight." and nothing saves.
- **Where:** `src/app.js` profile form checks. Check the goal only when goal, weight or target changed.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-052: A new user's first post does not show on Kin
- **Severity:** medium
- **Repro:** account with no friends. Write a post. "Posted to Crew" shows; Kin still shows only "Fill your crew", also after reopening. The post is on the profile. All 10 new users.
- **Where:** `src/ui6/nav.js` `soloKinHTML` leaves out your own posts.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-053: Opening a chat without writing puts an empty chat in the other person's list
- **Severity:** low
- **Repro:** New message, pick a friend, go back. The friend's Chats shows you with "No messages yet".
- **Where:** `src/app.js` `openDM` creates the chat on open. Create it with the first message, or hide empty chats you did not start.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-054: Progress counts weeks as days on 90 days and 1 year
- **Severity:** low
- **Repro:** log food on 4 days, Track > Progress > Calories > 90 days. "Days logged" says 1. Same for Protein and "Days in range".
- **Where:** `src/ui4/progress.js` `statCards` uses the weekly points.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-055: "Make a plan" is a dead end until you have a chat
- **Severity:** low
- **Repro:** friends but no chats. Create > Plan shows "No chats yet" instead of your friends.
- **Where:** `src/ui4/p4m.js` `planpick`. List friends too and open the chat for them.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-056: A removed member still sees the community until they open it
- **Severity:** low
- **Repro:** the owner removes a member. Their Kin and Club > Yours still list it; opening it shows "Request to join", which then says "You can't ask to join this community." Access itself is closed at once.
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`). The person is told, and the app checks when the notice arrives.

## Full check of v6.0.0 (20 Dec 2026): found, not fixed
Report: https://claude.ai/artifact/GGaPKuuNJHYvnHPEbnbMjk

### BUG-057: A muted chat still rings the phone
- **Severity:** high
- **Repro:** mute a chat, then have someone write in it. The app's red dot stays off, but the push server is never told, so the phone still shows the message.
- **Where:** `src/ui4/p4m.js` `chatmute` saves `chatMute`; `src/ui4/alerts.js` `pushPayload` never sends it, and `worker/kinnfit-push/filter.mjs` `shouldPush` has no chat check. Send the muted chat ids and check them in the Worker.
- **Proof:** read in code on both sides
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-058: Waiting list, cancelled event and changed time never reach the phone
- **Severity:** high
- **Repro:** join the waiting list ("We'll tell you if a spot opens"), then a place opens. Only the Inbox shows it. The same for a cancelled event, a changed time and being removed. There is also no reminder before an event.
- **Where:** `src/ui6/newp.js` `pushFor` has no case for the `club_*` notices, and the Worker has no matching type.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-059: Typing your hours of sleep also saves the filled-in bed and wake times
- **Severity:** medium
- **Repro:** Create > Sleep, leave 23:00 and 07:00 as they are, type 6 hours, save. It keeps 6 hours next to 23:00 to 07:00.
- **Where:** `src/ui4/p3f.js` `saveSleep`. Save bed and wake only when the person changed them, or keep the three fields in step.
- **Proof:** proven in the running app
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-060: The camera stays on after Back on the code scanner
- **Severity:** medium
- **Repro:** Your crew > My code > Scan a code, then the phone's Back button. The scanner stays and the camera keeps running.
- **Where:** `src/ui6/nav.js` `startScan` adds its own layer outside the app's history; Back never calls `stopScan`.
- **Proof:** proven in the running app
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-061: A phone can keep getting the old account's notifications after signing out offline
- **Severity:** medium
- **Repro:** sign out with no connection, then sign in as someone else on the same phone.
- **Where:** `worker/kinnfit-push/worker.js` `/sub` does not remove the same phone from another person's record.
- **Proof:** read in code, not run
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-062: Several requests for one event replace each other
- **Severity:** medium
- **Repro:** three people ask to join your event while your phone is locked. Only the last one shows.
- **Where:** `worker/kinnfit-push/worker.js`: every notice of an event uses the same tag `hud-<event>`.
- **Proof:** read in code, not run
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-063: Community chat, posts, announcements and role changes notify nobody
- **Severity:** medium
- **Repro:** write in a community chat or post an announcement. Members see nothing until they open it. What's new says these messages now ping phones.
- **Where:** No push type for them in `src/ui6/newp.js` or the Worker. Decide what should notify, or correct the text.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`). Owner and admin posts, role changes and removals now notify; ordinary posts and the community chat stay quiet on purpose, and at most 40 phones are rung per post.

### BUG-064: Comments after the first 100 are never shown
- **Severity:** medium
- **Repro:** a post with more than 100 comments.
- **Where:** `src/app.js` `loadComments` takes the oldest 100 and has no "more" button. `delEventWithComments` also clears only 100, so the rest stay in the database after the post is deleted.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-065: A photo message arrives as an empty notification
- **Severity:** low
- **Repro:** send only a photo in a chat.
- **Where:** `worker/kinnfit-push/worker.js`, message note: use "Sent a photo" when there is no text.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-066: One notification still says "Huddle"
- **Severity:** low
- **Repro:** someone joins your event: "joined your Huddle".
- **Where:** `worker/kinnfit-push/worker.js:247`.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-067: Undo on sleep can leave the new details behind
- **Severity:** low
- **Repro:** an earlier night with hours but no bed and wake times; change it, then Undo.
- **Where:** `src/ui4/p3f.js` `restoreSleep`: remove `sleepd` when there was none.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-068: The weight list shows the same date twice
- **Severity:** low
- **Repro:** Create > Weight, Recent weigh-ins: "Fri 18 Dec" and "Fri 18 Dec" under it, for every day before yesterday.
- **Where:** `src/ui4/p3f.js:449`. Show the second line only for Today and Yesterday.
- **Proof:** seen on screen
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-069: A sixth phone silently switches off the first
- **Severity:** low
- **Repro:** turn notifications on for a sixth phone or browser.
- **Where:** `worker/kinnfit-push/worker.js` `MAX_DEVICES`. Tell the person.
- **Proof:** read in code
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`). The first phone still goes off, but the person is told.

### BUG-070: Small layout and icon slips after the redesign
- **Severity:** low
- **Repro:** Inbox filter buttons touch each other and start left of everything else; "Add more" buttons on Your crew are pushed in; the streak warning touches the numbers above it; the Posts grid hangs 4 px off both sides; "You're all caught up" shows a magnifier and an empty weight chart shows people; "Fill your crew" is left-aligned while other empty pages are centred.
- **Where:** Styles in `src/mono.css` and `src/lap.css`, icons in the empty states.
- **Proof:** seen on screen
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`).

### BUG-071: Photos inside the database will hit the storage and download limits first
- **Severity:** high
- **Repro:** each post photo is about 0.2 MB of text in Firestore, and a public post keeps a second copy for Discover. About 2,500 public photo posts fill the free 1 GiB; about 51,000 photo views use the free 10 GiB a month.
- **Where:** Move photos to file storage. Plan and owner steps: `docs/PHOTO-STORAGE-PLAN.md`. Rules publish needed: yes.
- **Proof:** worked out from the code and the official limits
- **Status:** open

### BUG-072: About 160 busy visits use up a free day
- **Severity:** high
- **Repro:** one busy visit = 306 reads and 52 writes (100 made-up people); opening the app alone = 110 to 150 reads. The free plan has 50,000 reads a day. After that shared parts stop until the next day.
- **Where:** Owner: move to pay as you go with a budget alert. Code: every open reads 40 Discover posts and about 40 public cards again; keep them for a while on the phone.
- **Proof:** measured
- **Status:** fixed in 6.1.0, not live yet (`tests/unit/v610.test.js`, Worker tests, rules tests, `npm run qa -- two`). Reopening costs about 25% to 55% fewer reads; a Kin feed with 300 friends 990 instead of 3,090.

### BUG-073: "Show more comments" did nothing
- **Severity:** high
- **Repro:** open a post with more than 100 comments, tap Show more comments. Nothing happens; comments after 100 never show.
- **Where:** `src/ui4/p2.js` had two handlers named `cmtmore` (a comment's menu and "show more"); the first always won. "Show more" is now `cmtloadmore`. The 6.1.0 fix for BUG-064 never worked on screen.
- **Proof:** read in code (overnight check, 24 Dec 2026)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-074: The phone's Back left a story open and the camera on
- **Severity:** high
- **Repro:** open a story on Kin and press the phone's Back: the tab underneath changed and the story stayed up, with the page behind locked. Open the Post camera and press Back: the camera stayed on.
- **Where:** `src/app.js` `onPopBack` did not know about the story viewer or the camera. Back now closes the camera (off at once) and the story first.
- **Proof:** read in code (overnight check)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-075: Double taps sent a story reply twice, declined or blocked twice, or made two groups
- **Severity:** medium
- **Repro:** tap Send twice fast on a story reply; tap Decline or Block twice on a group invite; press Enter twice on Create group.
- **Where:** `src/ui4/p2.js` `sendReply`, `src/ui4/p4m.js` `ginvdecline`, `ginvblock`, `mkgroup` had no busy guard (playbook rule 2).
- **Proof:** read in code (overnight check)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-076: After a camera photo the screen showed nothing for a moment
- **Severity:** low
- **Repro:** take a post or story photo. The camera closes at once and nothing shows until the editor opens (up to a few seconds on a big photo).
- **Where:** `src/app.js` `openPostCam`: now says "Preparing your photo…".
- **Proof:** read in code (overnight check)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-077: Editing a food entry or a set is saved in two halves
- **Severity:** medium
- **Repro:** edit a logged food's amount or a set's reps. The old entry is removed in one save and the new one added in a second. If only the first lands (the second refused, or the old copy on this phone is out of date), the entry is lost or doubled. Offline both wait and land in order, so day-to-day use is fine.
- **Where:** `src/ui4/p3f.js` (edit food, and its Undo) and `src/ui4/p3w.js` (edit set) call `dayWrite` twice. Fix: write both halves in one batch (`fb.batch`, two merge writes to the same day), proven on the emulator with the day-log rules.
- **Proof:** read in code (overnight check)
- **Status:** fixed in 6.2.0, not live yet: new `dayEdit` writes both halves in one batch (`tests/unit/v620.test.js`, and the emulator test in `tests/rules/core.test.js` shows the day-log rules accept it and still refuse another person).

### BUG-078: Small taps that did nothing or asked twice
- **Severity:** low
- **Repro:** press Enter twice on a weight with a big change: two "Is this right?" questions. Tap an Inbox notice about a report that is gone: nothing happens.
- **Where:** `src/ui4/p3f.js` `saveWeight` (one at a time now), `src/ui4/p6a.js` report notice (now says it is no longer available).
- **Proof:** read in code (overnight check)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-079: "Who viewed" said nobody when the list could not load
- **Severity:** medium
- **Repro:** open your own story on a weak connection and tap the eye. If reading the viewers fails, the sheet stayed on "Loading…" and then said "Nobody has opened this story yet".
- **Where:** `src/ui4/p2.js` `loadViews` (failure now marks the list as failed and redraws), `viewsSheetHTML` ("Couldn't load who viewed it." with Try again).
- **Proof:** read in code (QA team, 24 Dec 2026)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-080: Undo said "Post removed." even when the delete failed
- **Severity:** medium
- **Repro:** post, lose the connection, tap Undo (or "Stop and discard" just after the save finished). The post vanished from the screen with "Post removed." but stayed up for your crew.
- **Where:** `src/ui4/p2.js` `undoPost` swallowed the error. Now it keeps the post and says "Couldn't remove it. Check your connection and try again."
- **Proof:** read in code (QA team)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-081: "Past walks and runs" said "No walks or runs yet" while older days were still loading, and stopped at 80
- **Severity:** medium
- **Repro:** open it straight after starting the app: empty page although you have runs. Someone with more than 80 activities saw only 80, with no way to see more.
- **Where:** `src/ui4/p3r.js` `historyPage`: shows "Loading your walks and runs…" until older days arrive (at most 30 s), and "Show more" adds 80 at a time.
- **Proof:** read in code (QA team)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-082: A cancelled post answering late could let a double tap post twice
- **Severity:** low
- **Repro:** start a slow post, Cancel, start a new one. When the first save answers, the double-tap guard of the new post was switched off.
- **Where:** `src/app.js` posting: a cancelled run no longer clears the guard (Cancel already did).
- **Proof:** read in code (QA team)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-083: A story posted again under the same id could show the old story's viewers
- **Severity:** low
- **Repro:** share an achievement as a story, delete it (the viewer records may not all go: deleted one by one, errors ignored), share it again.
- **Where:** `src/ui4/p2.js` `viewersOf` now ignores views from before the story was posted. Only the owner can read these records, so nothing leaked.
- **Proof:** read in code (QA team)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-084: The "Public in {city}" switch on a post does nothing (owner question)
- **Severity:** medium
- **Repro:** post with "Public in <your city>" on. The post never shows on Discover; Discover's empty screen still tells people to use that switch.
- **Where:** `src/ui4/p2.js` `publishEvent` makes the city copy only when `o.city` is set, and neither caller in `src/app.js` passes it (same in 6.1.0, so this is not new). Since v5.2.2 `publishDiscover` is empty on purpose.
- **Owner question:** is the city feed meant to be on? If yes: pass `city:P2.postCity(s).on` in both calls, and make Cancel also delete the city copy (`src/ui6/post.js` `cancel`). If no: hide the switch and change the Discover empty text.
- **Proof:** read in code (QA team, checked against the 6.1.0 code)
- **Status:** open, waiting for the owner's choice.

### BUG-085: Closing a story jumped the feed back to the top
- **Severity:** medium
- **Repro:** scroll Kin down, open a story from the row at the top, close it. The page was put back in place, then jumped to the top, because the story ring got the focus back and focusing scrolls it into view.
- **Where:** `src/ui4/p2.js` `closeStory`: focus now uses `{preventScroll:true}`.
- **Proof:** seen in the browser on the local copy (24 Dec 2026): 600 px down before, 0 after; with the fix 600 after.
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-086: "Edit set" saved but stayed open, so a second tap saved again
- **Severity:** high
- **Repro:** open a past day's workout, Edit set, change reps, Save changes. The change saved, but the sheet stayed open with no "Set updated."; tapping Save again ran the edit a second time.
- **Where:** `src/ui4/p3w.js` edit set: the BUG-077 change put a `//` comment in front of `g.sheet = null; draw(); A().toast('Set updated.');` on the same line, hiding them. Introduced tonight, never live.
- **Proof:** read in code (QA reviewer, 24 Dec 2026), confirmed on the line
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`). Every `//` comment added in 6.2.0 was checked for the same slip: none other.

### BUG-087: While posting, focus stayed behind the "Posting…" screen, and screen readers repeated it every second
- **Severity:** low
- **Where:** `src/app.js` `startPosting`: Cancel now gets the focus, and the status line changes only when its words change.
- **Proof:** read in code (QA reviewer)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-088: Blocking from a group invite could leave the Block button switched off with no message
- **Severity:** low
- **Where:** `src/ui4/p4m.js` `ginvblock`: if blocking fails, the button comes back and says "Couldn't block. Try again."
- **Proof:** read in code (QA reviewer)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-089: Without internet, Block on a group invite hung; small posting safety gaps
- **Severity:** medium
- **Repro:** airplane mode, open a group invite, tap Block: the button switched off and nothing happened (the decline waited for the server, so the block never ran).
- **Where:** `src/ui4/p4m.js` `ginvblock` now says "Needs internet." like Decline. Also: `src/app.js` the post save can never leave "Posting…" up if it throws; `src/ui4/p2.js` `undoPost` runs once per post even if Undo and "Stop and discard" both answer.
- **Proof:** read in code (final code review, 24 Dec 2026)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-090: A story reply stayed in the box after "Reply sent", so a second tap sent it again
- **Severity:** high
- **Repro:** open a friend's story, type a reply, Send: the toast says "Reply sent" and the text stays; tap Send again and it goes twice.
- **Where:** `src/ui4/p2.js` `sendReply`: the redraw read the old text back from the box. The box is now emptied first. Same in 6.1.0.
- **Proof:** seen live in the second pass (experience audit, local copy)
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-091: Setup "A little about you": "See my targets" did nothing, with no message
- **Severity:** high
- **Repro:** goal "Lose fat", height 175, weight 50, tap "See my targets": nothing (the message was drawn only on the goal step). The same with no stored date of birth (that message was drawn nowhere).
- **Where:** `src/ui4/setup.js` body step now shows both messages.
- **Proof:** read in code, second pass
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-092: A run restored after the app closed stopped counting distance after Resume
- **Severity:** high
- **Repro:** start a GPS run, close the app, reopen, Resume: it says Live and the clock runs, but GPS never restarts.
- **Where:** `src/ui4/p3r.js` `resume2` starts GPS again; the first fix after it adds no distance (the closed time is not counted, so neither is the way walked meanwhile).
- **Proof:** read in code, second pass
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-093: A new routine with the name of an old one silently replaced it
- **Severity:** high
- **Repro:** Workout > New routine, name it like an existing one (any letter case), Save: "Saved", and the old routine is gone.
- **Where:** `src/ui4/log.js` `addRoutine` refuses the name with "You already have a routine called …", shown at the name field (`src/ui4/p3w.js` `saveTpl`). `tests/unit/p3.test.js` expected the old replacing; that line now expects the refusal (owner's request).
- **Proof:** read in code, second pass
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`, `tests/unit/p3.test.js`).

### BUG-094: Back in the routine builder threw away a half-built routine without asking
- **Severity:** high
- **Repro:** New routine, type a name, add exercises, press Back: all gone.
- **Where:** `src/ui4/p3w.js` `leaveBuilder` asks "Leave without saving?" when the routine was started or changed; an unchanged one leaves at once.
- **Proof:** read in code, second pass
- **Status:** fixed in 6.2.0, not live yet (`tests/unit/v620.test.js`).

### BUG-095: 18+ was only checked when a profile was made, not when someone reached other people
- **Severity:** high
- **Repro:** an account made outside the app (no private document, so no date of birth) could send friend requests, start chats, comment, host or join events and join communities.
- **Where:** `src/firestore.rules` new `notMinor()` on those 9 writes: your own private document must exist (it can only be created with an adult date) and must not hold a child's date. Older documents with no date still pass, so nobody using the app is locked out. The rules tests now give their made-up people a private document.
- **Proof:** read in code and rules, second pass; rules test fails on the old rules, passes on the new
- **Status:** fixed in 6.2.0 (`tests/rules/core.test.js`). Recheck: accepting a request and cheering strangers were still open; closed in 6.2.2 (BUG-097). **Rules publish needed: yes.**

## Recheck of 6.2.0 and 6.2.1 (24 Dec 2026): found and fixed in 6.2.2
Full table: `docs/test-reports/2026-12-24-recheck.md`. Each fix has a test that fails on the 6.2.1 code (`tests/unit/v622.test.js`, rules tests in `tests/rules/core.test.js`).

### BUG-096: Removing a friend could still fail without a word (SP-F3 fix did not work on screen)
- **Severity:** medium
- **Repro:** Friends > a friend > Remove friend > Remove. The friend vanishes at once and is removed 8 s later. If that save fails (a server error), nothing is said and the friend is back after a reload.
- **Where:** `src/app.js` `removeFriend` threw only when the friend was still in the list, but `src/ui4/p4.js` takes them off the list before the save, so it never threw. Now every failure throws (the screen puts the friend back and says "Couldn't remove. Try again."), except "refused", which here means the other person already removed the friendship.
- **Status:** fixed in 6.2.2 (`tests/unit/v622.test.js`).

### BUG-097: An account made outside the app could still accept friend requests and cheer strangers (BUG-095 gap)
- **Severity:** high (safety)
- **Repro:** an account with no private document (so no checked date of birth) makes an invite link (allowed), an adult uses it and sends a request, the account accepts it (friends create had no 18+ check), and then they can chat. The same account could also cheer public accounts' posts, which rings their phone.
- **Where:** `src/firestore.rules` `friends` create and the stranger branch of the post cheer update now need `notMinor()`. Friends' cheers are unchanged.
- **Status:** fixed in 6.2.2 (rules tests). **Rules publish needed: yes.**

### BUG-098: Older walks and runs drew their History outline from the full route, ignoring "Hide start and end" (SP-P4 gap)
- **Severity:** low (owner-only screen, never shared)
- **Repro:** a run saved before 6.2.0 with "Hide start and end" on: Past walks and runs shows its outline including the start and end near home.
- **Where:** `src/ui4/p3r.js` `fetchOutlines` read `path` (untrimmed) from the saved route; now `spath` (the trimmed copy) when there is one. The outlines kept on the phone from 6.2.0/6.2.1 are dropped (`kinn-rto` → `kinn-rto2`) so they are drawn again.
- **Status:** fixed in 6.2.2 (`tests/unit/v622.test.js`).

### BUG-099: A connection change still threw away what you typed in an open sheet (SP-T5 gap)
- **Severity:** low
- **Repro:** Food > a food > type an amount in the sheet, then turn the connection off or on: the amount goes back to what it was.
- **Where:** `src/ui4/p3.js` `keepTyped` put back fields of the page only; the sheet (`#k3sheet`) is redrawn too. Now both.
- **Status:** fixed in 6.2.2 (`tests/unit/v622.test.js`).

### BUG-100: A group, or a group invite, could still be called "KinnFit Support" (SP-X3 gap)
- **Severity:** low
- **Repro:** New group named "KinnFit Support", invite a friend: the invite says it comes from "KinnFit Support". The invite's sender name was not checked either.
- **Where:** `src/firestore.rules` group create and rename (only when the name changes, so older groups keep working) and `ginvites.byName` now use `okName`. `src/ui4/p4m.js` says why on screen instead of "Couldn't create the group. Check your connection."
- **Status:** fixed in 6.2.2 (rules tests, `tests/unit/v622.test.js`). **Rules publish needed: yes.**

### BUG-101: Interval timer: tapping "Custom" threw away the numbers you had typed (SP-G8 gap)
- **Severity:** low
- **Where:** `src/ui4/p3w.js` `w.ivpreset`: Custom now keeps the typed work, rest and rounds.
- **Status:** fixed in 6.2.2 (`tests/unit/v622.test.js`).

### BUG-103: Under "Posting…" a second, dimmed Cancel (and the x and Post) still showed (SP-E4 gap)
- **Severity:** low
- **Repro:** write a post, tap Post on a slow connection: behind "Posting…" the sheet's own Cancel at the bottom and the x and Post at the top still show, dimmed (seen on the local copy, 24 Dec 2026). Only the overlay's Cancel can be pressed.
- **Where:** `src/style.css`: 6.2.0 hid only the form; now every part of the sheet except the overlay is hidden while posting.
- **Status:** fixed in 6.2.2 (`tests/unit/v622.test.js`; checked again live: only one Cancel shows).

### BUG-102: Your list of comments in your private document now grows without a limit (side effect of SP-A1)
- **Severity:** low (far away: about 12,000 comments before the 1 MB document limit)
- **Repro:** none today. Since 6.2.1 every comment you write adds its path to `myCmts` and nothing is ever cut (it used to keep the last 300, which made account deletion miss older comments).
- **Fix idea:** find your comments at deletion time with a query over all comments by `from` (needs a collection-group index and rule), then cap the list again. A design choice, not built.
- **Status:** wont-fix (owner, 25 Dec 2026: a design choice; the list only holds the person's own comment paths).

### BUG-104: Two rules tests fail now and then (timing)
- **Severity:** low (tests only; the app is not affected)
- **Found by:** gates on feature/qa-guild, 25 Dec 2026
- **Repro:** run `loops/run-gates.ps1` three times on an unchanged branch. Once `v4.6: slow mode in the chat` (tests/rules/core.test.js:2267) failed, once `v6.4.0: only a comment's author edits its words` (core.test.js:2867) failed, the third run passed. Both said "Expected request to fail, but it succeeded". No other test database was running.
- **Expected:** the same result every run.
- **Likely cause:** checks that depend on the emulator clock or on documents seeded a moment before (`secsAgo`, `serverTimestamp`) racing the emulator; the robots also note "the emulator repeated a time".
- **Status:** open (for the QA Guild: find the timing dependency and make the test deterministic; never skip it).

## Open

### TODO-001: Ask for every permission once, at sign-up (owner, 19 Dec 2026; after the UI redesign)
Owner's request: camera, location, notifications and any other permission are asked once, during sign-up, and no screen asks later.
- Web limits: a PWA can only request a permission when the person taps something, and iOS Safari forgets camera permission between sessions. So the plan: one sign-up step that asks for all of them in a row, then the app never shows its own permission screens. A system prompt may still appear later on the web, in the store apps (App Store and Play Store) it won't.
- Needs: the store app plan, privacy text (why each permission), and a test on a real iPhone and Android phone.

### TODO-002: GPS runs stop when the app is closed (owner, 19 Dec 2026; wait for the store apps)
Users report a run shows 0 m when they lock the phone or close the app during the run: a web app can't track location in the background. Owner decision: no stopgap; fix it with background location in the App Store and Play Store apps.

### BUG-042: A feed post hidden after 3 reports can still be read through the database by those who could see it (v4.5.0 review, medium)
The app hides it everywhere, but the events read rule does not check `hide` (a rule that did would break the feed queries). Its friends, or anyone for a public account, could read its words and photo with their own code. Fix: move hidden posts' photo and text aside (as Discover does) with a restore path for Keep, or add `hide` to the feed queries and the rule together.

### BUG-043: Hidden and expired Discover copies are still listed (name and kind only) (v4.5.0 review, low)
The list rule can only cap the size. A hidden copy keeps no words or photo, and the app filters hidden, expired and blocked-by-them posts, but a raw list shows the author's first name and post kind. Fix: a TTL policy on `discover.exp` (owner step in the Firebase console) and a `hide` index for a filtered query.

### BUG-046: Expired Discover copies, and copies from someone who blocked you, can still be listed directly (v4.5.0 re-review, medium)
The get rule refuses them and the app filters them, but the list rule can only cap the size. Fix: the owner turns on a TTL policy for `discover.exp` in the Firebase console; then add `exp > request.time` to the list rule with a matching query and index. Blocked-by stays an app-side filter.

### BUG-047: "Remove from Discover" is undone by editing the post or switching it back to crew (v4.5.0 re-review, low)
Fix: remember removed ids and skip them in publishDiscover.

### BUG-044: Three throwaway accounts can hide any public post until the owner reviews it (v4.5.0 review, low)
Each verified, not-suspended account counts once. Watch the hidden-post volume in the moderation queue; if abused, add an account-age minimum for reports that count.

### BUG-045: The author can only replace, not edit, a Discover copy (v4.5.0 review, low)
Editing a post deletes and re-creates its Discover copy (fresh 30 days, reports on the copy start again from the post's own count). Fix if it matters: a narrow author update rule for text and photo.

### BUG-040: /send reply timing can still hint that someone muted you (v4.4.0 security review, low)
A muted person or one with no phone answers faster than one whose phones are pushed. Fix: after the checks pass, push inside ctx.waitUntil and reply at once. Worker change only.

### BUG-041: Remaining audit items (see docs/AUDIT-STATUS.md)
Cost 2-3, 5-14; security 1 (birthday and last-active on the public card), 2, 5-12, 14; Worker 5-7, 9, 12-14; client 6-7, 9-13, 15-17, 19-20, 22-23. Worked in batches after v4.4.0.

### BUG-001: Pinch zoom is blocked (accessibility)
- Update 4 Dec 2026: pinch zoom turned off again on purpose by the owner (docs/adr/0003-pinch-zoom-off.md). Revisit before store submission.
- Severity: medium
- Found by: pwa-engineer research, 2026-11-28
- Repro: open kinnfit.com on a phone and pinch to zoom; `src/index.html` line 5 sets `maximum-scale=1, user-scalable=no`
- Expected: people with low vision can zoom (WCAG 2.2 SC 1.4.4 Resize Text)
- Actual: zoom is disabled
- Status: fixed in 4.0.0-alpha.1 (branch release/v4.0.0, not live yet): viewport allows zoom (v3.13.0), inputs 16px, and the gesture/touchmove blockers are gone (LC-01). Live until the v4.0.0 release ships.

### BUG-002: CSP allows inline scripts (`'unsafe-inline'` in script-src)
- Severity: medium
- Found by: cloudflare-engineer research, 2026-11-28
- Repro: `src/_headers` line 6, `script-src 'self' 'unsafe-inline' …`
- Expected: no inline script execution, which blocks most injected-script attacks
- Actual: any injected inline script would run; the inline scripts are the splash timeout in `src/index.html` and, since v4.2.9, the import map (its text changes every release because it holds the version)
- Status: fixed in 6.4.3 (`tests/unit/small3.test.js`): splash timeout in `splash.js`, legal pages' filler in `legal.js`, the import map allowed by its sha256 hash (`node tools/csp-hash.mjs` after every version bump; the test fails the gate if the hash is stale). `'unsafe-inline'` is gone from script-src.

### Secure-phase review of v3.11.0 (2026-11-28)
Found by security-engineer (SEC), trust-safety-reviewer (TS) and privacy-compliance (PR). File:line refers to v3.11.0 (`releases/v3.11.0/`). Repro for each = the exploit scenario in the review; fixers write a failing test or check first.

| ID | Severity | Area | Where | Issue | Fix | Status |
|---|---|---|---|---|---|---|
| SEC-01 | blocker | XSS | app.js:3639, rules:96-100 | Story footer puts `ev.nc` into innerHTML unescaped; rules don't type-check `nc` | `nc is int` in owner write rule; escape in app | fixed, live in v3.11.1 (28 Nov 2026); test SEC-01 |
| TS-01 | blocker | Reporting | app.js:163, 1400, 4341 | No report on feed posts, photos, comments, profiles, usernames, group chats; reasons lack under-18, threats, sexual content, scam, impersonation | Report on every UGC surface; full reason list, under-18 first | fixed in v3.11.1: comments, stories, friend profiles, Clubs, messages; gaps logged as TS-16 |
| TS-02 | blocker | Location | rules:136-138, app.js:2027-2063 | Any user can list any ~1 km `near` cell and walk the city; GPS refresh lets someone follow a person; `cell` and `hide` exposed | Owner decision: retire People nearby, or restrict it | fixed, live in v3.11.1 (28 Nov 2026); test TS-02 |
| PR-01 | blocker | Policy | privacy.html:65-68 | OpenFreeMap, Google Fonts and Mozilla/Microsoft push services not named; "only Google and Cloudflare" is inaccurate | Name all processors | fixed, live in v3.11.1 (owner to review policy text) |
| PR-02 | blocker | Deletion | app.js:1651-1698 | Delete account leaves `usernames/{name}`, filed reports and own chat/Club messages | Delete username doc, own messages and filed reports (rules need a delete path for reports) | fixed, live in v3.11.1 (28 Nov 2026); chat names map may remain, disclosed in policy |
| PR-03 | blocker | Breach | docs/ | No breach runbook (72-hour Board report) | Add docs/BREACH-RUNBOOK.md | fixed: docs/BREACH-RUNBOOK.md (owner to fill contacts and Board channel) |
| SEC-02 | high | XSS | app.js:3746, 3771-3772, rules:41-43 | Partner's raw `days` values (`water`, `sleep`) rendered unescaped; no field validation on days | Coerce to numbers / escape; validate days fields | fixed in v4.0.0-alpha.4: the app coerces and escapes (v3.13.1) and `users/{uid}/days/{day}` now validates water 0-60, sleep 0-24, weight 20-500 as numbers, food/sets/acts/wk as lists with size caps, sleep detail and weight note shapes, at most 30 fields; old app shapes still pass (rules tests `P3 days`). Lists can only be size-capped, rules cannot look inside entries. Rules publish needed |
| SEC-03 / TS-04 | high | Women-only | rules:316, app.js:2138, 2464 | `profile.sex` is self-set, so women-only huddles can be joined by anyone; UI says "only women" | Say "based on profile, not verified"; consider set-once field | fixed in v3.13.0: women-only Clubs removed (existing ones labelled not verified; rules refuse new ones) |
| TS-05 | high | Age | rules:31, 37-38 | `dob` null passes `adultDob`; year-only check lets 17-year-olds pass; public card/huddle don't require dob | Require dob; full-date compare; check dob on public/huddle create | fixed in v3.13.0: full-date 18+ check in rules (null dob still allowed for old accounts) |
| TS-06 | high | Block | app.js:4317, rules:219-244, 354-362 | Block is client-side only; blocked person stays in groups/huddles, can still send requests | Server-side `blocks` enforced in rules; leave shared groups | fixed in v3.12.0 for requests, notes, comments, reactions, group adds, Club joins (rules tests TS-06); group chat posts from a blocked member are hidden client-side only |
| TS-03 | high | Meetups | app.js:2538-2541 | No safety card before joining a huddle | One-time safety card before first join/ask | fixed in v3.13.0: safety card before first Club join |
| TS-07 | high | Grievance | terms.html:52-53 | No grievance officer, 24 h acknowledgement, 15-day resolution, NCII 24 h takedown (IT Rules 2021, verify with counsel) | Publish officer and timelines | fixed in v3.13.0: Grievance Officer and timelines in privacy/terms (verify with counsel) |
| TS-08 | high | Impersonation | rules:18, 29, 169 | No Unicode normalisation; usernames allow `admin`, `kinnfit`, `support`; okName missing on many name fields (also SEC-07) | Reserved usernames; okName on every name field; confusables check in app | fixed in v3.13.0: reserved usernames in rules (name confusables still open) |
| PR-04 | high | Consent | app.js:649, privacy.html:52 | One bundled consent checkbox; no point-of-collection notice | Short notice at sign-up; separate opt-ins | open |
| PR-05 | high | Defaults | app.js:257, 292, 1046 | Birthday and feed sharing on by default | Default off or ask at onboarding | fixed in v3.13.0: private by default, birthday off by default |
| PR-06 | high | Retention | privacy.html:76 | Inactive deletion promised with no notice period; not implemented | 48 h+ notice and a job, or remove the promise | fixed in v3.13.0: promise removed from privacy.html |
| PR-07 | high | Retention | privacy.html:75 | Reports/feedback 12-month retention not enforced | Purge job or reword | fixed in v3.13.0: owner button deletes reports older than 12 months |
| SEC-04 | medium | Huddles | rules:302, 320 | Huddles listable worldwide with attendee names and exact venue | Require cell filter; attendee names to members only | fixed in 4.0.0-alpha.6 (P5): exact spot and names in huddles/{id}/private/detail; list needs v 2, a limit and registered cells; not live until go-live |
| SEC-05 | medium | Nearby | rules:136-146 | `hide` list enforced client-side only and readable | Enforce in rules or store privately | open |
| SEC-06 | medium | Notifs | rules:64-71 | Friend can overwrite another's notification; `fromName` not okName | Create only; okName | fixed in v4.0.0-alpha.3 (notification ids must end with the sender uid; sender-only replace; rules tests P2 / SEC-06). okName on fromName not added (length cap only) |
| SEC-08 | medium | Plans | rules:272-276 | Plan edits and `msg` unvalidated | Validate on update and create | fixed in v4.0.0-alpha.5: plan title, place and time are validated on create AND update in the rules (title 1-40, place up to 60, time from 15 minutes ago to 90 days ahead, `edited` a bool); the composer shows the same errors inline |
| SEC-09 | medium | Abuse | rules:155-169, 378-391 | Unlimited reports/feedback/areas/usernames (host limit of 3 Clubs fixed in 4.0.0-alpha.6 via hostslots; the rest still open); `reports.at` forgeable | `at == request.time`; one username per uid; App Check | open |
| TS-09 | medium | Meetups | rules:326-327 | Host can move venue after people joined | Lock place/lat/lng once joined, or re-confirm | fixed in v3.13.0: meeting point locked once others joined; follow-up fixed in 4.0.0-alpha.6: time changes carry a stamp and notify everyone going, cancels carry a reason and notify everyone |
| TS-10 | medium | Scams | rules:310, app.js:2607 | Free-text pay field invites prepayment scams | "Never pay before meeting" warning | fixed in v3.13.0: entry fees removed |
| TS-11 | medium | Defaults | app.js:290, 346 | Profiles public by default | Default private | fixed in v3.13.0: accounts private by default |
| TS-12 | medium | Reports | app.js:4341 | Report copies private message text into `reports` | Keep as evidence; disclose in policy | open |
| PR-08 | medium | Grievance | privacy.html:85 | No Data Protection Board route; personal Gmail as contact | Add Board route; role mailbox | fixed in v3.13.0: Data Protection Board link added (role mailbox still owner step) |
| PR-09 | medium | Age/couples | privacy.html:42-44 | DOB purpose and couples health sharing consent not explicit | State purpose; explicit couples consent | open |
| PR-10 | medium | Feedback | privacy.html:45 | Feedback stores version, screen, online status not listed | List the fields | open |
| PR-11 | medium | Export | app.js:1702 | Export may not cover every collection | Test export against all user collections | open |
| PR-12 | medium | Logs | privacy.html:46-47 | No log retention stated | State it | open |
| SEC-10 | medium | Deletion | app.js:1651-1693 | Same as PR-02 (messages, username, reports left) | Fixed with PR-02 | fixed with PR-02 in v3.11.1 |
| SEC-11 | low | Couples | rules:25, 40 | Partner can read the whole users doc, not just health data | Split shareable data | fixed in v3.13.1 (partners read only share/<uid>: chosen categories, no profile or routes; rules tests LC-06) |
| SEC-12 | low | Feed | rules:96-110 | Owner can forge reactions/seen; friends nudge nc | Validate maps | open |
| SEC-13 | low | Push | sw.js:47-52 | notificationclick opens off-origin URLs | Same-origin only | open |
| SEC-14 | low | Admin | config.js:19-22, rules:27 | Owner emails in public bundle; hard-coded admin email | Custom claim; role mailbox | open |
| SEC-15 | low | Dependencies | fb.js, maplibre-gl-csp.js | Firebase SDK 10.12.2, MapLibre 4.7.1 pinned by hand | Update; record versions | open |
| TS-13 | low | Nearby | rules:135-146 | Expired nearby entries never removed | TTL policy | open |
| TS-14 | low | Runs | app.js:3058 | Stored routes not trimmed at start/end | Trim 300 m | fixed in v4.0.0-alpha.4: the raw route is saved only to the owner-only `users/{uid}/routes/{id}` and the shareable copy is trimmed (200/300/500/1000 m, default 300) BEFORE it is saved; every run card and post uses the trimmed copy; a route too short to hide the ends shares no map. Runs saved before 4.0 keep the untrimmed `path` in their day log until deleted (CHANGELOG known gaps) |
| TS-15 | low | Areas | rules:157-163 | Area counts can be inflated | Noted | open |
| PR-13 | low | Policy | config.js:24 | legalUpdated says v3.4 | Update with policy changes | open |
| PR-14 | low | Nominee | privacy.html:84 | No in-app nominee route | Optional | open |
| TS-16 | medium | Reporting | app.js:1349, 3647 | Non-friend profiles/usernames and feed posts outside the story view still have no report button; a Club host can't be reported as a person | Add report to public profile view and feed cards | fixed in v3.12.0 (feed posts; profiles opened from any avatar already had Report) |
| SEC-16 | low | Reports | rules:374-376 | Report fields `chat/msg/about/text/at` aren't type-checked; quoted text and time can be invented | Type checks and `at == request.time`; moderators check the source doc | fixed in v4.0.0-alpha.8: chat, msg, about, text, reason and note are typed and length-capped, `at == request.time` when sent, status must be `open`; the owner queue reads the stored item |
| CODE-01 | low | Dead code | app.js:2046, 2072, 4216, 4312 | Retired People nearby code still tries to write `near/` (rules now deny; line 2046 has no catch) | Remove the dead code | fixed in v3.13.0: retired nearby functions return early |
| PR-15 | low | Breach | docs/BREACH-RUNBOOK.md | Contacts and Board channel blank; no email template; Firebase/Cloudflare logs not set to 1-year retention | Owner fills contacts; add template; configure log retention | open |
| BUG-003 | low | UI | app.js reactorsSheet (opened at 1231) | "Seen by" sheet on a feed post shows "NaN undefined" instead of the time the friend saw it (seen with v3.11.1 on the owner account, 28 Nov 2026) | Format the `seen` timestamp (Firestore Timestamp, not a number) with the app's time helper; add a check | fixed in v3.13.0 |
| SEC-17 | high | Groups | rules chats update (admin adds member) | A group admin can add any friend to a group without that person agreeing; with client-only block this is a harassment path | Invite + accept flow (pending member list), or let people turn off being added | fixed in v4.0.0-alpha.5: admins add people to `invited`, with a `ginvites` card; only the invitee moves themself into `members` (within 14 days, inviter not blocked) or declines; the old direct admin-add is closed; invitees cannot read the chat or messages until they accept; the last admin cannot leave |
| TS-17 | high | Moderation | rules reports/admin | Owner can only read reports; removing a post/message or suspending a user needs the Firebase console (Apple 1.2 / Play UGC want timely action) | Admin remove-content and suspend path (custom claim + rules, or a Cloud Function) | fixed in v3.12.0 (owner Check/Remove/Close in the dashboard, rules test TS-17); suspension stays in the Firebase console |
| TS-18 | high | Filtering | app.js photo/text posts, chats | No filtering of objectionable text or images (photos stored as data URLs up to 220 KB); stores require a filtering method | Word filter on posts/comments/names; image check (SafeSearch via function) or review queue | text fixed in v3.12.0 (word filter on send + masking on display); image check still open (needs Cloud Functions/Blaze or manual review) |
| TS-19 | medium | Terms | terms.html | No explicit "no tolerance for objectionable content or abusive users" term accepted at sign-up (Apple 1.2) | Add the clause and link guidelines.html from the sign-up consent | fixed in v3.13.0: zero-tolerance clause in terms and sign-up consent |
| STORE-01 | high | Stores | docs/STORE-READINESS.md | Not submittable to App Store / Play yet: no native wrapper, no assetlinks.json, iOS push needs APNs, CSAE standards, deletion web URL, privacy/data-safety forms | See docs/STORE-READINESS.md | open |
| UX-01 | medium | Accessibility | app.js feedItem, story bar | Tap targets too small: Report 55x18, Seen by 80x18, Show me 58x18, story + 22x22 (Apple 44pt, WCAG 24px) | Pad to 44 px min height | fixed in v3.13.0: larger tap areas |
| COPY-01 | high | Misleading | app.js:2830 onboarding | "Private by default" screen, but accounts/posts are public by default (only food/weight private) | Private by default (TS-11) or reword | fixed in v3.13.0: accounts now private by default, so the claim is true |
| SEC-18 | low | Disclosure | kinnfit.com/SETUP.txt, /firestore.rules | Owner notes and rules publicly downloadable | Leave them out of the upload | open |
| SEC-19 | low | Headers | Cloudflare | No HSTS header | Enable HSTS in Cloudflare SSL/TLS | open |
| SEO-01 | low | Site | src/ | No robots.txt (returns the app page) | Add robots.txt | fixed in v3.13.0: robots.txt |
| STORE-02 | high | Stores | docs/STORE-READINESS.md s5 | Paid-plan features to remove or limit: women-only Clubs, Club fees, photo moderation, auto-deletion promises | See section 5 | partly fixed in v3.13.0: women-only, fees, group-chat photos, auto-delete promise removed; App Check still owner step |
| LC-01 | medium | accessibility, store review | app.js:4413-4415 | Pinch-zoom still blocked by script even though BUG-001 is marked fixed | Remove the gesture and two-finger touchmove blockers (F15) | fixed in 4.0.0-alpha.1 on release/v4.0.0 (blockers removed; pinch events no longer cancelled). Live at v4.0.0 go-live. |
| LC-02 | medium | accessibility | index.html:28 | Whole `<main>` is `aria-live`, so every render is announced | Remove it; use one status region (F15) | fixed in 4.0.0-alpha.1 on release/v4.0.0 (`<main>` has no aria-live; one `#status` region). Live at v4.0.0 go-live. |
| LC-03 | medium | data | app.js:4073 | Food added from search lands on today while another day is shown | Use the shown date (F3) | fixed in v4.0.0-alpha.4: the new Food screens (ui4/p3f.js) add, edit, copy and remove on the day on screen, the sheet title reads "Lunch, Tue 26 Nov", and the older You > Food screen now uses the shown day too (code change only, not browser-tested; browser check on the new screens: add on yesterday leaves today unchanged). Live at v4.0.0 go-live. |
| LC-04 | medium | data | app.js:4075 | Removing food on a past or planned day does nothing | Use the shown date (F3) | fixed in v4.0.0-alpha.4: remove and Undo use the shown day (8 s Undo), in the new Food screens and the older You > Food screen. Live at v4.0.0 go-live. |
| LC-05 | high | safety, consent | app.js:453-457, 1621; rules:199 | Anyone can force a friendship with `inv: true`, which the target's app auto-accepts | Inviter-created invite tokens (F7) | fixed in v3.13.1 (rules refuse the invite flag; no auto-accept; rules test LC-05) |
| LC-06 | high | privacy | rules:56, 59; app.js:3790 | A linked partner can read the whole private profile and all day logs including GPS routes (wider than SEC-11 says) | Shared mirror of chosen categories (F10) | fixed in v3.13.1 (partners read only share/<uid>; rules tests LC-06) |
| LC-07 | medium | misleading | app.js:2839 vs 4115, 935 | Welcome says friends never see the numbers; rep-record posts and the crew list show numbers | New copy and sharing model (F1, F2) | fixed in v4.0.0-alpha.4 (the rest of it): logging a set no longer posts anything, in the new workout screens and the older You > Gym screen (first-set "did a gym session", "new best" and rep-record auto-posts are removed). A workout post happens only when the person turns Share on in the summary (off by default) and taps Share; numbers stay out unless a second switch is on. Alpha.3 fixed the welcome copy and shared wins |
| LC-08 | low | misleading | app.js:1353 vs 1687 | Delete-account copy says group messages stay; the code deletes them | New copy (F12) | fixed in 4.0.0-alpha.2 (delete step 1 says messages you sent, including in group chats, are deleted; privacy.html already said so) |
| LC-09 | low | store: deletion must be findable | terms.html:47 | Points to "Progress > Delete account", which doesn't exist | New path (F12) | fixed in 4.0.0-alpha.2 (terms.html and privacy.html say You > Settings > Account and security > Delete account) |
| LC-10 | medium | DPDP | app.js:6, 320, 3913 | No re-consent when the terms version changes | F1-18 | fixed in 4.0.0-alpha.2 (TERMS_VERSION compared at every sign-in; "We've updated our terms" screen blocks the app until agreed) |
| LC-11 | medium | store UGC | app.js:163 | Report reasons lack hate, self-harm and intimate-image abuse | New reason list (F13) | fixed in v4.0.0-alpha.8: one list in ui4/safety.js (hate, self-harm, intimate images added; child safety first) used by every report sheet |
| LC-12 | medium | WCAG 2.2.2 | app.js:3647, 3708 | Stories auto-advance with no pause | Pause control; no auto-advance under reduced motion (F2) | fixed in v4.0.0-alpha.3 (Pause button, press-and-hold pause, no auto-advance under reduced motion) |
| LC-13 | medium | SEC-06 confirmed | app.js:4030; rules:80 | Club invite notifications from different friends overwrite each other | Create-only, sender-specific ids (F11) | fixed in v4.0.0-alpha.3 (hinv_, cm_ and cr_ ids now end with the sender uid; rules enforce it) |
| LC-14 | low | consent | app.js:1341 | Feedback contact permission pre-ticked | Off by default (F14) | fixed in v4.0.0-alpha.8: the box is unticked and says (optional) |
| LC-15 | low | UX | app.js:3840, 3802 | Couple accept toast points to a card that is never rendered | Couple card on You (F10) | fixed in 4.0.0-alpha.7 (couple card on You; toast points to it) |
| LC-16 | low | UX | app.js:2285 | Club footer still talks about fees paid to the host | Remove (F9) | fixed in 4.0.0-alpha.6: footer now says Clubs are always free (P5) |
| LC-17 | low | CODE-01 leftovers | app.js:339, 1981, 3577 | Retired nearby code still runs at login; starter task and Home empty state mention it | Remove (F1, F2, F6) | fixed in 4.0.0-alpha.1 on release/v4.0.0 (login routine, nearby sheets/handlers, starter and Home text removed; only the delete-account cleanup of an old entry remains). Live at v4.0.0 go-live. |
| LC-18 | low | UX | app.js:4344 | Blocking a Club host leaves you on their going list | Leave their Clubs on block (F9) | fixed in v4.0.0-alpha.5: blocking a Club host leaves their Clubs; a Club you both attend asks first |
| LC-19 | low | UX | app.js:4266-4267 | A failed reaction isn't rolled back | Roll back with a message (F2) | fixed in v4.0.0-alpha.3 (optimistic reaction rolls back with "Couldn't react. Try again.") |
| LC-20 | low | UX | app.js:234-244 | Suspended accounts see a raw error code | F1-10 | fixed in 4.0.0-alpha.2 (auth/user-disabled shows "This account is suspended" with the contact address) |
| LC-21 | low | UX | app.js:1445 | Message text lost when sending fails | Keep text, retry (F8) | fixed in v4.0.0-alpha.5: a failed send keeps the text in the thread with "Not sent. Tap to retry"; the word-filter error keeps the text in the box; offline messages show a clock |
| LC-22 | low | data loss | app.js:4149 | Routines silently capped at 12, oldest dropped | Clear limit and message (F4) | fixed in v4.0.0-alpha.4: limit is 30 routines, nothing is ever dropped, saving the 31st shows "You can keep 30 routines. Delete one to add another." (hub, builder and Save as routine); delete has 8 s Undo (unit and browser tests) |
| CSP-03 | low | CSP | live console, kinnfit.com | Cloudflare Web Analytics beacon (static.cloudflareinsights.com) is injected but blocked by CSP, so analytics don't work; Firebase Auth's apis.google.com loader also blocked (not needed for email sign-in) | Owner: turn Web Analytics off in Cloudflare, or allow it in CSP and name it in privacy.html | open |

Standing checks passed: browser API key is referrer-restricted to kinnfit.com (other referrers and no referrer are blocked); admin email matches in rules and config. App Check still off.

### BUG-003: Old comment sender in app.js looks unused
- Severity: low
- Found by: code-reviewer, 2026-12-05 (v4.2.6 review)
- Repro: `src/app.js` around line 1316, the old `postComment` still re-renders only for sheet type `'cmts'`; comments are now sent by `P2.postComment` in `src/ui4/p2.js`
- Expected: one comment sender
- Actual: an old copy remains that looks unreachable
- Status: fixed in 6.4.3 (`tests/unit/small3.test.js`): nothing rendered a `.cmtform` any more; the old `postComment` and its submit listener are removed.

### BUG-004: Other sheets with a text box on the see-through iPhone keyboard
- Severity: low
- Found by: code-reviewer, 2026-12-05 (v4.2.6 review)
- Repro: on iOS 26, open a tall sheet with a text field (log composer, edit caption, shout-out note) and type
- Expected: the sheet fits above the keyboard, and nothing from the page shows through the keyboard
- Actual: not checked on a real iPhone; v4.2.6 fits only the comments sheet to the keyboard (`html.kb-open .k-cmtback`), other sheets keep the v4.2.5 behaviour
- Status: fixed in 5.3.1 (`tests/unit/v531.test.js`): every sheet, dialog and story fits the part of the screen the keyboard leaves (`html.kb-open .sheet-back`, `.kf-sheet`, `.k-dialog`, `.k-sv` in mono.css). The list was not updated then; noted 25 Dec 2026. Not re-checked on a real iPhone.

### BUG-005: Cloudflare served browsers old app modules, so the app stuck on the logo
- Severity: high (anyone without the offline copy, including new visitors, could not open the app)
- Found by: owner report (Mac app stuck on the kinnfit logo), 2026-12-05, after the v4.2.8 deploy
- Repro (before the purge): fetch `https://kinnfit.com/ui4/p4x.js` with an `Origin: https://kinnfit.com` header, as browsers do for module scripts
- Expected: the deployed file
- Actual: `cf-cache-status: HIT`, `Age` about 82,000 s, `s-maxage=604800`, `x-robots-tag: noindex`: an older copy without `popWhile`; 17 of 65 scripts were stale this way, so `p5h.js` failed to import and startup stopped. Requests without `Origin` got the fresh file, so checks with plain curl looked fine
- Status: worked around. The owner purged the kinnfit.com cache on 2026-12-09, and all 72 files now match the repo when fetched as a browser does; the app starts in a clean browser. Still open: find the Cloudflare setting that cached these responses for 7 days and outside Pages' own deploy purge, and consider versioned module URLs (`?v=`) so mixed versions cannot load. Release checks should fetch files with an `Origin` header

## Fixed

_None yet._

## Found in P6 (4.0.0-alpha.7), not fixed
| ID | Sev | Area | Where | What | Plan |
|---|---|---|---|---|---|
| P6-01 | low | F10 | ui4/p6c.js | Partner link has no 30-day cool-off after a decline and no 14-day request expiry (F10 spec). Cancel and decline work | Decide with the owner; needs a rules date check like friend requests |
| P6-02 | low | F11 | ui4/p6x.js | Reminders are local only: they show on Home while KinnFit is open. iOS and the free plan give no scheduled local notifications, so background phone reminders still come from the Worker (needs the Worker patch for quiet hours and mutes) | docs/worker-alerts-patch.md |
| P6-03 | low | F6 | firestore.rules | Challenge score values cannot be checked per day in rules (lists cannot be iterated); the total is bounded by the metric's daily cap times the days, so a cheater can reach the cap but not beyond | Accept for friends-only boards; revisit if challenges open to strangers |
| P6-04 | low | F6 | ui4/p6.js | A creator cannot remove a member from a challenge (leave, block and report only) | fixed in v4.0.0-alpha.8: the creator removes one member from the leaderboard sheet (confirm); rules add a `nope` list so the person cannot be invited or accept again |

## Found in P7 (4.0.0-alpha.8), not fixed
| ID | Sev | Area | Where | What | Plan |
|---|---|---|---|---|---|
| P7-01 | medium | F13 | firestore.rules | The owner can now open one reported post, comment, message, group, Club message or challenge by its id (get only, no listing) so the queue can show the stored content. The Privacy Policy already says chats are read only when reported, but the rules cannot check that a report exists for the id | Owner to confirm (go-live row 26); a Cloud Function would be needed to tie it to a report |
| P7-02 | low | F13 | ui4/p7x.js | The duplicate check ("You already reported this") and the 20-a-day limit are kept on the phone. A second device or a modified client can send more (SEC-09 server side is still open) | App Check, or a per-day counter doc written with the report |
| P7-03 | low | F13 | firestore.rules | A suspended person's public card, stats and usernames are not on the checked write list, so the name and photo stay visible until the owner deletes the account or the data | Decide whether the owner may delete `public/{uid}` (P8) |
| P7-04 | low | F13 | firestore.rules | Suspension is not checked on reads (quota), on the public card, areas, stats, invite use or hostslots. Joins, posts, comments, messages, requests, Clubs, challenges and notices are checked | By design; see CHANGELOG alpha.8 |
| P7-05 | low | F13 | app.js | Old owner-dashboard report code (adminReportTools, admcheck, admremove, admdone) and the old report sheet were still in app.js; feed, story and comment reports opened the old sheet | fixed in v4.0.0: all of it is deleted; reports from feed posts, stories and comments now open the P7 report sheet (a see-through base page lets it open with no page behind it) |
| P7-06 | low | F13 | ui4/p7.js | Report details F13-02 "Include the last 10 messages" is not built. "Also block" is offered after the report is sent, not before | Decide with the owner |
| P7-07 | low | F14 | ui4/settings.js | Feedback history and the "5 a day" check across devices (F14-02, F14-03) are not built; the count is still per phone | Needs a counter document or App Check |
| P7-08 | low | F6 | firestore.rules | A removed challenge member's score document stays in the database (the leaderboard only shows current members, and nobody can delete another person's score) | Accept; it goes when the challenge is deleted |
| P7-09 | low | F13 | ui4/safety.js | Helpline numbers (112, 1930, 1098, 181, 14416) and the cybercrime.gov.in and dpb.gov.in links were written from memory | fixed 3 Dec 2026: checked against official sources; 112, 1930, 1098, 181, 14416 and cybercrime.gov.in are correct; the Board link was wrong (dpb.gov.in does not resolve) and is now dpbi.gov.in |

## Found in P8 (4.0.0 release candidate), not fixed
| ID | Sev | Area | Where | What | Plan |
|---|---|---|---|---|---|
| P8-01 | low | UI | app.js | You > Settings still opens 3.x sheets for Plan and targets, Body and BMI, Notifications, Sharing and nudges, Send feedback, Add to home screen and the profile photo picker (the P1 settings pages link to them through the "legacy" rows). They work and meet the 44 px and contrast checks, but they do not use the 4.0 components | Rebuild as full-screen pages in 4.0.1 or later; then delete `settingsSheet`, `installSheet`, the feedback, avatar and crop sheets |
| P8-02 | low | UI | app.js | You > Today and Progress still draw 3.x cards inside the new frame (weekly goal, starter challenge, calendar, wins, birthday goal, recap), and the Timer and Challenges sheets opened from the + Log sheet are 3.x sheets | Rebuild with the Home Today card and the Progress charts in a later release |
| P8-03 | low | rules | firestore.rules | Old-shape rules are kept on purpose so cached 3.x apps keep working | Drop in 4.0.1: docs/REDESIGN-PLAN.md section 10 lists each rule and what it guards |
| P8-04 | low | a11y | real devices | VoiceOver, TalkBack, largest text, reduced motion, landscape and thumb reach were checked only in an emulated browser | Go-live checklist row 12 |
| P8-05 | low | a11y | index.html | The viewport allows pinch zoom again (fixed in 3.13.0, LC-01); text at 200 percent was checked as a 188 px wide layout, which is stricter than font-only scaling | Re-check with Larger Text on a real phone (row 12) |

## Pre-release review of v4.0.0 (3 Dec 2026): findings not fixed in the review commit
Blockers and the high and medium items from the review were fixed in the same commit (see CHANGELOG "Pre-release review fixes"). Everything below was left on purpose.
| ID | Sev | Area | Where | What | Plan |
|---|---|---|---|---|---|
| REV-01 | medium | DPDP | privacy.html, ui4/auth.js | Health data (weight, food, sleep) is covered by the one sign-up consent. There is no separate health-data consent checkbox | Owner decision (with counsel) |
| REV-02 | medium | F10 | firestore.rules (partners) | No cool-off or expiry on partner links (same as P6-01): a link stays until someone ends it | Owner decision, then a rules and app change |
| REV-03 | medium | F9 | firestore.rules (Club messages) | The Club chat create rule does not check blocking between the sender and the other people going, so a blocked person who is still going can write in the chat | Add a block check to the message rule or remove blocked people from the Club |
| REV-04 | low | F2 | ui4/story.js | The 24 hour story expiry is enforced only by the app; the rules still let a friend read an older story post | Add a time check to the events read rule when stories get their own kind |
| REV-05 | medium | Trust and safety | rules, app | Photos in posts and one-to-one chats are not checked for nudity or abuse (no free automatic check exists); only reports catch them | Owner decision (paid scanner or stricter limits) |
| REV-06 | medium | F9, F6 | firestore.rules (notices) | Club and challenge notice ids are per person, not per kind and Club, so one sender can write many notices to one person (one each per id pattern) | Make ids per kind and Club or challenge, as the nudge id is per day |
| REV-07 | low | F9 | firestore.rules (private detail) | The host can rewrite the `names` map of the people going (first names shown to the others) | Limit the host to removing names |
| REV-08 | low | F13 | ui4/p7.js, rules (reports) | `about` on a report is written by the reporter's app, and so can name someone who is not the author of the reported item; the owner screen should warn when the stored author differs | Show the stored author next to `about` in the owner queue |
| REV-09 | low | F13 | firestore.rules | `notSusp()` is not applied to the public card or to claiming a username, so a suspended person (who is also signed out by the console step) could still change them | Add `notSusp()` there |
| REV-10 | low | Privacy | ui4/p5x.js, p6x.js | After-Club answers for Clubs you are no longer listed in, and challenges you created that others are in (they are ended, not deleted), are not cleaned up when you delete your account | Add a clean-up sweep or a server job |
| REV-11 | low | F10 | firestore.rules, ui4/couples.js | A category missing from `share/{uid}.cats` counts as on (except weight). Defaults are shown in the app but are still defaults | Consider writing all six switches explicitly when linking |
| REV-12 | low | F9 | ui4/p5h.js | No safety card for hosts and no transport tip (arrive and leave in daylight, tell a friend) | Add copy to the host flow |
| REV-13 | low | F7 | ui4/p4.js | The block screen has no "screenshot first" line for people who may want evidence before blocking | Add one line to the block screen |
| REV-14 | low | rules | firestore.rules line 32 | The v4.0.0-alpha.3 header comment contains literal `\n` text instead of line breaks (cosmetic, not code) | Tidy at the next rules edit |
| REV-15 | low | names | app.js, ui4/p2.js | A comment name is the writer's first name. Someone whose whole name passes the name rule but whose first name is exactly "Kinn" would be refused when commenting | Fall back to the full name when the first name fails the rule |
| REV-16 | low | Privacy | ui4/p4.js (removeFriend) | Unfriending leaves your entry on the other person's close-friends list. It does nothing (friendship is checked), and goes when either of you deletes the account | Delete `public/{them}/close/{me}` on unfriend, now allowed by the rules |
| REV-17 | low | Privacy | app.js (deleteAccount) | The close-friends clean-up on account deletion covers current friends (a collection-group query by document id is not possible without a stored field). Entries on the lists of former friends stay | Store the friend id on each entry, then use a collection-group query |
| REV-18 | low | F13 | ui4/safety.js | "This person is under 18" now shares priority 0 and the child counter with child sexual abuse reports, so the queue cannot tell them apart | Add a separate "minor" flag between 0 and 1 |
| REV-19 | low | docs | firestore.rules header, privacy.html | Club cells are 0.25 degree squares (about 28 km); nine make a block about 80 km across. Older comments said each was about 80 km | Comments fixed in the policy; tidy the rules comment |
| REV-20 | medium | Auth | Firebase console | The 8 character password minimum is only a client hint | Owner: turn on the Identity Platform password policy with a minimum of 8 |
| REV-21 | low | Auth | app.js (loadUser) | An account whose users document is missing and whose phone has no saved date of birth can no longer have the document created by the app (the age gate refuses it); setup asks for the date but the save is refused until the document exists | Add a small "confirm your date of birth" screen that creates the document |
| REV-22 | low | F9 | ui4/p5x.js | Blocking removes the person from a Club you host without a notice (by design: the block screen says they are not told, and the notice rule refuses a notice to someone you blocked) | Accept |
| REV-23 | low | Privacy | sw.js, config | The release candidate keeps the version 4.0.0, so a browser that already cached the earlier 4.0.0 files would keep them until the version changes | Not an issue before the first public release |
| REV-24 | low | F9 | app.js (export, deleteAccount), firestore.rules | The old-shape "Clubs I am going to" query uses limit 100 but the rules allow 50, so it is refused (and caught silently): old-shape Clubs are missing from the data download, and are not left on account deletion. New Clubs are handled through my Clubs list, so this only affects old-shape Clubs, which expire within 60 days | Use limit 50 there, or drop with the old shapes in 4.0.1 |

## Phase E review (v2 reskin, 4 Dec 2026): findings not fixed in the E7 commit
Blockers and most high items were fixed in commit "Phase E7: review fixes". These were left on purpose.
| ID | Sev | Area | Where | What | Plan |
|---|---|---|---|---|---|
| E-01 | high | Privacy | Firestore console | Discover copies expire after 30 days by rule and are deleted by the author's app on start, but a copy from someone who never opens the app again stays stored (hidden from others) | Owner: add a Firestore TTL policy on field `exp` for collection group `posts` |
| E-02 | high | DPDP | app.js (legalUpdated), privacy.html, terms.html | Clubs, Discover, XP and the monthly report are new uses of data. The drafts describe them, but people are not asked to agree again | Owner decision with counsel: bump legalUpdated when the drafts are final |
| E-03 | medium | Trust and safety | firestore.rules (city posts) | Discover has no rate limit beyond one copy per crew post; a person can still post many crew posts and share each | Watch reports; add a daily cap if needed |
| E-04 | medium | Age | firestore.rules (clubs, city) | The new club and Discover writes do not repeat the 18+ check (myDobAdult) that the public card has | Add myDobAdult() to club create, join and city create |
| E-05 | medium | Location | ui4/p8.js (kcloc) | "Use my location" for a club rounds the public spot to about 1 km, but it still sits near where the owner was standing | Suggest picking a named area; consider coarser rounding |
| E-06 | medium | F9 | firestore.rules (club messages) | Blocking inside a club is hidden by the app only; a blocked member can still write in the club chat | Same fix as REV-03 for clubs |
| E-07 | low | Push | push Worker | Push texts for meetups still use the old wording | Update the Worker copy with the next Worker change |
| E-08 | low | F13 | ui4/p7x.js (admin queue) | The owner queue opens club, club message and Discover reports by path, but has no remove button for them yet | Add remove actions to the queue |
| E-09 | low | rules | firestore.rules (clubs) | The owner may lower the member count by one without removing anyone | Tie the count change to a member delete in the same write |

## UI polish branch (feature/ui-v2-polish, 4 Dec 2026): before release
- **Fixed (4 Dec 2026):** the privacy notice now covers the profile bio and link, 24-hour stories and posts that stay; TERMS_VERSION is 2026-12-04.2 so everyone agrees again.
- **Post "seen" times are still stored but no longer shown** (src/ui4/p2.js:566, src/app.js:1282). The privacy notice says so. Data minimisation: stop writing them, then drop the field. Severity: low.

## v4.2.10 reviews (9 Dec 2026): found, not fixed in v4.2.10
| ID | Severity | Area | Where | Problem | Fix |
|---|---|---|---|---|---|
| R10-01 | fixed 4.3.0 | rules | firestore.rules (public/{uid}/events read) | A public profile's posts (with photos) are still readable by someone the owner blocked; only the card is hidden since v4.2.10 | Add `&& !blockedBy(uid)` to the events read rule (one extra read per post read); rules publish |
| R10-02 | fixed 4.3.0 (names; Club titles still free text) | rules | firestore.rules (Club join and waitlist names) | `names[me]` / `wnames[me]` are only length-checked, not `okName`, so a member can appear as "KinnFit: ..." in a Club chat push; the Club title is not okName-checked either | Add okName() to the join/waitlist name writes, or filter names in the Worker |
| R10-03 | fixed 4.3.0 | CI | .github/workflows/deploy.yml | Actions pinned by tag (`@v4`, `@v2`), not commit SHA; google-github-actions/auth runs with id-token: write | Pin to full commit SHAs with the version in a comment |
| R10-04 | low | CI | .github/workflows/deploy.yml | `npx --yes wrangler@4.172.1` is exact but not in package-lock (no integrity hash) | Add wrangler 4.172.1 to devDependencies and call `npx wrangler` |
| R10-05 | low | push | worker/kinnfit-push/worker.js (rateOk) | The per-sender rate limit is in memory per Worker isolate, and Club chat writes have no throttle in the rules | A KV or Durable Object counter if spam shows up; v4.2.10 already stacks Club chat to one ping per 30 s |
| R10-06 | fixed 4.3.0 (tests/unit/wake43.test.js) | test | tests/unit/fixes4210.test.js F4 | The "Keep screen on" test reads the source; it does not run the wake lock code | A small behaviour test with a stubbed navigator.wakeLock and document |

## 4.3.0 deferred (10 Dec 2026): speed programme items not in this release
| ID | Area | What | Why not now |
|---|---|---|---|
| P4 | photos | Photos out of Firestore into R2 (`img.kinnfit.com`) | Next release; needs the owner to create the R2 bucket and custom domain first, and moves real photos |
| P5.2 | feed | Query only friends who posted since the last load (`lastPostAt` on the public card) | Cached posts would show stale reaction and comment counts; needs a design for refreshing counts, plus a rules change |
| P5.5 | start-up | Load the 180 older days only when needed, using a stored summary (`sum`) | Needs a new user-doc field with a rule, and streak/XP read from it; worth its own release |
| P6.2 | database | App Check on, and `request.query.limit` in rules for lists | App Check is owner setup (reCAPTCHA key); several app listeners have no limit today, so a rules limit would break them first |
| P6.4 | offline cache | Single-tab Firestore cache | Needs a rebuilt fb.js bundle (ADR 0001) |
| P6.1b | push | Cloudflare Queue when more than ~500 people are due in one slot | Needs a Queue binding (owner); 25-at-a-time is enough until then |
| P1.7b | pages | `content-visibility` on the covered main screen | Would collapse the page height and lose scroll; skipping the redraw already removes the work |
| P7 | vitals | Real-phone INP measurement (web-vitals to a Worker) | Needs a privacy notice update and owner review |
| SEC-430a | rules | Host update of a Club detail (`listsOk`) checks only the keys of `names`/`wnames`, not the values, so a host could set any display name for an attendee (no okName). Older than 4.3.0 | Require okName on changed values, or keep existing values unchanged |

## Communities rules check (11 Dec 2026): found in the live app, not fixed

| ID | Severity | Area | Where | Problem | Fix | Status |
|---|---|---|---|---|---|---|
| LEGAL-1 | high | Policy | privacy.html, terms.html, safety.js, settings.js | Complaint times are out of date: the IT Rules change in force 20 Feb 2026 makes it 7 days (pages say 15) and 2 hours for intimate images (page says 24 hours) | Update the text and the owner's report targets | fixed in v4.6.0 |
| LEGAL-2 | medium | Policy | privacy.html, terms.html | The Grievance Officer is "the KinnFit team"; the rules ask for a name | Owner chooses the name to publish | open, owner |
| TS-09 | medium | Club chat | p8.js `kcmsgreport` | A reported club message is not copied into the report, so its sender can delete the proof | Put the message text in the report | fixed in v4.6.0 |
| COST-1 | medium | Clubs | p8.js `loadInside` | Opening a club reads up to 300 members plus 60 chat messages; a 1,000-person club would pass the free daily reads on its own | Load members only on their tab; keep the name on the message; page the list | fixed in v4.6.0: about 53 reads to open a community and its chat, 200 members at most |

## Second test pass of 6.2.0 (24 Dec 2026): found, not fixed
Full list with all 120 items, the lows and what was not covered: `docs/test-reports/2026-12-24-second-pass.md`. "checked" = repeated in the code by hand; the others are agent code reading.

| ID | Severity | Area | Where | Problem | Fix | Status |
|---|---|---|---|---|---|---|
| SP-E1 | high | Story | p2.js:950, 1037 | A story reply stays in the box after "Reply sent"; a second tap sends it again (seen live; same in 6.1.0) | Clear the input before the redraw | fixed in 6.2.0 (BUG-090) |
| SP-G1 | high | Gym | log.js:128-129 | A new routine with an existing name silently replaces it | Refuse or ask on a duplicate name | fixed in 6.2.0 (BUG-093) |
| SP-G2 | high | Gym | p3w.js:106 | Back in the routine builder discards it without asking | Confirm like leaveMeal | fixed in 6.2.0 (BUG-094) |
| SP-F1 | medium | Friends | p4.js:152 | Send request to someone who asked you says "You are now friends" even when the accept failed | acceptReq returns ok | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-F3 | medium | Friends | app.js:1186 | Remove friend fails silently and they come back | Let the friends delete throw | fixed in 6.2.0, but it never threw on screen; really fixed in 6.2.2 (BUG-096) |
| SP-F5 | low | Friends | app.js:584 | An expired outgoing request auto-friends on their new request | Check reqExpired and declined | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-S1 | high | Setup | p1.js:311-313, setup.js:60-72 | "Lose fat" with a low BMI (or no stored date of birth): "See my targets" does nothing, no message (errors drawn only on the goal step) | Draw e.goal and e.dob on the body step | fixed in 6.2.0 (BUG-091) |
| SP-T1 | high | Track | p3r.js:92, 267 | Restored run, then Resume: says Live but GPS never restarts, distance frozen, no GPS-lost warning | Call watch() in resume2 when no watch is running | fixed in 6.2.0 (BUG-092) |
| SP-TS1 | high | Age | firestore.rules 549, 608, 841, 484, 1176, 1314 | 18+ checked only on users/public create; requests, chats, events, comments, community joins, Discover have none (widens E-04) | Add myDobAdult() to those creates | fixed in 6.2.0 (BUG-095) |
| SP-TS4 | medium | Events | p5h.js:122, clubs.js:165 | "Use my location" pin saved to about 1 m and readable by anyone who joins an open event | Owner choice: coarser pin, pin near start time, or approve each | owner chose: pin rounded to about 100 m; done in 6.3.0 (`tests/unit/v630.test.js`) |
| SP-TS2 | high | People you may know | newp.js:78-99, rules 355 | Private accounts listed by default and the list can be paged; public card readable by strangers | Owner choice (defaults-on rule) | owner chose: no change (defaults-on rule), 6.3.0 |
| SP-TS3 | high | Moderation | p7x.js:162, rules 836-839 | Suspend leaves the person's events and communities live; owner cannot list them | Admin list + close on suspend | owner chose: list and close on suspend; done in 6.3.0 (rules and `tests/unit/v630.test.js`) |
| SP-P1 | high | Privacy | privacy.html, p2.js:963 | "Who viewed my story" (6.2.0) is not in the privacy page | Add a line and bump legalUpdated | owner chose: privacy line with the page's own date, no re-agree; done in 6.3.0 |
| SP-P2 | high | Deletion | app.js:1245-1322 | Your views/{me} and clast/{me} on others' posts stay after account deletion | Track and delete them | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-P3 | high | Stories | p2.js:170 | Stories deleted only when the poster reopens the app; policy says 24 h | TTL policy or wording | owner chose: TTL policy; stories carry exp in 6.3.0; owner turns the policy on (SETUP.txt) |
| SP-P4 | medium | Track (6.2.0) | p3r.js:300 | Run outline built from the untrimmed route, ignores "Hide start and end" (owner-only, not shared) | Use spts when hide is on | fixed in 6.2.0 for new runs; older runs in 6.2.2 (BUG-098) |
| SP-X1 | medium | Communities | rules 841-846, 304-312 | Any member can add a community event despite the host setting, then notify all members repeatedly | kMay check on create and in kcNoteRel | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`, rules tests) |
| SP-X2 | medium | Notices | rules 238 | A stranger can write unlimited fake reaction notices with own text to any public account | Check the cheer exists | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`, rules tests) |
| SP-K6 | medium | Kin | p2.js:842 | Double tap on audience Save saves twice | busyStart guard | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-K5 | low | Story | p2.js:1027 | Esc discards a typed story reply | First Esc blurs the reply | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-T4 | medium | Food | p3f.js:530, 538 | Edit or delete of an own dish offline is two writes; a closed app can lose the dish | One batch | fixed in 6.2.1 (`tests/unit/v621.test.js`) |
| SP-C4 | medium | Communities | p8.js:295-298, 564 | Leaving deletes posts before the leave batch; a failed leave keeps you in without them | Check online first; leave first | fixed in 6.2.1 (`tests/unit/v621.test.js`) |
| SP-C2 | medium | Block | p4.js:369-381, 346 | Blocking does not touch communities, though the block screen says they won't see your posts | Leave/remove on block | owner chose: remove from your communities; done in 6.3.0 |
| SP-S3 | medium | Camera | storycam.js:140 | After "Camera is off", the Post/Story switch removes the message and leaves a dead shutter | Pass st.err in setMode | fixed in 6.2.1 (`tests/unit/v621.test.js`) |
| SP-S4 | medium | Camera | storycam.js:135-136 | Gallery pick keeps the camera warm 60 s | closeCam(false) on a picked file | fixed in 6.2.1 (`tests/unit/v621.test.js`) |
| SP-K1, K2, S2, S5, T2, T3, T5, C1, C5, A1, A3, D6, P5-P7 (C3 and TS8 done in 6.3.0; TS6 no change by the owner) | medium | various | see report section 4 | Agent-read medium findings | see report | open, not checked |
| SP-v621 | medium to low | various | see report section 0c | T4, C4, S3, S4, E2, E5, E7, E12, T11, A1, A3, D6, P5, K1, T5, G3, G4, G5, G8, G9, F6, F8, W5, T7, X3 | see report | fixed in 6.2.1 (`tests/unit/v621.test.js`, X3 rules test), not live |
| SP-lows | low | various | see report section 5 | 40 low findings | see report | open, not checked |
| SP-E2 to E12 | medium to low | Live audit | see report section 7b | Focus lost after posting; two Cancels under "Posting…"; Viewed-by buttons 36 px; host gets "You're in"; small tap targets; story crop | see report | open, not checked |
| SP-E3, E4, E6, E9, E11, F2 | low to medium | Posting, stories, events, friends | see report section 0b | Live-audit and third-round items | see report | fixed in 6.2.0 (fix-all, `tests/unit/v620b.test.js`) |
| SP-G3 to G10, F2, F4, F6 to F8, W2 to W7 (G7 and W7 done in 6.3.0) | medium to low | Gym, challenges, Inbox, communities, push Worker | see report section 5a | Third-round agent findings | see report | open, not checked |
| SP-L1 to L10 | medium to low | Growth and limits | see report section 5b | Free plan runs out at about 160 busy visits a day; push Worker cap of 40 phones a run; no error reporting; hot area counter; Discover 40 reads per open | see report | open, not checked |
