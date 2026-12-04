# T05 · SDK OpenAI adapter and `chat()`

**Phase:** P1 · G0 · **Estimate:** 2 h · **Depends on:** T04
**Requirements:** FR-001, FR-002, FR-003, FR-004, FR-010, NFR-005, NFR-009, NFR-020
**Read first:** `docs/API_CONTRACT.md` (SDK interface, `ProviderError`), `docs/ARCHITECTURE.md` (Flow 1), `docs/TECH_STACK.md` (note 4), `docs/TESTING.md` (stub rule)

## Build

- `sdk/src/providers/openai.js`: `createOpenAIAdapter({ apiKey, baseUrl = "https://api.openai.com/v1" })` with `call(request)`: `POST {baseUrl}/chat/completions` with `Authorization: Bearer <apiKey>`. On 2xx return `{ raw, text, model, inputTokens, outputTokens, totalTokens }` from `choices[0].message.content` and `usage.prompt_tokens / completion_tokens / total_tokens` (each may be missing → `null`). On non-2xx throw `ProviderError` (`sdk/src/errors.js`) with `status` and the parsed `body`. Network errors propagate unchanged. Nothing provider-specific outside this file (NFR-020).
- `sdk/src/client.js`: `chat(request)`: reject `stream: true` with a `TypeError` (not supported in FYP-I). Record `timestamp` and start time (`performance.now()`), call the adapter, compute `latencyMs`, then **inside try/catch** build the trace and hand it to `sender.send(trace)`. Return `raw` unchanged; on a provider error, rethrow it unchanged after handing over the error trace. A failure in tracing logs one warning and never changes the result.
- `sdk/src/index.js`: `createClient(options)` wiring config, adapter, client and a sender. Until T06 the sender is a no-op object `{ send() {} }`. Export `createClient` and `ProviderError`.
- `sdk/examples/smoke.js`: manual script; reads `OPENAI_API_KEY`, `DEMO_MODEL`, `TRACKLLM_COLLECTOR_URL`, `TRACKLLM_API_KEY` from the environment, sends "Say hello in five words." and prints the answer. **Never run it in tests.**

## Acceptance

- [ ] FR-001, FR-010: `chat()` posts to `/chat/completions` on the stub with the bearer key
- [ ] NFR-005: returned value deep-equals the stub's JSON
- [ ] FR-002: stub returns 429 → `chat()` rejects with `ProviderError`, `status` 429, `body` unchanged
- [ ] FR-003, FR-004: the trace handed to the sender has latency and token counts
- [ ] A sender whose `send` throws does not change the result of `chat()`
- [ ] `stream: true` is rejected with a clear message
- [ ] Tests use a local stub server only

## Verify

```
npm test -w sdk
```
