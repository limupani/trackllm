# Decisions

Claude Code: **never decide an open item yourself.** If a task needs one, stop and ask. When the developer decides, move it to "Decided" with the date.

## Decided

| # | Decision | Reason |
|---|---|---|
| D1 | JavaScript ES modules with JSDoc. No TypeScript. | No build step to debug under time pressure. Revisit in FYP-II. |
| D2 | One repo with npm workspaces (`sdk`, `server`, `dashboard`, `demo-app`). The SDK is used through the workspace link, not published to npm yet. | One install, shared scripts. |
| D3 | The SDK calls the LLM provider **itself** through a `ProviderAdapter` and returns the provider's parsed response unchanged. The provider key stays in the Host Application. | SRS FR-001, FR-002, NFR-005, NFR-009; SDS 2.1. |
| D4 | The SDK authenticates with the header `X-TrackLLM-Key`. The key has at least 32 characters and is compared in constant time. | SRS NFR-008. |
| D5 | Trace delivery is asynchronous: the SDK never waits, uses a 3 second time-out, keeps at most 100 sends in flight, then drops traces with one warning. No retries, no disk buffer. | SRS UC-HOST-01 step 5a, NFR-001, NFR-013. |
| D6 | Database columns `snake_case`, JSON `camelCase`. The Collector API is `POST /api/ingest`. | SDS 1.5 naming rule and figures. |
| D7 | The schema is SDS 5.1: five tables, all created at start-up from `schema.sql`. Behaviour for `manual_flags`, `sessions` and `login_attempts` comes in later tasks. | Code and submitted SDS stay identical; no migrations. |
| D8 | Rule checks run **after** the ingest response is sent (`setImmediate`). Their failure never affects storage. | SRS NFR-004, NFR-014. |
| D9 | Rule defaults: minimum length 20 characters and the phrase list in `docs/EVALUATION_RULES.md`, kept in `server/config/rules.json`. | Editable without code changes. |
| D10 | Model prices are USD **per 1,000,000 tokens** in `demo-app/prices.json`, passed to the SDK. A missing price gives cost `null`. **Never invent a price.** Price lookup order: the response's model exactly → the requested model → the response's model without a `-YYYY-MM-DD` suffix; no other prefix matching (T04, 4 December). | SRS FR-005, BR-01. |
| D11 | List pages: default 25 rows, maximum 100, newest first. | SRS FR-036. |
| D12 | Sessions (P2): stored in SQLite as the SHA-256 hash of a random token, cookie `trackllm_session`, 60 minutes idle, lock-out after 5 failed log-ins in 10 minutes for 5 minutes, bcryptjs cost 12, one user from environment variables. | SRS FR-024 to FR-028, NFR-007, NFR-010, NFR-012. |
| D13 | Dashboard colours, fonts and spacing come only from CSS variables in `tokens.css`. Until the Illustrator values arrive, `design/DESIGN.md` holds marked **placeholder** values, so work is never blocked. | UI is designed in parallel. |
| D14 | Tests never call the real OpenAI API. They use a local stub HTTP server. | Cost, speed, reliability. |
| D15 | **Node.js 26** (26.14.0) with npm 11.21.3. `better-sqlite3` 13.2.0 installed and opened an in-memory database on Node 26 on Windows 11, so Node 24 is not needed. Confirmed in T00, 4 December 2026. | `docs/TECH_STACK.md`. |
| D16 | The Dashboard filters live in the URL query string, so "Back to list" keeps them (FR-039) and a filtered view can be bookmarked. | Simple, no global state library. |
| D17 | The Dashboard hides the "Overview" and "Log out" items until T21 and T20 exist. | Never show a screen that is not built. |
| D18 | The Demo Chat Page is one static HTML page with plain JavaScript, served by the Demo Application's Express server. Confirmed by the developer 4 December (closes O2). | Saves time. The SDS figure label "React page" needs a small edit (see Document sync). |
| D19 | Supervisor evaluation is on **Monday 7 December**. FYP-I is frozen on Sunday 6 December at 21:00 (gate G1, tag `fyp1-eval`). Replaces O6. | Date changed by the supervisor on 4 December. |
| D20 | The Dashboard for 7 December uses the placeholder tokens in `design/DESIGN.md`. The Illustrator designs are applied after the evaluation (8 to 11 December) by changing `tokens.css` and the screens. | No time to design and build before Sunday. Tokens keep the restyle cheap. |
| D21 | T11, T14, T16 and T17 have a smaller "6 Dec scope". The parts left out move to T14 Part B and T22. | P1 totals about 30 hours with no slack. |
| D22 | `POST /api/ingest` accepts a `timestamp` with `Z` or an offset and stores it as UTC (`new Date(ts).toISOString()`). Optional trace fields may be omitted and are stored as `null`. | Stored timestamps are text, so one format keeps date sorting and filtering (T09) correct. Developer's call, T03, 4 December. |
| D23 | **Demo model (closes O3):** `DEMO_MODEL=gpt-6-luna`, fallback `gpt-4o-mini` (deprecated, shutdown 14 January 2027). Prices in USD per 1,000,000 tokens: `gpt-6-luna` 0.10 input / 0.50 output; `gpt-4o-mini` 0.15 input / 0.60 output. Both go into `demo-app/prices.json` in T07. The first real call in T07 must confirm `gpt-6-luna` accepts our request parameters. | Source: developers.openai.com/api/docs/pricing, read 4 December 2026. Developer's call, 4 December. |

