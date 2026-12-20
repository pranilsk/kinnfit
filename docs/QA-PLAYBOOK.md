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

## Decided by the owner (not bugs)

- Every sharing switch starts on; people turn them off in Settings. No questions asking for permission to share.
- One thing lives in one place; elsewhere only a count or a link to it.
- Minimal look: no boxes around stats, even gaps. The reaction is called "Cheer".
- Suggestions show everyone, not only new members.

## Known false alarms

- A button that is already selected, or Send with no text, does nothing: correct.
- Slow opening while 8 or more copies run on one PC is the PC, not the app.
- Maps, the push Worker and analytics are blocked in the robots' copy, so those parts look empty there.
