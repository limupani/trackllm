import { describe, it, expect } from "vitest";
import { buildTrace, promptText } from "../src/trace-builder.js";
import { ProviderError } from "../src/errors.js";

const CONTRACT_FIELDS = [
  "timestamp",
  "provider",
  "model",
  "prompt",
  "response",
  "inputTokens",
  "outputTokens",
  "totalTokens",
  "costUsd",
  "latencyMs",
  "status",
  "errorMessage",
].sort();

const prices = { "model-a": { inputPerMillion: 0.15, outputPerMillion: 0.6 } };

const request = {
  model: "model-a",
  messages: [
    { role: "system", content: "Be brief." },
    { role: "user", content: "What is TRACKllm?" },
  ],
};

// The adapter's provider-neutral result (NFR-020), not a raw provider response.
function okResult(overrides = {}) {
  return {
    text: "An observability tool.",
    model: "model-a",
    inputTokens: 12,
    outputTokens: 48,
    totalTokens: 60,
    ...overrides,
  };
}

const timestamp = new Date("2026-12-05T09:30:00.123Z");

describe("buildTrace on success", () => {
  const trace = buildTrace({
    provider: "openai",
    request,
    result: okResult(),
    timestamp,
    latencyMs: 820,
    prices,
  });

  it("T04 has exactly the fields of the ingest body", () => {
    expect(Object.keys(trace).sort()).toEqual(CONTRACT_FIELDS);
  });

  it("FR-003 captures prompt, response, model, timestamp and latency", () => {
    expect(trace).toMatchObject({
      timestamp: "2026-12-05T09:30:00.123Z",
      provider: "openai",
      model: "model-a",
      prompt: "system: Be brief.\nuser: What is TRACKllm?",
      response: "An observability tool.",
      latencyMs: 820,
    });
  });

  it("FR-004 captures the three reported token counts", () => {
    expect(trace).toMatchObject({ inputTokens: 12, outputTokens: 48, totalTokens: 60 });
  });

  it("FR-005 BR-01 cost comes from the configured price", () => {
    // (12 × 0.15 + 48 × 0.6) / 1e6 = 30.6 / 1e6
    expect(trace.costUsd).toBe(0.0000306);
  });

  it("FR-006 BR-02 status is success and errorMessage is null", () => {
    expect(trace.status).toBe("success");
    expect(trace.errorMessage).toBeNull();
  });

  it("T04 accepts an ISO string timestamp and rounds latency to an integer", () => {
    const t = buildTrace({
      provider: "openai",
      request,
      result: okResult(),
      timestamp: "2026-12-05T14:30:00+05:00",
      latencyMs: 820.6,
      prices,
    });
    expect(t.timestamp).toBe("2026-12-05T09:30:00.000Z");
    expect(t.latencyMs).toBe(821);
  });
});

