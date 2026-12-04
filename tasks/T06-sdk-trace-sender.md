# T06 · SDK trace sender

**Phase:** P1 · G0 · **Estimate:** 1.5 h · **Depends on:** T03, T05
**Requirements:** FR-007, FR-008, NFR-001 (partly), NFR-013
**Read first:** `docs/DECISIONS.md` (D4, D5), `docs/API_CONTRACT.md` (ingest), `docs/ARCHITECTURE.md` (Flow 1)

## Build

- `sdk/src/sender.js`: `createTraceSender({ collectorUrl, apiKey, timeoutMs = 3000, maxPending = 100, logger = console })` with `send(trace)` that returns immediately (no `await` by the caller). It POSTs to `{collectorUrl}/api/ingest` with `Content-Type: application/json` and `X-TrackLLM-Key`, using `AbortSignal.timeout(timeoutMs)`. It counts sends in flight; at `maxPending` it drops the trace. Failures (network, time-out, non-2xx, dropped) log **at most one warning per 30 seconds**, with the reason and HTTP status only, never the trace content. Nothing it does can throw to the caller.
- Wire it into `createClient` when `tracingEnabled` is true; keep the no-op sender otherwise.
- Expose `pendingCount()` for tests.

## Acceptance

- [ ] FR-008: the stub Collector receives the `X-TrackLLM-Key` header and the trace JSON
- [ ] FR-007: with a stub Collector that waits 2 s, `chat()` resolves in under 300 ms
- [ ] NFR-013: with nothing listening on the Collector port, 50 `chat()` calls all resolve, and the 95th percentile of extra delay is under 200 ms
- [ ] Above `maxPending`, traces are dropped with one warning, and memory does not grow
- [ ] Warnings never contain prompt or response text
- [ ] Tests in `sdk/test/sender.test.js` pass

## Verify

```
npm test -w sdk
# manual, server running, .env filled:
node --env-file=.env sdk/examples/smoke.js && npm run db:peek -w server
```
