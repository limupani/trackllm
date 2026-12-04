# T04 · SDK core: config, cost, trace builder

**Phase:** P1 · G0 · **Estimate:** 1.5 h · **Depends on:** T00
**Requirements:** FR-003, FR-004, FR-005, FR-006, FR-009, BR-01, BR-02
**Read first:** `docs/API_CONTRACT.md` (SDK interface and ingest body), `docs/ARCHITECTURE.md` (Flow 1, SDK folder), `docs/DECISIONS.md` (D3, D10)

The SDK has **no runtime dependencies** and must run on Node 18 or later.

## Build

- `sdk/src/config.js`: `normalizeOptions(options, logger)` returns `{ collectorUrl, apiKey, provider, providerApiKey, prices, tracingEnabled }`. Missing `collectorUrl` or `apiKey` → log **one** warning ("TRACKllm: tracing disabled, collectorUrl or apiKey missing") and `tracingEnabled: false` (FR-009). Missing `providerApiKey` → throw `TypeError`. Provider other than `"openai"` → throw `TypeError`.
- `sdk/src/cost.js`: `estimateCost(model, inputTokens, outputTokens, prices)` → USD number rounded to 8 decimals, or `null` when the model has no price or a token count is missing. Prices are per 1,000,000 tokens.
- `sdk/src/trace-builder.js`: `buildTrace({ provider, request, result, error, timestamp, latencyMs, prices })` → an object exactly matching the ingest body in the contract. Prompt text: one line per message, `"<role>: <text>"`, where `content` may be a string or an array of parts (keep the `text` parts only). Success → `status: "success"`, `response` = the answer text. Error → `status: "error"`, `response: null`, `errorMessage` = provider error message or `error.message`, tokens and cost `null`.

## Not in this task

HTTP calls (T05, T06).

## Acceptance

- [ ] FR-005: cost = (in × inPrice + out × outPrice) / 1,000,000; no price → `null`; missing tokens → `null`
- [ ] FR-003, FR-004: built trace has prompt text, response, model, timestamp, latency and the three token counts
- [ ] FR-006: error input gives `status: "error"` with the message
- [ ] FR-009: missing collector settings → one warning, `tracingEnabled: false`, no throw
- [ ] Prompt text handles string content and array content
- [ ] Tests in `sdk/test/` pass

## Verify

```
npm test -w sdk
```
