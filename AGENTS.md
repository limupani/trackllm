# Instructions for coding agents

The full project instructions are in **`CLAUDE.md`** at the root of this repository. Read it first. It applies to every coding agent, not only Claude Code.

In short:
- Work on **one task at a time** from `tasks/`. Plan first, wait for approval, then build.
- Specs are in `docs/` (`REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_CONTRACT.md`). If a task conflicts with them, stop and ask.
- Plain JavaScript ES modules, Vitest tests, no new dependencies without asking.
- Never read or print `.env`, and never log prompts, responses or keys.
- Update `tasks/README.md` and `docs/PROGRESS.md` when a task is finished.
