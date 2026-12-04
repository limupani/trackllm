# API contract

The single source for every HTTP endpoint and for the SDK's public interface. SDS 5.5.2 must say the same thing. **Change this file in the same task as the code.**

All bodies are JSON (UTF-8). Field names are camelCase. Errors use the format in `docs/ARCHITECTURE.md`:
`{ "error": { "code": "...", "message": "...", "details": [...] } }`.

## SDK public interface (`trackllm-sdk`)

```js
import { createClient } from "trackllm-sdk";

const trackllm = createClient({
  collectorUrl: process.env.TRACKLLM_COLLECTOR_URL, // e.g. http://localhost:3000
  apiKey: process.env.TRACKLLM_API_KEY,             // sent as X-TrackLLM-Key
  provider: "openai",                               // only "openai" in FYP-I
  providerApiKey: process.env.OPENAI_API_KEY,
  prices: { "<model>": { inputPerMillion: 0, outputPerMillion: 0 } }, // USD per 1,000,000 tokens (optional)
});

const completion = await trackllm.chat({ model, messages });   // same body as OpenAI Chat Completions
// completion is OpenAI's parsed JSON response, unchanged.
```

- Price lookup for `costUsd`: the response's `model` exactly, then the requested `model`, then the response's `model` without a `-YYYY-MM-DD` suffix (`gpt-4o-mini-2024-07-18` → `gpt-4o-mini`). No other prefix matching; no match gives `costUsd: null` (D10). The trace keeps the response's model name.
- `createClient` never throws for a missing `collectorUrl` or `apiKey`. It logs one configuration warning and `chat()` still works without tracing (FR-009). A missing `providerApiKey` throws, because no LLM call is possible.
- `chat()` resolves with the provider's response unchanged (NFR-005). If the provider returns an HTTP error, `chat()` rejects with a `ProviderError` that has `status` (number), `body` (the provider's error JSON, unchanged) and `message` (the provider's readable message, for OpenAI `body.error.message`, else `OpenAI returned HTTP <status>`). Network failures reject with the original error. Either way, a trace with `status: "error"` is sent.
- Tracing never throws, never delays the result, and never logs prompt or response text.

## Collector API (SDK → server)

### `POST /api/ingest` (P1, T03)

Header: `X-TrackLLM-Key: <TRACKLLM_API_KEY>`. Body limit: 1 MB.

```json
{
  "timestamp": "2026-12-05T09:30:00.123Z",
  "provider": "openai",
  "model": "model-name",
  "prompt": "user: What is TRACKllm?",
  "response": "TRACKllm is ...",
  "inputTokens": 12,
  "outputTokens": 48,
  "totalTokens": 60,
  "costUsd": 0.0000123,
  "latencyMs": 820,
  "status": "success",
  "errorMessage": null
}
```

| Field | Rule |
|---|---|
| `timestamp` | Required. ISO 8601 date-time string, ending in `Z` or with an offset such as `+05:00`. Stored as UTC (`Z`) (D22). |
| `provider` | Required. 1 to 30 characters. |
| `model` | Required. 1 to 100 characters. |
| `prompt` | Required string (may be empty only if the messages were empty). |
| `response` | String or `null`. |
| `inputTokens`, `outputTokens`, `totalTokens` | Non-negative integer or `null`. |
| `costUsd` | Non-negative number or `null`. |
| `latencyMs` | Required. Non-negative integer. |
| `status` | Required. `"success"` or `"error"`. |
| `errorMessage` | String or `null`. |

Fields not marked Required may also be left out; they are stored as `null`. Unknown fields are rejected (strict schema).

| Result | Response |
|---|---|
| Stored | `201 { "id": "<uuid>" }` |
| Missing or wrong key | `401` `UNAUTHORIZED`. Nothing stored. (FR-012) |
| Invalid body | `400` `VALIDATION_ERROR`, `details` names every bad field. Nothing stored. (FR-013) |
| Body over 1 MB | `413` `PAYLOAD_TOO_LARGE` |
| Database write fails | `500` `INTERNAL_ERROR`. The server keeps running. (NFR-015) |

## Query API (Dashboard → server)

**Authentication:** none in P1. From T19 every route below requires the session cookie and returns `401 UNAUTHORIZED` without it.

### `GET /api/health` (T01)

`200 { "status": "ok" }`. Never requires authentication.

### `GET /api/traces` (T09)

| Query parameter | Meaning |
|---|---|
| `model` | Exact model name |
| `status` | `success` or `error` |
| `flagged` | `true` or `false` (BR-03) |
| `from`, `to` | ISO 8601 date-times, inclusive |
| `minCost`, `maxCost` | USD, inclusive. Traces with `costUsd: null` are excluded when either is set. |
| `minLatency`, `maxLatency` | Milliseconds, inclusive |
| `q` | Text searched in prompt and response, any case, 1 to 200 characters |
| `page` | Default 1 |
| `pageSize` | Default 25, maximum 100 |

A minimum greater than its maximum, or `from` after `to`, returns `400 VALIDATION_ERROR`.

```json
{
  "items": [
    {
      "id": "…", "timestamp": "…", "model": "…",
      "promptPreview": "first 120 characters…", "responsePreview": "…",
      "latencyMs": 820, "costUsd": 0.0000123, "totalTokens": 60,
      "status": "success", "flagged": false, "judgeScore": null
    }
  ],
  "total": 1, "page": 1, "pageSize": 25
}
```

Order: newest first (FR-036).

### `GET /api/traces/:id` (T10)

`200` with every trace field, plus:

```json
{
  "evaluation": { "rulesFlagged": true, "failedRules": ["too_short"], "evaluatedAt": "…",
                  "judgeState": "not_scored", "judgeScore": null, "judgeExplanation": null, "judgeModel": null },
  "manualFlag": { "note": "Wrong answer", "flaggedAt": "…" },
  "flagged": true
}
```

`evaluation` and `manualFlag` are `null` when no row exists. `failedRules` is always an array (`[]` when no rule failed). `flagged` is `rulesFlagged` or a manual flag (BR-03). Malformed id (not an RFC 9562 UUID): `400 VALIDATION_ERROR`. Unknown id: `404 NOT_FOUND`.

### `GET /api/models` (T10)

`200 { "models": ["…"] }`: distinct model names, sorted, for the filter dropdown.

## P2 endpoints

| Method and path | Task | Request | Response |
|---|---|---|---|
| `PUT /api/traces/:id/flag` | T18 | `{ "note": "optional, max 200" }` | `200 { "manualFlag": { … }, "flagged": true }`, `404` |
| `DELETE /api/traces/:id/flag` | T18 | none | `204` (also when no flag existed), `404` if the trace is unknown |
| `POST /api/auth/login` | T19 | `{ "username", "password" }` | `200 { "username" }` + cookie `trackllm_session`; `401` generic message; `429 TOO_MANY_ATTEMPTS` when locked |
| `POST /api/auth/logout` | T19 | none | `204`, cookie cleared |
| `GET /api/auth/me` | T19 | none | `200 { "username" }` or `401` |
| `GET /api/stats/summary` | T21 | `range=24h\|7d\|30d\|custom`, `from`, `to` for custom; default `7d` | `200 { "totalRequests", "totalCostUsd", "avgCostUsd", "avgLatencyMs", "errorRate" }` (`errorRate` from 0 to 1) |

P3 (not now): `GET /api/stats/timeseries?metric=cost|latency|errorRate&range=…` for the charts.