describe("buildTrace model and price lookup", () => {
  it("FR-005 dated response model keeps its name and still gets a cost from the base price", () => {
    const trace = buildTrace({
      provider: "openai",
      request: { ...request, model: "gpt-4o-mini" },
      result: okResult({ model: "gpt-4o-mini-2024-07-18" }),
      timestamp,
      latencyMs: 100,
      prices: { "gpt-4o-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 } },
    });
    expect(trace.model).toBe("gpt-4o-mini-2024-07-18");
    expect(trace.costUsd).toBe(0.0000306);
  });

  it("FR-005 dated model is priced by its base name even when the request used an alias", () => {
    const trace = buildTrace({
      provider: "openai",
      request: { ...request, model: "my-alias" },
      result: okResult({ model: "gpt-4o-mini-2024-07-18" }),
      timestamp,
      latencyMs: 100,
      prices: {
        "gpt-4o": { inputPerMillion: 2.5, outputPerMillion: 10 },
        "gpt-4o-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
      },
    });
    expect(trace.costUsd).toBe(0.0000306);
  });

  it("FR-005 D10 gpt-4o-mini reply with only gpt-4o priced → costUsd null", () => {
    const trace = buildTrace({
      provider: "openai",
      request: { ...request, model: "gpt-4o-mini" },
      result: okResult({ model: "gpt-4o-mini-2024-07-18" }),
      timestamp,
      latencyMs: 100,
      prices: { "gpt-4o": { inputPerMillion: 2.5, outputPerMillion: 10 } },
    });
    expect(trace.model).toBe("gpt-4o-mini-2024-07-18");
    expect(trace.costUsd).toBeNull();
  });

  it("FR-005 BR-01 no price configured → costUsd null", () => {
    const trace = buildTrace({
      provider: "openai",
      request,
      result: okResult(),
      timestamp,
      latencyMs: 100,
      prices: {},
    });
    expect(trace.costUsd).toBeNull();
  });

  it("FR-003 falls back to the requested model when the response has none", () => {
    const trace = buildTrace({
      provider: "openai",
      request,
      result: okResult({ model: null }),
      timestamp,
      latencyMs: 100,
      prices,
    });
    expect(trace.model).toBe("model-a");
  });

  it("FR-004 FR-005 missing token counts → token counts and cost null", () => {
    const trace = buildTrace({
      provider: "openai",
      request,
      result: okResult({ inputTokens: null, outputTokens: null, totalTokens: null }),
      timestamp,
      latencyMs: 100,
      prices,
    });
    expect(trace).toMatchObject({
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      costUsd: null,
    });
  });

  it("FR-003 response is null when the answer has no text content", () => {
    const result = okResult({ text: null });
    const trace = buildTrace({ provider: "openai", request, result, timestamp, latencyMs: 1, prices });
    expect(trace.response).toBeNull();
  });
});

describe("buildTrace on error", () => {
  function providerError() {
    return new ProviderError("Rate limit reached", {
      status: 429,
      body: { error: { message: "Rate limit reached", type: "rate_limit" } },
    });
  }

  it("FR-006 BR-02 provider error → status error with the provider message", () => {
    const trace = buildTrace({
      provider: "openai",
      request,
      error: providerError(),
      timestamp,
      latencyMs: 300,
      prices,
    });
    expect(Object.keys(trace).sort()).toEqual(CONTRACT_FIELDS);
    expect(trace).toMatchObject({
      status: "error",
      errorMessage: "Rate limit reached",
      response: null,
      model: "model-a",
      prompt: "system: Be brief.\nuser: What is TRACKllm?",
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      costUsd: null,
      latencyMs: 300,
    });
  });

  it("NFR-020 buildTrace reads only error.message, not a provider body", () => {
    const error = new Error("Readable message");
    error.body = { error: { message: "Provider-specific text" } };
    const trace = buildTrace({ provider: "x", request, error, timestamp, latencyMs: 1, prices });
    expect(trace.errorMessage).toBe("Readable message");
  });

  it("FR-006 BR-02 network error → error.message is used", () => {
    const trace = buildTrace({
      provider: "openai",
      request,
      error: new TypeError("fetch failed"),
      timestamp,
      latencyMs: 3000,
      prices,
    });
    expect(trace.status).toBe("error");
    expect(trace.errorMessage).toBe("fetch failed");
  });
});

describe("promptText", () => {
  it("T04 string content gives one '<role>: <text>' line per message", () => {
    expect(promptText(request.messages)).toBe("system: Be brief.\nuser: What is TRACKllm?");
  });

  it("T04 array content keeps only the text parts", () => {
    const messages = [
      {
        role: "user",
        content: [
          { type: "text", text: "Describe this picture." },
          { type: "image_url", image_url: { url: "https://example.com/cat.png" } },
          { type: "text", text: "Be short." },
        ],
      },
      { role: "assistant", content: "A cat." },
    ];
    expect(promptText(messages)).toBe("user: Describe this picture.\nBe short.\nassistant: A cat.");
  });

  it("T04 empty or missing messages give an empty prompt", () => {
    expect(promptText([])).toBe("");
    expect(promptText(undefined)).toBe("");
  });
});
