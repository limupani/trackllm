# T09 · Search API

**Phase:** P1 · **Estimate:** 2 h · **Depends on:** T08
**Requirements:** FR-029, FR-030, FR-031, FR-032, FR-033, FR-034, FR-035, FR-036, NFR-002 (first check)
**Read first:** `docs/API_CONTRACT.md` (`GET /api/traces`), `docs/DATABASE_SCHEMA.md` (search query rules), `docs/DECISIONS.md` (D11)

## Build

- Zod query schema: coerce numbers; `flagged` accepts only `"true"` or `"false"`; `page` ≥ 1; `pageSize` 1 to 100, default 25; `q` 1 to 200 characters; refine: min ≤ max for cost and latency, `from` ≤ `to`. Errors → 400 naming the field.
- `trace-repository.js`: `search(filters, { limit, offset })` returning `{ rows, total }`. LEFT JOIN `evaluation_results` and `manual_flags`; flagged expression `(COALESCE(e.rules_flagged, 0) = 1 OR f.trace_id IS NOT NULL)`. WHERE clause built from fixed fragments with bound values only. Text search with escaped `LIKE` as in the schema doc. Cost filters exclude `NULL` costs.
- `trace-service.js`: `search(query)` → `{ items, total, page, pageSize }`; previews are the first 120 characters plus "…" when cut.
- `routes/traces.js`: `GET /api/traces`.

## Acceptance

- [x] FR-029 to FR-033: each filter alone returns only matching traces (model, date range inclusive, cost, latency, status, flagged)
- [x] FR-034: `q=REFUND` finds "refund" in a prompt and in a response; `%` and `_` in `q` are treated as plain characters
- [x] FR-035: two filters together return only traces matching both
- [x] FR-036: newest first, correct `total`, page 2 returns the next rows, `pageSize` over 100 → 400
- [x] min > max and `from` > `to` → 400
- [x] A search for `' OR 1=1 --` returns no rows and no error (bound parameters)
- [x] Tests in `server/test/search.test.js` pass

## Verify

```
npm test -w server
curl "http://localhost:3000/api/traces?status=success&pageSize=5"
```
