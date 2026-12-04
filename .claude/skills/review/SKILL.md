---
name: review
description: Review the current uncommitted changes against the TRACKllm rules (security, architecture, scope, tests). Use before committing.
---

Review `git diff` (staged and unstaged). Do not change code in this step.

Check each point and report only problems, with file and line:

1. **Scope:** does the change stay inside the current task? Any new dependency or extra feature?
2. **Security:** secrets or prompts in logs, SQL built from user text, missing Zod validation, API key not compared in constant time, keys sent to the browser.
3. **Architecture:** SQL outside repositories, `req` or `res` inside a service, a layer calling the wrong layer, SDK tracing code that can throw into the Host Application.
4. **Tests:** is every behaviour in the task covered, with requirement IDs in the test names? Any test that calls the real OpenAI API?
5. **Conventions:** ES modules, naming, hard-coded colours in the Dashboard.
6. **Simplicity:** anything more complicated than the task needs.

End with a verdict: **OK to commit**, or a numbered list of fixes.
