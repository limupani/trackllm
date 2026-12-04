# T18 · Manual flagging

**Phase:** P2 · **Estimate:** 1.5 h · **Depends on:** T17
**Requirements:** FR-020 (manual part), FR-050, FR-051, FR-052, UC-USER-05
**Read first:** `docs/API_CONTRACT.md` (P2 flag endpoints), `docs/UI_SPEC.md` (Manual flag panel), `design/screens/04-trace-detail-flagged.png`

## Build

- `flag-repository.js`: `add(traceId, note)` (insert or replace), `remove(traceId)`.
- `trace-service.js`: `flag(id, note)` and `unflag(id)`; 404 for an unknown trace; note optional, trimmed, max 200 characters.
- Routes: `PUT /api/traces/:id/flag`, `DELETE /api/traces/:id/flag`.
- Dashboard: manual flag panel on the detail page (note field with a character counter, Save, Remove flag), updates without reloading; flag badge appears in the list.

## Acceptance

- [ ] FR-050: a 200-character note saves; 201 characters shows an error and saves nothing
- [ ] FR-051: removing deletes flag and note; the trace stays flagged if a rule failed (BR-03)
- [ ] FR-052: the flag shows in the list and detail after a page reload
- [ ] FR-020: a trace that passed all rules becomes flagged when flagged manually; `flagged=true` filter finds it
- [ ] API tests pass

## Verify

```
npm test -w server
```
