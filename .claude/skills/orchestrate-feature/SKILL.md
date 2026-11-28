---
name: orchestrate-feature
description: Run a feature end to end through every role - PM, UX, architect, developers, QA, review and security, docs - with a quality gate between each handoff. Use when the user asks to build a whole feature or app from an idea.
---

# Orchestrate Feature

Run the stages in order. Do not advance past a failed check; loop back to the owning role.

| # | Stage | Role / skill | Exit check |
|---|---|---|---|
| 1 | Requirements | `write-prd` | Testable ACs, no blocking open questions |
| 2 | UX | `ux-designer` | Every UI story has a flow and screen states |
| 3 | Architecture | `design-architecture` | Gates configured, contracts defined, task list ready |
| 4 | Build | `implement-feature` per task (backend before frontend) | Gates green per task |
| 5 | Test | `write-tests` | Every AC traced to a test |
| 6 | Review | `review-code` (+ security) | No blockers |
| 7 | Stabilise | `bug-fix-loop` until green | Gates green, no open critical/high bugs |
| 8 | Docs | `tech-writer` | README/CHANGELOG match behaviour |

Rules:
- Independent tasks in stage 4 may run as parallel subagents only if they touch different files.
- After each stage, give the user a two-line status (stage done, what is next) and ask before stage 3 if the stack choice is significant.
- Stop and ask the user whenever a role escalates an open question.
- Finish with: stories delivered, gate result, eval result, open bugs.
