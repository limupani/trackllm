import { ProviderError } from "../errors.js";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";

/**
 * Creates the OpenAI Chat Completions adapter (FR-010, D3).
 * Everything that knows OpenAI's request and response layout lives in this file (NFR-020).
 *
 * @param {{ apiKey: string, baseUrl?: string }} options
 * @returns {{ call: (request: object) => Promise<{ raw: object, text: string|null, model: string|null,
 *   inputTokens: number|null, outputTokens: number|null, totalTokens: number|null }> }}
 */
export function createOpenAIAdapter({ apiKey, baseUrl = DEFAULT_BASE_URL }) {
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;

  async function call(request) {
    // Network errors propagate unchanged (FR-002).
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const body = await readErrorBody(response);
      throw new ProviderError(errorMessage(body, response.status), { status: response.status, body });
    }

    const raw = await response.json();
    return normalize(raw);
  }

  return { call };
}

function normalize(raw) {
  const content = raw?.choices?.[0]?.message?.content;
  const usage = raw?.usage ?? {};
  return {
    raw,
    text: typeof content === "string" ? content : null,
    model: typeof raw?.model === "string" && raw.model !== "" ? raw.model : null,
    inputTokens: usage.prompt_tokens ?? null,
    outputTokens: usage.completion_tokens ?? null,
    totalTokens: usage.total_tokens ?? null,
  };
}

async function readErrorBody(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(body, status) {
  const message = body?.error?.message;
  return typeof message === "string" && message !== "" ? message : `OpenAI returned HTTP ${status}`;
}
