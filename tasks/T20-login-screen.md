# T20 · Login: screen and route guard

**Phase:** P2 · **Estimate:** 1.5 h · **Depends on:** T19
**Requirements:** FR-024 (screen side), FR-026, FR-027, FR-028 (message), UC-USER-04
**Read first:** `docs/UI_SPEC.md` (Screen 01), `design/screens/01-login.png`
**Use:** `/build-screen 01-login`

## Build

- `src/pages/LoginPage.jsx` with labelled fields, the error messages from the UI spec, and "Your session has expired. Please log in again." when arriving with `?expired=1`.
- Route guard: on load call `GET /api/auth/me`; without a session go to `/login?next=<path>`; after login go to `next`.
- `api/client.js`: any 401 from an `/api` call (not the login call itself) sends the user to `/login?expired=1&next=…`.
- NavBar: show "Log out" (calls `POST /api/auth/logout`, then goes to `/login`).

## Acceptance

- [ ] Without a session every Dashboard page goes to the login screen and shows no trace data
- [ ] Wrong credentials show the generic message; the lock-out shows "Too many attempts…"
- [ ] After login the user lands on the page they asked for
- [ ] Log out returns to login; Back does not show traces
- [ ] An expired session shows the expiry message

## Verify

Manual in the browser with `SESSION_TIMEOUT_MINUTES=1` in `.env`.
