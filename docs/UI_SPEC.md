# Dashboard UI specification

Behaviour comes from SRS 3.1 and the use cases. **Look** comes from the Illustrator exports in `design/screens/` and the tokens in `design/DESIGN.md`. If a design and this file disagree on behaviour, this file wins; on looks, the design wins. Ask when unsure.

## General

- Desktop and laptop, at least 1280 px wide. No mobile layout.
- A top navigation bar on every screen except Login: product name, "Traces", "Overview" (hidden until T21, D17), "Log out" (hidden until T20).
- Times in the browser's local time, `5 Dec 2026, 14:32:05`. Latency `820 ms` (`1.24 s` from 1,000 ms). Cost in US dollars: `$0.000123` (up to 6 decimals, trailing zeros removed), `—` when `null`. Tokens with thousands separators.
- Every state has text, not only colour (NFR-018): status shows "Success" or "Error" plus an icon; flagged shows a flag icon plus the word "Flagged".
- Text contrast at least 4.5:1. All form fields have visible labels. Everything works with the keyboard.
- Messages use plain language and never show stack traces or keys.

## Routes

| Path | Screen | Task |
|---|---|---|
| `/` | redirects to `/traces` (to `/overview` after T21) | T12 |
| `/traces` | Trace List | T13, T14 |
| `/traces/:id` | Trace Detail | T15 |
| `/login` | Login | T20 |
| `/overview` | Overview | T21 |

## Screen 03: Trace List (`design/screens/03-trace-list.png`)

**Filter bar** (T14), above the table. All filters are stored in the URL query string (D16).

| Control | Type | API parameter |
|---|---|---|
| Search | text input with label "Search prompts and responses" | `q` |
| Model | select, options from `GET /api/models`, first option "All models" | `model` |
| Status | select: All, Success, Error | `status` |
| Flagged | select: All, Flagged only, Not flagged | `flagged` |
| From, To | date-time inputs | `from`, `to` |
| Cost (USD) | two number inputs, min and max | `minCost`, `maxCost` |
| Latency (ms) | two number inputs, min and max | `minLatency`, `maxLatency` |
| Clear filters | button | resets the URL |

Search runs 300 ms after typing stops, or on Enter. A min greater than its max shows "Minimum must not be more than maximum." next to the field and does not search.

Details (T14, developer's call, 4 December): any filter change goes back to page 1. Search updates replace the history entry; select changes and "Clear filters" add one. The search box is only overwritten when `q` changes from outside (Clear filters, Back, reload), never by the value it just sent. A spaces-only search removes `q`; the box takes at most 200 characters. A model in the URL that is not in `GET /api/models` still shows as selected; if that request fails, the Model select offers only "All models" and the list keeps working. "Clear filters" also drops a search still waiting for its 300 ms.

**Table** (T13), columns in this order: Time, Model, Prompt, Response, Latency, Cost, Tokens, Status, Flag, Score. Prompt and Response show the API previews (120 characters, ellipsis). A missing response (error trace) shows "—"; an empty or whitespace-only response shows a muted "(empty)". Score shows "—" until the judge exists. The Time cell is a real link to `/traces/:id` (Tab + Enter, open in new tab); clicking elsewhere on the row also opens it (mouse only).

**Below the table:** "Showing 1–25 of 312 traces" and Previous / Next buttons (`page` in the URL).

**States:**
- Loading: skeleton rows or "Loading traces…".
- No traces at all (and no filters): "No traces yet." plus "Connect the SDK to your application to start recording LLM calls."
- No matches: "No traces match your filters." with a "Clear filters" button.
- Page past the end (e.g. `?page=99`): "No traces on this page." with a "Go to first page" button.
- Error: "Could not load traces. Check that the TRACKllm server is running." with a "Retry" button.

## Screen 04: Trace Detail (`design/screens/04-trace-detail.png`)

- "← Back to list" link at the top. It returns to `/traces` with the previous query string.
- Header: status badge, flag badge, model, time.
- Metadata grid: Trace ID (copy button), Provider, Model, Time, Received, Latency, Cost, Input tokens, Output tokens, Total tokens.
- **Prompt** block and **Response** block: full text, monospaced, wraps long lines, keeps line breaks, scrolls inside the block when very long. If status is Error, the Response block shows the error message instead, styled as an error.
- **Evaluation** panel: each failed rule with a readable label ("Empty response", "Response too short", "Contains an error phrase"), or "All rule checks passed". An error trace instead shows the muted text "Rule checks were skipped because the call failed." (no tick), because its checks never run (FR-019; developer's call, 5 December, closes O8). Judge: score and explanation, or "Not scored".
- **Manual flag** panel (T18): "Flag trace" button opens a note field (max 200 characters, counter shown) and "Save"; when flagged, shows the note, time and "Remove flag".
- States: loading; "Trace not found." with a link back; error with "Retry".
- Details (T15, developer's call, 4 December): a malformed id (API `400`) also shows "Trace not found."; no evaluation row shows "Rule checks have not run for this trace."; an error trace with no message shows "The call failed. No error message was recorded."; an empty or whitespace-only response shows a muted "(empty)". Trace text is always rendered as plain text, never as HTML.

## Screen 01: Login (`design/screens/01-login.png`, T20)

Product name, Username and Password fields, "Log in" button. Errors: "Incorrect username or password." / "Too many attempts. Try again in a few minutes." After an expired session: "Your session has expired. Please log in again." On success go to the page the user first asked for.

## Screen 02: Overview (`design/screens/02-overview.png`, T21)

Time range selector (Last 24 hours, Last 7 days default, Last 30 days, Custom) and "Refresh". Five stat tiles: Total requests, Total cost, Average cost per request, Average latency, Error rate. With no data: zeros and "No data for this period". Charts (cost, latency, error rate over time) are P3; leave space below the tiles.
