# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T00 done)
**Current task:** none
**Next task:** T01, Server skeleton
**Next gate:** G0 on Sat 5 December by 16:00, first trace end to end (T00 to T07)
**Then:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0 and SDS v1.0 complete (docs/original/proposal.docx, srs.docx, sds.docx).
- Project scaffold with docs, tasks and Claude Code setup.
- T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): not chosen (O3)
- Prices filled in `demo-app/prices.json`: no

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T00 done. One root `npm install` (139 packages, 0 vulnerabilities); better-sqlite3 opens `:memory:` on Node 26.
  D15 decided: stay on Node 26.14.0, npm 11.21.3. Environment facts filled in.
  Developer created `.env` with the generated key. No tests exist yet; every workspace passes with none.

## Blockers and open decisions

O3 (model name and prices) must be decided on Friday night, before T07. See `docs/DECISIONS.md`.
