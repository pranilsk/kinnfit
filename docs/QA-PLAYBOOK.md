# QA playbook: build it right the first time

Read this before building or testing. Each rule comes from a bug that really happened in KinnFit. Testers add a row when a
bug's cause is not covered yet. Keep it under 60 rows; merge rows that say the same thing.

## Rules

| # | When you build | Do this | Because (bug) | How to check |
|---|---|---|---|---|
| 1 | A list where tapping a row removes it | Keep the row in place as "Requested" for a moment, or ignore taps for about 0.8 s after the list moves | The second tap hit the next person (BUG-049) | Two taps at the same spot, 0.25 s apart |
| 2 | Any button that saves | Turn it off on the first tap until the save ends; turn it on again after an error | Double taps save twice | `npm run qa -- taps` |
| 3 | A form with several fields | Save only the fields that changed | Saving a bio recorded a weigh-in (BUG-050) | Change one field, compare the saved data |
| 4 | Checks on a form | Check only fields the person changed; never block one field for another | Bio could not be saved at goal weight (BUG-051) | Edit each field alone with old data in the rest |
| 5 | Anything one person does that another waits for (ask, approve, invite, remove, cancel) | Tell the other person in the Inbox, and change the button on every screen that shows it | Join requests and approvals were silent (BUG-048), removed members still saw the community (BUG-056) | Two people, two screens, no reload |
| 6 | A screen fed by friends or other people | Design it for someone with none: show their own things and one next step | A new user's first post was missing (BUG-052); "No chats yet" was a dead end (BUG-055) | Open it as a brand-new person (u091) |
| 7 | Opening a chat or a draft | Create the record with the first real message, not on open | Empty chats appeared for the other person (BUG-053) | Open, go back, look as the other person |
| 8 | Numbers on a chart or card | Count from the raw days, not from the grouped points; name the unit | Weeks were shown as days (BUG-054) | Log 4 days, read every time range |
| 9 | A counter next to a list (members, places, comments) | Change both in one batch and let the rules check it | Counts drift when many act at once | `npm run qa -- rush` |
| 10 | Anything copied to a public place | Update or remove the copy on edit, delete, block and going private | Private posts must not stay public | `npm run qa -- rules`, then a two-person check |
| 11 | Text people type | Show it through `esc()`; give long words a way to wrap | Typed code or a 300-letter word can break a page | `npm run qa -- hard` |
| 12 | A new screen | Build four states: loading, empty, error with Retry, offline | A blank page looks broken | Open it with the connection off |
| 13 | A live list | Give it a limit or a date filter, and stop it when the screen closes | Every open reads the whole list again; the free plan allows 50,000 reads a day | The reads per visit in `npm run qa -- users 20` must not go up |
| 14 | A new notice kind | Add it to the rules, `RING` in `newp.js`, `noteText` in the Worker and its switch, then test it with two people | Event news reached the Inbox but no phone (BUG-058) | `npm run qa -- two` and the Worker tests |
| 15 | A switch that silences something | Send it to the push Worker too, not only to the screen | Muted chats still rang (BUG-057) | Worker test with the switch on |
| 16 | A value we fill in for the person | Save it only if they used it | Guessed bed times were saved as real (BUG-059) | Change one field and read what was saved |
| 17 | A camera, microphone or location screen | Turn it off on Back, on close and when the app is hidden | The camera stayed on after Back (BUG-060) | Open it, press Back, look at the phone's camera light |
| 18 | A notification | Give it its own tag when it is about a different person | A second request replaced the first (BUG-062) | Two people ask for the same thing |
| 19 | A list with a limit | Show "more", and loop when deleting everything | Comments after 100 were never shown or deleted (BUG-064) | Seed 250 |
| 20 | A button handler that waits (`await`) | Copy `b.dataset` first; a redraw reuses the same button for the next row | The double-tap guard on Add read the wrong person (BUG-049) | `npm run qa -- taps` |
| 21 | A save that may still land (Firestore queues it) | Never say "failed" on a time limit; wait for the real answer with a Cancel that deletes what was sent | A post said "Couldn't post", then appeared anyway, also after Discard (6.2.0 request) | `npm run qa -- speed` |
| 22 | A new action name (`data-k2`, `data-act`) | Check the name is not already used in the same handler; the first `case` wins | "Show more comments" opened a comment's menu instead (BUG-073) | the duplicate-case test in `tests/unit/v620.test.js` |
| 23 | A full-screen layer (story, camera, viewer) | Close it on the phone's Back and on Esc, before anything underneath reacts | Back left a story open and the camera on (BUG-074) | Open it, press Back |
| 24 | A full-screen layer over a page that scrolls | Pin the page (`lockScroll`) and put its place back on close | Swiping a story scrolled the feed behind it (6.2.0 request) | Open a story on a long feed, swipe, close |
| 25 | A remove or Undo | Say "removed" and drop the row only after the delete really succeeded; on failure keep it and say so | Undo said "Post removed." when the delete failed (BUG-080, 6.2.0) | Undo with the network off, then reload |
| 26 | Giving focus back after a layer closes | `focus({preventScroll:true})`, so the page stays where it was put back | Closing a story jumped Kin to the top (BUG-085, 6.2.0) | Scroll down, open and close a story, read `scrollY` |
| 27 | A note added to code written on one line | Use `/* */` or put the note on its own line; a `//` hides everything after it on that line | "Edit set" stopped closing (BUG-086, 6.2.0); twice more caught by the syntax check | `git diff main -- src` lines with code after `//`; run `npm run check` after every edit |

## Decided by the owner (not bugs)

- Every sharing switch starts on; people turn them off in Settings. No questions asking for permission to share.
- One thing lives in one place; elsewhere only a count or a link to it.
- Minimal look: no boxes around stats, even gaps. The reaction is called "Cheer".
- Suggestions show everyone, not only new members.
- Ordinary community posts and the community chat do not ring phones; posts by the owner or an admin do (6.1.0, to be confirmed).

## Known false alarms

- A button that is already selected, or Send with no text, does nothing: correct.
- Slow opening while 8 or more copies run on one PC is the PC, not the app.
- Maps, the push Worker and analytics are blocked in the robots' copy, so those parts look empty there.
- "Second post within 30 s … got yes" from the rules robot: the local emulator sometimes gives two quick requests the same time, so the 30-second stamp does not change. The robot now retries those a second later (proved 24 Dec 2026; real Firestore never repeats a time).
