# Session 1: token baseline and plan (23 Dec 2026)

Measured from Claude Code's own session records (6 sessions, 28 Nov to 23 Dec 2026) with `tools/brain/usage.py`. No AI, no guessing.
"Tokens in" = everything the model reads per call: fresh input, saved (cached) context and newly saved context.

## What we spend

| | Requests | Model calls | Tokens in | Tokens out |
|---|---|---|---|---|
| Main session (this one) | 302 | 8,497 | 2.37 billion | 6.1 million |
| All 6 sessions | 568 | 13,549 | 3.84 billion | 9.6 million |

- **Each call re-reads the whole conversation.** In this session that is 250,000 to 300,000 tokens per call. A fresh session starts at about 24,000.
- **So a one-word answer cost about 290,000 tokens.** The 20 short questions on 20 Dec cost about 6 million together.
- **About 98% of tokens in are this re-reading.** Re-read context is billed cheaper (about a tenth of the normal price), so by cost it is about three-quarters.
- **Agents:** 116 runs. The ones named in the records:

| Agent | Runs | Tokens in per run |
|---|---|---|
| pwa-engineer | 10 | 36 million |
| ux-designer | 4 | 8.4 million |
| experience-auditor | 3 | 4.8 million |
| code-reviewer | 15 | 2.0 million |
| security-engineer | 12 | 1.5 million |
| trust-safety-reviewer | 4 | 0.8 million |
| privacy-compliance | 4 | 0.5 million |

42 older runs do not record which agent they were.

## The 3 baseline tasks (to repeat after the build, same kind of task)

| Task | Example | Calls | Tokens in |
|---|---|---|---|
| Small bug | Track section slow on phones (5 Dec) | 85 | 24.6 million |
| Code review | code-reviewer agent, average of 15 | about 20 | 2.0 million |
| Small feature | Add button next to the profile (12 Dec) | 287 | 80.3 million |

## Agents today

23 agents and 25 skills. Never used in the records that name the agent (74 of 116 runs): architect, backend-developer, bug-fixer, devops-engineer, firebase-engineer, frontend-developer, growth-analyst, qa-engineer, qa-manager, qa-runner, tech-writer. Some may have been among the 42 unnamed runs.

Likely overlaps, for the session 3 clean-up (no change now):
- frontend-developer and pwa-engineer
- backend-developer and firebase-engineer
- devops-engineer and cloudflare-engineer
- qa-engineer and the QA team (qa-manager, qa-runner, qa-ux-media, qa-api-data, qa-load-obs)
- bug-fixer and the fix-bug skill

## What this changes in the plan

1. **Short sessions matter most.** Most of the cost is long conversations re-read on every call, not code being read twice. The dispatcher and handover pages attack exactly that, so they come first.
2. **pwa-engineer is the most expensive agent by far** (36 million per run). Give it only its task and the notes it needs.
3. **The memory (session 2) helps less than expected,** because reading code is a small share. Build it smaller: map, findings and worklog first; per-file notes only for files we touch often.

## Cost and expected saving (estimates, to be checked)

- Building sessions 1 to 3: about 30 to 60 million tokens in. Session 4 (agent tests): about 100 to 150 million, most of it running test cases.
- Use so far: about 1.1 billion tokens in per week.
- If sessions stay short (on average under 80,000 tokens per call instead of 270,000), tokens in could drop by about half. Some of that comes back because new sessions read files again.
- Expected: 40% to 60% less. The build would pay for itself in about a week.
- Checked only after the trial: repeat the 3 tasks and compare.

## Next, after approval

The dispatcher: first test what the session tools allow, then build it as a small skill, then test it with 10 sample requests.
