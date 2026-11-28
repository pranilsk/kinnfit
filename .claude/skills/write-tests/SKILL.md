---
name: write-tests
description: Add automated tests that trace to PRD acceptance criteria plus edge cases, and update tests/TRACEABILITY.md. Use when coverage is missing or after a feature lands.
---

# Write Tests

1. Delegate to the `qa-engineer` subagent with the scope (a story, a module, or "all").
2. Require for each acceptance criterion: at least one test, named after the criterion (for example `US001_AC2_rejects_empty_email`).
3. Require edge cases: empty, boundary, invalid, unicode, auth failure, dependency failure.
4. Update `tests/TRACEABILITY.md` (AC → test name → status).
5. Run `powershell -File loops/run-gates.ps1`. New tests that fail because of real defects are filed in `bugs/BUGS.md`, not skipped.
6. Report: tests added, uncovered criteria, bugs filed.
