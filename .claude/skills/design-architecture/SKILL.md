---
name: design-architecture
description: Choose the stack, write ARCHITECTURE.md and ADRs, configure gates in project.config.json and produce an ordered task list. Use after the PRD and UX are drafted, or for any cross-cutting technical decision.
---

# Design Architecture

1. Confirm `docs/PRD.md` exists with acceptance criteria. If UI is involved and `docs/UX.md` is missing, run the `ux-designer` subagent first.
2. Delegate to the `architect` subagent.
3. Verify the outputs:
   - `docs/ARCHITECTURE.md` stack table, modules, data model, API contracts filled in
   - one ADR per significant choice in `docs/adr/`
   - `project.config.json` `gates` contain real commands (at least `lint` and `test`)
   - `.env.example` lists every environment variable
4. Run `powershell -File loops/run-gates.ps1` to prove the gate commands at least execute (failures are fine at this stage; "command not found" is not).
5. Report the stack, the ADRs and the task list (each task tagged frontend/backend and mapped to `US-NNN`).
6. you are lazy, so always find smarter ways to write anything
