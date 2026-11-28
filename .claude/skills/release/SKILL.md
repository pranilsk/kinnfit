---
name: release
description: Prepare a release - green gates, passing evals, security audit, CHANGELOG and version bump - and stop before anything is pushed or deployed. Use when the user wants to ship a version.
---

# Release

1. `loops/run-gates.ps1` must exit 0 with gates configured. Otherwise stop and report.
2. `run-evals` must have no failures.
3. `security-audit` verdict must be PASS.
4. No critical/high items open in `bugs/BUGS.md`.
5. `tech-writer` updates `CHANGELOG.md` and README; choose the semver bump (major for breaking, minor for features, patch for fixes).
6. `devops-engineer` prepares the tag/build commands.
7. **Stop.** Show the user the version, changelog entry and exact commands. Push, publish or deploy only after the user says yes in chat.
