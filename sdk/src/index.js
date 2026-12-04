import { normalizeOptions } from "./config.js";
import { createOpenAIAdapter } from "./providers/openai.js";
import { createChat } from "./client.js";
import { createTraceSender } from "./sender.js";

export { ProviderError } from "./errors.js";

// Used when collectorUrl or apiKey is missing: chat() still works, nothing is traced (FR-009).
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
  const sender = config.tracingEnabled
    ? createTraceSender({ collectorUrl: config.collectorUrl, apiKey: config.apiKey })
    : noopSender;
  return { chat: createChat({ config, adapter, sender }) };
}
