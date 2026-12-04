# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T07 built) · **Current task:** T07, DOING (only the manual 3-message browser check left)
**Next task:** T08, Rule-based checks (after T07 is closed)
**Next gate:** G0 on Sat 5 December by 16:00 (T00 to T07). SDK → Collector → SQLite proven by `smoke.js` (4 Dec); 3 browser messages → 3 traces closes T07 and G0
**Then:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0 and SDS v1.0 complete (`docs/original/`); project scaffold with docs, tasks and Claude Code setup.
- T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.
- T01 Server skeleton (4 Dec): config (Zod), error format, JSON logger, `createApp`, `/api/health`; 12 server tests pass.
- T02 Database layer (4 Dec): `openDatabase` (WAL, foreign keys, schema), trace repository (`insert`, `findById`), `db:peek`; 20 server tests pass.
- T03 Collector ingest endpoint (4 Dec): `POST /api/ingest` with API key check, Zod `validate`, ingest service with `onStored` hook; 42 server tests pass.
- T04 SDK core (4 Dec): `normalizeOptions`, `estimateCost` + `findPriceKey`, `buildTrace` (exact ingest body); 43 SDK tests pass.
- T05 SDK adapter and `chat()` (4 Dec): OpenAI adapter, `ProviderError`, `createChat`, `createClient` (no-op sender until T06), `examples/smoke.js`; 70 SDK tests pass.
- T06 SDK trace sender (4 Dec): `createTraceSender` (fire-and-forget POST, 3 s time-out, max 100 in flight, one warning per 30 s, no trace text in warnings), wired into `createClient`; 80 SDK tests pass.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): `gpt-6-luna`, fallback `gpt-4o-mini` (D23)
- Prices filled in `demo-app/prices.json`: yes (D23 values, T07, 4 Dec)

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T07 built, 23/23 demo-app (145 total). Developer additions: empty reply → 502, `aria-live` list. O2 accepted (D18). SDK integration 8 lines (NFR-016).
  Zod 4 runs `.refine` even after `.min(1)` fails, so the refine guards an empty list. `server.js` boots with `gpt-6-luna`.
- 4 Dec: T06 done, 80/80 SDK + 42/42 server. By hand: `smoke.js` stored a real `gpt-6-luna` trace (cost `null` until T07 prices). `db:peek` now shows tokens, cost, 8-char id (developer's request).
- 4 Dec: T05 done, 70/70 SDK + 42/42 server (NFR-005 over 50 calls, NFR-020 stub adapter). D24 (neutral adapter fields). `smoke.js` not run yet (real paid call).
- 4 Dec: T04 done, 43/43 SDK. D10 extended: price lookup = response model → requested model → response model minus `-YYYY-MM-DD`.
- 4 Dec: T03 done, 42/42 pass; D22 (timestamp `Z` or offset, stored UTC). Verify curl with the real `.env` key on port 3000 run by the developer (4 Dec).

## Blockers and open decisions

T07 open until the developer sends 3 messages at http://localhost:3001 and `db:peek` shows 3 new traces with a cost; then tick the box, mark T07 DONE (G0). The Demo Application sends only `{ model, messages }`, the request `smoke.js` already proved works with `gpt-6-luna`.
