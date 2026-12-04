# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T05 done)
**Current task:** none
**Next task:** T06, SDK trace sender
**Next gate:** G0 on Sat 5 December by 16:00, first trace end to end (T00 to T07)
**Then:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0 and SDS v1.0 complete (`docs/original/`); project scaffold with docs, tasks and Claude Code setup.
- T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.
- T01 Server skeleton (4 Dec): config (Zod), error format, JSON logger, `createApp`, `/api/health`; 12 server tests pass.
- T02 Database layer (4 Dec): `openDatabase` (WAL, foreign keys, schema), trace repository (`insert`, `findById`), `db:peek`; 20 server tests pass.
- T03 Collector ingest endpoint (4 Dec): `POST /api/ingest` with API key check, Zod `validate`, ingest service with `onStored` hook; 42 server tests pass.
- T04 SDK core (4 Dec): `normalizeOptions`, `estimateCost` + `findPriceKey`, `buildTrace` (exact ingest body); 43 SDK tests pass.
- T05 SDK adapter and `chat()` (4 Dec): OpenAI adapter, `ProviderError`, `createChat`, `createClient` (no-op sender until T06), `examples/smoke.js`; 70 SDK tests pass.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): `gpt-6-luna`, fallback `gpt-4o-mini` (D23)
- Prices filled in `demo-app/prices.json`: no (values in D23, filled in T07)

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T05 done, 70/70 SDK + 42/42 server (NFR-005 over 50 calls, NFR-020 stub adapter). D24 (neutral adapter fields). `smoke.js` not run yet (real paid call).
- 4 Dec: T04 done, 43/43 SDK. D10 extended: price lookup = response model → requested model → response model minus `-YYYY-MM-DD`.
- 4 Dec: T03 done, 42/42 pass; D22 (timestamp `Z` or offset, stored UTC). Verify curl with the real `.env` key on port 3000 run by the developer (4 Dec).
- 4 Dec: T02 done, 20/20 pass. By hand: `dev:server` creates the DB, `db:peek` works; db-peek keeps its own read-only SQL (developer's call).
- 4 Dec: T01 done, 12/12 pass. By hand: `dev:server` serves `/api/health`; a missing key stops start-up (exit 1).

## Blockers and open decisions

None. O3 closed as D23 (4 Dec). T07: the first real call must confirm `gpt-6-luna` accepts our request parameters.
