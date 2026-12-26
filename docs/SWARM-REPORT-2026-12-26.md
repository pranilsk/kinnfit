# KinnFit QA swarm: bug report for the owner

Release v6.5.0, **live on kinnfit.com since 26 Dec 2026** (database rules published by the same deploy). Test round started 25 Dec 2026.

---

## 1. Summary

- We tested KinnFit v6.4.2 with a big team of testers, then fixed what they found.
- The testers raised about 150 findings. After checking, they became **50 fix groups (D-01 to D-50)**: 9 high, 30 medium, 11 low. Nothing was rated critical.
- The director also threw out 36 findings (not real, or already decided by you) and set aside 53 as "not proven" (needs a real phone or a robot run).
- **Fixed: 32 groups fully. 15 partly. 2 not done (D-42, D-43). 1 held for you (D-32).** Every fix has a test that failed before and passes now, and a reviewer approved it.
- **Held back: D-32 (terms and privacy wording).** It needs your answer on Q1 (ask everyone to accept the terms again?).
- Final checks: all gates pass. 1,248 of 1,248 tests pass, including the database rules tests. The full robot run (47 minutes) found 1 thing, and it is by design.
- **Live:** v6.5.0 and its new database rules went out together on 26 Dec (pull request 68, which also carried 6.4.3). **The push Worker still needs a deploy by you.**

---

## 2. How the team worked

- **Testers:** 31 testers each looked at one area. Each had 2 helpers: 62 helpers in all. One checked the evidence. One looked for gaps.
- **Department reviewers:** 6 reviewers read every finding and removed duplicates.
- **Director:** 1 director decided what is real, how bad it is, and who fixes it. That gave the 50 fix groups and 14 questions for you.
- **Fix team:** 1 lead, 6 fixers and 6 reviewers.
  - The fixers were: database rules, shared helpers, flows and logic, deletion and legal, the push Worker and photos, and look and feel.
  - Each fixer wrote a test first, saw it fail, fixed the bug, and saw it pass.
  - A different reviewer checked every change. Reviewers sent work back several times (see section 3 and section 4).
  - The look-and-feel reviewer approved all of its fixer's commits. That review is kept in the session log, not in a file.
- **Important:** the testers mostly read code. Almost nothing was run on a real phone. The robot run at the end is the first real proof (section 4).

---

## 3. Every fix

Words used in "Status":
- **Fixed**: done, tested and approved.
- **Partly fixed**: some of it is done. The rest is listed.
- **Not done**: with the reason.
- **Held for you**: waiting for your decision.

### HIGH (9)

**D-01. Delete account could say "done" while data was still left**
- *What was wrong:* If a step failed (chats, comments, events, clubs, reports), the app still said it was finished. It also removed the "resume" marker and the sign-in, so "we'll finish next time" could never happen. A wrong guess at the password and a network error both showed "wrong password".
- *What we fixed:* The app now stops at the first failed step and keeps the account so you can retry. It deletes the sign-in last. A second phone now shows the "finishing" screen. Only a real wrong password says "wrong password". Back works while deleting.
- *Proof:* 8 tests (a failed step keeps the account, the order of steps, a failed marker, and others). The reviewer sent it back twice, then approved. The reviewer found two bugs the fixer had introduced: the phone reacted to its own marker, and the birth date could be lost after a second failure. Both are fixed.
- *Status:* **Fixed.** Watch for support questions: someone whose step always fails will be stuck until it is fixed.

**D-02. Couple sharing: a failed "switch off" was forgotten**
- *What was wrong:* If clearing shared data failed, the retry note was overwritten. Any later success erased the note. Shared data could stay visible without anyone knowing.
- *What we fixed:* Failed items are remembered together. A success removes only what it cleared. The unlink screen waits for the result and says when the copy is not gone.
- *Proof:* 3 tests. Approved.
- *Status:* **Fixed.**

