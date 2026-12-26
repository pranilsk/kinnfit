# App Development Workspace

This folder is a role-based app development workspace for Claude Code. Each project role is a
**subagent** (`.claude/agents/`) and each repeatable workflow is a **skill** (`.claude/skills/`).
**Guardrails** (`.claude/settings.json` plus `.claude/hooks/`) block unsafe actions. **Evals**
(`evals/`) score both the app and the agents. **Loops** (`loops/`) keep fixing bugs until the
quality gates pass.

## Layout

| Path | Purpose |
|---|---|
| `project.config.json` | Single source of truth for stack and gate commands (test, lint, typecheck, build) |
| `src/`, `tests/` | Application code and tests |
| `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/adr/` | Product and technical decisions |
| `bugs/BUGS.md` | Bug backlog the fix loop works through |
| `evals/` | Guardrail evals, quality-gate evals, agent rubric evals |
| `loops/` | Bug-fix loop scripts and `/loop` recipes |
| `.claude/agents/` | One subagent per role |
| `.claude/skills/` | Workflows (PRD, architecture, feature, tests, review, security, bug fix, release, evals) |
| `.claude/hooks/` | Guardrail hook scripts (PowerShell 5.1 compatible) |

## Roles (subagents)

`product-manager` → `ux-designer` → `architect` → `frontend-developer` / `backend-developer`
→ `qa-engineer` → `code-reviewer` + `security-engineer` → `devops-engineer` → `tech-writer`.
`bug-fixer` runs inside the fix loop. Use the `orchestrate-feature` skill to run the whole chain.
The QA team (`qa-manager`, `qa-ux-media`, `qa-api-data`, `qa-load-obs`, `qa-runner`) runs through the `qa-team` skill; see
`docs/QA-TEAM.md`. Builders read `docs/QA-PLAYBOOK.md` first. Robots: `npm run qa`.
The bigger **QA Guild** (31 focused testers, 6 department reviewers, `qa-director`) runs through the `qa-swarm` skill; see `docs/QA-GUILD.md`.

## Working rules (every role)

1. **Read `project.config.json` first.** Gate commands live there; never hard-code them.
2. **Small, verifiable steps.** Every code change ships with a test that fails before and passes after.
3. **Run the gates before calling work done:** `powershell -File loops/run-gates.ps1`. Report the real result. Never say "tests pass" without running them.
4. **Never weaken a gate to get green.** Do not delete, skip or `.only` tests, loosen lint rules, or edit `evals/` expectations to match broken behaviour. If a test is wrong, say so and explain why.
5. **Stay in scope.** Touch only files the task needs. Log unrelated problems in `bugs/BUGS.md`.
6. **No secrets in code.** Use environment variables; `.env*` files are blocked by hooks.
7. **Record decisions.** Architecture choices go in `docs/adr/NNNN-title.md`.
8. **Escalate instead of guessing** when requirements are ambiguous: note the question in the PRD's Open Questions.
9. **Time-limit every loop and long step.** Limits live in `project.config.json` `loop`: each step or browser call at most
   `stepTimeoutSec` (90 s), each fix attempt or screen at most `iterationTimeoutMin` (30 min), the whole run at most
   `totalBudgetMin` (120 min), each gate at most `gateTimeoutSec`. Never use an unlimited wait (`setDefaultTimeout(0)`,
   `waitForTimeout` loops, `while` with no exit). When a limit hits: stop that step, note "TIMED OUT: <what>", move to
   the next task, and when the budget is spent, conclude with what is done and what was not covered.

## Definition of done

- Acceptance criteria in `docs/PRD.md` met
- `loops/run-gates.ps1` exits 0
- `code-reviewer` and `security-engineer` report no blocking findings
- Docs/CHANGELOG updated when behaviour changed

## Guardrails

- `.claude/hooks/guard-command.ps1` blocks dangerous shell commands; `.claude/hooks/guard-files.ps1`
  blocks `.env`/key access, guardrail edits, new `.skip`/`.only`-style markers and hard-coded secrets.
- `CLAUDE_LOOP_MODE=1` (set by `loops/bug-fix-loop.ps1`) or the `bug-fixer` subagent also
  write-protects `evals/` and `project.config.json`.
- To change guardrails on purpose, the user starts Claude with `CLAUDE_GUARD_OVERRIDE=1`, then runs
  `evals/guardrails/run-guardrail-evals.ps1` to confirm all cases still pass.

## Stack

**KinnFit v3.11.0** lives in `src/`: a no-build vanilla JS PWA on Firebase Auth + Firestore
(`src/firestore.rules`), hosted on Cloudflare Pages (kinnfit.com) with a push Worker. See
`docs/ARCHITECTURE.md`. The `lint` gate is `tools/check-kinnfit.ps1` (version, cache, CSP, rules checks).

## KinnFit phases

Start with the `kinnfit-phase` skill. It routes through `kinnfit-discover` → `kinnfit-define` →
`kinnfit-design` → `kinnfit-build` → `kinnfit-verify` → `kinnfit-secure` → `kinnfit-release` →
`kinnfit-operate`. KinnFit agents: `firebase-engineer`, `pwa-engineer`, `cloudflare-engineer`,
`trust-safety-reviewer`, `privacy-compliance`, `growth-analyst`. Connectors are in `.mcp.json`;
setup is in `docs/KINNFIT-AI-SETUP.md`.

## Project status doc (always maintain)

The owner's live status page is the Claude Doc **KinnFit - Project Status**:
https://claude.ai/artifact/7rwMhCeFa3MxH1zi9Vx8SR (doc id `378fc676-6c97-47a0-a00e-96957d648dd6`).
- At the end of any session that changes the app, its setup, connectors, checks, risks or a release, update
  the affected sections with the Claude Docs tools (read with `sinceRev` first; change only what changed).
  Add a dated row at the top of its Change log table, and update the "Last updated" date chip.
- Write only verified facts: re-run checks or re-read live status before changing a number.
- Never paste secrets, user personal data or Firestore document contents into it. Counts and states only.

## Git and deploys

Code is in the private GitHub repo **pranilsk/kinnfit** (`main` = what is live or about to be).
- Work on a branch (`feature/…`, `fix/…`, `release/vX.Y.Z`), open a pull request with `gh pr create`; the
  **checks** workflow (`.github/workflows/checks.yml`) runs every gate on it. Merging is the owner's call.
- Production deploys run only through the **deploy** workflow (`.github/workflows/deploy.yml`), started by the
  owner (Actions > deploy > Run workflow, type `deploy`). It publishes Firestore rules, then the site.
  Claude never triggers it, never runs `wrangler`/`firebase deploy` itself, and never touches GitHub secrets.
- Never commit secrets; `.gitignore` blocks keys, logs, `releases/` and local settings.

KinnFit-specific rules:
- Never read all of `src/app.js` (~500 KB). Grep for the function first.
- Never deploy, publish rules, delete Firestore data or disable users. Prepare the steps; the owner runs them.
- Any `firestore.rules` change ships with "Rules publish needed: yes" in the summary.
