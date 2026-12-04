# Architecture

Summary of SDS Sections 3 to 5.2. Figures are in `docs/diagrams/`: `SDS_Fig1_Component_Diagram.png`, `SDS_Fig2_Layered_Architecture.png`, `SDS_Fig3_Deployment_Diagram.png`, `SDS_Fig4_ER_Diagram.png`, `SDS_Fig5a_SDK_Class_Diagram.png`, `SDS_Fig5b_Server_Class_Diagram.png`, plus the SRS context and use case diagrams.

## Components

| Component | Folder | Runs where | Talks to |
|---|---|---|---|
| Instrumentation SDK | `sdk/` | Inside the Host Application (Node.js) | LLM provider (HTTPS), Collector API (HTTP/HTTPS + API key) |
| Demo Application | `demo-app/` | Its own Node.js process, port 3001 | SDK (function call). Serves the static chat page. |
| TRACKllm server | `server/` | One Node.js process, port 3000 | SQLite file. LLM provider only for the judge (P3). |
| Dashboard | `dashboard/` | Browser. Dev: Vite on 5173. Prod: built files served by the server | Server `/api` (JSON) |

Only the server reads the database. The browser never sees a provider key.

## Server layers

```
routes (Express)  →  services  →  repositories  →  Database (better-sqlite3)
   validate (Zod)     rules, no      all SQL,          open, migrate,
   auth middleware    req/res        bound params      close
```

Cross-cutting: `config.js` (reads and validates environment variables at start-up), `lib/logger.js` (short JSON lines, never prompts, responses or keys), `errors.js` and `middleware/error-handler.js` (one error format for every route).

## Folder layout (target; created task by task)

```
sdk/
  src/index.js                 createClient()
  src/client.js                TrackLLMClient: chat()
  src/config.js                read and check options
  src/cost.js                  estimateCost()
  src/trace-builder.js         buildTrace()
  src/sender.js                TraceSender: send() without waiting
  src/providers/openai.js      OpenAIAdapter
  examples/smoke.js            one real call through the SDK (manual use only)
  scripts/bench-overhead.js    NFR-001 measurement (T16)
  test/

server/
  src/index.js                 start: config → db → createApp → listen
  src/app.js                   createApp({ db, config }) without listen
  src/config.js
  src/errors.js                AppError and subclasses
  src/lib/logger.js
  src/db/database.js           openDatabase(path) → runs schema.sql, WAL, foreign keys
  src/db/schema.sql            copied from docs/DATABASE_SCHEMA.md
  src/repositories/            trace-, evaluation-, flag-, session-repository.js
  src/services/                ingest-, evaluation-, trace-, stats-, auth-service.js
  src/evaluation/rules/        empty-response.js, min-length.js, error-keyword.js
  src/routes/                  health.js, ingest.js, traces.js, auth.js, stats.js
  src/middleware/              require-api-key.js, require-session.js, validate.js, error-handler.js
  config/rules.json            rule settings
  scripts/                     seed.js, db-peek.js, e2e.js, hash-password.js
  test/

dashboard/
  index.html, vite.config.js
  src/main.jsx, src/App.jsx    router
  src/styles/tokens.css, src/styles/global.css
  src/api/client.js            fetch wrapper for /api
  src/lib/format.js            cost, latency, date formatting
  src/components/              Layout, NavBar, StatusBadge, FlagBadge, FilterBar, Pagination, LoadingState, EmptyState, ErrorState
  src/pages/                   TraceListPage, TraceDetailPage, LoginPage (P2), OverviewPage (P2)

demo-app/
  server.js                    creates the SDK client, starts the app (NFR-016 lines)
  src/app.js                   createDemoApp({ trackllm, model }): serves public/, POST /api/chat
  public/index.html, public/chat.js, public/chat.css
  prices.json                  model prices per 1,000,000 tokens (O3)
```

## Flow 1: an LLM call is traced (UC-HOST-01)

1. The Demo Application calls `trackllm.chat({ model, messages })`.
2. The SDK notes the start time and calls the provider through `OpenAIAdapter`.
3. The provider answers. The SDK measures latency, reads the model and token counts, and **returns the provider's response to the caller now**.
4. Inside try/catch, the SDK builds the trace (cost from prices, status, prompt text) and hands it to `TraceSender`.
5. `TraceSender` posts it to `POST /api/ingest` with `X-TrackLLM-Key`, without anyone waiting, with a 3 second time-out. On failure it logs one warning and drops the trace.
6. The server checks the key, validates the body, stores the trace with a new UUID, replies `201 { id }`.
7. After the reply (`setImmediate`), `EvaluationService` runs the rule checks and stores an `evaluation_results` row. Errors there are logged and swallowed.

If the provider call fails: the SDK rethrows the provider's error unchanged to the caller, and still sends a trace with `status: "error"` and the error message.

## Flow 2: searching traces (UC-USER-02)

Dashboard reads filters from the URL → `GET /api/traces?…` → route validates the query with Zod → `TraceService.search()` → `TraceRepository.search()` builds a WHERE clause from fixed pieces with bound parameters, plus `COUNT(*)` → JSON page → table.

## Flow 3: opening a trace (UC-USER-03)

`GET /api/traces/:id` → trace joined with its evaluation result and manual flag → `404` if missing.

## Error format (every route)

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Readable sentence.", "details": [ { "field": "model", "issue": "Required" } ] } }
```

Codes: `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `NOT_FOUND` 404, `PAYLOAD_TOO_LARGE` 413, `TOO_MANY_ATTEMPTS` 429, `INTERNAL_ERROR` 500. Unknown errors are logged with a stack trace on the server and returned as a generic 500.

## Configuration

Server settings come from environment variables (see `.env.example`), checked by Zod in `config.js` at start-up. A missing `TRACKLLM_API_KEY` or one shorter than 32 characters stops the server with a clear message. Rule settings are in `server/config/rules.json`.
