# T17 · Documents, test report, freeze

**Phase:** P1 · G1 · **Estimate:** 1 h (6 Dec scope) · **Depends on:** T16
**Requirements:** NFR-016 (integration guide), SRS Section 7 documents (first versions), SDS Static File Server
**Read first:** `docs/TESTING.md` (test report), SRS Section 7 list in `docs/original/`

> **6 Dec scope (D21):** on Sunday: check the root README quick start on your own machine, write a short `docs/TEST_REPORT.md` (the `npm test` summary, one row per P1 requirement as Proven, Demonstrated or Moved to P2, and the T16 manual checks), save the five screenshots, update `tasks/README.md` and `docs/PROGRESS.md`, tag `fyp1-eval`. For the evaluation, run with the dev servers. Serving `dashboard/dist` from the server, the full SDK integration guide and the fresh-clone check move to T22.

## Build

- Production mode: the server serves `dashboard/dist` when it exists, with a fallback to `index.html` for non-`/api` GET requests (Express 5 named wildcard). Then `npm run build && npm start -w server` shows everything on port 3000.
- `sdk/README.md`: the SDK Integration Guide, install to first trace in ≤ 10 lines (NFR-016), options table, error behaviour.
- Root `README.md`: verify the quick start on a fresh clone; fix anything wrong.
- `docs/TEST_REPORT.md`: one row per test case (TC-FR-001 …) that exists, with the requirement, result and date; the `npm test` summary; the T16 measurements.
- `docs/screenshots/`: Demo Application chat, Trace List, filtered list, Trace Detail (flagged), Trace Detail (error).
- Update `tasks/README.md` and `docs/PROGRESS.md`. Developer tags the commit `fyp1-eval`.

## Acceptance

- [ ] Fresh clone + README steps → working system (developer confirms). **Moved to T22 (D21).** 6 Dec scope done instead: every quick-start command checked against `package.json` and `.env.example` on the developer's machine; optional `npm run seed -- --count 200` added and run twice on a scratch DB (200 traces each time, adds without `--reset`).
- [ ] `npm run build && npm start -w server` serves the Dashboard on port 3000. **Moved to T22 (D21);** for the evaluation the system runs with the dev servers.
- [ ] Integration guide example is ≤ 10 lines and works. **Moved to T22 (D21)** (NFR-016 is P2).
- [x] Test report lists every P1 requirement as Proven, Demonstrated or Not done (with reason). **5 Dec:** 44 rows, checked by script against `docs/REQUIREMENTS.md` (each P1 ID exactly once, test counts match the test names); 39 full, 4 partial (FR-020, FR-030 to FR-032), NFR-001 moved to P2, with reasons and tasks.
- [x] Five screenshots saved. **5 Dec:** `docs/screenshots/01` to `05`, all linked from `docs/TEST_REPORT.md` and checked by eye.
- [x] 6 Dec scope: `npm test` passes (357 tests, exit 0). Tag `fyp1-eval` is made by the developer.

## Verify

```
npm test && npm run build && npm start -w server
```
