# trackllm-sdk (Instrumentation SDK)

Records every LLM call your application makes as a TRACKllm trace, without changing the answer and without slowing the call.

**Status:** not built yet (tasks T04 to T06). The full integration guide is written in T17.

Planned use (the contract is in `docs/API_CONTRACT.md`):

```js
import { createClient } from "trackllm-sdk";
const trackllm = createClient({
  collectorUrl: process.env.TRACKLLM_COLLECTOR_URL,
  apiKey: process.env.TRACKLLM_API_KEY,
  provider: "openai",
  providerApiKey: process.env.OPENAI_API_KEY,
});
const completion = await trackllm.chat({ model, messages });
```

Rules: no runtime dependencies, Node 18 or later, never throws an error caused by TRACKllm, never logs prompt or response text. Layout: `docs/ARCHITECTURE.md`. Tests: `npm test -w sdk`.
