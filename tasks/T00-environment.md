# T00 · Environment and bootstrap

**Phase:** P1 · G0 · **Estimate:** 1 h · **Depends on:** none
**Requirements:** supports NFR-021 (runs on the developer's OS)
**Read first:** `docs/TECH_STACK.md`, `docs/DECISIONS.md` (D2, D15), root `package.json`, each package's `package.json`

## Goal

A clean install where every workspace runs `npm test` and `better-sqlite3` works.

## Build

1. Show `node -v` and `npm -v`. Node must be 24 or 26, npm 11 or newer. If npm is older, tell the developer to run `npm install -g npm@latest` and stop until done.
2. Run `npm install` at the root.
3. Check the native module: `node -e "const D=require('better-sqlite3'); new D(':memory:').prepare('select 1 as x').get()"`. If install or this check fails on Node 26, tell the developer to install Node 24 LTS, then repeat. Record the outcome as decided D15 in `docs/DECISIONS.md`.
4. Run `npm test`. Every workspace must exit 0 (there are no tests yet; `--passWithNoTests` is set).
5. Ask the developer to create `.env` from `.env.example` and generate `TRACKLLM_API_KEY` with the command in the file. **Do not read `.env` yourself.**
6. Ask the developer to run `git init` and make the first commit if not done yet.
7. Fill "Environment facts" in `docs/PROGRESS.md`.

## Not in this task

Any source code.

## Acceptance

- [ ] `npm install` succeeds
- [ ] `better-sqlite3` opens an in-memory database
- [ ] `npm test` exits 0
- [ ] Node and npm versions and the OS are recorded in `docs/PROGRESS.md`; D15 is decided
- [ ] Developer confirms `.env` exists with an API key of at least 32 characters
- [ ] Scaffold committed to git

## Verify

```
node -v && npm -v && npm test
```
