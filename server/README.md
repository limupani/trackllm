# TRACKllm server

Collector Service (`POST /api/ingest`), query API for the Dashboard, rule-based evaluation, and SQLite storage. One Node.js process on port 3000.

**Status:** not built yet (tasks T01 to T03, T08 to T11, then T17 to T21).

- Layers and folders: `docs/ARCHITECTURE.md`
- Endpoints: `docs/API_CONTRACT.md`
- Tables: `docs/DATABASE_SCHEMA.md`
- Rule checks: `docs/EVALUATION_RULES.md`

Commands: `npm run dev -w server`, `npm test -w server`, `npm run seed -w server -- --count 200 --reset`, `npm run db:peek -w server`.
