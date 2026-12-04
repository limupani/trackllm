# TRACKllm Demo Application

A small chatbot (the Host Application) that sends every LLM call through `trackllm-sdk`, so the system has real traces to show. Port 3001.

**Status:** not built yet (task T07). Before T07 the developer chooses the model and fills `prices.json` (decision O3).

- `server.js` creates the SDK client and starts the app (≤ 10 integration lines, NFR-016)
- `src/app.js` holds the Express app, testable with a fake client
- `public/` holds one static chat page (decision D18)

The OpenAI key is read only on the server side and never reaches the page.
