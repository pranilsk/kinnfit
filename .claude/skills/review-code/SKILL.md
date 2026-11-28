---
name: review-code
description: Run the read-only code-reviewer subagent (and security-engineer when auth, input handling, data storage or dependencies changed) on the current changes and summarise blockers. Use before calling work done.
---

# Review Code

1. Collect the changed files (git diff if available, otherwise the files the last task reported).
2. Run `code-reviewer` on them.
3. If the change touches auth, input parsing, queries, file paths, secrets, dependencies or config, also run `security-engineer` (in parallel).
4. Merge findings, highest severity first. Drop duplicates.
5. BLOCKER/CRITICAL/HIGH findings: hand to the owning developer or `bug-fixer`, then re-review only the changed lines.
6. Report the verdicts and any remaining non-blocking findings.
