# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 4 December 2026 (T13 built) · **Current task:** T13 (DOING: only the live error-state check is open)
**Next task:** close T13 (stop server → "Could not load traces…" + Retry), then T14 Filter bar or T15 Trace Detail
**G0 reached 4 Dec** (a day early): 3 browser messages → 3 traces. **Next gate:** G1 freeze Sun 6 December 21:00 · supervisor evaluation Mon 7 December

## Done

- Proposal, SRS v1.0, SDS v1.0 (`docs/original/`) and project scaffold done. T00 Environment and bootstrap (4 Dec): clean install on Node 26, better-sqlite3 works, `npm test` exits 0, `.env` created.
- T01 to T03 (4 Dec): config (Zod), error format, JSON logger, `createApp`, `/api/health`; `openDatabase` (WAL, foreign keys), trace repository, `db:peek`; `POST /api/ingest` with API key check, Zod `validate`, `onStored` hook.
- T04 SDK core (4 Dec): `normalizeOptions`, `estimateCost` + `findPriceKey`, `buildTrace` (exact ingest body); 43 SDK tests pass. T05 SDK adapter and `chat()` (4 Dec): OpenAI adapter, `ProviderError`, `createChat`, `createClient` (no-op sender until T06), `examples/smoke.js`; 70 SDK tests pass.
- T06 SDK trace sender (4 Dec): `createTraceSender` (fire-and-forget POST, 3 s time-out, max 100 in flight, one warning per 30 s, no trace text in warnings), wired into `createClient`; 80 SDK tests pass.
- T07 Demo Application (4 Dec): static chat page + Express app, every call through `trackllm.chat`, D23 prices; 23 demo-app tests. **G0 reached.**
- T08 Rule-based checks (4 Dec): `rules.json` + `loadRules` (Zod), 3 rules, evaluation repository (upsert, D25) and service, wired as `onStored`; 79 server tests.
- T09 Search API (4 Dec): `GET /api/traces` (Zod query, `traceRepository.search` from fixed SQL fragments, `trace-service` previews); 106 server tests.
- T10 Detail and models API (4 Dec): `GET /api/traces/:id` (`z.uuid()`, evaluation + manual flag + `flagged`), `GET /api/models`, `flag-repository.find`; 116 server tests. T11 Seed script (4 Dec): `npm run seed -- --count N --reset`, seeded generator, fake `seed-model-*` models, ~8% errors, ~10% bad answers, rule checks run (D27); 138 server tests.
- T12 Dashboard skeleton (4 Dec): Vite + proxy, routes (`/`→`/traces`, `/traces`, `/traces/:id`, not found), `tokens.css` (all placeholders), `Layout`/`NavBar`, state and badge components, `apiGet` + `ApiError`, `format.js`; 39 dashboard tests.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): `gpt-6-luna`, fallback `gpt-4o-mini` (D23)
- Prices filled in `demo-app/prices.json`: yes (D23 values, T07, 4 Dec)

## Latest sessions (newest first, keep the last 5)

- 4 Dec: T13 built, 309 tests pass (68 dashboard). `TraceListPage` (URL `page` + filter keys → `/api/traces`), `TraceTable` (10 columns; real `<Link>` in Time cell, row click mouse-only, developer's request), `Pagination`, `lib/trace-list.js`. Developer's choices: page past the end → "No traces on this page." + "Go to first page"; empty or whitespace-only response → muted "(empty)", null → "—". Seeded on a scratch DB, real DB untouched. Open: live error check, browser look-check.
- 4 Dec: T12 done, 280 tests pass (39 dashboard). Developer's changes: `apiGet` skips only undefined/null/"" (keeps `false`, `0`); only null/undefined → `—`; zero cost `$0`, zero tokens `0`; positive cost rounding to zero → `< $0.000001`; `formatDateTime(value, timeZone)` (tests use "UTC"). Proxy curl OK (`/api/health` 200). Route render test via `renderToString` + `MemoryRouter` (no jsdom). Developer's browser look-check still to do.
- 4 Dec: T11 done, 241 tests pass (138 server). 200 traces: 17 flagged, 16 errors; two `--reset` runs identical; 10,000 in 0.57 s (formal check T22). Verify ran on a scratch DB, real `data/trackllm.db` not reset. New `traceRepository.deleteAll()`; D27.
- 4 Dec: T10 done, 219 tests pass (116 server). Developer chose strict `z.uuid()` for `:id`. `failedRules` is `[]` when no rule failed. API contract: 400 for a malformed id. T19's FR-024 box widened (developer's request): 401 test loops over `/api/traces`, `/api/traces/:id`, `/api/models`; `/api/health` and `/api/ingest` stay open.
- 4 Dec: T09 done, 209 tests pass (106 server). Developer's changes: manual flags via `EXISTS`, `COALESCE(e.rules_flagged, 0)` (unevaluated = not flagged), `ESCAPE '\'`, unknown query params ignored. Duplicate-flag test replaced (D26, closes O7). `from`/`to` normalised to UTC like D22. Verify curl OK on the real DB. NFR-002 first check: 10,000 traces in ~150 ms.

## Blockers and open decisions

None.
