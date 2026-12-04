import { readFileSync } from "node:fs";
import { createDemoApp } from "./src/app.js";

// ---- TRACKllm SDK integration (NFR-016: these lines count, at most 10) ----
import { createClient } from "trackllm-sdk";
const trackllm = createClient({
  collectorUrl: process.env.TRACKLLM_COLLECTOR_URL,
  apiKey: process.env.TRACKLLM_API_KEY,
  provider: "openai",
  providerApiKey: process.env.OPENAI_API_KEY,
  prices: JSON.parse(readFileSync(new URL("./prices.json", import.meta.url), "utf8")),
});
// ---- end of TRACKllm SDK integration (8 lines) ----

const model = process.env.DEMO_MODEL;
if (!model) {
  console.error("Demo: set DEMO_MODEL in .env (see docs/DECISIONS.md D23)");
  process.exit(1);
}

const port = Number(process.env.DEMO_PORT) || 3001;
createDemoApp({ trackllm, model }).listen(port, () => {
  console.log(`Demo Application on http://localhost:${port} (model ${model})`);
});
