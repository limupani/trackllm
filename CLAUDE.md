# TRACKllm: instructions for Claude Code

TRACKllm is a **self-hostable observability tool for LLM-powered applications**, built by one student as a Final Year Project at FAST NUCES Karachi. An **Instrumentation SDK** records every LLM call as a *trace*, a **Collector Service** stores it in SQLite, and a web **Dashboard** lets a developer search traces, inspect them and see quality flags.

**Dates:** first trace **Sat 5 December 2026** (gate G0), FYP-I frozen **Sun 6 December 21:00** (gate G1), **supervisor evaluation Mon 7 December**, defense from **28 December**. The schedule is tight: follow `docs/PLAN.md` and its cut order.
**Current state** is imported below. Read it first in every session.

@docs/PROGRESS.md

## How we work (the most important section)

1. **One task at a time.** Work only on the task the developer names, from `tasks/`. Never start the next task and never add extras ("while I was there...").
2. **Plan before code.** Read the task file and the docs it lists. Then give a plan of at most 10 lines and **wait for the developer's OK**.
3. **Smallest working slice.** Write the code and its tests together. Run the tests and show the real output. Never say "should work" without running it.
4. **Finish properly.** Use `/finish-task`: all tests pass, acceptance boxes checked, `tasks/README.md` and `docs/PROGRESS.md` updated, commit message suggested. The developer makes the commit.
5. **Stop and ask** when a task conflicts with the SRS or SDS, a decision in `docs/DECISIONS.md` is still open, or something you would have to guess: requirements, model names, prices, credentials. Do not guess.
6. **No scope creep.** No new dependencies, no files outside the task's list, no refactoring of finished work, no TypeScript, no features from a later phase unless the developer asks.
7. **Explain simply.** The developer is strong in frontend and still learning backend. After each task write "what I built / how it works / how to test it" in plain words, 10 lines at most.

Slash commands (in `.claude/skills/`): `/start-session`, `/do-task T03`, `/finish-task`, `/build-screen 03-trace-list`, `/check-requirements T03`, `/review`, `/fix-bug`.

## Where things are

| Need | Read |
|---|---|
| What to build next, and the dates | `tasks/README.md`, `docs/PLAN.md` |
| Every requirement, with phase and task | `docs/REQUIREMENTS.md` (79 items) |
| How to test a requirement | `docs/ACCEPTANCE_CRITERIA.md`, `docs/TESTING.md` |
| System design, folders, flows | `docs/ARCHITECTURE.md`, `docs/diagrams/` |
| Database tables and SQL | `docs/DATABASE_SCHEMA.md` |
| HTTP endpoints, JSON shapes, SDK interface | `docs/API_CONTRACT.md` |
| Versions and libraries | `docs/TECH_STACK.md` |
| Rule-based checks and judge | `docs/EVALUATION_RULES.md` |
| Screens, states, messages | `docs/UI_SPEC.md`, `design/DESIGN.md`, `design/screens/` |
| Decisions and open questions | `docs/DECISIONS.md` |
| Why the project exists, scope | `docs/PROJECT_BRIEF.md` |

The formal proposal, SRS and SDS are Word files in `docs/original/`. Do **not** edit them. The Markdown files above are the working copies.

## Phases

- **P1**: core pipeline. G0 by 5 December (T00 to T07, first trace end to end). Rest of P1 by 6 December: rule checks, search API, Dashboard list, filters and detail (T11, T14, T16, T17 in their smaller "6 Dec scope").
- **P2**: 8 to 25 December. Parts moved out of P1 (T14B, and the checks moved into T22), then manual flag, login, summary numbers, verification of non-functional requirements, defense preparation.
- **P3**: FYP-II. LLM-as-a-Judge, charts, second provider, deployment. **Do not start P3.**

## Architecture rules

- Server layers: `routes` call `services`, services call `repositories`, repositories call `Database`. A layer calls only the layer below it.
- Services never touch `req` or `res`. Routes stay thin: validate, call a service, send JSON.
- **All SQL lives in repositories** and uses **bound parameters only**. Never build SQL by joining user text, including search text.
- Database columns are `snake_case`. JSON fields are `camelCase`. Repositories convert between them.
- `createApp({ db, config })` builds the Express app without listening, so tests can use Supertest.
- The SDK must **never throw an error caused by TRACKllm** and never block the Host Application. All tracing code runs inside try/catch. Provider errors are passed on unchanged.
- The SDK calls the LLM provider itself (through a `ProviderAdapter`) and returns the provider's response unchanged.
- A rule-check or judge failure must never stop a trace from being stored.

## Security rules

- **Never read, print or commit `.env`.** Use `.env.example` for names only.
- Never write prompts, responses, API keys or passwords to logs.
- Validate every request body and query string with Zod at the route boundary.
- Compare API keys in constant time (`crypto.timingSafeEqual`). The ingest API key must be at least 32 characters.
- Session cookies (P2): `HttpOnly`, `SameSite=Strict`, `Secure` when not on localhost. Store only the SHA-256 hash of a session token.
- Provider API keys stay in the server or the Host Application. They never go to the browser or into a trace.

## Code conventions

- **JavaScript ES modules** (`"type": "module"`) with JSDoc on exported functions. No TypeScript.
- Files `kebab-case.js`, except React components, which are `PascalCase.jsx`. Classes `PascalCase`. Functions and variables `camelCase`.
- Tests: **Vitest** (plus **Supertest** for the server) in each package's `test/` folder. Put the requirement ID in the test name: `it("FR-012 rejects a missing API key")`.
- Tests use an in-memory database (`:memory:`) and a local stub instead of the OpenAI API. **Never call the real OpenAI API in tests.**
- Dashboard: function components and hooks. Colours, fonts and spacing come only from `dashboard/src/styles/tokens.css`. Never hard-code a colour.
- Keep functions small. Prefer clear names over comments. Comments explain *why*, not *what*.

## Commands

```
npm install                       # once, at the repo root (npm workspaces)
npm run dev:server                # Collector + API on http://localhost:3000
npm run dev:dashboard             # Dashboard on http://localhost:5173 (proxies /api)
npm run dev:demo                  # Demo Application on http://localhost:3001
npm test                          # all tests
npm test -w server                # one package
npm run seed                      # fill the database with sample traces (after T11)
```

Requires Node.js 24 or 26 and **npm 11 or newer** (npm 10 fails to install Vitest 5). See `docs/TECH_STACK.md`.

## Words to use

Say **Instrumentation SDK**, **Collector Service** (its endpoint is the **Collector API**), **trace**, **Host Application**, **Demo Application**, **Dashboard**, **Developer** and **Reviewer**. "Middleware" means only an Express middleware function, never the SDK.

## When time runs out

Follow the cut order in `docs/PLAN.md`. Never cut the tests for T01 to T10. If a task clearly takes more than twice its estimate, stop and tell the developer what is blocking it.
