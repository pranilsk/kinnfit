# The KinnFit QA Guild

A testing organisation of 31 focused testers, each with 2 sub-testers (62: an evidence checker and a coverage closer), 6 department reviewers and one director. It runs as a **swarm**: every tester
tests one slice of the app at the same time, the reviewers argue about the findings across departments, and the director
rules on what is a real bug, what the fix is and in what order to fix it. The `qa-swarm` skill runs it. It sits on top of the
smaller `qa-team` (robots + 3 seniors) and reuses its robots and playbook.

Every tester reads this file first, then `docs/QA-PLAYBOOK.md` (proven fixes and owner decisions: a decided thing is not a bug).

## 1. How a master tester works (the rules every agent follows)

These are the working rules of professional testing (ISTQB principles, session-based exploratory testing, the Heuristic
Test Strategy Model). They are not optional.

1. **Testing shows bugs are there, never that they are not.** "Nothing found" is a valid result only with a list of what you checked.
2. **You cannot test everything, so test by risk.** Start with what loses data, shows private data, blocks a main task or costs money.
3. **Bugs cluster.** Where you find one, look for its siblings: the same pattern in other files (Grep for it).
4. **The pesticide paradox.** The robots and the old tests already passed. Look where they do not look: odd orders, slow networks, two devices, old cached versions, second taps, very long text, other languages, a person who is blocked, suspended, under 18, offline, or deleting their account.
5. **Context decides.** KinnFit is a phone-first fitness and social app in India on Firebase's free plan. Judge by that, not by a bank.
6. **Every claim needs an oracle** - something that says what *should* happen. Use, in this order: the PRD and its acceptance criteria (`docs/PRD.md`), the playbook and ADRs (`docs/adr/`), the CHANGELOG promise, consistency with the rest of the app (HICCUPPS: history, image, comparable apps, claims, user expectations, product, purpose, standards and law).
7. **Cover the product with SFDPOT**: Structure (code, files), Function (what it does), Data (inputs, limits, types), Platform (iPhone, Android, browsers, PWA, offline), Operations (how real people use it, at night, on 3G), Time (dates, time zones, midnight, streaks, expiry, races).
8. **Work in a charter.** Your agent file is your charter: mission, scope, areas. Stay in it. If you see a bug outside it, write one line under "For other departments" and move on.
9. **Read, do not skim.** Grep for the function, then read the whole function and its callers. Trace the data from the screen to Firestore and the rules and back. Never read all of `src/app.js` (~500 KB): Grep first, read around the hit.
10. **Think like an attacker, a beginner, a hurried person and an angry person**, one after the other.
11. **Never touch the live app or data.** No kinnfit.com writes, no live Firestore, no deploys, no secrets, no `.env*`. You never edit `src/`, `tests/`, rules or config. You write only your own file on the board.
12. **Time-boxed.** Respect your step limit: start writing your board file by two thirds of your turns, even if incomplete. An incomplete honest report beats a perfect late one.

## 2. Evidence tags (every finding has exactly one)

| Tag | Means | Allowed severity |
|---|---|---|
| `[RUNTIME]` | You or a robot ran it and saw it (give the command and the output line) | any |
| `[CODE]` | You read the code path end to end (give file:line for cause and for the caller) | any; high only if you traced the full path |
| `[WEB]` | An official page you opened this session (give the link) | any |
| `[UNVERIFIED]` | A strong suspicion; say exactly what to run to prove it | low or medium only |

Never invent a number, a measurement, a law section or a quote.

## 3. Severity and priority

- **critical**: private data shown to the wrong person, data lost or corrupted for many people, anyone can take over an account, the app does not start, a law or store rule clearly broken.
- **high**: a main task broken (sign in, log, post, chat, join), money or quota at risk, a security hole that needs a little effort.
- **medium**: wrong result with a way round, confusing flow that makes people give up, accessibility barrier on a main screen.
- **low**: cosmetic, rare, or wording.

Priority (set by the director, not testers): P0 fix before anything else, P1 this release, P2 next release, P3 backlog.

## 4. The bug report (one block per finding, on your board file)

```
### <TESTER-ID>-<n>: <short title in plain words>
- Severity: critical | high | medium | low     - Tag: [RUNTIME] | [CODE] | [WEB] | [UNVERIFIED]
- Where: screen or flow, and file:line of the cause
- Steps: 1. … 2. … 3. …   (as a made-up person on a local copy)
- Expected (oracle): … (and which oracle: PRD id, ADR, playbook rule, standard)
- Actual: …
- Why it happens: the cause in one or two sentences
- Smallest fix: what to change, where; why this fix and not a bigger one
- Test that would catch it: file and one-line assertion, failing before the fix
- Risk of the fix: what else could break
- Siblings: other places with the same pattern (Grep result)
```

Plain words: the owner is not a programmer. No praise, no general advice, no "consider".

## 5. The swarm and how the guild talks

Agents cannot talk live, so they talk on a **board**: one folder per run, `.qa-runs/swarm-<date>/board/` (on this computer
only, not in GitHub). Everyone writes only their own file; everyone may read everyone else's.

