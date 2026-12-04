---
name: do-task
description: Implement exactly one TRACKllm task from tasks/ (plan first, wait for approval, then build with tests). Use when the developer names a task such as T03.
argument-hint: "[task id, for example T03]"
---

Implement task **$ARGUMENTS** and nothing else.

1. Open the task file `tasks/$ARGUMENTS-*.md`. Read it fully, then read every document in its "Read first" list. Check the status table in `tasks/README.md`: every "Depends on" task must be DONE. If not, stop and tell the developer.
2. If anything is unclear or conflicts with the SRS, SDS or `docs/DECISIONS.md`, ask before planning.
3. Write a plan of at most 10 lines: the files you will create or change, the tests you will write, and how you will check it. **Wait for the developer's OK.**
4. Implement the smallest working slice. Write the tests with the code, with the requirement IDs in the test names.
5. Run the package tests (`npm test -w <package>`) and fix failures. Show the real output.
6. Run the task's "Verify" steps. Show the results.
7. Stop. Do not start another task. Say "Ready for `/finish-task`" and give the 10-line explanation (what I built / how it works / how to test it).
