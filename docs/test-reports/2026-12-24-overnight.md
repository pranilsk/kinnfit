# KinnFit 6.2.0: overnight work and full check (23-24 Dec 2026)
**All 4 requests are done and tested. Nothing is live.** Pull request: https://github.com/pranilsk/kinnfit/pull/56
- Posting: "Posting…" stays until the post is really saved, then you land on it. Cancel now really cancels (proved before and after).
- Stories: the page behind no longer moves. New: an eye on your own story shows who viewed it.
- Track: "Past walks and runs" on the tracker, each with its route drawn as an outline.
- Bugs found overnight: 17. Fixed: 16. Open: 1 (needs your choice: the "Public in city" switch does nothing). Then a second test pass (its own report): its 6 high bugs are fixed too (BUG-090 to 095).
- Posting time on a slow phone: getting the photo ready about 3.4 s → about 2.2 s (middle of several runs); saving about 3.2 s (unchanged, it is the upload).
- Rules publish needed: **yes** (who viewed a story; 18+ check on reaching others). Push Worker deploy needed: **no**.
- All checks pass (lint, syntax, 927 tests). Your steps for the morning are at the end.

---

## 1. Your four requests: how each works now

### 1.1 Posting was slow, and Cancel did not cancel
**What was wrong.** After you tapped Post, the app waited at most 10 seconds and then said "Couldn't post", but the post kept travelling to the server in the background. When you then tapped Discard, the screen closed, yet the post still arrived a moment later. That is why cancelled posts showed up.

**How it works now.**
- After Post, a "Posting…" bar covers the editor with a spinner and a Cancel button. It stays until the server has the post. On a slow line it says "Still posting. The connection is slow." Without internet it says the post will go when you are back online and that you can Cancel.
- When it is saved, the editor closes and you land on **Kin** with your new post at the top (or on **your profile** for "Only me" posts).
- **Cancel**, the close button, Esc or the phone's **Back** while posting all ask "Stop posting?" ("Stop and discard" / "Keep posting"). Stop really deletes it, also a post still waiting offline: the delete is queued right behind the save, so it always wins.
- If the post finished while you were answering, Stop takes it down again, the same as Undo.
- Undo now says "Post removed." only when it really was removed; otherwise "Couldn't remove it…" and the post stays (BUG-080).

**Proof.** A robot posts a 12-megapixel camera photo on a phone-like setup and also presses Cancel while saving.
- Old version (6.1.0 code): there was **no Cancel while saving**, and **the cancelled post appeared anyway**. This reproduces your report.
- New version: Cancel is there, and **the cancelled post never appeared**.
- Connection lost while posting (you cannot start a post with no internet; Post is greyed out, so this is the real case): the robot taps Post, cuts the connection at once, taps Cancel, then comes back online and looks in the database itself.
  - Old version: no Cancel, and **the post reached the database** once back online.
  - New version: the screen says "You're offline. It will post when you're back online, or tap Cancel." After Stop, **nothing reached the database**.
- Unit tests cover the race (cancel before, during and after the save).

**Where the 5 to 7 seconds go.** Measured with the robot on a phone-like setup: CPU 4x slower than this PC, 10 Mbit/s download, 2 Mbit/s upload, 60 ms delay. Each figure is the middle value of 3 posts.

| Step | Before (6.1.0) | After (6.2.0) |
|---|---|---|
| Getting the photo ready (shrinking a 12 MP photo) | 2.1 to 4.7 s over 3 runs, middle 3.4 s (first try of a run up to 5.2 s) | 1.1 to 3.1 s over 5 runs, middle about 2.2 s (first try up to 4.5 s) |
| Photo size sent | 462 kB | 461-462 kB (the same picture) |
| Saving (Post until it is on the server) | 3.1 to 3.3 s | 3.1 to 3.5 s (now waits for the real save) |
| Cancel while saving | not possible; cancelled post appeared | works; nothing appears |
| Cancel after the connection dropped | not possible; post saved once back online | works; nothing saved |

