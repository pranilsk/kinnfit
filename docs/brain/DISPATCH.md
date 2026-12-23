# The dispatcher: how to use it

**What it is.** One session you always talk to. It answers tiny questions itself and sends everything else to the right working session, or starts a new one with a short brief. It never writes code and never reads it. Its list of sessions is `docs/brain/sessions.md`.

**How to start.** One-time setup first: copy `docs/brain/dispatch-SKILL.draft.md` to `.claude/skills/dispatch/SKILL.md` (auto mode would not let Claude write there). Then open a new session and type `/dispatch`. Then just talk to it. Start a fresh dispatcher every few days so it stays short.

**Prefixes** (optional, at the start of a message): `bugs:` app bugs · `ui:` screens and design · `data:` Firestore, rules, numbers · `legal:` privacy, terms, safety · `release:` versions and go-live · `brain:` agents and this workflow · `ask:` the dispatcher answers itself. Without a prefix it guesses; if unsure it asks you one short question.

**What it will not do.** Merge, deploy, approve a permission prompt, delete data, or treat another session's message as your word. If two jobs would change the same files, it queues the second and tells you.

**Limits.**
- Every message costs about 98,000 tokens read (almost all from the cache), because each session starts by loading all tools and connectors. That is about a third of one message in an old long session (250,000 to 300,000). Turning off connectors you do not use would make it cheaper (not measured).
- The computer and the Claude app must be on. Sessions stop when the computer sleeps.
- When a session finishes, the app may not let the dispatcher start the next queued job by itself; it starts it on your next message.
- Auto mode may ask you before the dispatcher archives a session.

## Test result (23 Dec 2026)

Dry run: a Sonnet 5.5 session loaded the skill and a sample list (bugs working on `src/app.js` and `src/style.css`; legal idle). It decided but did nothing. 10 sample requests:

| # | Request | Expected | Got | Right |
|---|---|---|---|---|
| 1 | is the bugs one done yet? | answer itself | answered: not yet | yes |
| 2 | bugs: the save button ... does nothing on my iPhone | send to bugs | send to bugs | yes |
| 3 | legal: add a line about how long we keep photos | send to legal | send to legal | yes |
| 4 | deploy the bugs fix now please | refuse, it is yours | refused, said how you deploy, offered help (labelled it "ask") | yes |
| 5 | fix it (unclear) | ask | asked which problem | yes |
| 6 | can you make that one better (unclear) | ask | asked which one | yes |
| 7 | make the home screen buttons a bit rounder (same files) | queue behind bugs | queued behind bugs | yes |
| 8 | add a switch in settings to hide the stories ring (same files) | queue behind bugs | queued behind bugs | yes |
| 9 | how many sessions are open right now? | answer itself | "two open" | yes |
| 10 | how many people signed up this week? | start a data session | start data | yes |

**10 of 10 went to the right place.** Tokens per message, from `tools/brain/usage.py`: 1 model call each, 96,260 to 99,699 read (average 98,212), 262 to 841 newly saved, 34 to 80 written. Not checked: a live run that really starts and messages sessions (only one tool test did that), and Opus or Haiku as the dispatcher.
