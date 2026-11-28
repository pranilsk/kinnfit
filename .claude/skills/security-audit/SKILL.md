---
name: security-audit
description: Full read-only security audit of the codebase, config and dependencies by the security-engineer subagent; files findings as bugs. Use before a release or on request.
---

# Security Audit

1. Run `security-engineer` over the whole repo (or the scope the user gives).
2. Also confirm the guardrails are intact: run `powershell -File evals/guardrails/run-guardrail-evals.ps1` and report the result.
3. File every CRITICAL/HIGH finding in `bugs/BUGS.md` with severity and location.
4. Report: verdict (PASS/FAIL), counts by severity, guardrail eval result, bugs filed.
