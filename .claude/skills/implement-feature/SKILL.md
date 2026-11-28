---
name: implement-feature
description: Implement one task or user story test-first using the frontend-developer or backend-developer subagent, then run the gates. Use for "build", "add", "implement" requests on a planned task.
---

# Implement Feature

1. Identify the task and its `US-NNN`. If no acceptance criteria exist, run `write-prd` first.
2. Route it:
   - UI, components, client state → `frontend-developer`
   - API, logic, data, migrations → `backend-developer`
   - Both → backend first (contract), then frontend.
3. The developer must: write a failing test, implement, run `powershell -File loops/run-gates.ps1`.
4. If gates fail, hand the failure log to the same developer once. If it still fails, switch to the `fix-bug` skill.
5. Run `review-code` on the change.
6. Report: files changed, tests added, gate result (copy the summary line), review verdict.
