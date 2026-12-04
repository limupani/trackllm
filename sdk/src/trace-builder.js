import { estimateCost, findPriceKey } from "./cost.js";

/**
 * Builds the ingest body for one LLM call (see docs/API_CONTRACT.md, POST /api/ingest).
 *
 * @param {object} input
 * @param {string} input.provider e.g. "openai"
 * @param {{ model: string, messages: Array<{role: string, content: string|Array<object>}> }} input.request
 *   the body the Host Application passed to chat()
 * @param {object} [input.result] the provider's parsed response (success only)
 * @param {Error & { body?: any }} [input.error] the provider or network error (failure only)
 * @param {Date|string} input.timestamp when the call started
 * @param {number} input.latencyMs
 * @param {object} [input.prices] USD per 1,000,000 tokens, keyed by model
 * @returns {object} the trace, with exactly the fields of the ingest body
 */
export function buildTrace({ provider, request, result, error, timestamp, latencyMs, prices }) {
  const failed = Boolean(error);
  const model = (!failed && nonEmptyString(result?.model)) || request?.model;
  const usage = failed ? {} : result?.usage ?? {};
  const inputTokens = tokenCount(usage.prompt_tokens);
  const outputTokens = tokenCount(usage.completion_tokens);
  const priceKey = failed ? null : findPriceKey(prices, result?.model, request?.model);

  return {
    timestamp: new Date(timestamp).toISOString(),
    provider,
    model,
    prompt: promptText(request?.messages),
    response: failed ? null : responseText(result),
    inputTokens,
    outputTokens,
    totalTokens: tokenCount(usage.total_tokens),
    costUsd: priceKey === null ? null : estimateCost(priceKey, inputTokens, outputTokens, prices),
    latencyMs: Math.max(0, Math.round(latencyMs)),
    status: failed ? "error" : "success",
    errorMessage: failed ? errorText(error) : null,
  };
}

/**
 * Turns chat messages into prompt text: one "<role>: <text>" line per message.
 * Array content keeps only its text parts.
 *
 * @param {Array<{role: string, content: string|Array<object>}>} [messages]
 * @returns {string}
 */
export function promptText(messages) {
  if (!Array.isArray(messages)) return "";
  return messages.map((message) => `${message?.role}: ${contentText(message?.content)}`).join("\n");
}

function contentText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((part) => part?.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n");
}

function responseText(result) {
  const content = result?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content : null;
}

function errorText(error) {
  const providerMessage = error?.body?.error?.message;
  if (nonEmptyString(providerMessage)) return providerMessage;
  return nonEmptyString(error?.message) || String(error);
}

function tokenCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : null;
}

function nonEmptyString(value) {
  return typeof value === "string" && value !== "" ? value : null;
}
