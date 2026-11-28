---
name: fix-bug
description: Fix a single bug (from bugs/BUGS.md, a failing gate, or a user report) with the bug-fixer subagent - reproduce, failing test, root cause, minimal fix, gates. Use for one specific defect.
---

# Fix Bug

1. If the bug is not yet in `bugs/BUGS.md`, add it (use the file's format) with a reproduction.
2. Delegate to `bug-fixer` with the bug ID or the failing gate log.
3. Check the result:
   - a test exists that failed before and passes now
   - root cause stated
   - `loops/run-gates.ps1` result reported
   - no protected files touched, no tests skipped
4. Run `review-code` on the fix.
5. Report: bug ID, root cause, fix, test, gate result.