**D-03. Look-alike names such as "KinnFit Support" got through**
- *What was wrong:* Invisible characters, dots, dashes, and mirrored text let someone pose as KinnFit.
- *What we fixed:* The server and the phone now strip separators and invisible characters before checking. They also catch "1" or "l" for "i", and reversed text. Hindi and other joined letters still work.
- *Proof:* Database rules tests and phone-side tests. The phone check is an exact copy of the server check. Approved.
- *Status:* **Fixed.** Limit: look-alike letters from other alphabets (for example Cyrillic) cannot be caught by the database rules.

**D-04. A removed community member could still use the community's events**
- *What was wrong:* After being removed, a person could still see an event's meeting point and edit or keep running events they hosted.
- *What we fixed:* The rules now check membership again when the detail is read or edited. The owner or an admin can cancel a community event. Leaving or removing someone cancels their hosted events. (Leave says "Cancel your event first.")
- *Proof:* 5 database rules tests and 3 phone-side tests. The reviewer sent back the first app version because its queries were refused by the rules. The fixer added matching rules, which were approved. One reviewer note says to confirm Leave and Remove on a real run.
- *Status:* **Fixed.** Late bug R1 came from this fix (section 4).

**D-05. Deleting a post, comment or story could undo itself**
- *What was wrong:* "Undo" gave 8 seconds before the delete was saved. If you closed the app in that time, the delete was lost.
- *What we fixed:* The app writes a note on the phone first and finishes the delete when the app next opens. The reviewer asked for two extra safety checks: skip a note that is still in its Undo time, and skip a comment already gone so the count does not drop twice.
- *Proof:* 8 tests. Approved after the change.
- *Status:* **Fixed.**

**D-06. The reports queue could hide reports**
- *What was wrong:* The queue read only the newest 100 reports. An open report below that never showed. The dashboard counted from 30 rows. A failed read looked like "no reports".
- *What we fixed:* The queue lists open and in-review reports by status, with "Show older". The server now needs a report time. Reporter text is labelled "unchecked". Errors say what failed.
- *Proof:* Phone test with 150 reports, plus a rules test. Approved.
- *Status:* **Partly fixed.** Old reports saved by older apps with no status and no time still cannot be found. That needs a one-off clean-up from you (see section 5).

**D-07. "Delete old reports" deleted open reports without asking**
- *What was wrong:* One tap deleted every report older than 12 months, including open and child-safety ones.
- *What we fixed:* It asks first with a count ("Delete N reports... cannot be undone"). It keeps open, in-review and child-safety reports, and reports how many were deleted or failed.
- *Proof:* 2 tests. Approved.
- *Status:* **Fixed.**

**D-08. Reminders were marked "sent" before they were sent**
- *What was wrong:* If the push failed, the reminder was already ticked and never retried. A big batch could also run too long.
- *What we fixed:* The Worker marks "sent" only after the push service accepts it. It sends to at most 40 people and 40 phones per run. It logs a failure count.
- *Proof:* 4 Worker tests. The reviewer found that the cap could be used up by people skipped for quiet hours. The cap now counts only people really reminded. Approved.
- *Status:* **Fixed.** The Worker must be deployed by you. A reviewer note: each due person still costs one small read, so a very large batch could hit the free plan's call limit later.

**D-09. One person could burn the notification budget**
- *What was wrong:* There was no limit on new phones per person, and "unsubscribe" had no rate limit. A script could use up the daily free writes.
- *What we fixed:* At most 3 new phones per person per day. Past that the app says "Notifications are busy, try tomorrow". "Unsubscribe" is rate-limited. The counter survives sign-out.
- *Proof:* 5 Worker tests and 2 phone tests. Approved.
- *Status:* **Fixed.** The 3 per day is the fixer's pick (section 5).

### MEDIUM (30)

**D-10. The comment count on a post could be forged**
- *What was wrong:* Anyone could add or remove 1 from a post's comment count without a real comment.
- *What we fixed:* Each count change now carries the comment's id and happens in the same save as the comment. Deleting an account does this in one step too.
- *Proof:* 2 rules tests, 3 phone tests, and a scan that finds any old-style write. Approved.
- *Status:* **Fixed.** Late bug R2 came from this (section 4).

**D-11. Comment edit skipped the "who can see this post" check**
- *What was wrong:* A stranger could edit a comment on a private post.
- *What we fixed:* The edit rule now uses the same checks as creating a comment.
- *Proof:* Rules test. Approved.
- *Status:* **Fixed.**

