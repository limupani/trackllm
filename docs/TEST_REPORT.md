# Test report

*FYP-I evaluation build (gate G1, tag `fyp1-eval`). Started in T16, completed in T17 (6 Dec scope, D21).*

**Status words.** **Proven**: an automated test named after the requirement passes in `npm test`. **Demonstrated**: shown in the running system (T16 manual checks, or a review of code and screens). **Moved to P2**: not done for FYP-I, with the reason and the task that will do it.

## Test machine

| | |
|---|---|
| CPU | Intel Core i5-9300H @ 2.40 GHz, 8 logical processors |
| RAM | 16 GB |
| Operating system | Windows 11 Home (10.0.26200) |
| Node.js / npm | 26.14.0 / 11.21.3 |

## Automated tests (`npm test`, 5 December 2026)

| Package | Test files | Tests | Result |
|---|---|---|---|
| sdk | 7 | 80 | Pass |
| server | 8 | 138 | Pass |
| dashboard | 7 | 117 | Pass |
| demo-app | 1 | 23 | Pass |
| **Total** | **23** | **358** | **Pass (exit code 0)** |

Tests never call the real OpenAI API (D14). They use a local stub server and an in-memory database.

## P1 requirements

"Tests" is the number of tests whose name contains the requirement ID. Files are in each package's `test/` folder.

