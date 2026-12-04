# Plan

**One developer. Revised Friday 4 December 2026, 13:00.** The **supervisor evaluation (40 marks) moved to Monday 7 December**, so FYP-I must be finished and frozen on **Sunday 6 December**. Other dates from the FYP-I calendar: exams from **14 December**, final report **15 to 26 December** (5 marks), defense from **28 December** (25 marks), unless the supervisor says otherwise.

Estimates are hours of focused work with Claude Code. The P1 tasks total about 30 hours, which is all the time left. That is why T11, T14, T16 and T17 have a smaller "6 Dec scope" (see each task file), and why the Dashboard uses the placeholder design tokens (D20).

## Gates

| Gate | When | What must work |
|---|---|---|
| **G0: first trace** | Sat 5 Dec, by 16:00 | Chat in the Demo Application, and a trace row appears in SQLite. SDK never breaks the chat. Tests for T01 to T06 pass. |
| **G1: evaluation build** | Sun 6 Dec, 21:00 freeze | Rule flags stored. Dashboard lists traces, searches and filters them, and opens one. P1 requirements tested or demonstrated, or listed as "moved to P2" in the test report. Tag `fyp1-eval`. |
| **G2: defense-ready** | Fri 25 Dec | Remaining P1 parts, P2, non-functional checks measured, report submitted, demo rehearsed. |

## Day by day

| When | Tasks | Hours | Checkpoint |
|---|---|---|---|
| **Fri 4 Dec**, afternoon to night | T00 environment, T01 server skeleton, T02 database layer, T03 ingest endpoint, T04 SDK core | 6.5 | By bedtime: a `curl` to `/api/ingest` stores a trace, and `npm test` passes. **Decide O3 tonight.** |
| **Sat 5 Dec**, morning | T05 adapter and `chat()`, T06 trace sender, T07 Demo Application → **G0** | 5.5 | 16:00: a chat message creates a trace. If not, show G0 with `node sdk/examples/smoke.js` and move T07 to Sunday morning. |
| **Sat 5 Dec**, afternoon to night | T08 rule checks, T09 search API, T10 detail and models API | 4.5 | Night: `curl "/api/traces?flagged=true"` returns flagged traces. |
| **Sun 6 Dec**, morning | T11 seed script, T12 Dashboard skeleton, T13 Trace List | 5.5 | 14:00: the list shows seeded traces with paging. If not, use cut 2 below. |
| **Sun 6 Dec**, afternoon | T15 Trace Detail, T14 filter bar (Part A) | 3.5 | 19:00: list → detail → back works. |
| **Sun 6 Dec**, evening | T16 end-to-end run (6 Dec scope), T17 freeze (6 Dec scope) | 1.5 | **20:00 feature freeze: no new code after this, only fixes.** 21:00 tag `fyp1-eval`, then one full demo rehearsal (about 30 minutes). |
| **Mon 7 Dec** | Supervisor evaluation | | Morning: one run-through on the evaluation laptop. No new code. |

Work in this order even if a day has fewer hours, and use the cut order when behind. Order on Sunday matters: T15 (never cut) comes before T14 (can shrink).

## After the evaluation (8 to 25 December)

| Window | Tasks |
|---|---|
| 8 to 11 Dec (Makeup Week) | Fixes from the supervisor's feedback. Apply the Illustrator designs to `tokens.css` and the screens. T14 Part B (date, cost and latency controls). |
| 14 to 18 Dec | T18 manual flag, T19 login backend |
| 19 to 22 Dec | T20 login screen, T21 summary numbers |
| 23 to 25 Dec | T22 non-functional checks (now includes the scripts moved out of T16 and T17), T23 defense preparation |

Final report (5 marks): write it between 15 and 22 December from the test report, screenshots and SDS. Submit by 26 December.

## Documents in parallel (in the Claude.ai chat, not Claude Code)

- **SDS:** complete (all sections), in `docs/original/sds.docx`.
- **SRS and SDS edits:** see "Document sync" in `docs/DECISIONS.md`.

## Cut order (when behind)

Cut from the top. Every cut goes in the test report as "moved to P2" with the reason.

1. Styling polish in T13 and T15. Keep them working and readable with the placeholder tokens.
2. T14 Part A shrinks to the text search box and "Clear filters" only. The API still supports every filter and its tests prove FR-029 to FR-035.
3. T11 shrinks to 50 rows with no options.
4. T17 screenshots and test report move to Monday morning (30 minutes before the evaluation).

**Never cut:** T00 to T10, T12, T13, T15. SDK safety (it must never break the Host Application), bound SQL parameters, the API key check, and the tests for T01 to T10.

## If a task takes more than twice its estimate

Stop. Run `/fix-bug`, or tell the developer what blocks it. Do not keep adding code to a broken base. On this schedule a stuck task costs the evening: after 1 hour stuck, take the cut order instead.
