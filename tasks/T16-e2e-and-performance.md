# T16 · End-to-end and performance check

**Phase:** P1 · **Estimate:** 0.5 h (6 Dec scope) · **Depends on:** T07, T15
**Requirements:** NFR-001, NFR-002 (first measurement), NFR-013, NFR-023 (first measurement); full UC-HOST-01 chain
**Read first:** `docs/TESTING.md` (end-to-end, measurements)

> **6 Dec scope (D21):** on Sunday do only the two manual acceptance items (full chain, and the chatbot still answering with the server stopped) and run `npm test`. Record both in the test report. `e2e.js`, the overhead benchmark and the search timing move to T22; NFR-001 and NFR-002 are listed as "measured in P2".

## Build

- `server/scripts/e2e.js`: starts the server app on a free port with a temporary database, a stub OpenAI server, and the real SDK; sends 10 chats; checks that 10 traces exist with correct tokens, cost and latency and that evaluation rows exist. Exit code 0 or 1. Uses no real key.
- `sdk/scripts/bench-overhead.js`: 100 calls against the stub with and without the SDK (Collector running, then stopped). Prints p50 and p95 extra delay in ms.
- Search timing: seed 10,000 traces, run 100 varied `GET /api/traces` requests, print p95.
- Start `docs/TEST_REPORT.md` with these numbers, the date and the machine.

## Acceptance

- [ ] `node server/scripts/e2e.js` passes. **Moved to T22 (D21):** not built in the 6 Dec scope.
- [ ] NFR-001: p95 extra delay ≤ 200 ms (Collector up and down), recorded. **Moved to T22 (D21);** listed as "Measured in P2" in `docs/TEST_REPORT.md`.
- [ ] NFR-002: p95 search time at 10,000 traces recorded (target ≤ 2 s). **Moved to T22 (D21);** listed as "Measured in P2" in `docs/TEST_REPORT.md`.
- [x] Manual chain done once: Demo Application chat → trace in the Dashboard list → detail opens. **4 Dec:** 3 chats with `gpt-6-luna`, count 206 → 209 via `GET /api/traces`; tokens add up, cost matches D23 prices, latency set, evaluation row on each; developer confirmed list and detail in the browser.
- [x] Manual: server stopped, the chatbot still answers (NFR-013). **4 Dec:** 5 of 5 chats answered, one `trace not delivered (network error)` warning, no error; count still 209 after restart (no retries, D5).
- [x] 6 Dec scope: `npm test` passes (357 tests, exit 0) and both checks are recorded in `docs/TEST_REPORT.md`.

## Verify

```
node server/scripts/e2e.js && node sdk/scripts/bench-overhead.js
```
