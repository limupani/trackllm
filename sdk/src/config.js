const SUPPORTED_PROVIDERS = ["openai"];

export const TRACING_DISABLED_WARNING =
  "TRACKllm: tracing disabled, collectorUrl or apiKey missing";

/**
 * Checks the options given to createClient and fills in defaults.
 * Missing collector settings only disable tracing (FR-009); a missing provider
 * key or an unknown provider throws, because no LLM call would be possible.
 *
 * @param {object} options
 * @param {string} [options.collectorUrl]
 * @param {string} [options.apiKey]
 * @param {string} [options.provider]
 * @param {string} [options.providerApiKey]
 * @param {Record<string, {inputPerMillion: number, outputPerMillion: number}>} [options.prices]
 * @param {{ warn: (message: string) => void }} [logger]
 * @returns {{ collectorUrl: string|null, apiKey: string|null, provider: string, providerApiKey: string,
 *   prices: object, tracingEnabled: boolean }}
 * @throws {TypeError} when the provider is not supported or providerApiKey is missing
 */
export function normalizeOptions(options = {}, logger = console) {
  const { collectorUrl, apiKey, provider, providerApiKey, prices } = options ?? {};

  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new TypeError(`TRACKllm: provider must be one of: ${SUPPORTED_PROVIDERS.join(", ")}`);
  }
  if (!isFilledString(providerApiKey)) {
    throw new TypeError("TRACKllm: providerApiKey is required");
  }

  const tracingEnabled = isFilledString(collectorUrl) && isFilledString(apiKey);
  if (!tracingEnabled) {
    logger.warn(TRACING_DISABLED_WARNING);
  }

  return {
    collectorUrl: isFilledString(collectorUrl) ? collectorUrl : null,
    apiKey: isFilledString(apiKey) ? apiKey : null,
    provider,
    providerApiKey,
    prices: isPlainObject(prices) ? prices : {},
    tracingEnabled,
  };
}

function isFilledString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
