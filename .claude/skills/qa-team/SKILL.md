---
name: qa-team
description: Test KinnFit with the QA team - robots press buttons, act as up to 100 users and try every permission on a private local copy, then a manager and only the needed specialists explain the bugs, the best fix and how to avoid them. Use for "test the app", "find bugs", "test this area", "check before release". Modes - quick, full, changes, or an area name.
---

# QA team

Scripts do the testing; agents only read the short result. That is what keeps it cheap. Follow the steps once, in order.

| Mode | Robots | Agents | Time limit |
|---|---|---|---|
| `quick` (default) | `npm run qa` | manager, only if there is something new | 30 min |
| `changes` | `npm run qa` | manager + specialists for the changed files | 45 min |
| an area (kin, chats, discover, owner, admin, member, track, progress, create, profile, settings, host, inbox, newuser) | `npm run qa -- buttons <area>` | manager + 1 specialist | 30 min |
| `full` | `npm run qa -- full` | manager + up to 3 specialists | 120 min |

1. **Run the robots** in the background with Bash. Exit 0 = clean, 1 = something new, 2 = not everything ran.
   In `quick` mode with exit 0: stop here and report "clean". Do not start any agent.
2. **Send `qa-manager`** (one agent) with: the path of `summary.md`, the mode, and for `changes` the output of
   `git diff --stat main...HEAD`. It sends the specialists itself.
   If it cannot start agents, send the ones it names yourself and pass their answers back once.
3. **Check** every high finding yourself before you report it: repeat it or read the line of code.
4. **Log** proven bugs in `bugs/BUGS.md` (next number, its format) with the fix and the test that would catch it. Once a robot
   finding has a number, add it to `tests/robots/known.json` so later runs do not spend tokens on it again.
   Remove the line when the bug is fixed.
5. **Learn**: add the manager's new prevention rule to `docs/QA-PLAYBOOK.md` (one row). Builders read that file before they build.
6. **Fix or report.** Before a release, or when the user asked to test and fix: fix the proven bugs one at a time with the `fix-bug`
   skill, each with a test that fails before and passes after, then run the robots again. Otherwise only report and offer to fix.
   Always ask first when a fix changes the design, deletes data or changes who can see something.
7. **Tell the user** in plain words: counts, what was fixed, the one to look at first, what was not covered.

Limits: one round of agents, one send-back per finding, no second full run in the same session unless the user asks or a release fix needs its re-check (at most 2 rounds).
When the time limit is reached, stop, write "TIMED OUT: <what>" and report what is done.
Never test on kinnfit.com or the live database. Real phones, phone notifications and live sign-up emails are always "not covered".

For a whole-app job, split each senior's brief by area (for example Kin and Chats, then Club, then Track and Profile). One brief for everything runs out of turns before it reports.
