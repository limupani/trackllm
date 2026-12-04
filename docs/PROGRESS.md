# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T09 done) · **Current task:** none
**Next task:** T10, Trace detail and models API
**G0 reached 4 Dec** (a day early): 3 browser messages → 3 traces. **Next gate:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0, SDS v1.0 (`docs/original/`) and project scaffold done. T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.
- T01 to T03 (4 Dec): config (Zod), error format, JSON logger, `createApp`, `/api/health`; `openDatabase` (WAL, foreign keys), trace repository, `db:peek`; `POST /api/ingest` with API key check, Zod `validate`, `onStored` hook.
- T04 SDK core (4 Dec): `normalizeOptions`, `estimateCost` + `findPriceKey`, `buildTrace` (exact ingest body); 43 SDK tests pass.
- T05 SDK adapter and `chat()` (4 Dec): OpenAI adapter, `ProviderError`, `createChat`, `createClient` (no-op sender until T06), `examples/smoke.js`; 70 SDK tests pass.
- T06 SDK trace sender (4 Dec): `createTraceSender` (fire-and-forget POST, 3 s time-out, max 100 in flight, one warning per 30 s, no trace text in warnings), wired into `createClient`; 80 SDK tests pass.
- T07 Demo Application (4 Dec): static chat page + Express app, every call through `trackllm.chat`, D23 prices; 23 demo-app tests. **G0 reached.**
- T08 Rule-based checks (4 Dec): `rules.json` + `loadRules` (Zod), 3 rules, evaluation repository (upsert, D25) and service, wired as `onStored`; 79 server tests.
- T09 Search API (4 Dec): `GET /api/traces` (Zod query, `traceRepository.search` from fixed SQL fragments, `trace-service` previews); 106 server tests.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): `gpt-6-luna`, fallback `gpt-4o-mini` (D23)
- Prices filled in `demo-app/prices.json`: yes (D23 values, T07, 4 Dec)

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T09 done, 209 tests pass (106 server). Developer's changes: manual flags via `EXISTS`, `COALESCE(e.rules_flagged, 0)` (unevaluated = not flagged), `ESCAPE '\'`, unknown query params ignored. Duplicate-flag test replaced (D26, closes O7). `from`/`to` normalised to UTC like D22. Verify curl OK on the real DB. NFR-002 first check: 10,000 traces in ~150 ms.
- 4 Dec: T08 done, 182 tests pass (79 server), 23 fixtures. Developer addition: one evaluation row per trace, re-run replaces it (D25; `trace_id` already PK, schema unchanged). `createApp` falls back to `loadRules()` without `config.rules`.
- 4 Dec: T07 done, G0 reached (developer's browser check: 3 messages → 3 traces). 145 tests pass. Additions: empty reply → 502, `aria-live`. O2 accepted (D18). SDK integration 8 lines (NFR-016). Zod 4 runs `.refine` even after `.min(1)` fails.
- 4 Dec: T06 done, 80/80 SDK + 42/42 server. By hand: `smoke.js` stored a real `gpt-6-luna` trace (cost `null` until T07 prices). `db:peek` now shows tokens, cost, 8-char id (developer's request).
- 4 Dec: T05 done, 70/70 SDK + 42/42 server (NFR-005 over 50 calls, NFR-020 stub adapter). D24 (neutral adapter fields). `smoke.js` not run yet (real paid call).

## Blockers and open decisions

None.
