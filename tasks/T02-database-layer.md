# T02 · Database layer

**Phase:** P1 · G0 · **Estimate:** 1.5 h · **Depends on:** T01
**Requirements:** FR-014 (unique id storage), FR-015 (data survives restarts), NFR-024 (portable schema)
**Read first:** `docs/DATABASE_SCHEMA.md` (all of it), `docs/ARCHITECTURE.md` (server layers)

## Build

- `server/src/db/schema.sql`: the SQL from `docs/DATABASE_SCHEMA.md`, unchanged.
- `server/src/db/database.js`: `openDatabase(path)` creates the parent folder if needed, opens better-sqlite3, sets `journal_mode = WAL` (skip for `:memory:`) and `foreign_keys = ON`, runs `schema.sql`, returns the connection. `closeDatabase(db)`.
- `server/src/repositories/trace-repository.js`: `createTraceRepository(db)` with `insert(trace)` and `findById(id)`. Prepared statements, bound parameters, snake_case ↔ camelCase conversion in one place.
- `server/src/index.js`: open the database from `DATABASE_PATH`, pass it to `createApp`, close it on `SIGINT` and `SIGTERM`.
- `server/scripts/db-peek.js` (script `db:peek`): prints the trace count and the last 5 traces (id, time, model, status, latency). **No prompt or response text.** Used for the G0 demo.

## Not in this task

Search, evaluation, sessions behaviour (tables exist, no code yet).

## Acceptance

- [ ] All 5 tables and the indexes exist after `openDatabase(":memory:")`
- [ ] Insert then `findById` returns the same trace, with camelCase fields and `null`s kept
- [ ] FR-015: a trace written to a temp file database is still there after close and reopen
- [ ] Inserting the same id twice throws (primary key)
- [ ] `npm run db:peek -w server` works on an empty database
- [ ] Tests in `server/test/database.test.js` pass

## Verify

```
npm test -w server
npm run dev:server   # creates data/trackllm.db
npm run db:peek -w server
```
