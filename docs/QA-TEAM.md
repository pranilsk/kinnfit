# The KinnFit QA team

A testing team that lives in this project. Robots do the testing on a private copy of the app; a manager and three senior
testers explain what went wrong, the best fix, and how to avoid that kind of bug next time.

## How to use it

Say this to Claude, or type the command:

| You want | Type | Takes at most |
|---|---|---|
| A quick health check | `/qa-team quick` | 30 min |
| A check of what just changed | `/qa-team changes` | 45 min |
| One part of the app | `/qa-team track` (or kin, chats, discover, profile, settings, inbox, create, progress) | 30 min |
| Everything, before a big release | `/qa-team full` | 2 hours |

You get: how many bugs by severity, which to fix first, the fix for each, and what was not covered. A test on its own fixes nothing until you say so.

**Before every release it runs by itself.** Claude tests the new version, fixes what is proven, tests again (at most two rounds),
and only then hands you the release. It will not hand over a version with an open high bug, or a medium one you have not accepted.
Merging and going live stay your decision. This is a step Claude follows, not a lock on GitHub.

## How it works

1. **Robots test.** They open the real app with the real security rules on this computer, with 100 made-up people. No AI, so no tokens.
2. **Nothing new? It stops.** A clean quick check never starts an agent.
3. **The manager reads a short summary** (not the logs) and sends only the testers the problem needs.
4. **Senior testers find the cause** in the code and the smallest fix. The junior repeats a bug when proof is missing.
5. **The manager rejects guesses.** No steps, no cause or no proof means it is listed as "not proven", not as a bug.
6. **The team learns.** Each bug is logged, and its cause becomes a rule in the playbook that is read before anything new is built.

## The team

| Role | Agent | Model | Looks at |
|---|---|---|---|
| Manager | `qa-manager` | Opus | Decides who looks, checks proof, ranks, prevention |
| Senior, screens | `qa-ux-media` | Sonnet | Flows, buttons, tabs, photos, layout, motion, accessibility |
| Senior, data | `qa-api-data` | Sonnet | Saving, offline, sign-in, privacy, rules, dates and units |
| Senior, growth | `qa-load-obs` | Sonnet | Many users, plan limits, error visibility, outside facts |
| Junior | `qa-runner` | Haiku | Runs a robot or repeats one bug, reports facts only |

## The robots

| Robot | What it does | Run it alone |
|---|---|---|
| rules | Every kind of person tries to read, change and delete every kind of data | `npm run qa -- rules` |
| users | Up to 100 people log food, post, cheer, comment, chat and join at the same time; then the saved counts are checked | `npm run qa -- users 100` |
| taps | Very fast taps on every save button | `npm run qa -- taps` |
| hard | Long names, other scripts, typed code, impossible numbers, offline | `npm run qa -- hard` |
| rush | 22 people go for the last places of one event | `npm run qa -- rush` |
| buttons | Presses every button it can reach, as 14 kinds of user, on two phone sizes | `npm run qa -- buttons` |

Speed at 100, 1,000, 10,000 and 20,000 people (about a minute, run it alone): `node tests/robots/scale.mjs`.

Results are saved in `.qa-runs/`. They stay on this computer and are not in GitHub.

## The 20 specialist views from the original plan

| View | Who covers it |
|---|---|
| 1 tabs and back, 2 buttons, 3 layout, 4 motion, 5 photos, 14 accessibility, 18 flows | `qa-ux-media`, with the buttons, taps and hard robots |
| 6 offline, 7 sign-in, 8 correct data, 10 queries, 11 old copies, 12 app and rules agree, 13 privacy and security, 16 impossible states | `qa-api-data`, with the rules, users and hard robots |
| 9 many users, 15 error visibility, 19 outside facts | `qa-load-obs`, with the users and rush robots |
| 17 release, 20 prevention | `qa-manager`, the playbook and the existing release steps |

## What keeps it cheap

- Scripts test; agents read a summary of at most a few dozen lines.
- Bugs already logged are recognised and skipped (`tests/robots/known.json`).
- Only needed testers are sent: at most 3 seniors and 2 junior jobs per run.
- Each agent has a limit on steps, and each mode has a time limit. At the limit it stops and reports what it has.

Measured on 20 Dec 2026: the quick robots took 6 minutes and no tokens. The manager with one senior took under 2 minutes and about
$0.50 at list prices.

## Changed from the original plan, and why

- **1,000 users on the live site is not done.** KinnFit has no test site online, and such a test would use up the free daily
  allowance your real users need. Instead the robots measure what one visit costs, and the growth tester works out how many
  visits fit in a day.
- **Research papers are not quoted by default.** A fix is backed by a playbook rule or an official page opened during that run. Otherwise it is marked unverified.
- **The robots run before any agent**, instead of an agent deciding what to run. It costs less and tests the same things every time.

## What it cannot test

Real iPhones and Android phones, phone notifications, sign-up emails, map pictures, real GPS runs, and kinnfit.com itself. Check
those by hand before a big release.

## Files

- Agents: `.claude/agents/qa-*.md`
- The command: `.claude/skills/qa-team/SKILL.md`
- Robots: `tests/robots/`
- Rules to avoid bugs: `docs/QA-PLAYBOOK.md`
- Bugs: `bugs/BUGS.md`