| Test case | Req. | Requirement (short) | Status | Evidence | Tests | Date |
|---|---|---|---|---|---|---|
| TC-FR-001 | FR-001 | SDK function replaces the direct provider call | Proven | sdk: `client`, `index`, `openai-adapter` | 4 | 5 Dec |
| TC-FR-002 | FR-002 | Provider response or error returned unchanged | Proven | sdk: `client`, `openai-adapter` | 7 | 5 Dec |
| TC-FR-003 | FR-003 | Captures prompt, response, model, timestamp, latency | Proven, Demonstrated | sdk: `client`, `openai-adapter`, `trace-builder`; T16 full chain | 6 | 5 Dec |
| TC-FR-004 | FR-004 | Captures input, output and total tokens | Proven, Demonstrated | sdk: `client`, `openai-adapter`, `trace-builder`; T16 full chain | 5 | 5 Dec |
| TC-FR-005 | FR-005 | Cost from tokens × configured price, `null` if no price | Proven, Demonstrated | sdk: `cost`, `trace-builder`; T16 (D23 prices) | 20 | 5 Dec |
| TC-FR-006 | FR-006 | Status success / error, error message stored | Proven | sdk: `client`, `trace-builder` | 5 | 5 Dec |
| TC-FR-007 | FR-007 | Trace sent asynchronously after the call | Proven | sdk: `sender` | 3 | 5 Dec |
| TC-FR-008 | FR-008 | API key sent with every trace | Proven | sdk: `sender` | 1 | 5 Dec |
| TC-FR-009 | FR-009 | Collector address, key and prices configurable | Proven | sdk: `config`, `index` | 4 | 5 Dec |
| TC-FR-010 | FR-010 | Supports the OpenAI API | Proven, Demonstrated | sdk: `client`, `openai-adapter`; T16 with `gpt-6-luna` | 3 | 5 Dec |
| TC-FR-011 | FR-011 | Collector accepts JSON traces (HTTP on localhost) | Proven | server: `ingest` | 3 | 5 Dec |
| TC-FR-012 | FR-012 | Missing or wrong API key → 401, nothing stored | Proven | server: `ingest` | 2 | 5 Dec |
| TC-FR-013 | FR-013 | Missing fields → 400 naming them, nothing stored | Proven | server: `ingest` | 5 | 5 Dec |
| TC-FR-014 | FR-014 | Valid trace stored with a unique ID | Proven | server: `database`, `ingest` | 5 | 5 Dec |
| TC-FR-015 | FR-015 | Traces survive a Collector restart | Proven, Demonstrated | server: `database`; T16 (209 traces after restart) | 1 | 5 Dec |
| TC-FR-016 | FR-016 | Flags an empty or whitespace response | Proven | server: `evaluation`, `seed` | 4 | 5 Dec |
| TC-FR-017 | FR-017 | Flags a response below the minimum length | Proven, Demonstrated | server: `evaluation`; T16 (2 `too_short` flags) | 4 | 5 Dec |
| TC-FR-018 | FR-018 | Flags configured error keywords, any case | Proven | server: `evaluation` | 2 | 5 Dec |
| TC-FR-019 | FR-019 | Records failed checks, skips error traces | Proven | server: `evaluation`, `seed`; dashboard: `trace-detail` | 5 | 5 Dec |
| TC-FR-020 | FR-020 | Flagged = a rule failed or a manual flag | Proven (rule part); manual flag moved to P2 | server: `evaluation`. Manual flagging is T18 | 1 | 5 Dec |
| TC-FR-029 | FR-029 | Filter by model | Proven, Demonstrated | server: `search`, `detail`; dashboard: `filter-bar`, `trace-list` | 9 | 5 Dec |
| TC-FR-030 | FR-030 | Filter by date range | Proven (API); Dashboard control moved to P2 | server: `search`. Control is T14B | 3 | 5 Dec |
| TC-FR-031 | FR-031 | Filter by cost range | Proven (API); Dashboard control moved to P2 | server: `search`. Control is T14B | 3 | 5 Dec |
| TC-FR-032 | FR-032 | Filter by latency range | Proven (API); Dashboard control moved to P2 | server: `search`. Control is T14B | 2 | 5 Dec |
| TC-FR-033 | FR-033 | Filter by status and flagged state | Proven, Demonstrated | server: `search`; dashboard: `filter-bar`, `trace-list` | 8 | 5 Dec |
| TC-FR-034 | FR-034 | Text search in prompt and response, any case | Proven, Demonstrated | server: `search`; dashboard: `filter-bar`, `trace-list` | 10 | 5 Dec |
| TC-FR-035 | FR-035 | Filters combine; one control clears all | Proven, Demonstrated | server: `search`; dashboard: `filter-bar`, `trace-list` | 4 | 5 Dec |
| TC-FR-036 | FR-036 | Newest first, pages, total count | Proven, Demonstrated | server: `search`; dashboard: `trace-list-page`, `trace-list` | 27 | 5 Dec |
| TC-FR-037 | FR-037 | Trace List columns | Proven, Demonstrated | dashboard: `trace-list-page`, `app`, `format`, `api-client` | 36 | 5 Dec |
| TC-FR-038 | FR-038 | Long text cut with an ellipsis, full text on detail | Proven | dashboard: `format`, `trace-list-page` | 5 | 5 Dec |
| TC-FR-039 | FR-039 | Trace Detail shows full trace fields | Proven, Demonstrated | server: `detail`; dashboard: `trace-detail` and 5 more | 27 | 5 Dec |
| TC-FR-040 | FR-040 | Detail shows failed checks, "Not scored", manual flag | Proven | server: `detail`; dashboard: `trace-detail` | 12 | 5 Dec |
| TC-FR-053 | FR-053 | Demo chat page | Proven, Demonstrated | demo-app: `app`; T16 full chain | 5 | 5 Dec |
| TC-FR-054 | FR-054 | Every Demo call goes through the SDK | Proven, Demonstrated | demo-app: `app`; T16 (3 chats → 3 traces) | 1 | 5 Dec |
| TC-FR-055 | FR-055 | Failed call → "Something went wrong, please try again" | Proven | demo-app: `app` | 5 | 5 Dec |
| TC-NFR-001 | NFR-001 | SDK adds ≤ 200 ms (p95) | Moved to P2 | Benchmark of 100 calls is T22 (D21) | 0 | — |
| TC-NFR-005 | NFR-005 | Returned response identical, 50 calls incl. failures | Proven | sdk: `client` | 2 | 5 Dec |
| TC-NFR-008 | NFR-008 | API key ≥ 32 characters, 401 without it | Proven | server: `config`, `ingest` | 5 | 5 Dec |
| TC-NFR-009 | NFR-009 | Provider keys never in traces, logs, repo or browser | Proven, Demonstrated | sdk: `client`; demo-app: `app`; repo search for `sk-` keys found none (5 Dec). Browser network check is T22 | 2 | 5 Dec |
| TC-NFR-013 | NFR-013 | Collector down → calls still complete | Proven, Demonstrated | sdk: `sender` (50 calls, p95 extra delay < 200 ms); T16 (5 of 5 answered) | 6 | 5 Dec |
| TC-NFR-014 | NFR-014 | Rule failure never stops a trace being stored | Proven | server: `evaluation` | 3 | 5 Dec |
| TC-NFR-015 | NFR-015 | Write failure → 5xx, server keeps running | Proven | server: `app`, `ingest` | 2 | 5 Dec |
| TC-NFR-019 | NFR-019 | Dashboard, messages and documents in English | Proven, Demonstrated | dashboard: `app`, `trace-detail`; review of screens and docs | 2 | 5 Dec |
| TC-NFR-020 | NFR-020 | Provider code isolated in an adapter | Proven | sdk: `client` (stub second provider), `openai-adapter`, `trace-builder` | 4 | 5 Dec |

