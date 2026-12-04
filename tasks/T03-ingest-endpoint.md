# T03 · Collector ingest endpoint

**Phase:** P1 · G0 · **Estimate:** 1.5 h · **Depends on:** T02
**Requirements:** FR-011, FR-012, FR-013, FR-014, FR-015, NFR-008, NFR-015
**Read first:** `docs/API_CONTRACT.md` (`POST /api/ingest`), `docs/ARCHITECTURE.md` (Flow 1, error format), `docs/DECISIONS.md` (D4, D6)

## Build

- `server/src/middleware/require-api-key.js`: reads `X-TrackLLM-Key`. Hash the given key and the configured key with SHA-256 and compare with `crypto.timingSafeEqual` (equal lengths, constant time). Missing or wrong → `401 UNAUTHORIZED`. Never log the key.
- `server/src/middleware/validate.js`: `validate({ body, query, params })` with Zod schemas. Failure → `400 VALIDATION_ERROR` with `details: [{ field, issue }]` for every bad field.
- `server/src/routes/ingest.js`: `POST /api/ingest` = require-api-key → validate (strict schema from the contract) → `ingestService.ingest(trace)` → `201 { id }`.
- `server/src/services/ingest-service.js`: `createIngestService({ traceRepository, onStored })`: adds `id` (`crypto.randomUUID()`) and `receivedAt`, inserts, returns the id. `onStored(id)` is an optional hook, called with `setImmediate` after the insert. T08 uses it.
- A database error surfaces as `500 INTERNAL_ERROR`; the server keeps running.
- `server/test/fixtures/sample-trace.json`: one valid trace matching the contract (used by tests and the curl check).

## Not in this task

Rule checks (T08), any GET endpoint.

## Acceptance

- [x] FR-011: valid trace → 201 with an id, row stored
- [x] FR-012: no key and a wrong key → 401, nothing stored
- [x] FR-013: each missing required field → 400 naming that field, nothing stored; unknown field → 400
- [x] FR-014: 100 valid posts → 100 rows, 100 different ids
- [x] Body over 1 MB → 413
- [x] NFR-015: when the repository throws, the response is 500 and the next valid request succeeds
- [x] Tests in `server/test/ingest.test.js` pass

## Verify

```
npm test -w server
# with the server running (developer runs this; the key comes from their .env):
curl -i -X POST http://localhost:3000/api/ingest -H "Content-Type: application/json" -H "X-TrackLLM-Key: <key>" -d @server/test/fixtures/sample-trace.json
npm run db:peek -w server
```
