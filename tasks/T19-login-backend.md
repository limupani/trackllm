# T19 · Login: backend

**Phase:** P2 · **Estimate:** 2.5 h · **Depends on:** T17
**Requirements:** FR-024 (server side), FR-025, FR-026, FR-027, FR-028, NFR-007, NFR-010, NFR-012
**Read first:** `docs/DECISIONS.md` (D12), `docs/API_CONTRACT.md` (auth endpoints), `docs/DATABASE_SCHEMA.md` (`sessions`, `login_attempts`), SRS UC-USER-04

## Build

- `server/scripts/hash-password.js` (`npm run hash-password -w server -- "<password>"`): prints a bcryptjs hash, cost 12.
- Config: `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD_HASH`, `SESSION_TIMEOUT_MINUTES` (default 60). Server refuses to start without a hash once this task is done.
- `session-repository.js`: sessions and login attempts.
- `auth-service.js`:
  - `login`: lock-out check (5 failed attempts in 10 minutes → refuse for 5 minutes, 429)
  - compare the username in constant time and the password with bcryptjs
  - record the attempt; on success create a 32-byte random token and store its SHA-256 only
  - `logout`, `validateSession` (expires after the idle time, updates last activity)
  - delete expired sessions and login attempts older than one day
- `middleware/require-session.js`: reads cookie `trackllm_session`, 401 when missing, unknown or expired. Applied to every `/api` route except `/api/health`, `/api/ingest` and `/api/auth/login`.
- Routes: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`. Cookie: HttpOnly, SameSite=Strict, Path=/, Secure when the request is not to localhost.

## Acceptance

- [ ] FR-024: one test loops over `GET /api/traces`, `GET /api/traces/:id` and `GET /api/models`: each returns 401 without a session; the same test checks that `GET /api/health` (200) and `POST /api/ingest` (201 with the API key) stay reachable without a session
- [ ] FR-025: right credentials → 200 and cookie; wrong username or password → 401
- [ ] FR-026: same message for wrong username and wrong password
- [ ] FR-027: after logout the old cookie gets 401
- [ ] FR-028, NFR-010: an idle session expires (test with a fake clock or a 1-minute setting)
- [ ] NFR-012: 6th attempt within 10 minutes → 429 even with the right password; works again after 5 minutes (fake clock)
- [ ] NFR-007: the plaintext password is never stored or logged; only the token hash is in `sessions`

## Verify

```
npm test -w server
```
