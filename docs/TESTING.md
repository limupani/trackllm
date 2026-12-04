# Testing

## Tools and layout

- **Vitest** in every package (`npm test -w <package>`), **Supertest** for server routes.
- Tests live in `<package>/test/`, named `<thing>.test.js`.
- Put the requirement ID in every test name: `it("FR-013 rejects a trace without a model")`. `/check-requirements` relies on this.
- The Dashboard and Demo Application run `vitest run --passWithNoTests` until they have tests.

## Rules

- **Never call the real OpenAI API in tests (D14).** Start a stub with `http.createServer` on port `0` and point the adapter's `baseUrl` at it.
- Server tests use `createApp({ db: openDatabase(":memory:"), config })`, so every test file gets a fresh database and nothing is written to disk.
- Do not load `.env` in tests. Pass config objects directly.
- To test "runs after the response" (D8), await a short helper that flushes `setImmediate` before checking the `evaluation_results` row.
- Keep tests fast: the whole suite should finish in under 30 seconds.

## What to test per task

| Task | Must prove |
|---|---|
| T01 | health returns 200; unknown route returns 404 in the error format; a thrown error returns 500 without a stack trace |
| T02 | all 5 tables exist; insert and read back a trace; data survives closing and reopening a file database (FR-015) |
| T03 | 201 with id; 401 with no key and wrong key, nothing stored (FR-012); 400 naming missing fields (FR-013); 100 inserts give 100 unique ids (FR-014) |
| T04 | cost = tokens x price; no price gives `null` (FR-005); status and error message (FR-006); prompt text built from messages (FR-003) |
| T05 | response returned unchanged (NFR-005); provider error passed on with status and body (FR-002); tokens and latency captured (FR-003, FR-004) |
| T06 | key header sent (FR-008); call returns before a slow Collector replies (FR-007); Collector down: 50 calls still succeed and the extra delay stays small (NFR-013) |
| T08 | each rule on the fixtures (FR-016 to FR-019); a rule that throws does not stop storage (NFR-014) |
| T09 | each filter alone and combined, text search ignoring case, paging and total, newest first, min > max gives 400 (FR-029 to FR-036) |
| T10 | detail with and without evaluation and flag; 404; models list |

## End-to-end check (T16, manual plus script)

1. Start the server and the Demo Application.
2. Send 10 chat messages (or run `server/scripts/e2e.js`, which uses the SDK against the stub provider).
3. Confirm 10 new traces in `GET /api/traces` with correct latency, tokens and cost.
4. Stop the server, send 5 more messages: every message must still get an answer (NFR-013).

## Non-functional measurements (T16, T22)

| Requirement | How |
|---|---|
| NFR-001 SDK overhead ≤ 200 ms (p95) | 100 calls against the stub, with and without the SDK; compare p95 latency |
| NFR-002 search ≤ 2 s at 10,000 traces | `npm run seed -- --count 10000`, then time 100 varied queries |
| NFR-003 Overview ≤ 3 s | 20 page loads, browser developer tools |
| NFR-009 no keys in the browser | search the Dashboard build and network responses for key strings |
| NFR-016 ≤ 10 lines to integrate | count the lines changed in `demo-app/server.js` |

## Test report (T17)

`docs/TEST_REPORT.md`: table of test case ID (TC-FR-001 …), requirement, result, date. The `npm test` output summary and the measurements above. This goes into the FYP-I report.
