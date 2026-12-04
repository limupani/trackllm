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

- [ ] Each filter changes the list and the URL; reload keeps the filtered view
- [ ] Two filters together narrow the list (FR-035)
- [ ] Invalid ranges show the message and do not call the API
- [ ] Clear filters returns to the full list
- [ ] Keyboard only: every control reachable in a sensible order

## Verify

Manual, with seeded data: filter by `seed-model-small` + Error, search a word from a prompt, set latency 1000 to 3000, clear.
