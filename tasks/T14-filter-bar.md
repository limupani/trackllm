# T14 · Filter bar

**Phase:** P1 (Part A) and P2 (Part B) · **Estimate:** 1.5 h + 1 h · **Depends on:** T10, T13
**Requirements:** FR-029 to FR-035 (screen side), FR-039 (filters kept), D16
**Read first:** `docs/UI_SPEC.md` (filter bar), `docs/API_CONTRACT.md` (`GET /api/traces`, `GET /api/models`)
**Use:** `/build-screen 03-trace-list-filters`

> **6 Dec scope (D21):** **Part A, Sunday 6 December:** search box, model, status, flagged, and "Clear filters", with URL sync, page reset and debounce. **Part B, after the evaluation (T14B):** date, cost and latency controls and the min/max check. FR-030 to FR-032 are still proven for 7 December by the T09 API tests. If behind (cut 2): Part A is the search box and "Clear filters" only.

## Build

- `src/components/FilterBar.jsx`: every control in the UI spec table, each with a visible label. Values read from and written to the URL query string (`useSearchParams`). Changing any filter resets `page` to 1.
- Search: 300 ms debounce, or immediately on Enter.
- Model options from `GET /api/models`, first option "All models".
- Inline check before searching: a minimum greater than its maximum shows "Minimum must not be more than maximum." and blocks the search. Date inputs convert local time to ISO for the API.
- "Clear filters" empties the query string.
- The "No traces match your filters" state from T13 offers "Clear filters".


## Acceptance

- [x] Each filter changes the list and the URL; reload keeps the filtered view. **Proven by tests and API (4 Dec):** `withFilter` sets the key and drops `page`; controls are filled from the URL on first render (`test/filter-bar.test.jsx`); URLs built by the bar's helpers against a scratch DB of 300: model 182, search "REST" 10, flagged 26/274, same URL again gives the same result. **Live check by the developer (4 Dec):** select/type → URL and list change, reload keeps the view.
- [x] Two filters together narrow the list (FR-035): `seed-model-small` 182 → + Error 14 (all errors); "REST" 10 → + model 8 (scratch DB, URLs from `withFilter`; `trace-list.test.js`)
- [ ] Invalid ranges show the message and do not call the API. **Part B, moved to T14B (D21):** no range controls in Part A.
- [x] Clear filters returns to the full list. **Proven:** empty URL → 300 of 300; `syncSearchText` empties the box when `q` is removed from outside; `debounce.cancel` tested. **Live check by the developer (4 Dec):** bar button and "No traces match" button; Clear while a search is still waiting.
- [x] Keyboard only: every control reachable in a sensible order. **Proven:** DOM order search → model → status → flagged → Clear, no `tabindex`, every control has a `<label for>` (`test/filter-bar.test.jsx`). **Live check by the developer (4 Dec):** Tab-through in the browser.

## Verify

Manual, with seeded data: filter by `seed-model-small` + Error, search a word from a prompt, set latency 1000 to 3000, clear.
