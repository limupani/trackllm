---
name: finish-task
description: Close out the current TRACKllm task. Runs all tests, checks the acceptance boxes, updates tasks/README.md and docs/PROGRESS.md, and suggests a commit message.
---

Close out the task that was just worked on.

1. Run `npm test` for the whole repository. If anything fails, fix it first or report it honestly.
2. Open the task file. Go through every "Acceptance" checkbox. Tick only what you have actually verified, and list anything not done.
3. If all boxes are ticked: set the task to **DONE** in the table in `tasks/README.md` with the date. If not: leave it **DOING** and write what is missing.
4. Update `docs/PROGRESS.md`: current task, a 3-line summary of this session, the next task, and any blocker or new open decision (also add it to `docs/DECISIONS.md`). Keep the file under 40 lines.
5. If you changed a design decision (an endpoint, a column, a rule), update the matching file in `docs/` now and say which.
6. Suggest one commit message in the form `T03: collector ingest endpoint` plus a one-line body. Do **not** run `git commit`. The developer does that.
7. Say what the next task is.
