# T13 · Trace List screen

**Phase:** P1 · **Estimate:** 2.5 h · **Depends on:** T09, T11, T12
**Requirements:** FR-036, FR-037, FR-038; SRS 3.1 states and messages
**Read first:** `docs/UI_SPEC.md` (Screen 03), `design/screens/03-trace-list.png` (if exported), `design/DESIGN.md`
**Use:** `/build-screen 03-trace-list`

## Build

- `src/pages/TraceListPage.jsx`: reads `page` (and any filters) from the URL, calls `GET /api/traces`, shows the table, "Showing X–Y of N traces", and Previous / Next (updating `page` in the URL).
- Table columns in the order from the UI spec; previews as given by the API; cost, latency, time and tokens through `format.js`; Score shows "—".
- Each row navigates to `/traces/:id`, by click or Enter; rows are focusable.
- All four states with the exact messages from `docs/UI_SPEC.md`.

## Not in this task

The filter bar (T14). Styling details that the design does not specify.

## Acceptance

- [x] FR-036: newest first, 25 per page, total shown, paging works and survives a page reload (proxy: page 1 and page 8 of 200 = 25 items, newest first; `page` read from the URL, `/traces?page=3` loads; `test/trace-list.test.js`, Pagination tests)
- [x] FR-037: every column present, in order (`test/trace-list-page.test.jsx` checks the 10 headers and 10 cells; Score "—")
- [x] FR-038: long prompts and responses end with "…" (API previews shown as given; 24 of 25 rows on page 1 end with "…"; empty or whitespace-only response → muted "(empty)", null → "—")
- [x] Loading, no traces, error with Retry all shown (stop the server to test the error). **Rendered in view tests** (exact UI_SPEC messages, Retry, `role="alert"`; also no matches and page past the end). **Live check by the developer (4 Dec):** with the server stopped, "Could not load traces…" and Retry shown; Retry reloads the list once the server is back.
- [x] Status and flag readable without colour (icon plus "Success"/"Error"/"Flagged", tested)
- [x] Checked with `npm run seed -- --count 200 --reset`, on a **scratch** `DATABASE_PATH`, as the developer asked; the real `data/trackllm.db` was not touched

## Verify

```
npm run seed -- --count 200 --reset
npm run dev:server   # and npm run dev:dashboard, open /traces
```
