# T07 · Demo Application

**Phase:** P1 · G0 · **Estimate:** 2 h · **Depends on:** T06 and O3 (decided as D23)
**Requirements:** FR-053, FR-054, FR-055, NFR-009, NFR-016
**Read first:** `docs/UI_SPEC.md` (general rules), `docs/API_CONTRACT.md` (SDK interface), `docs/DECISIONS.md` (D10, D18, D23, O2)

Model and prices are in D23 (`gpt-6-luna`, fallback `gpt-4o-mini`). Use exactly those values. **Never invent them.** The developer sets `DEMO_MODEL` in `.env`.

**Note:** the first real call must confirm that `gpt-6-luna` accepts our request parameters (`model`, `messages`). If it rejects them, stop and tell the developer before switching to the fallback.

## Build

- `demo-app/src/app.js`: `createDemoApp({ trackllm, model })` (Express) so tests can pass a fake client:
  - serves `demo-app/public/`
  - `POST /api/chat` with `{ messages: [{ role: "user"|"assistant", content }] }`; Zod: 1 to 20 messages, each content 1 to 4,000 characters, last message from the user and not blank. Invalid → 400.
  - calls `trackllm.chat({ model, messages })` and replies `{ reply }` with the first choice's text.
  - any error → `502 { error: { message: "Something went wrong, please try again" } }` (FR-055); log only the HTTP status.
- `demo-app/server.js`: reads env, `createClient` with `prices.json`, starts on `DEMO_PORT`. **These integration lines are what NFR-016 counts (≤ 10).**
- `demo-app/public/index.html`, `chat.js`, `chat.css`: one plain page (D18). Conversation list, labelled text area, Send button (Enter sends, Shift+Enter new line). Disabled while waiting, with "Thinking…". Empty input is not sent (FR-053). The conversation history is kept in a JavaScript array and sent each time.
- `demo-app/prices.json`: `{ "<model>": { "inputPerMillion": …, "outputPerMillion": … } }` with both models and prices from D23.

## Acceptance

- [x] FR-053: a message shows a reply in the conversation; an empty message is not sent
- [x] FR-054: all LLM calls go through `trackllm.chat` (code review)
- [x] FR-055: when the client throws, the page shows "Something went wrong, please try again"
- [x] NFR-009: the OpenAI key is only read in `demo-app/server.js`; nothing key-related reaches the page
- [x] Tests with a fake client: 400, 502 and success cases
- [ ] Manual: 3 messages in the browser → 3 new traces in `npm run db:peek -w server` → **G0**

## Verify

```
npm test -w demo-app
npm run dev:server   # terminal 1
npm run dev:demo     # terminal 2, open http://localhost:3001
npm run db:peek -w server
```
