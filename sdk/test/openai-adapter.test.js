import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createOpenAIAdapter } from "../src/providers/openai.js";
import { ProviderError } from "../src/errors.js";
import { startStubProvider, completion, RATE_LIMIT_BODY } from "./helpers/stub-provider.js";

const request = { model: "model-a", messages: [{ role: "user", content: "Hi" }], temperature: 0.2 };

describe("OpenAI adapter", () => {
  let stub;
  let next;

  beforeEach(async () => {
    next = { status: 200, body: completion() };
    stub = await startStubProvider(() => next);
  });
  afterEach(() => stub.close());

  it("FR-001 FR-010 posts the request unchanged to /chat/completions with the bearer key", async () => {
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    await adapter.call(request);
    expect(stub.requests).toHaveLength(1);
    const [sent] = stub.requests;
    expect(sent.method).toBe("POST");
    expect(sent.url).toBe("/v1/chat/completions");
    expect(sent.headers.authorization).toBe("Bearer sk-test");
    expect(sent.headers["content-type"]).toBe("application/json");
    expect(sent.body).toEqual(request);
  });

  it("FR-010 accepts a baseUrl with a trailing slash", async () => {
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: `${stub.baseUrl}/` });
    await adapter.call(request);
    expect(stub.requests[0].url).toBe("/v1/chat/completions");
  });

  it("FR-003 FR-004 NFR-020 returns raw plus provider-neutral text, model and token counts", async () => {
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const result = await adapter.call(request);
    expect(result).toEqual({
      raw: completion(),
      text: "Hello there, nice day.",
      model: "model-a-2026-01-01",
      inputTokens: 12,
      outputTokens: 5,
      totalTokens: 17,
    });
  });

  it("FR-004 missing usage, model and content become null", async () => {
    next = { status: 200, body: { id: "x", choices: [{ message: { role: "assistant", content: null } }] } };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const result = await adapter.call(request);
    expect(result).toMatchObject({ text: null, model: null, inputTokens: null, outputTokens: null, totalTokens: null });
  });

  it("FR-002 HTTP 429 → ProviderError with status, unchanged body and the provider's message", async () => {
    next = { status: 429, body: RATE_LIMIT_BODY };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const error = await adapter.call(request).catch((e) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.name).toBe("ProviderError");
    expect(error.status).toBe(429);
    expect(error.body).toEqual(RATE_LIMIT_BODY);
    expect(error.message).toBe("Rate limit reached");
  });

  it("FR-002 non-JSON error body is kept as text with a generic message", async () => {
    next = { status: 502, body: "Bad gateway" };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const error = await adapter.call(request).catch((e) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.status).toBe(502);
    expect(error.body).toBe("Bad gateway");
    expect(error.message).toBe("OpenAI returned HTTP 502");
  });

  it("FR-002 a network error propagates unchanged", async () => {
    await stub.close();
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const error = await adapter.call(request).catch((e) => e);
    expect(error).toBeInstanceOf(TypeError);
    expect(error).not.toBeInstanceOf(ProviderError);
    stub = await startStubProvider(() => next); // so afterEach can close something
  });
});