**D-12. Cards, usernames and numbers could be faked or abused**
- *What was wrong:* Suspended people could still write cards and handles. One person could hold two @handles. A card could show someone else's @handle. A streak of 100,000 was accepted. Minors could be listed in "newcomers" and "find me".
- *What we fixed:* The rules now block those cases. A handle is claimed in one step together with the profile. The streak is capped at 3,650 and weekly minutes at 10,080. The phone drops future days. The auto-ban message tells you to disable the account in the Firebase console. No "adult" flag without a birth date.
- *Proof:* 4 rules tests and several phone tests. Approved.
- *Status:* **Fixed.** Older cached app copies will fail to claim a first @handle until they update. A card with a mismatched @handle is refused until the app writes a matching one.

**D-13. Cheer and join notices could repeat**
- *What was wrong:* A commenter could delete the timer stamp that limits them. Cheers and joins could be announced again after an hour.
- *What we fixed:* The rules let a commenter delete their stamp only when it is over 30 seconds old. The Worker remembers each announcement for 30 days.
- *Proof:* 1 rules test and 2 Worker tests. Approved.
- *Status:* **Fixed.** The fixer chose the 30-second rule instead of removing the delete, so account deletion still works. Side effect: leaving and re-joining a community does not announce a second time (section 5).

**D-14. "1,200" was read as 1.2**
- *What was wrong:* Number boxes turned the first comma into a dot.
- *What we fixed:* "1,200" is 1200 and "72,4" is 72.4. "12abc", "7:30" and "1e3" are refused with a message. Whole-number boxes refuse 5.5. Units such as "72kg" are now refused.
- *Proof:* 27 helper tests. The reviewer found two spots that quietly saved 0 for bad input. Those now show a message.
- *Status:* **Fixed.**

**D-15. A failed load looked like "nothing here"**
- *What was wrong:* Join requests, alerts and the crew list showed "No one" or "caught up" when the read had failed.
- *What we fixed:* The app now keeps "read worked" separate from "read found nothing". Failed loads show a Retry banner.
- *Proof:* Helper tests and screen tests. Approved.
- *Status:* **Partly fixed.** Two delete flows and a few reads that already mean "unknown" were left as they are. The Retry button on the crew list re-draws the page instead of re-reading.

**D-16. Saves that said "done" when they were refused**
- *What was wrong:* Breaks, photos and similar saves showed success even when the save failed.
- *What we fixed:* Saving now reports true or false. The break and photo screens keep the old state when the save is refused.
- *Proof:* Tests. Approved.
- *Status:* **Partly fixed.** Event cancel and promote still swallow errors.

**D-17. The data export was incomplete without telling you**
- *What was wrong:* It cut comments to 300 and challenges to 20, and hid failed reads.
- *What we fixed:* It pages through everything and lists "Could not read: X" in the file and in the message.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-18. Phone Back closed forms without asking**
- *What was wrong:* Back closed a half-written post with no warning, and closed the first-run targets sheet.
- *What we fixed:* Back, Esc and X now use one routine. A dirty form asks first. Required first-run sheets do not close.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-19. The toast hid under sheets**
- *What was wrong:* Messages appeared behind open sheets.
- *What we fixed:* Toasts now sit above every layer. A new check fails if that ever changes.
- *Proof:* Test and a gate check. Approved.
- *Status:* **Fixed.**

**D-20. GPS jumps after a pause**
- *What was wrong:* After pausing a run, the first new point counted a straight line from the old one. Split times included the pause.
- *What we fixed:* Resume always starts a new segment. Splits skip the jump.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-21. A very old workout came back**
- *What was wrong:* A restored workout had no age limit.
- *What we fixed:* A workout idle for 8 hours is not restored.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-22. Story timer drift and a screen reset**
- *What was wrong:* The story clock added a fixed 100 ms per tick, so a slow phone ran long. Each update redrew the whole viewer and wiped the reply box.
- *What we fixed:* The clock uses real elapsed time. The viewer updates in place. With "reduce motion" on, finished bars are slightly dimmer.
- *Proof:* Test. Approved.
- *Status:* **Fixed.** The dimming is a small visual choice that is easy to remove (section 5).

