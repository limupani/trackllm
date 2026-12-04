import { buildTrace } from "./trace-builder.js";

export const TRACE_FAILED_WARNING = "TRACKllm: could not record a trace for this call";
export const STREAM_NOT_SUPPORTED = "TRACKllm: stream: true is not supported in this version";

/**
 * Creates chat(), the function the Host Application calls instead of the provider (FR-001).
 * Works with any adapter whose call() returns { raw, text, model, inputTokens, outputTokens, totalTokens }.
 *
 * @param {object} deps
 * @param {{ provider: string, prices: object }} deps.config result of normalizeOptions
 * @param {{ call: (request: object) => Promise<object> }} deps.adapter provider adapter
 * @param {{ send: (trace: object) => any }} deps.sender receives each trace
 * @param {{ warn: (message: string) => void }} [deps.logger]
 * @returns {(request: object) => Promise<object>} chat: resolves with the provider's response unchanged
 */
export function createChat({ config, adapter, sender, logger = console }) {
  function handOver(details) {
    // Tracing must never change the result of chat(), so every failure here is swallowed.
    try {
      const trace = buildTrace({ provider: config.provider, prices: config.prices, ...details });
      const pending = sender.send(trace);
      if (typeof pending?.catch === "function") {
        pending.catch(() => logger.warn(TRACE_FAILED_WARNING));
      }
    } catch {
      logger.warn(TRACE_FAILED_WARNING);
    }
  }

  return async function chat(request) {
    if (request?.stream === true) {
      throw new TypeError(STREAM_NOT_SUPPORTED);
    }

    const timestamp = new Date();
    const start = performance.now();
    let result;
    try {
      result = await adapter.call(request);
    } catch (error) {
      handOver({ request, error, timestamp, latencyMs: performance.now() - start });
      throw error;
    }
    handOver({ request, result, timestamp, latencyMs: performance.now() - start });
    return result.raw;
  };
}
