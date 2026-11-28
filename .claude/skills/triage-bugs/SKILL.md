---
name: triage-bugs
description: Groom bugs/BUGS.md - dedupe, add missing repro steps, set severity, order by priority and mark blocked items. Use before a bug-fix loop or when the backlog grows.
---

# Triage Bugs

1. Read `bugs/BUGS.md` and the latest gate log in `loops/logs/`.
2. Add a bug for each distinct failing gate not already listed.
3. Merge duplicates (keep the lowest ID, note the merged IDs).
4. Severity: critical (data loss, security, app unusable), high (core story broken), medium (workaround exists), low (cosmetic).
5. Items without a reproduction: ask `qa-engineer` to produce one, or mark `blocked (needs repro)`.
6. Order **Open** by severity then age.
7. Report counts by severity and the top three to fix next.