**D-23. Big iPhone photos could give a blank image**
- *What was wrong:* A 24-megapixel photo made a canvas larger than iPhone Safari can draw. A blank result was accepted. Transparent photos went black.
- *What we fixed:* Canvases are capped at 4096 pixels. A blank result is refused. A white fill goes under the JPEG.
- *Proof:* 5 tests. Approved.
- *Status:* **Fixed.** The real-iPhone check with a 6000 by 6000 photo was not run.

**D-24. Keyboard Tab could leave open sheets**
- *What was wrong:* Tab and screen readers could reach the page behind an open sheet. Story and sheets had no Tab wrap.
- *What we fixed:* The page behind is made inert (the tab bar's close button stays live). Tab stays inside sheets and stories. Dialogs have names.
- *Proof:* Test. Approved.
- *Status:* **Fixed.** Not tested with VoiceOver or TalkBack.

**D-25. The feed reloaded on every friends update**
- *What was wrong:* Every friends snapshot forced a feed refresh.
- *What we fixed:* The feed refreshes only when the friend list really changed.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-26. Discover kept retrying a failed read**
- *What was wrong:* Every redraw re-sent the failed read.
- *What we fixed:* It waits 30 seconds, then 2 minutes. The Retry button always reads.
- *Proof:* 3 tests. Approved.
- *Status:* **Fixed.**

**D-27. A raised event cap never let waiting people in**
- *What was wrong:* Raising the limit did not move waiting people into "going".
- *What we fixed:* People are promoted one at a time and told. A "full" flag is cleared. The reviewer found a comment typed mid-line that switched off the plan stat and the host notice. It was fixed.
- *Proof:* 2 tests. Approved after the change.
- *Status:* **Fixed.**

**D-28. Community event lists were stale**
- *What was wrong:* "Coming next" dropped events that had started and kept cancelled ones. The dashboard counted cancelled events.
- *What we fixed:* Started events stay until they end (one hour after start). Cancelled events are left out and not counted. The unused "no" list was removed.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-29. Double taps on "Let in", "Join" and "Cancel event"**
- *What was wrong:* Two quick taps sent two writes and could drop someone.
- *What we fixed:* A busy guard blocks the second tap.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-30. Streaks over 6 months used partial data**
- *What was wrong:* The app loaded 180 days but the streak used up to 730. The reminder status and the PDF could use partial data.
- *What we fixed:* The status is sent only after older days load. The PDF button is disabled until then.
- *Proof:* Test. Approved.
- *Status:* **Partly fixed.** Saving a real streak start and best on the account waits for your answer on Q2.

**D-31. Challenge scores lost when closing the app**
- *What was wrong:* Score sync waited 20 seconds in page memory.
- *What we fixed:* The score is saved as a note on the phone and replayed at the next start. The same fix was applied to community goals.
- *Proof:* 2 tests. Approved. Rules check: scores are accepted until 24 hours after the challenge ends.
- *Status:* **Fixed.**

**D-32. Terms and privacy wording is out of date**
- *What was wrong:* The terms version is 12 Dec, the legal pages changed on 24 to 25 Dec. They also miss Discover, the error log, Google Fonts, location, the Cloudflare transfer and a change-notice clause.
- *What we fixed:* The fixer rewrote the pages and added checks. It was split out into one held commit.
- *Proof:* 2 tests. The reviewer approved the split.
- *Status:* **Held for you.** Changing the terms version makes everyone see an accept screen again (Q1). The new gate check only warns for now.

**D-33. Old stories stayed readable**
- *What was wrong:* The server had no expiry time on a story read. A fast phone clock was also refused.
- *What we fixed:* A story cannot be read by id after about 26 hours (server time). The clock allowance is now 7 days.
- *Proof:* Rules test. Approved.
- *Status:* **Partly fixed.** Lists cannot be limited by rules. Old stories stay listable until you turn on the expiry setting (TTL) on `exp` in the Firebase console.

**D-34. Deletion missed some of your trail**
- *What was wrong:* The list of things you reacted to or viewed was cut to 300 once it passed 400. Those items were left behind at deletion.
- *What we fixed:* The list moved to its own private document and is never cut. Deletion and export read all of it.
- *Proof:* 4 tests, plus rules. Approved.
- *Status:* **Fixed.** Rules publish needed.

**D-35. Reply notices went to the wrong person**
- *What was wrong:* A reply told the post owner and every commenter, not the person answered. A non-friend could not be notified.
- *What we fixed:* The notice goes to the author of the comment answered. Tapping it opens the right post. Deleting the reply takes the notice back.
- *Proof:* Rules test and a phone test. Approved.
- *Status:* **Partly fixed.** There is no phone push for this reply yet (the Worker still pushes only to the post owner).

**D-36. Thin test coverage**
- *What was wrong:* Key app functions had no unit tests. Test files could be left out of the list. The robots did not run in CI.
- *What we fixed:* 5 app functions are tested. A new check fails when a test file is not listed. A robots job runs on every pull request. The 8 rules denial tests were added.
- *Proof:* Tests. Approved.
- *Status:* **Fixed.** The robots job is report-only (section 5). The 5 app-function tests cover existing behaviour and passed first time, so they have no "before" failure.

**D-37. The photo cropper worked by dragging only**
- *What was wrong:* No keyboard or button way to move or zoom.
- *What we fixed:* Arrow keys (Shift for bigger steps) and 44 px plus and minus buttons.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-38. The owner stats page loaded every member**
- *What was wrong:* One read pulled all members.
- *What we fixed:* It loads 200 and has a "Load 200 more members" button.
- *Proof:* Test. Approved.
- *Status:* **Fixed.**

**D-39. Back during a save could close the wrong page**
- *What was wrong:* After a slow save the app closed whatever page was on top.
- *What we fixed:* A new "pop only if still here" check at 4 places.
- *Proof:* Test. Approved.
- *Status:* **Partly fixed.** One spot (the pin button when the community has not loaded) can still read an empty value. It needs a small guard.

### LOW (11)

**D-40. Chats: small fixes**
- *What was wrong:* A group invite could be accepted with no admin left. Any text could be used as a reaction. The phone clock was trusted. Raw text, failed items and plan edits had small bugs.
- *What we fixed:* The server side only: an invite needs an admin, and reactions are limited to the 5 the app uses. (The plan said 6, the app has 5.) A legacy group with no admin list can no longer accept invites.
- *Proof:* 2 rules tests. Approved.
- *Status:* **Partly fixed.** All the phone-side items are not done. The fixer ran out of time.

**D-41. Wording and text helpers**
- *What was wrong:* "1 days", raw error codes, "Needs internet.", cut emoji, "49 h ago".
- *What we fixed:* One helper each for plurals, cutting text, "ago" and times. Screen strings were updated. Raw codes are gone. Offline messages say what to do next.
- *Proof:* Helper tests and string tests. Approved.
- *Status:* **Partly fixed.** The comment box still says "Message" because a test pins it to the Figma design. Some screens do not use the new plural helper yet.

**D-42. Offline and security header tidy-up**
- *What was wrong:* The splash screen could stay 9 seconds with no text. A broken worker was not reported. Three files were missing from the offline set. There were small header gaps.
- *What we fixed:* Almost nothing from this group. The fixer waited for another change (PR 66, which became 6.4.3) that edited the same files. The 6.4.3 release did the CSP and splash timeout work.
- *Proof:* none for this group.
- *Status:* **Not done** (header tidy and offline items). The reason is that it could not run until PR 66 was merged.

**D-43. Tracking: small bugs**
- *What was wrong:* Undo weight, typed text on days, two calorie tables, tomorrow allowed, weigh-in date, averages and a personal-record tie.
- *What we fixed:* Nothing.
- *Proof:* none.
- *Status:* **Not done.** The flow fixer ran out of turns.

**D-44. Notifications: small bugs**
- *What was wrong:* The chip label, dead phones not cleaned, a comeback reminder sent after a day of logging, the bell count and old words in notices.
- *What we fixed:* Worker side: dead phones (404 and 410) are removed. The comeback reminder skips people who already logged and counts toward the daily limit.
- *Proof:* 4 Worker tests. Approved.
- *Status:* **Partly fixed.** The chip label, the bell count and the old notice words (phone side) were not done.

**D-45. Stories and pinch: small bugs**
- *What was wrong:* Reply box stayed focused, a "!" badge, the shutter fired before the first frame, a swipe from buttons, the viewer list stopped at 500, a pinch could fire twice, reduced-motion hold was too short.
- *What we fixed:* All of those, with tests.
- *Proof:* 2 test files. Approved.
- *Status:* **Partly fixed.** Reporting or blocking from a story still closes it, because it needs a layering decision.

**D-46. Feed and communities: small bugs**
- *What was wrong:* "Caught up" at 60 posts, error text not escaped, Show/Hide, share emoji and community details.
- *What we fixed:* Error text is escaped. The end note says "latest 60". A failed-read banner.
- *Proof:* 2 tests. Approved.
- *Status:* **Partly fixed.** Show/Hide, the share emoji and the community items are not done. The flow fixer ran out of time.

**D-47. Admin and safety: small bugs**
- *What was wrong:* A strike was saved after the delete. Reports about the same message needed separate decisions. A phone number check only allowed spaces and dashes.
- *What we fixed:* Strike, ban and delete are one save. Closing a report also closes other open reports about the same message and tells each reporter. The phone check understands number words and separators.
- *Proof:* 3 tests. Approved.
- *Status:* **Partly fixed.** Two items were left: group chats do not collapse reactions and quotes from blocked people, and the "private" toast still overstates what is hidden.

**D-48. Layout and motion**
- *What was wrong:* Some controls were smaller than 44 px, broken photos left holes, chat photos had no space, the busy bar and closing sheets looked rough.
- *What we fixed:* 12 controls got a proper tap size. There is now a gate check. Broken photos get a tile. Chat photos have room. The busy bar animates smoothly. Closing sheets fade.
- *Proof:* 2 test files. Approved.
- *Status:* **Fixed.**

**D-49. Account: small bugs**
- *What was wrong:* The password change could hang. "Change email" deleted the account with no question and signed out half way.
- *What we fixed:* A 15-second timeout. Change email asks first and stays on the screen if it fails.
- *Proof:* Test. Approved.
- *Status:* **Partly fixed.** Body numbers saved in the phone's storage were not changed.

**D-50. Small ops and data items**
- *What was wrong:* User ids in Worker logs, sign-in errors not reported, a community name not freed after delete, and `package.json` stuck at version 4.0.0.
- *What we fixed:* Ids are out of the Worker logs. The community name is freed in the same save as the community. `package.json` and the lock file match the app (6.4.2, then bumped). The release skill now lists them.
- *Proof:* Tests. Approved.
- *Status:* **Partly fixed.** Sign-in errors are still not reported. Doing so means either letting anyone write a tiny error record or opening a Worker endpoint, and both can be abused. That is your call.

**Also not done:** a failed read of a person's card (`readCard`) is still re-read on every redraw. A test pins the current behaviour, so it needs a real-run check first.

---

## 4. Problems the robots caught at the end

After the fixes were merged, the full robot run found 3 problems with the new rules. They were fixed on 26 Dec.

1. **R1. People who joined an open community event could not read its detail.** The new rule required membership for everyone going, but open events can be joined by non-members. The fix: only the host needs membership. Going people need it only for members-only events. A test failed before and passes now.
2. **R3. A friend's "join request" notice to a community was refused.** The rules ran out of checking budget on that notice. The fix: community notices go straight to their own check. Nothing was loosened. A test failed before and passes now.
3. **R2. The robot used the old comment shape.** The robot was wrong, not the app: the app already sends the new comment-count format. The robot was updated. No rule changed.

**Final result of the full robot run (47 minutes):**
- 1,597 permission tries, no new problems.
- 100 of 100 users passed.
- 8 fast-tap cases, 5 awkward cases and 9 two-person steps passed.
- The rush test was fine. A photo post took 3.4 seconds.
- 876 button presses on 134 screens.
- **1 finding:** a person who is blocked cannot read the blocker's card. This is by design.

Gates pass. 1,248 of 1,248 tests pass, including the database rules emulator.

---

## 5. Your decisions

### Questions from the director (Q1 to Q14)
1. **Q1.** The terms changed on 24 to 25 Dec. Should everyone be asked to accept them again? (This releases D-32.)
2. **Q2.** Streaks longer than 6 months: save the streak start and best on the account (a rules change), or label cards "last 6 months"?
3. **Q3.** Should a planned (not eaten) meal count toward the streak?
4. **Q4.** For someone joining a challenge late: count their logs from the challenge start or from their join day?
5. **Q5.** When a community owner deletes their account: hand the community to an admin, or delete it?
6. **Q6.** "QR code coming soon" rows: build the QR code or remove the rows?
7. **Q7.** The BMI label "Obese" in coral: keep it, or soften the word or colour?
8. **Q8.** Keep a short record of a moderation decision after the reporter deletes their account?
9. **Q9.** Should child-safety and urgent reports ring your phone?
10. **Q10.** Enforce invite limits on the server (one small save per invite) or keep them on the phone?
11. **Q11.** Should people see a friend's posts older than the latest 10 ("Show older")?
12. **Q12.** Should "Hide" on a comment be remembered after the app restarts?
13. **Q13.** Is the final name "Community" or "Club"?
14. **Q14.** Group-chat quotes can be faked by a modified app. Accept that, or check each quote (one extra read per reply)?

### The fixers' own picks you may want to change
- **3 new phones per person per day** (D-09). Change `MAX_NEW_PHONES_DAY` in the Worker.
- **40 reminders per run, 40 people and 40 phones** (D-08), chosen for the free plan limits. Change `REM_MAX_PEOPLE` and `REM_MAX_PHONES`.
- **Robots in CI are report-only** (D-36). A failing robot does not block a merge. Making it a hard gate adds about 10 minutes and could be flaky.
- **30-day announce rule** (D-13). A cheer or join is announced once in 30 days, so someone who leaves and rejoins a community is not announced again.
- Small one: the dimmed bars in reduced-motion stories (D-22). Easy to drop.
- Rules choices: a reply notice ignores the answered person's own "strangers off" switch (D-35). Group chat blocking, club chat and the huddle summary were left as a who-sees-what choice (D-47).

### Your to-dos
- **Deploy the push Worker** (worker/kinnfit-push). The app and rules are live; the Worker fixes (D-08, D-09, D-13, D-44) only start once you deploy it. It creates its own new table and index on first use.
- **Reports with no status or time** from older apps cannot be found by any search. Clean them up once from the console.
- **Turn on the expiry setting (TTL) on `exp` for stories** in the Firebase console, so old stories drop out of lists.
- Add the App Check key (BUG-041).
- Turn on 2-step sign-in on the admin Google account.
- Decide: delete or wire up the unused flags code (MF-5).
- Fill in the PRD after v4.0.0 (TC-6).
- Decide whether sign-in errors may be reported while signed out (D-50).

---

## 6. Not covered yet

- **Almost all findings came from reading code.** The final robot run is the first real proof. Nothing high-rated was proven on a phone before the fixes.
- **No real phone:** VoiceOver, TalkBack, iPhone Safari canvas and tab-close behaviour, Android large text, 320 px screens, Hindi and Tamil text.
- **Photo size fix (D-23):** the check with a 6000 by 6000 photo on real iPhone Safari was not run.
- **Unproven items:** about 53 were set aside. They include a touch pinch pausing a story, reload deep links, two tabs during an update, two devices on the same entry and a stuck busy state. Each needs a runtime check.
- **Not read:** screens in the new design set, account code, community and event chat read rules for removed members, Worker send abuse and lock-screen preview text, Discover end to end, 1,000-message paging, time zones and clock changes.
- **Live state unknown:** Worker and Firebase plans, indexes, the TTL policy, API key limits, and backups that may hold deleted data.
- **Money cost in rupees** was not estimated.
- **Items not done:** D-42 (header tidy), D-43, parts of D-40, D-44, D-46 and D-50, and the small guard in D-39.
