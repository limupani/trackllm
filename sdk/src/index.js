import { normalizeOptions } from "./config.js";
import { createOpenAIAdapter } from "./providers/openai.js";
import { createChat } from "./client.js";

export { ProviderError } from "./errors.js";

// Replaced by the real TraceSender in T06.
const noopSender = { send() {} };

/**
 * Creates a TRACKllm client (see docs/API_CONTRACT.md, SDK public interface).
 *
 * @param {object} options collectorUrl, apiKey, provider, providerApiKey, prices
 * @returns {{ chat: (request: object) => Promise<object> }}
 * @throws {TypeError} when the provider is not supported or providerApiKey is missing
 */
export function createClient(options) {
  const config = normalizeOptions(options);
  const adapter = createOpenAIAdapter({ apiKey: config.providerApiKey });
  return { chat: createChat({ config, adapter, sender: noopSender }) };
}
