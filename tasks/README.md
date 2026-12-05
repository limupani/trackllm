# Tasks

One file per task. Do them **in order**, one per Claude Code conversation: `/do-task T03`, then `/finish-task`, commit, `/clear`.

Order for 5 and 6 December, and what to do when behind: `docs/PLAN.md`. T15 comes **before** T14 on Sunday.

Status values: TODO, DOING, DONE (with date), CUT (moved to a later phase, with reason).

| ID | Task | Phase | Est. | Depends on | Status |
|---|---|---|---|---|---|
| T00 | Environment and bootstrap | P1 · G0 | 1 h | none | DONE (4 Dec) |
| T01 | Server skeleton | P1 · G0 | 1 h | T00 | DONE (4 Dec) |
| T02 | Database layer | P1 · G0 | 1.5 h | T01 | DONE (4 Dec) |
| T03 | Collector ingest endpoint | P1 · G0 | 1.5 h | T02 | DONE (4 Dec) |
| T04 | SDK core: config, cost, trace builder | P1 · G0 | 1.5 h | T00 | DONE (4 Dec) |
| T05 | SDK OpenAI adapter and `chat()` | P1 · G0 | 2 h | T04 | DONE (4 Dec) |
| T06 | SDK trace sender | P1 · G0 | 1.5 h | T03, T05 | DONE (4 Dec) |
| T07 | Demo Application | P1 · G0 | 2 h | T06, O3 | DONE (4 Dec) |
| T08 | Rule-based checks | P1 | 1.5 h | T03 | DONE (4 Dec) |
| T09 | Search API | P1 | 2 h | T08 | DONE (4 Dec) |
| T10 | Trace detail and models API | P1 | 1 h | T09 | DONE (4 Dec) |
| T11 | Seed script (6 Dec scope) | P1 | 1 h | T08 | DONE (4 Dec) |
| T12 | Dashboard skeleton | P1 | 2 h | T00 | DONE (4 Dec) |
| T13 | Trace List screen | P1 | 2.5 h | T09, T11, T12 | DONE (4 Dec) |
| T14 | Filter bar, Part A (6 Dec scope) | P1 | 1.5 h | T10, T13 | DONE (4 Dec; range check moved to T14B) |
| T15 | Trace Detail screen | P1 | 2 h | T10, T13 | DONE (4 Dec) |
| T16 | End-to-end check (6 Dec scope) | P1 | 0.5 h | T07, T15 | DONE (4 Dec; e2e.js, benchmarks and search timing moved to T22) |
| T17 | Test report and freeze (6 Dec scope) | P1 · G1 | 1 h | T16 | DONE (5 Dec; production build, integration guide and fresh-clone check moved to T22) |
| T14B | Filter bar, Part B: date, cost, latency controls | P2 | 1 h | T17 | TODO |
| T18 | Manual flagging | P2 | 1.5 h | T17 | TODO |
| T19 | Login: backend | P2 | 2.5 h | T17 | TODO |
| T20 | Login: screen and route guard | P2 | 1.5 h | T19 | TODO |
| T21 | Overview summary numbers | P2 | 2 h | T20 | TODO |
| T22 | Non-functional verification | P2 | 2 h | T21 | TODO |
| T23 | Defense preparation | P2 · G2 | 3 h | T22 | TODO |

## Backlog (P3, FYP-II, no task files yet)

| ID | Item | Requirements |
|---|---|---|
| B1 | LLM-as-a-Judge scoring | FR-021 to FR-023 |
| B2 | Charts on the Overview screen | FR-045 to FR-047 |
| B3 | Second LLM provider adapter | NFR-020 (demonstration) |
| B4 | Cloud deployment with HTTPS and persistent storage, PostgreSQL check | NFR-011, NFR-024, O4 |

## Task file format

Every task file has: phase, estimate, dependencies, **Requirements** (IDs from `docs/REQUIREMENTS.md`), **Read first**, **Build**, **Not in this task**, **Acceptance** (checkboxes, ticked by `/finish-task`) and **Verify** (commands).
