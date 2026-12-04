# How to build TRACKllm with Claude Code

For the developer, not for Claude.

## One-time setup

1. Install Node.js 26 LTS (or 24 LTS), then `npm install -g npm@latest` (npm 11+ is required).
2. Install Claude Code and sign in with your Claude account.
3. Put the Word files in `docs/original/` (see the README there).
4. `git init`, then commit the scaffold: `git add -A && git commit -m "Project scaffold"`.
5. Open a terminal in this folder and run `claude`. Accept the folder trust prompt so `.claude/settings.json` applies.

## Every task

```
/start-session            Claude reads PROGRESS.md, checks git and tests, proposes the task
/do-task T03              Claude reads the task file, shows a plan, WAITS for your OK
  ... you say "ok" or correct the plan ...
  ... Claude builds and runs tests ...
/review                   optional, before committing
/finish-task              Claude ticks acceptance boxes, updates status, suggests a commit message
git add -A && git commit -m "T03: collector ingest endpoint"
/clear                    start the next task with a clean context
```

One task per conversation keeps Claude focused. `/clear` is cheap; the important context is in the files.

## Rules that keep you in control

- **Read every plan before saying OK.** If you do not understand a step, ask "explain step 3 simply". You must be able to explain your code at the defense.
- **Commit after every finished task.** If something breaks badly: `git diff` to see what changed, `git checkout -- <file>` or `git reset --hard` to go back to the last commit.
- Press **Esc** to stop Claude mid-step. Say what to do differently.
- Do not let Claude edit several tasks' worth of code in one go. If it starts, say "stop, only T05".
- If Claude asks an open question from `docs/DECISIONS.md`, decide it, then ask Claude to record it as decided.

## Adding the Illustrator designs

1. Export each artboard as PNG at 2x into `design/screens/` with the names in `design/screens/README.md`.
2. Fill in the token values in `design/DESIGN.md` (colours, fonts, spacing).
3. In Claude Code: "Update `dashboard/src/styles/tokens.css` from `design/DESIGN.md`", then `/build-screen 03-trace-list`.

## When you are behind

Open `docs/PLAN.md`, apply the cut order, and tell Claude: "We are cutting X, update PLAN.md and tasks/README.md".

## Keeping the documents in step

When code changes an endpoint, a column or a rule, the matching file in `docs/` changes in the same task. Note any edit needed in the Word SRS or SDS under "Document sync" in `docs/DECISIONS.md`, and make those edits yourself.
