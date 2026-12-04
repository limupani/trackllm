# T21 · Overview summary numbers

**Phase:** P2 · **Estimate:** 2 h · **Depends on:** T20
**Requirements:** FR-041, FR-042, FR-043, FR-044, FR-048, FR-049, UC-USER-01 (charts FR-045 to FR-047 are P3)
**Read first:** `docs/API_CONTRACT.md` (`GET /api/stats/summary`), `docs/UI_SPEC.md` (Screen 02), `design/screens/02-overview.png`
**Use:** `/build-screen 02-overview`

## Build

- `trace-repository.js`: `aggregate({ from, to })` in one SQL query: count, sum and average of cost (ignoring `NULL`), average latency, error count.
- `stats-service.js` and `routes/stats.js`: `GET /api/stats/summary` with range `24h | 7d | 30d | custom` (default `7d`); custom needs `from` ≤ `to`.
- `src/pages/OverviewPage.jsx`: range selector, Refresh, five stat tiles, "No data for this period".
- Navigation: show "Overview"; `/` now goes to `/overview`.

## Acceptance

- [ ] FR-041 to FR-044: numbers equal hand-calculated values on a known data set (10 traces, 2 errors → 20%)
- [ ] FR-048: default 7 days; changing the range updates all tiles
- [ ] FR-049: Refresh includes a trace added after loading
- [ ] Empty range shows zeros and the message
- [ ] API tests pass

## Verify

```
npm test -w server
```
