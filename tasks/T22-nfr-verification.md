# T22 · Non-functional verification

**Phase:** P2 · **Estimate:** 2 h · **Depends on:** T21
**Requirements:** NFR-002, NFR-003, NFR-004, NFR-006, NFR-009, NFR-016, NFR-017, NFR-018, NFR-021, NFR-022, NFR-023
**Read first:** `docs/REQUIREMENTS.md` (each NFR's "How it is verified"), `docs/TESTING.md`

## Build and measure

| NFR | Action |
|---|---|
| 001, 013 | Moved from T16: `server/scripts/e2e.js` and `sdk/scripts/bench-overhead.js` as described in T16; p95 extra delay ≤ 200 ms |
| 002, 023 | Seed 10,000; 100 varied searches; p95 ≤ 2 s |
| 003 | 20 loads of the Overview with 10,000 traces; ≤ 3 s |
| 004 | Load test 10 ingest requests per second for 60 s (small script); p95 ≤ 1 s |
| 006 | Write backup and restore steps in `docs/OPERATIONS.md` (copy the file with the server stopped, or SQLite `.backup`); test with 100 traces |
| 009 | Search the built Dashboard files and network responses for key strings |
| 016 | Count the integration lines in `demo-app/server.js` |
| 017 | 3 people who have never used it find a given trace with the filters; time each |
| 018 | Contrast check of every screen with the browser's accessibility tools |
| 021 | Run `npm test` on Windows and Linux if available (WSL counts) |
| 022 | Walk through every screen in Chrome, Edge and Firefox |

Also moved from T17: the server serves `dashboard/dist` with the SPA fallback, the full SDK integration guide in `sdk/README.md`, and the README check on a fresh clone. Moved from T11: the 10,000-trace seed speed check.

Record every result, pass or fail, in `docs/TEST_REPORT.md`. Fix small failures; list big ones as known issues.

## Acceptance

- [ ] Every NFR above has a dated result in the test report
- [ ] `docs/OPERATIONS.md` explains backup, restore and changing the password
