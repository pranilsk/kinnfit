# Bug-fix loops

Three ways to keep fixing bugs until the quality gates are green. All of them use the same
gate runner and the same `bug-fixer` subagent, and none of them may weaken a gate.

## 1. In-app loop (recommended)

Inside a Claude Code session in this folder:

| Recipe | What it does |
|---|---|
| `/loop 30m /bug-fix-loop` | Every 30 min: run gates, fix one failure or top bug, re-run gates |
| `/loop /bug-fix-loop` | Same, self-paced (Claude picks the next wake-up) |
| `/loop 1h /triage-bugs` | Keep `bugs/BUGS.md` deduped and prioritised |
| `/loop 2h /run-evals` | Catch regressions in guardrails, gates and agents |

Stop a loop by pressing Esc or telling Claude "stop the loop".

## 2. Headless loop (needs the `claude` CLI)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File loops/bug-fix-loop.ps1
```

Options: `-MaxIterations 3`, `-IncludeBacklog` (also work through open items in `bugs/BUGS.md`).
It sets `CLAUDE_LOOP_MODE=1`, which makes `guard-files.ps1` write-protect `evals/` and
`project.config.json` for the run.

## 3. Gates only

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File loops/run-gates.ps1
```

Exit codes: `0` pass (or nothing configured, with a warning), `1` a gate failed, `3` config error.
Logs: `loops/logs/gates-<timestamp>.log`, latest summary in `loops/logs/last-gates.json`.

## Stop conditions and safety

- Gates green and no open bugs → stop.
- Same failure 3 iterations in a row → stop and hand to a human (the skill marks it `blocked` after 2 attempts).
- `loop.maxIterations` in `project.config.json` caps every run.
- One fix per iteration, at most `loop.maxFilesChangedPerIteration` files.
- Hooks block: editing guardrails, reading `.env`, adding `.skip` / `.only`, hard-coded secrets, force pushes.