- What was made faster: the app tries photo qualities in a smarter order. At most 5 tries instead of up to 9, and the saved picture is exactly the same.
- What is left: the save time is almost all the upload. 462 kB at 2 Mbit/s is about 1.9 s before the server even answers. The only way to make that much faster is a smaller photo, which is your open photo decision (BUG-071). I did not change photo quality.
- Robot numbers vary by ±1 s between runs (this PC was also running other robots at times). Treat them as "about", not exact. The robot's step times also include its own short waits.

### 1.2 Stories: the page behind moved
- While a story is open, the Kin feed or profile behind it is pinned: swipes and the mouse wheel do nothing to it. When the story closes, the page is exactly where it was.
- The phone's Back now closes the story first (and closes the camera, turning it off). Before, Back changed the tab and left the story up (BUG-074).
- Proof: unit tests of the pin and unpin, including closing twice. Checked by hand in the browser: 600 px down before the story, still 600 px after. That check found BUG-085 (the page used to jump to the top on close), now fixed. Not tried on a real iPhone or Android (see section 4).

### 1.3 New: who viewed my story
- On **your own** story there is an eye with a number. Tap it for "Viewed by N": names and how long ago, newest first.
- It is stories only. Posts are unchanged.
- Privacy (in the database rules):
  - Only you can read the list.
  - A viewer can add only themselves, once, and only while the story is live (26 hours).
  - Viewers must be allowed to see the story.
  - Blocked people (either way) cannot add themselves and are left out.
  - Suspended accounts cannot add themselves.
- Friends can no longer write the old "seen" field on stories. The view list replaced it. Phones still on 6.1.0 will simply not record views until they update; nothing breaks for them.
- If the list cannot load it says so, with Try again (BUG-079). A story shared again under the same id does not show the old viewers (BUG-083).
- Deleting a story also deletes its view list.
- Proof:
  - 3 new rules tests on the database emulator: a friend adds only themselves, once, and only the owner reads the list (a stranger on a crew story, a suspended person and an expired story are refused); blocked people are refused either way; a story no longer takes the old "seen" field, while posts and cheers still work.
  - Checked by hand too (section 3).
  - Unit tests for the list and the sheet.
  - A security review passed it.
- **Rules publish needed: yes.**

### 1.4 Track: history of walks and runs
- What I found saved today: routes have been saved since v4 (full route, owner-only). A history page existed but was hidden behind the settings sheet and had no pictures.
- Now there is a **"Past walks and runs"** link on the tracker's start page (+ > Run, just under Start). Each row shows the date, the time and the pace, and the route drawn as a small outline.
- New walks, runs and rides save a small outline (at most 40 points) inside the day's log. Older ones draw theirs from the saved route once, then remember it.
- So **older runs do have routes**, as long as they were tracked with location. Timed activities (no GPS) say "No route (timed)". If a route is missing it says "No route saved"; with no internet, "Route needs internet".
- It covers the last 6 months. It waits for older days instead of saying "No walks or runs yet", and has "Show more" after 80 (BUG-081).
- Note for you: the outline is made from your full route, not the privacy-trimmed one. That is fine because only you can read your day log, but two reviewers suggested the trimmed one as extra care. It is easy to switch if you prefer.

---

## 2. Bugs found overnight

