# Project brief

## The problem

Applications that call a Large Language Model (LLM) are hard to watch. The same prompt can give different answers, a wrong answer raises no error, and cost and speed change from call to call. Developers need to see what their application sent, what came back, what it cost, and whether it was any good. Commercial tools (Langfuse, Helicone) do this, but they are built for enterprises, often paid, and the market is consolidating (Langfuse was acquired by ClickHouse in January 2026).

## The solution: TRACKllm

A small tool that students and small teams can run themselves.

1. The **Instrumentation SDK** (`sdk/`, npm package `trackllm-sdk`) sits inside the developer's application, the **Host Application**. The application calls the LLM through it. The SDK forwards the call, returns the provider's answer unchanged, and quietly sends a **trace** (prompt, response, model, tokens, cost, latency, status) to the Collector.
2. The **Collector Service** (`server/`) checks the API key, validates the trace and stores it in SQLite. Then it runs the **rule-based checks** (empty answer, too short, error phrases) and flags bad traces.
3. The **Dashboard** (`dashboard/`) lets a developer search and filter traces, open one, and see its flags. Later it adds login, manual flags and summary numbers.
4. The **Demo Application** (`demo-app/`) is a small chatbot that uses the SDK, so there is real traffic to show.

An optional **LLM-as-a-Judge** feature (a second LLM scores each answer from 1 to 5) is planned for FYP-II.

## Who uses it

- **Developer:** installs the SDK, sets the API key, uses the Dashboard.
- **Reviewer:** a teammate, supervisor or jury member who only looks at the Dashboard.
- **End User:** a person chatting with the Demo Application. Never touches TRACKllm directly.

Developer and Reviewer share one Dashboard login (P2).

## Scope

**In:** SDK for Node.js with OpenAI first, Collector and SQLite storage, search and filtering, Dashboard (list, detail, later summary numbers and charts), rule-based checks, manual flagging, login with one user, Demo Application.

**Out:** other LLM providers (one more in FYP-II), SDKs for other languages, multi-user or enterprise deployment, real-time alerts, fine-tuning or training, mobile layouts, user registration or password reset.

## What "done" means

**G0, Saturday 5 December:** chatting with the Demo Application creates a trace in the database. The SDK never breaks the chatbot, even when the Collector is down. Tests for T01 to T06 pass.

**G1, Sunday 6 December (evaluation build):** the Dashboard lists traces, searches and filters them by model, status and flagged state, and opens one to show the full prompt, response and rule flags. The API supports every filter (model, date, cost, latency, status, flagged, text). Every P1 requirement in `docs/REQUIREMENTS.md` has a passing test or a recorded demo, or is listed in the test report as moved to P2.

## Context

- Final Year Project at FAST NUCES Karachi. FYP-I marks: proposal 10, mid-term 20, final report 5, **supervisor evaluation 40** (moved to Monday 7 December), **final defense 25** (from 28 December). FYP-II runs January to May 2027.
- The SRS is approved. The SDS is written up to Section 5.2. Both are in `docs/original/`. Proposal title: "TRACKllm: A Lightweight Observability and Analytics Dashboard for LLM-Powered Applications".
- The SRS and SDS list two team members, but one developer is building. See `docs/DECISIONS.md`, O5.

## Glossary

| Term | Meaning |
|---|---|
| Trace | One logged LLM call: prompt, response, model, tokens, cost, latency, status |
| Host Application | The application that uses the SDK (here, the Demo Application) |
| Provider Adapter | SDK module that talks to one LLM provider's API |
| Flagged | A rule check failed, or a user flagged the trace by hand (BR-03) |
| P1, P2, P3, G0, G1, G2 | Delivery phases and gates, see `docs/PLAN.md` |