| D24 | **Provider-neutral adapter result (NFR-020).** A `ProviderAdapter.call()` returns `{ raw, text, model, inputTokens, outputTokens, totalTokens }`; `buildTrace` reads only these fields and `error.message`. The adapter turns the provider's error body into a readable `ProviderError.message` (OpenAI: `body.error.message`). `chat()` returns `raw` unchanged. | Keeps all OpenAI response layout in `providers/openai.js`, so a second provider needs no change to `client.js` or `trace-builder.js`. Developer's call, T05, 4 December (changed T04's `buildTrace`). |
| D25 | **One evaluation result per trace.** `evaluation_results.trace_id` is the primary key (already in T02's schema). `EvaluationRepository.save()` is an upsert: a re-run replaces `rules_flagged`, `failed_rules` and `evaluated_at` and keeps the judge columns. Decided by the developer, T08, 4 December 2026. | Re-evaluation (seed script, later rule changes) never creates duplicates or fails. |
| D26 | **Manual flags in search (closes O7).** Search checks manual flags with `EXISTS (SELECT 1 FROM manual_flags …)`, not a join, and treats a trace with no evaluation row as not flagged (`COALESCE(e.rules_flagged, 0)`). `manual_flags.trace_id` stays the primary key, so one trace has at most one manual flag. T09 tests that a trace flagged by rules and by hand appears once and counts once, and that a second flag row is rejected. Accepted by the developer, T09, 4 December 2026. | A trace can never appear twice or inflate `total`; schema unchanged and still matches the SDS. |
| D27 | **Seed data (T11).** Timestamps go back 30 days from the start of the current UTC hour, so `--reset` runs in the same hour give identical data. Trace ids are random (`randomUUID`), like real ingest, so seeding without `--reset` adds traces instead of failing. `evaluatedAt` differs per run. Fake models `seed-model-small` and `seed-model-large` keep seeded traces apart from real `gpt-6-luna` ones. `--reset` uses `traceRepository.deleteAll()` (evaluations and manual flags cascade; sessions and login attempts stay). | A fixed date would drop out of "last 7 days" filters within a week. Developer's call, T11, 4 December 2026. |
| D28 | **Rule checks on an error trace (closes O8).** Trace Detail shows the muted text "Rule checks were skipped because the call failed." (no tick) for an error trace, instead of "All rule checks passed". The status check comes before the "no evaluation row" message. Wording in `UI_SPEC.md` Screen 04. Developer's call, 5 December 2026. | FR-019 skips the checks for error traces and stores a row with no failures, which the screen read as "passed". |

## Open

| # | Question | Recommended answer | Needed by |
|---|---|---|---|
| O4 | **Hosting for a cloud demo.** Free Render loses the SQLite file on restart. | Run locally for the defense. Decide hosting in FYP-II. | FYP-II |
| O5 | **Team size.** SRS and SDS list two members, but one person is building. | Tell the supervisor, and update the team lists if the project is now individual. | before the report |

## Document sync (edits the developer makes in the Word files)

- **SDS Figures 1 and 3, and table 3.4:** "React page" becomes "static page" for the Demo Chat Page (D18).
- **SDS 3.4:** write the Node.js version actually used (D15).
- **SDS 5.5.2:** write it from `docs/API_CONTRACT.md` so they match.
- **SRS 2.9, 2.10, NFR-011:** these assume free-tier hosting. Add the open issue "demo hosting needs persistent storage" (O4).
- **SRS and SDS front matter:** team members (O5).
