---
name: fix-bug
description: Debug a TRACKllm problem methodically. Reproduces it, finds the root cause, makes the smallest fix, and adds a regression test.
argument-hint: "[short description of the bug]"
---

Fix this bug: **$ARGUMENTS**

1. **Reproduce.** Write the exact steps and the actual versus expected result. Make a failing test if you can.
2. **Locate.** Narrow it to one layer: SDK, route, service, repository, database, or Dashboard. Read that layer's code. Say what you think the cause is and why.
3. **Confirm** the cause with evidence (a temporary log line, a test, or a query). Do not guess and edit.
4. **Fix** with the smallest change. No refactoring.
5. **Prove.** The failing test now passes and `npm test` is green. Remove temporary logging.
6. Explain the cause in two sentences, so the developer learns from it.

If the fix would change the SRS, SDS or `docs/API_CONTRACT.md`, stop and ask first.
