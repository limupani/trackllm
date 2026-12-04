# T15 · Trace Detail screen

**Phase:** P1 · **Estimate:** 2 h · **Depends on:** T10, T13
**Requirements:** FR-039, FR-040, UC-USER-03
**Read first:** `docs/UI_SPEC.md` (Screen 04), `design/screens/04-trace-detail.png` and `04-trace-detail-error.png` (if exported)
**Use:** `/build-screen 04-trace-detail`

## Build

- `src/pages/TraceDetailPage.jsx`: `GET /api/traces/:id`; header, metadata grid, Prompt and Response blocks, Evaluation panel, as in the UI spec.
- "← Back to list" returns to `/traces` with the query string the user came from (pass it in router state, fall back to plain `/traces`).
- Error traces show the error message in place of the response.
- Readable rule labels: `empty_response` → "Empty response", `too_short` → "Response too short", `error_keyword` → "Contains an error phrase".
- "Copy" button for the trace ID.
- States: loading, "Trace not found." with a link back, error with Retry.

## Not in this task

The manual flag panel (T18): leave its place empty.

## Acceptance

- [x] FR-039: every field shown, full prompt and response with line breaks kept; error traces show the error
- [x] FR-040: failed rules listed, or "All rule checks passed"; judge shows "Not scored"
- [x] Back to list keeps the previous filters and page
- [x] A 3,000-word response scrolls inside its block without breaking the layout
- [x] Unknown id shows "Trace not found."

## Verify

Manual with seeded data: open a flagged trace, an error trace and a long one; go back and check the filters.
