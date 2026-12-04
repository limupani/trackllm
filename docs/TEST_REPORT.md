# Test report

*Started in T16 (6 Dec scope, D21). T17 adds one row per P1 requirement and the screenshots.*

## Test machine

| | |
|---|---|
| CPU | Intel Core i5-9300H @ 2.40 GHz, 8 logical processors |
| RAM | 16 GB |
| Operating system | Windows 11 Home (10.0.26200) |
| Node.js / npm | 26.14.0 / 11.21.3 |

## Automated tests (`npm test`, 4 December 2026)

| Package | Test files | Tests | Result |
|---|---|---|---|
| sdk | 7 | 80 | Pass |
| server | 8 | 138 | Pass |
| dashboard | 7 | 116 | Pass |
| demo-app | 1 | 23 | Pass |
| **Total** | **23** | **357** | **Pass (exit code 0)** |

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
| NFR-002 search at 10,000 traces (p95) | ≤ 2 s | Measured in P2 (T22), D21 |
| NFR-023 10,000 traces within NFR-002/003 times | as NFR-002, NFR-003 | Measured in P2 (T22), D21 |
