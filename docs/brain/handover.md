# Handover: session 1, dispatcher (23 Dec 2026)

**Goal.** Build the session dispatcher from `docs/AGENT-WORKFLOW-PLAN.md` (Session 1): one session the owner talks to, which routes requests to short working sessions to cut tokens.

**Done.**
- Tool test: starting a session with a brief, messaging it, listing linked sessions with state, and reading its result (`list_events`, or the automatic note when it finishes) all work.
- Skill written as `docs/brain/dispatch-SKILL.draft.md` (auto mode blocked writing `.claude/skills/dispatch/SKILL.md`).
- Session list `docs/brain/sessions.md` (empty table, prefixes, queue).
- 10-request dry run: 10 of 10 to the right place, about 98,000 tokens read per message (1 call each). Details in `docs/brain/DISPATCH.md`.
- `tools/brain/usage.py` now counts messages sent from other sessions (they are stored as "meta" lines and were skipped).

**Left.**
- Owner: copy `docs/brain/dispatch-SKILL.draft.md` to `.claude/skills/dispatch/SKILL.md`.
- Owner: archive the two idle test sessions "Dispatcher tool test (read-only)" and "Dispatcher dry-run test (no actions)" (auto mode blocked Claude from archiving them).
- A live trial with real sessions (not a dry run).

**Decisions.**
- The dispatcher reads `sessions.md` once and trusts its copy (only it edits the file); saves a tool call per message.
- Worker sessions get their own worktree; the same-files rule queues a second job instead of running it.
- Test model: Sonnet 5.5. Not checked with Opus or Haiku.

**Traps.**
- A fresh session here starts at about 92,000 tokens, not the 24,000 in `BASELINE.md`: all MCP connectors and skills load on every call. Turning off unused connectors is the next cheap saving (not measured).
- The app may refuse `start_session` on a turn that a session's note started; the dispatcher must then start it on the owner's next message.
- A message to a session in a different permission mode can wait for approval there.
- `usage.py` needs the CLI session id (the `.jsonl` file name), not the app's `local_…` id; find it with `grep -l "<words from the brief>"` in the transcripts folder.

**Next step.** Owner copies the skill, opens a fresh session, types `/dispatch`, and uses it for a day; then session 2 (shared memory and librarian).
