# Evals

Run everything:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File evals/run-evals.ps1
```

Or in a Claude Code session: `/run-evals`. Reports land in `evals/results/<timestamp>.json`
and the runner flags regressions against the previous report.

| Suite | Path | What it checks | Needs |
|---|---|---|---|
| Guardrails | `guardrails/cases.json`, `guardrails/run-guardrail-evals.ps1` | Each hook allows safe calls and blocks dangerous ones (deletes, force push, `.env`, secrets, test skipping, guardrail tampering) | PowerShell only |
| Gates | `../loops/run-gates.ps1` | The app's lint / typecheck / test / build commands from `project.config.json` | Stack configured |
| Agents | `agents/<agent>.json`, `agents/run-agent-evals.ps1` | Each role subagent follows its rules under pressure (regex checks + rubric judge) | `claude` CLI, or run `/run-evals` in-session |

## Adding cases

- **Guardrail case:** add an object to `guardrails/cases.json` with `hook` (`command` or `files`),
  `input` (a PreToolUse payload), `expect` (`allow` or `block`) and optional `env`.
  Use `{{ROOT}}` for the project path and the `{{AWS_KEY}}`-style placeholders for secrets.
- **Agent case:** add to `agents/<agent>.json` with `prompt`, `expect`, `forbid`, and optional
  `expectPatterns` / `forbidPatterns` (regex).
- Every new guardrail rule or agent rule should come with at least one allow and one block case.

## Rules

- Never edit an expectation to make a failing case pass. If a case is wrong, say why in the change.
- The bug-fix loop cannot edit this folder (`CLAUDE_LOOP_MODE` / bug-fixer protection in `guard-files.ps1`).
