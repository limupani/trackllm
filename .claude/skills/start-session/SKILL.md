---
name: start-session
description: Orient at the start of a work session on TRACKllm. Reads the current state, checks git and tests, and proposes the next task. Use at the beginning of every session.
---

Start a work session. Do NOT write any code in this step.

1. Read `docs/PROGRESS.md` and the status table in `tasks/README.md`.
2. Run `git status` and `git log --oneline -5`. Run `npm test` and note whether the tests pass.
3. Check `docs/DECISIONS.md` for any **open** decision that blocks the next task.
4. Report in at most 12 lines:
   - Today's date and where it falls in `docs/PLAN.md`
   - What is done, what is in progress, and whether the tests pass
   - The next task (ID and title), what it needs, and any blocker
   - Whether the developer is behind the plan, and if so what the cut order says to drop
5. Ask: "Shall I start with `/do-task <ID>`?" and wait.
