# T11 · Seed script

**Phase:** P1 · **Estimate:** 1 h · **Depends on:** T08
**Requirements:** supports NFR-002, NFR-023 (10,000 traces) and every Dashboard demo
**Read first:** `docs/DATABASE_SCHEMA.md`, `docs/EVALUATION_RULES.md`

> **6 Dec scope (D21):** build everything below, but leave the "10,000 traces in under 60 seconds" check for T22. If behind (cut 3 in `docs/PLAN.md`): 50 fixed rows, no options.

## Build

`server/scripts/seed.js` (`npm run seed -- --count 200 --reset`):

- Default 200 traces, `--count N` up to 20,000. `--reset` deletes all existing rows first and prints a warning line.
- A seeded random generator, so the same command gives the same data.
- Model names `seed-model-small` and `seed-model-large` (clearly fake; never guess real names). Fake prices for them, used only here.
- Timestamps spread over the last 30 days. About 8% errors (time-out, rate limit). About 10% bad answers (empty, short, an error phrase) so flags appear.
- Prompts from a list of 30 realistic student questions; answers of varied length.
- Inserts through the repositories in one transaction, then runs `EvaluationService.evaluate` for each trace.
- Prints the count, the number flagged and the time taken.

## Acceptance

- [x] `npm run seed -- --count 200 --reset` makes 200 traces with a mix of statuses and flags (17 flagged, 16 errors)
- [x] Running it twice with `--reset` gives the same data (same UTC hour; ids are random, D27)
- [x] 10,000 traces seed in under 60 seconds (one run by hand, 4 Dec: 0.57 s; the formal check stays in T22)
- [x] It refuses to run against `:memory:` and never reads the provider key

## Verify

```
npm run seed -- --count 200 --reset
curl "http://localhost:3000/api/traces?flagged=true&pageSize=3"
```
