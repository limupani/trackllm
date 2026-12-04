# T23 · Defense preparation

**Phase:** P2 · G2 · **Estimate:** 3 h · **Depends on:** T22
**Requirements:** none new; supervisor evaluation (40 marks) and final defense (25 marks)
**Read first:** `docs/PROJECT_BRIEF.md`, `docs/TEST_REPORT.md`, the TRACKllm study guide from the proposal defense

## Build

- `docs/DEMO_SCRIPT.md`: a 7-minute demo in order: problem (30 s) → chat in the Demo Application → trace appears → filter and search → open a flagged trace and explain the rule → stop the server and show the chatbot still works → login and Overview → what is next in FYP-II.
- A fixed demo data set: `npm run seed -- --count 300 --reset` plus 5 live chats.
- A screen recording of the full demo as a fallback if anything fails on the day.
- `docs/DEFENSE_QA.md`: 20 likely jury questions with short answers, based on the real code (architecture, why SQLite, how the SDK avoids slowing the app, SQL injection, how flags work, what was cut and why).
- Two full rehearsals on the laptop used for the defense, offline except for the OpenAI call.

## Acceptance

- [ ] Demo runs start to finish in under 8 minutes, twice
- [ ] Recording saved
- [ ] Q&A file reviewed by the developer, who can answer each question without notes