44 P1 requirements: 39 fully proven or demonstrated, 4 proven in part (FR-020, FR-030, FR-031, FR-032), 1 moved to P2 (NFR-001).

## End-to-end checks (T16, manual, 4 December 2026)

Run with the dev servers (`dev:server`, `dev:dashboard`, `dev:demo`), the real OpenAI API and model `gpt-6-luna` (D23). Results checked through `GET /api/traces` and `GET /api/traces/:id`.

| Check | Requirement | Steps | Result |
|---|---|---|---|
| Full chain | UC-HOST-01 | 3 chats in the Demo Application → traces in the Dashboard list → detail opens | **Pass.** Trace count 206 → 209. Each new trace: input + output = total tokens, cost = tokens × D23 prices, latency 1,700–2,493 ms, evaluation row present. Developer confirmed list and detail in the browser. |
| Collector down, chatbot still answers | NFR-013 | Server stopped, 5 chats sent | **Pass.** 5 of 5 answered. Demo Application printed one `TRACKllm: trace not delivered (network error)` warning (limit: one per 30 s) and no error. After restart the count was still 209: traces sent during the outage are dropped, no retries (D5). |

Rule results on the 3 new traces: 2 flagged `too_short` (answers of 19 and 17 characters, below `minResponseLength` 20, FR-017), 1 not flagged. This is the rule working as specified.

## Measurements

| Requirement | Target | Result |
|---|---|---|
| NFR-001 SDK overhead (p95) | ≤ 200 ms | Measured in P2 (T22), D21 |
| NFR-002 search at 10,000 traces (p95) | ≤ 2 s | Measured in P2 (T22), D21. A first automated check (one filtered search over 10,000 traces under 2 s) already passes in `server/test/search.test.js`. |
| NFR-023 10,000 traces within NFR-002/003 times | as NFR-002, NFR-003 | Measured in P2 (T22), D21 |

## Moved to P2

| Item | Reason | Task |
|---|---|---|
| NFR-001 overhead benchmark (100 calls) | Time before the 7 December evaluation (D21) | T22 |
| Date, cost and latency controls in the Dashboard (FR-030 to FR-032) | Time (D21). The API already supports and tests them | T14B |
| Manual flag part of FR-020 | Manual flagging (FR-050 to FR-052) is a P2 feature | T18 |
| NFR-009 browser network check | Needs the production build served by the server | T22 |
| `scripts/e2e.js`, benchmarks and search timing (from T16) | Time (D21) | T22 |
| Server serves `dashboard/dist`, full SDK integration guide (NFR-016), fresh-clone README check (from T17) | Time (D21). For the evaluation the system runs with the dev servers | T22 |

## Screenshots (5 December 2026)

Taken with the dev servers and placeholder design tokens (D20).

| # | Screen | File |
|---|---|---|
| 1 | Demo Application chat | [01-demo-chat.png](screenshots/01-demo-chat.png) |
| 2 | Trace List | [02-trace-list.png](screenshots/02-trace-list.png) |
| 3 | Trace List, filtered | [03-trace-list-filtered.png](screenshots/03-trace-list-filtered.png) |
| 4 | Trace Detail, flagged trace | [04-trace-detail-flagged.png](screenshots/04-trace-detail-flagged.png) |
| 5 | Trace Detail, error trace | [05-trace-detail-error.png](screenshots/05-trace-detail-error.png) |
