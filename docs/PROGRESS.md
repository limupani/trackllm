# Progress

*Loaded into every Claude Code session. Keep it under 40 lines. Update it with `/finish-task`.*

**Last updated:** 5 December 2026 (T17 done) · **Current task:** none (T17 closed)
**Next task:** developer retakes screenshot 5, tags `fyp1-eval` (G1); next build task T14B (P2, from 8 Dec)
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
- T12 Dashboard skeleton (4 Dec): Vite + proxy, routes (`/`→`/traces`, `/traces`, `/traces/:id`, not found), `tokens.css` (all placeholders), `Layout`/`NavBar`, state and badge components, `apiGet` + `ApiError`, `format.js`; 39 dashboard tests. T13 Trace List screen (4 Dec): `TraceListPage`, `TraceTable` (10 columns), `Pagination`, `lib/trace-list.js`, all UI_SPEC states; 68 dashboard tests. T15 Trace Detail screen (4 Dec): `TraceDetailView`, `lib/trace-detail.js`, `CopyButton`, Back to list via router state, trace text escaped; 91 dashboard tests. T14 Part A (4 Dec). T16 (4 Dec, 6 Dec scope): manual full chain and NFR-013 pass, `docs/TEST_REPORT.md` started; scripts and benchmarks in T22. T17 (5 Dec, 6 Dec scope): `docs/TEST_REPORT.md` with all 44 P1 requirements, 5 screenshots, README seed step; production build, SDK guide, fresh clone in T22.

## Environment facts (fill in during T00)

- Node.js version: 26.14.0 (D15)
- npm version: 11.21.3
- Operating system: Windows 11 Home (10.0.26200)
- OpenAI model for the demo (`DEMO_MODEL`): `gpt-6-luna`, fallback `gpt-4o-mini` (D23)
- Prices filled in `demo-app/prices.json`: yes (D23 values, T07, 4 Dec)

## Latest sessions (newest first, keep the last 5)

- 5 Dec: T17 done (6 Dec scope), 357 tests pass. Test report: 44 P1 rows checked by script (39 full, 4 partial: FR-020, FR-030 to FR-032; NFR-001 to T22). README: optional `npm run seed -- --count 200` (developer's call, no `--reset`), tried on a scratch DB. Developer sent 3 chats (real DB 211 traces) and took the 5 screenshots; I fixed `.png.png` names. Found O8: error trace showed "All rule checks passed"; fixed same day with `/fix-bug` (D28, muted "Rule checks were skipped because the call failed.", FR-019 test), 358 tests pass. No servers started by me.
- 4 Dec: T16 done (6 Dec scope; developer briefly chose full scope, then went back to D21). `npm test` 357 pass. Developer ran the 3 dev servers in own terminals; checked via API: 3 chats → 206 → 209, tokens/cost (D23)/latency/evaluation correct (2 `too_short` flags are correct: 19 and 17 chars). Server stopped: 5/5 chats answered, one warning, count still 209 after restart. `docs/TEST_REPORT.md` started (machine specs confirmed by developer). A leftover Vite (PID 16716) held 5173 all session; developer killed it, all ports free. Deleted the T03 test trace dated 2026-12-05T09:30Z (`sample-model`, no evaluation or flag) from the real DB at the developer's request: 209 → 208 traces.
- 4 Dec: T14 Part A built, 357 tests pass (116 dashboard). `FilterBar` (search 300 ms debounce / Enter, Model from `/api/models`, Status, Flagged, Clear filters), `withFilter` (drops `page`), `syncSearchText`, `modelOptions`, `debounce` in `lib/trace-list.js`. Developer's calls (in UI_SPEC): search uses `replace`, box synced only on outside `q` change, models failure → "All models" only, debounce cancelled on unmount and on Clear. Scratch DB check OK (300 → model 182 → +Error 14; "REST" 10 → +model 8). Fixed wrong NFR-019 comment in `global.css`. Developer's browser check OK (filters → URL and list, reload, Clear while a search waits, Tab order). T14 done; ranges are T14B.
- 4 Dec: T15 built, 332 tests pass (91 dashboard). `TraceDetailView` (header, 10 fields + Copy ID, `<pre>` blocks that scroll, error message for error traces, rule labels, "Not scored"), `lib/trace-detail.js`, `CopyButton`; `TraceTable` passes `state.listSearch` for Back to list. Developer's defaults: 400 also "Trace not found."; no evaluation → "Rule checks have not run…". Developer's addition: HTML in trace text renders escaped, no `dangerouslySetInnerHTML` in `dashboard/src` (tests). Scratch DB check OK (flagged, error, 3,002-word trace via proxy). Developer's browser check: 3,000-word response scrolls in its block; Back to list keeps `?page=3` and `?status=error` (time link and row click). T15 done.
- 4 Dec: T13 done, 309 tests pass (`npm test` exit 0). Developer's live check: server stopped → "Could not load traces…" + Retry; Retry reloads the list once the server is back. All 6 acceptance boxes ticked. Browser look-check of T12/T13 styling still optional.

## Blockers and open decisions

O5 (team size) before the report. Screenshot 5 to retake after the O8 fix (D28).
