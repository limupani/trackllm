# T08 · Rule-based checks

**Phase:** P1 · **Estimate:** 1.5 h · **Depends on:** T03
**Requirements:** FR-016, FR-017, FR-018, FR-019, FR-020 (rule part), NFR-004 (reply first), NFR-014
**Read first:** `docs/EVALUATION_RULES.md` (all of it), `docs/DECISIONS.md` (D8, D9), `docs/DATABASE_SCHEMA.md` (`evaluation_results`)

## Build

- `server/config/rules.json`: the settings from `docs/EVALUATION_RULES.md`. Loaded once at start-up and validated with Zod (passed in through `config`, so tests can use their own settings).
- `server/src/evaluation/rules/empty-response.js`, `min-length.js`, `error-keyword.js`: each exports `{ name, check(trace, settings) }`.
- `server/src/repositories/evaluation-repository.js`: `save(result)`, `findByTraceId(id)`.
- `server/src/services/evaluation-service.js`: `evaluate(traceId)`: load the trace, skip rules for error traces, run the rules in order (skip `too_short` after `empty_response`), save the result with `evaluatedAt`. Whole body inside try/catch; on failure log `evaluation failed` with the trace id only.
- Connect it as the ingest service's `onStored` hook in `app.js` (runs in `setImmediate`, after the 201 reply).
- `server/test/fixtures/responses.json`: at least 10 good and 10 bad responses, each with the expected failed rules.

## Acceptance

- [x] FR-016, FR-017, FR-018: every fixture gets exactly its expected failed rules
- [x] FR-019: two failures are both stored, in order; error traces get a row with no failures
- [x] FR-020: `rules_flagged = 1` when any rule failed
- [x] NFR-014: a rule that throws (forced in a test) leaves the trace stored and the 201 unchanged
- [x] The ingest reply is sent before the evaluation runs
- [x] Tests in `server/test/evaluation.test.js` pass

## Verify

```
npm test -w server
```
