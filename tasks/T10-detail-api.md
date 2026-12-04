# T10 · Trace detail and models API

**Phase:** P1 · **Estimate:** 1 h · **Depends on:** T09
**Requirements:** FR-039 (data), FR-040 (data), FR-029 (model list)
**Read first:** `docs/API_CONTRACT.md` (`GET /api/traces/:id`, `GET /api/models`)

## Build

- `trace-service.js`: `getDetail(id)` returns the trace with `evaluation` (or `null`), `manualFlag` (or `null`) and `flagged`. `failedRules` is parsed into an array.
- `flag-repository.js`: `find(traceId)` only (adding and removing flags is T18).
- Routes: `GET /api/traces/:id` (id validated as a UUID; unknown → 404 `NOT_FOUND`) and `GET /api/models` → `{ models: [...] }` sorted.

## Acceptance

- [ ] Detail of a successful flagged trace includes all fields, `evaluation.failedRules` as an array and `flagged: true`
- [ ] Detail of an error trace has `response: null` and the `errorMessage`
- [ ] Detail before evaluation ran has `evaluation: null`
- [ ] Unknown id → 404; malformed id → 400
- [ ] `/api/models` returns distinct, sorted names
- [ ] Tests pass

## Verify

```
npm test -w server
```
