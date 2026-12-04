# T01 · Server skeleton

**Phase:** P1 · G0 · **Estimate:** 1 h · **Depends on:** T00
**Requirements:** foundation for FR-011 to FR-015; error format used by every route; NFR-009 (config from environment)
**Read first:** `docs/ARCHITECTURE.md` (server layers, error format, configuration), `docs/TECH_STACK.md` (Express 5 notes)

## Build

- `server/src/config.js`: `loadConfig(env = process.env)` validates with Zod: `PORT` (default 3000), `DATABASE_PATH` (default `../data/trackllm.db`), `TRACKLLM_API_KEY` (required, at least 32 characters). On failure throw one clear message listing the bad variables (never their values).
- `server/src/errors.js`: `AppError(status, code, message, details)` and helpers `validationError`, `unauthorized`, `notFound`.
- `server/src/lib/logger.js`: `logger.info|warn|error(message, fields)` writing one JSON line. No prompts, responses or keys ever.
- `server/src/app.js`: `createApp({ db, config })` with Helmet, `express.json({ limit: "1mb" })`, `GET /api/health` → `{ status: "ok" }`, a 404 handler for unknown `/api` routes, and `middleware/error-handler.js` (AppError → its status and body; JSON parse error → 400; body too large → 413; anything else → logged with stack, 500 `INTERNAL_ERROR`).
- `server/src/index.js`: loads config, creates the app (db comes in T02), listens on `PORT`, logs one start line.

## Not in this task

Database, ingest, auth.

## Acceptance

- [ ] `GET /api/health` returns 200 `{ "status": "ok" }`
- [ ] Unknown `/api/...` route returns 404 in the error format
- [ ] A route that throws returns 500 `INTERNAL_ERROR` with no stack trace in the body
- [ ] Malformed JSON body returns 400
- [ ] Missing or short `TRACKLLM_API_KEY` stops start-up with a clear message (tested on `loadConfig`)
- [ ] Tests in `server/test/app.test.js` and `server/test/config.test.js` pass

## Verify

```
npm test -w server
npm run dev:server      # then open http://localhost:3000/api/health
```
