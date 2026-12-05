# TRACKllm

A lightweight, self-hostable observability tool for LLM-powered applications. Final Year Project, FAST NUCES Karachi.

An **Instrumentation SDK** records every LLM call as a *trace*. A **Collector Service** stores it in SQLite. A web **Dashboard** lets a developer search traces, inspect them, and see automatic quality flags.

## Quick start

You need Node.js 24 or 26 and npm 11 or newer (`npm install -g npm@latest`).

```bash
npm install
cp .env.example .env      # then fill in the values (see the comments inside)
npm run dev:server        # terminal 1: Collector + API on :3000
npm run dev:dashboard     # terminal 2: Dashboard on :5173
npm run dev:demo          # terminal 3: Demo Application on :3001
npm run seed -- --count 200   # optional: add 200 sample traces to the database
npm test                  # run all tests
```

## Folders

| Folder | What is in it |
|---|---|
| `sdk/` | The Instrumentation SDK (`trackllm-sdk`), no runtime dependencies |
| `server/` | Collector Service, query API, evaluation, SQLite access |
| `dashboard/` | React Dashboard (Vite) |
| `demo-app/` | The chatbot that produces real traces |
| `docs/` | Specs, plan, decisions, progress. `docs/original/` holds the Word documents, `docs/diagrams/` the SRS and SDS figures |
| `design/` | Dashboard screens exported from Illustrator, and the design tokens |
| `tasks/` | One file per build task, with acceptance criteria |
| `.claude/` | Claude Code settings and slash commands |

## Building with Claude Code

Read `docs/WORKFLOW.md`. In short: open this folder in Claude Code, run `/start-session`, then `/do-task T00`, and continue one task at a time.

## Status

See `docs/PROGRESS.md` and the table in `tasks/README.md`.