### Fixed (16), each with a test that failed before and passes now
| # | Severity | What was wrong |
|---|---|---|
| BUG-086 | high | "Edit set" saved but stayed open, so a second tap saved again. A slip made earlier tonight (never live); every other note added in 6.2.0 was checked for the same slip |
| BUG-073 | high | "Show more comments" did nothing: two buttons had the same name, so the 6.1.0 fix never worked on screen |
| BUG-074 | high | Phone Back left a story open (page behind locked) and the camera on |
| BUG-075 | medium | Double taps: story reply sent twice, group invite declined/blocked twice, two groups made |
| BUG-077 | medium | Editing a food entry or a set was saved in two halves; if one failed, the entry was lost or doubled. Now one save |
| BUG-079 | medium | "Who viewed" said "Nobody has opened this story yet" when it simply could not load |
| BUG-080 | medium | Undo said "Post removed." even when the delete failed |
| BUG-085 | medium | Closing a story jumped the Kin feed back to the top (found by hand in the browser) |
| BUG-081 | medium | "Past walks and runs" said "none" while older days were still loading; stopped at 80 |
| BUG-089 | medium | Without internet, Block on a group invite hung and never blocked; also a post save that fails in an unexpected way can no longer leave "Posting…" up, and Undo runs once per post |
| BUG-087 | low | While posting, focus stayed behind the "Posting…" screen and screen readers repeated it every second |
| BUG-088 | low | Block on a group invite could stay switched off with no message if blocking failed |
| BUG-076 | low | After a camera photo, the screen showed nothing for a moment. Now "Preparing your photo…" |
| BUG-078 | low | Enter twice on a big weight change asked twice; a report notice that is gone did nothing |
| BUG-082 | low | A cancelled post answering late could let a double tap post twice |
| BUG-083 | low | A story shared again could show the old one's viewers (owner-only, nothing leaked) |

### Not fixed (needs you)
- **BUG-084 (medium, your choice): the "Public in {city}" switch on a post does nothing.**
  - What happens: no city copy is ever made, so posts never show on Discover. Discover's empty screen still tells people to use the switch.
  - This is the same in 6.1.0, so it is not new.
  - Since 5.2.2 the Discover copy is off on purpose, which is why I did not switch it back on overnight.
  - Choose: turn the city feed back on (small change, plus Cancel must also remove the city copy), or hide the switch and change the Discover text.

### Looked at and left as they are (by design or unproven)
- With no internet, settings and profile switches say "Saved". They are queued and do save when you are back online; this is how the app is built (offline-first).
- Accept and Cheer have no "busy" state. A double tap is harmless (the same value is written twice). Not proven to cause a problem.
- If removing your Discover copies fails during account deletion, the app does not say so. Those copies expire by themselves after 30 days.
- An admin deleting a post through moderation leaves its view list behind. Only the post's owner can read it.

---

## 3. What was tested
- **The four requests**: unit tests, rules tests on the database emulator, and the posting robot (before and after).
- **Robots, full run on the local copy** with 100 made-up people (folder `.qa-runs/2026-12-23-21-57-29-full`, 43 min):
  - rules: 1,597 permission tries. 2 odd results: "a second community post within 30 s was accepted". They came back later (up to 7 in one run), so I looked properly:
    - The community rules did not change in 6.2.0.
    - A diagnostic showed the local test database (the emulator) gave the second request exactly the same time stamp as the first, to the microsecond. To the rules the stamp then did not change, so the 30-second check never ran.
    - Real Firestore gives each request its own precise time, so the live app is not affected. Your rules tests for "one post every 30 seconds" pass every time.
    - The robot now tries those cases again a second later, which still tests the rule. Two runs after that change: clean, including 2 retried cases that the rule correctly refused.
    - Optional extra care for later (a rules change, so not done overnight): the post rule could also refuse when the stamp did not move.
  - users: 100 of 100 people finished; 4,152 saves; the app opened in 0.85 s (middle value; 2.2 s for the slowest tenth); one busy visit = 318 reads + 53 writes (306 reads in 6.1.0).
  - taps: 8 buttons tapped fast, clean. hard: 5 awkward cases, clean. rush: 18 people on a 10-place event stopped at exactly 10; 22 joined one community, clean.
  - buttons: 947 presses on 144 screens, no errors or dead buttons (the only "dead" one is Send with no text, which is correct).
  - two (two people: ask, approve, join, remove): stopped after 5 of 9 steps on a reload during that run. I was changing the version number while it ran.
