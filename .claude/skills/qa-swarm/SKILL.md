---
name: qa-swarm
description: Run the KinnFit QA Guild - 31 focused tester agents (each with an evidence checker and a coverage closer) test every part of the app at once (UI, copy, accessibility, motion, buttons, navigation, states, sign-in, logging, streaks, feed, stories, chats, communities, rules, data, offline, push, settings, security, privacy, legal, trust and safety, moderation, performance, scale, errors, code audit, test coverage, chaos), 6 department reviewers discuss the findings on a shared board, the director rules and writes the fix plan, then proven bugs are fixed test-first and re-tested. Use for "swarm", "test everything", "all testers", "full audit", or before a big release. Modes - full (default), a department code (exp, flw, sys, sec, ops, eng), or a list of tester names.
---

# QA swarm (the Guild)

Read `docs/QA-GUILD.md` first: it is the rulebook for every agent. This skill is the conductor. Follow the rounds in order.
The owner is not a programmer: report in plain words.

## Round 0 - set up and robots (no tokens)
1. Make the board: `RUN=.qa-runs/swarm-<yyyy-mm-dd-hhmm>`; create `$RUN/board/r1`, `r2`, `r3`, `r5`. `.qa-runs/` is not in git.
2. Run the robots once, in the background: `npm run qa -- full` (time limit from `project.config.json`). Note the `summary.md` path.
   Do not wait for them before round 1: testers read the code; pass the summary path to the reviewers instead.

## Round 1 - find (31 testers at once)
Start every tester in the mode (full = all 31; a department = its testers; a list = those) with the Agent tool, in the
background, all in the same message. Each brief, under 80 words:
`Board file: <abs path>/board/r1/<agent>.md. Robot summary: <path or "running">. Version <x.y.z>. Code: <worktree path>.
Follow your agent file and docs/QA-GUILD.md. Max 10 findings.`
When a tester ends without writing its file, send it once more with a narrower brief (half its checklist). Still nothing: note "TIMED OUT: <agent>".

## Round 1b - check and close (62 sub-testers)
When round 1 is done, start for every tester in the mode its two sub-testers, `<tester>-verify` and `<tester>-gaps`, in the
background (two waves of 31 are fine). Brief: the tester's r1 file, the board folder, the output path
`board/r1b/<tester>-verify.md` or `-gaps.md`, the code path. They can run at the same time as round 2.

## Round 2 - discuss (6 reviewers at once)
When all round-1 agents have finished, start `qa-rev-exp`, `qa-rev-flw`, `qa-rev-sys`, `qa-rev-sec`, `qa-rev-ops`, `qa-rev-eng`
(only the departments in the mode) with: their department's r1 file paths, the board folder, the robot summary, and their output
path `board/r2/<dept>.md`.

## Round 3 - rule (director)
Start `qa-director` with the board folder (it reads r2 and r1b) and its output path `board/r3/decisions.md`.

## Round 4 - fix (main session)
1. Check every critical and high confirmed finding yourself (read the line, or repeat it) before acting on it.
2. Log confirmed bugs in `bugs/BUGS.md` (next number, its format), with the fix and the test. Add the director's new rules to `docs/QA-PLAYBOOK.md`.
3. On a branch (`fix/swarm-<date>`), fix in plan order, one root cause at a time, with the `fix-bug` skill or `bug-fixer`:
   a test that fails before and passes after, then the gates. Never weaken a gate.
4. Ask the owner first for anything marked "needs owner decision" (design, deleting data, who can see what, money). Do the rest.

## Round 5 - re-test
Run the robots again, and re-send only the testers whose findings were fixed, with the diff, writing `board/r5/<agent>.md`.
At most 2 fix rounds in one session.

## Report to the owner (plain words, short)
Counts found, confirmed, fixed, waiting on the owner; the pull request link; what was not covered (always: real phones, push on
real devices, emails, GPS, kinnfit.com). Never claim "all fixed" without the gates and robots passing in this session.

## Limits
- Rounds 0-3 at most 120 minutes (`loop.totalBudgetMin`); each agent has its own turn limit. At a limit: "TIMED OUT: <what>", then go on.
- Robots never run twice at the same time (ports clash). Testers with Bash run only single-file `node --test` or `scale.mjs`/`postspeed.mjs`.
- Never test on kinnfit.com or the live database. Never deploy. Merging and going live stay the owner's call unless they say so for that release.
- Cost: a full swarm starts about 100 agents (31 testers, 62 sub-testers, 6 reviewers, 1 director). Use a department mode when only one area changed.


## Round 4 - fix as a team
1. Start `fix-lead` with the board folder and a fix branch name (`fix/swarm-<date>`); it writes `board/r4/assignments.md`.
2. Start each fixer with work (`fix-<d>`) in the background with `isolation: "worktree"`, its branch `fix/swarm-<date>-<d>` and its bug list.
   Fixers whose lists touch no shared function run at the same time; the rest wait.
3. When a fixer reports, start its reviewer `fix-rev-<d>` on that branch. Changes-needed goes back to the same fixer (SendMessage).
4. When every reviewer approves, send `fix-lead` back to merge in order and run the gates after each merge.
5. Then round 5 (robots again and re-check by the testers whose bugs were fixed).
