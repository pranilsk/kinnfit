---
name: bug-fix-loop
description: One iteration of the self-healing loop - run the gates, and if anything fails or open bugs exist, fix exactly one with the bug-fixer subagent and re-run the gates. Designed to be repeated with /loop (for example "/loop 30m /bug-fix-loop").
---

# Bug-Fix Loop (one iteration)

Each invocation does **one** fix so progress is reviewable and a bad change is easy to spot.

1. Run `powershell -NoProfile -ExecutionPolicy Bypass -File loops/run-gates.ps1`.
   - Exit 0 and "not configured" → say gates are not configured yet and stop.
   - Exit 0 and no open bugs in `bugs/BUGS.md` → report "all green, nothing to fix" and stop.
2. Pick one target: the first failing gate, otherwise the top open bug (run `triage-bugs` first if the backlog is unordered).
3. Check `loops/logs/loop-state.json`. If the same target has failed 2 attempts in a row, mark it `blocked` in BUGS.md with what was tried, and pick the next target instead.
4. Delegate to `bug-fixer` with the target and the gate log path.
5. Re-run the gates. Update `loops/logs/loop-state.json` with `{ target, attempts, lastResult, timestamp }`.
6. Report one line: target, result (fixed / still failing / blocked), gate summary.

## Stop conditions
- All gates green and no open bugs
- Every remaining bug is blocked
- `loop.maxIterations` from project.config.json reached in this session
- `loop.totalBudgetMin` used up in this session
- One iteration may take at most `loop.iterationTimeoutMin`. If a fix runs past it, stop, count it as a failed
  attempt on that target (2 of these marks it `blocked`), and move to the next target.
- Run gates with `loops/run-gates.ps1`, which stops any gate after `loop.gateTimeoutSec`.

Never weaken a gate, skip a test or edit protected paths to make the loop finish.
