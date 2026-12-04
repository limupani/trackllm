// Manual check against the real OpenAI API. Never run it in tests (D14).
// Usage from the repo root: node --env-file=.env sdk/examples/smoke.js
import { createClient } from "../src/index.js";

const trackllm = createClient({
  collectorUrl: process.env.TRACKLLM_COLLECTOR_URL,
  apiKey: process.env.TRACKLLM_API_KEY,
  provider: "openai",
  providerApiKey: process.env.OPENAI_API_KEY,
});

const completion = await trackllm.chat({
  model: process.env.DEMO_MODEL,
  messages: [{ role: "user", content: "Say hello in five words." }],
});

console.log(completion.choices[0].message.content);