- **Re-runs on the final code**: rules: clean (1,597 tries). two: all 9 steps passed. Second full run (`.qa-runs/2026-12-23-22-57-52-full`, 24 min): rules, users 100 of 100 (opening 0.76 s middle value, 318 reads + 53 writes per busy visit), taps, hard, two 9 of 9, rush, all clean. Its last two steps (posting speed and buttons) did not start because the local database emulator dropped its connection after the rush step; posting speed was measured separately (section 1.1) and the button robot was run again on its own: 900 presses on 137 screens (21 min), no errors. Its one "nothing happens" is the Inbox "All" chip, which is already selected when the Inbox opens, so that is correct.
- **By hand in the browser** (local copy, phone size, made-up people):
  - Track > "Past walks and runs": a new run shows its saved outline, an older walk draws its route from the saved route, and a timed ride says "No route (timed)". With no activities: "No walks or runs yet".
  - Story: while open, scrolling does not move the feed. Closing puts it back (after the BUG-085 fix). Back closes the story and stays on Kin.
  - Who viewed: Aarav (u001) opened Priya's (u002) story. The database got exactly one record, his own, through the real rules, and no old "seen" field. Priya's story shows an eye with 1, and tapping it lists "Viewed by 1, Aarav Sharma".
  - Small polish: on a 375 x 812 phone, "Past walks and runs" sits half below the bottom edge of the tracker until you scroll a little. Left as is (your minimal layout); easy to move up if you want.
- **Button robot, one area at a time** (new user, Kin, Inbox, Chats, Create, Discover; 5 minutes each): 476 presses, no findings. It did not get much deeper than the all-areas run; the robot stops at its own depth limit, not the clock.
- **A second reviewer** read the parts nobody had read: found BUG-086 (high, my own slip from earlier tonight), BUG-087 and BUG-088, all fixed. Its other notes were checked and are not bugs (the Cancel colour is fine because the app has one dark theme; Edit food saving the same amount again is harmless).
- **Last check on the very latest code**: quick robot set (rules, 20 people, taps, awkward input, two people) and the posting robot. All clean apart from the emulator time-stamp quirk above (posting: photo ready 1.1 s, saved 3.3 s, Cancel works).
- **Final code review** of the whole change: nothing blocking. It found BUG-089 (fixed) and two notes placed on the wrong line (moved, no code lost). Its point about "Loading" in history was already handled.
- **QA team** (a lead plus a screens specialist and a data specialist) read all the 6.2.0 changes: 6 findings, 5 fixed (BUG-079 to 083), 1 is your choice (BUG-084).
- **Code review and security review** of the four requests: all findings fixed. Security: pass.
- **All checks** (`loops/run-gates.ps1`): pass: lint, syntax check 84 of 84 files, and 927 of 927 tests (including the database rules tests on the emulator).

## 4. What was not tested
- Real phones (iPhone, Android): the story page-lock, camera, Back button and posting bar were only tested in a desktop browser and by reading code.
- kinnfit.com and the live database (never touched, as asked).
- Phone notifications, live sign-up emails, GPS on a real device, and map tiles (blocked in the local copy).
- About 560 to 600 of the button-robot screens were not reached in its time limit (each run picks its own path; the two runs reached 144 and 137 screens). The new screens (Posting…, Viewed by, Past walks and runs) were tested by unit tests, the posting robot and by hand, not by the button robot.
- The photo-quality speed-up on a real phone (only measured in the phone-like browser).

## 5. Your steps in the morning
1. Read the pull request (link at the top). Merging is your call.
2. Answer BUG-084: city feed on, or hide the switch?
3. After merging: Actions > deploy > Run workflow, type `deploy`. It publishes the Firestore rules (**needed: yes**) and then the site.
4. Push Worker deploy: **not needed**.
5. On your phone after the update: post a photo and tap Cancel while it saves; open a story and try to scroll; open your own story and tap the eye; open Track > Past walks and runs.

## Permission checks that blocked something overnight
- None blocked the work. The gate script needs `-ExecutionPolicy Bypass`, as its own instructions and the GitHub checks use.