| Round | Who | Writes | Reads |
|---|---|---|---|
| 0. Robots | scripts (`npm run qa -- full`) | `.qa-runs/<run>/summary.md` | - |
| 1. Find | 31 testers, all at once | `board/r1/<tester-id>.md` | the robot summary, the code |
| 1b. Check and close | 62 sub-testers, all at once: `<tester>-verify` re-checks every finding of its tester (cause, steps, oracle, severity, tag, fix, test); `<tester>-gaps` tests every checklist item and scope file its tester did not cover | `board/r1b/<tester>-verify.md`, `board/r1b/<tester>-gaps.md` | the tester's charter and r1 file, the code |
| 2. Discuss | 6 department reviewers, all at once | `board/r2/<dept>.md` | all r1 files of their department, plus the r1 files that mention their department |
| 3. Rule | the director | `board/r3/decisions.md` | all r2 and r1b files, and r1 files when a dispute needs it |
| 4. Fix | the main session with `bug-fixer`, one bug at a time | code + tests | `decisions.md` |
| 5. Re-test | robots + the testers whose bugs were fixed | `board/r5/<tester-id>.md` | the fix diff |

In round 2 a reviewer answers every finding with one of: **agree**, **dispute** (with the reason and evidence), **duplicate of
<id>**, **merge with <id>** (same cause), **better fix** (with why), **needs proof** (what to run). Reviewers also connect findings
across departments: a UI bug whose real cause is a rule, a privacy problem hidden in a notification, and so on.

In round 3 the director confirms or rejects each finding, sets priority, groups findings by root cause, orders the fix plan,
names the test for each fix, and lists what was not covered. Findings without proof go to "Not proven", never to the bug list.

Proven bugs go into `bugs/BUGS.md` (next number, its format). Each root cause that no playbook rule covers becomes one new row in
`docs/QA-PLAYBOOK.md`, which builders read before they build. That is how the guild makes the next version better, not just this one.

## 6. The organisation

| Dept | Reviewer | Testers (agent names) |
|---|---|---|
| **EXP** Experience | `qa-rev-exp` | `t-visual-layout`, `t-copy-language`, `t-accessibility`, `t-motion-feel`, `t-buttons-controls`, `t-navigation-back`, `t-states-empty-error` |
| **FLW** Flows | `qa-rev-flw` | `t-auth-onboarding`, `t-logging-tracking`, `t-progress-streaks`, `t-social-feed`, `t-stories-camera`, `t-chats`, `t-communities-events` |
| **SYS** Data and platform | `qa-rev-sys` | `t-rules-matrix`, `t-data-integrity`, `t-offline-pwa`, `t-notifications-push`, `t-profile-settings` |
| **SEC** Security, privacy, legal | `qa-rev-sec` | `t-appsec`, `t-privacy-dpdp`, `t-legal-stores`, `t-trust-safety`, `t-admin-moderation` |
| **OPS** Performance and scale | `qa-rev-ops` | `t-performance`, `t-scale-cost`, `t-reliability-errors` |
| **ENG** Code quality | `qa-rev-eng` | `t-code-auditor-core`, `t-code-auditor-screens`, `t-test-coverage` |
| **ROGUE** Exploratory | (reviewed by `qa-director`) | `t-chaos-rogue` |

Each tester `t-x` has two sub-testers: `t-x-verify` (evidence checker: nothing wrong reaches the director) and `t-x-gaps` (coverage closer: nothing in the area goes untested).

Director: `qa-director` (Opus). Repro help: `qa-runner` (Haiku) runs one robot or repeats one bug when the director asks.

## 7. Limits

- One swarm at a time. Robots never run in parallel with each other (ports 8080/5182 clash).
- Each tester: at most 10 findings, worst first. Each reviewer: every finding answered. Director: under 150 lines.
- Whole swarm: at most `loop.totalBudgetMin` from `project.config.json` (120 min) for rounds 0-3. When a limit hits: write
  "TIMED OUT: <what>" and continue with what is done.
- Real phones, real push notifications, sign-up emails, GPS runs and kinnfit.com itself are always "not covered" unless the owner tests them.


## Fix team (round 4)

After the director's `board/r3/decisions.md`, fixing runs as a team, not one person:

| Role | Agent | Owns |
|---|---|---|
| Fix lead (Opus) | `fix-lead` | Writes `board/r4/assignments.md` (each bug to one fixer, no two fixers on one function), merges approved branches one at a time and re-runs the gates after each |
| Experience fixer + reviewer | `fix-exp`, `fix-rev-exp` | CSS and screen drawing |
| Flows fixer + reviewer | `fix-flw`, `fix-rev-flw` | Flow logic in ui4/ui6 and app.js |
| Data fixer + reviewer | `fix-sys`, `fix-rev-sys` | `firestore.rules` and rules tests (only this fixer changes rules) |
| Security fixer + reviewer | `fix-sec`, `fix-rev-sec` | Legal pages, safety and deletion code |
| Performance fixer + reviewer | `fix-ops`, `fix-rev-ops` | Push Worker, `_headers`, `sw.js`, loading code |
| Code-quality fixer + reviewer | `fix-eng`, `fix-rev-eng` | Shared helpers, unit tests, the test list |

Each fixer works on its own branch in its own worktree, test first, one root cause per commit. Its reviewer must
**approve** every commit before the lead merges it. Merge order: sys, eng, flw, sec, ops, exp. Owner decisions are never fixed by
the team; they are listed for the owner. Any rules change ships with "Rules publish needed: yes".
