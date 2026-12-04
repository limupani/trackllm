# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T03 done)
**Current task:** none
**Next task:** T04, SDK core: config, cost, trace builder
**Next gate:** G0 on Sat 5 December by 16:00, first trace end to end (T00 to T07)
**Then:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0 and SDS v1.0 complete (docs/original/proposal.docx, srs.docx, sds.docx).
- Project scaffold with docs, tasks and Claude Code setup.
- T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.
- T01 Server skeleton (4 Dec): config (Zod), error format, JSON logger, `createApp`, `/api/health`; 12 server tests pass.
- T02 Database layer (4 Dec): `openDatabase` (WAL, foreign keys, schema), trace repository (`insert`, `findById`), `db:peek`; 20 server tests pass.
- T03 Collector ingest endpoint (4 Dec): `POST /api/ingest` with API key check, Zod `validate`, ingest service with `onStored` hook; 42 server tests pass.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): not chosen (O3)
- Prices filled in `demo-app/prices.json`: no

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T03 done. Tests FR-011, FR-012, FR-013 (each required field, unknown field), FR-014 (100 unique ids), 413, NFR-015 (trigger makes insert fail once), NFR-008; 42/42 pass.
  D22: timestamp accepts `Z` or an offset, stored as UTC; optional fields may be omitted (contract updated). Smoke test on a scratch server passed.
  Developer still to run the Verify curl with the real `.env` key on port 3000.
- 4 Dec: T02 done, 20/20 pass. By hand: `dev:server` creates the DB, `db:peek` works; db-peek keeps its own read-only SQL (developer's call).
- 4 Dec: T01 done, 12/12 pass. By hand: `dev:server` serves `/api/health`; a missing key stops start-up (exit 1).
- 4 Dec: T00 done. Root `npm install` (139 packages, 0 vulnerabilities); D15 decided; `.env` created.

## Blockers and open decisions

O3 (model name and prices) must be decided on Friday night, before T07. See `docs/DECISIONS.md`.
