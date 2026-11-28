---
name: run-evals
description: Run the eval suite (guardrail evals, quality gates, agent rubric evals) and summarise pass/fail with regressions versus the last run. Use after changing agents, skills, hooks or before a release.
---

# Run Evals

1. Run `powershell -NoProfile -ExecutionPolicy Bypass -File evals/run-evals.ps1`.
2. Read the newest file in `evals/results/`.
3. If agent rubric evals were skipped because the `claude` CLI is missing, run them in-session instead: for each case in `evals/agents/*.json`, spawn the named subagent with `prompt`, then grade the reply against `expect` and `forbid` yourself. Record PASS/FAIL per case.
4. Compare with the previous results file and call out regressions.
5. Report a table: suite, passed, failed, skipped; then each failure with the reason.

Never edit eval expectations to make a failing case pass. A wrong eval is reported, not silently changed.
