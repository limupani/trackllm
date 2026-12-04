---
name: check-requirements
description: Check that a TRACKllm task or area really satisfies its SRS requirements. Lists each requirement ID, its acceptance criterion, and whether code and a test prove it.
argument-hint: "[task id, for example T03]"
---

Trace task **$ARGUMENTS** to the requirements.

1. Read the "Requirements" line of the task file. For each ID, find its row in `docs/REQUIREMENTS.md` and its criterion in `docs/ACCEPTANCE_CRITERIA.md`.
2. For each requirement, find the code that implements it and the test that proves it (the test name should contain the ID).
3. Output a table: `ID | criterion (short) | code location | test name | status`, where status is **Proven**, **Implemented, no test**, or **Missing**.
4. List the gaps and propose the smallest change to close each one. Do not change code in this step.
