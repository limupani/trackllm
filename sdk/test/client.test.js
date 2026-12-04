import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createChat, STREAM_NOT_SUPPORTED, TRACE_FAILED_WARNING } from "../src/client.js";
import { createOpenAIAdapter } from "../src/providers/openai.js";
import { ProviderError } from "../src/errors.js";
import { startStubProvider, completion, RATE_LIMIT_BODY } from "./helpers/stub-provider.js";

const config = {
  provider: "openai",
  prices: { "model-a": { inputPerMillion: 1, outputPerMillion: 2 } },
};
const request = { model: "model-a", messages: [{ role: "user", content: "Say hello." }] };

function recordingSender() {
  const traces = [];
  return { traces, send: (trace) => traces.push(trace) };
}

describe("chat() through the OpenAI adapter and a stub provider", () => {
  let stub;
  let next;
  let sender;
  let logger;
  let chat;

  beforeEach(async () => {
    next = () => ({ status: 200, body: completion() });
    stub = await startStubProvider((received) => next(received));
    sender = recordingSender();
    logger = { warn: vi.fn() };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    chat = createChat({ config, adapter, sender, logger });
  });
  afterEach(() => stub.close());

  it("FR-001 FR-010 posts to /chat/completions on the stub with the bearer key", async () => {
    await chat(request);
    expect(stub.requests[0].url).toBe("/v1/chat/completions");
    expect(stub.requests[0].headers.authorization).toBe("Bearer sk-test");
    expect(stub.requests[0].body).toEqual(request);
  });

  it("NFR-005 returned value deep-equals the stub's JSON", async () => {
    const result = await chat(request);
    expect(result).toEqual(completion());
  });

  it("NFR-005 FR-002 50 calls, half of them failing, all come back identical to the stub's answer", async () => {
    next = (received) => {
      const n = received.body.messages[0].content;
      return n % 2 === 0
        ? { status: 200, body: completion({ id: `chatcmpl-${n}` }) }
        : { status: 429, body: { error: { message: `limit ${n}`, type: "requests" } } };
    };
    for (let n = 0; n < 50; n += 1) {
      const call = chat({ model: "model-a", messages: [{ role: "user", content: n }] });
      if (n % 2 === 0) {
        await expect(call).resolves.toEqual(completion({ id: `chatcmpl-${n}` }));
      } else {
        const error = await call.catch((e) => e);
        expect(error).toBeInstanceOf(ProviderError);
        expect(error.status).toBe(429);
        expect(error.body).toEqual({ error: { message: `limit ${n}`, type: "requests" } });
      }
    }
    expect(sender.traces).toHaveLength(50);
  });

  it("FR-002 stub returns 429 → chat() rejects with ProviderError, status 429, body unchanged", async () => {
    next = () => ({ status: 429, body: RATE_LIMIT_BODY });
    const error = await chat(request).catch((e) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.status).toBe(429);
    expect(error.body).toEqual(RATE_LIMIT_BODY);
  });

  it("FR-006 a provider error still hands an error trace to the sender before rejecting", async () => {
    next = () => ({ status: 429, body: RATE_LIMIT_BODY });
    await chat(request).catch(() => {});
    expect(sender.traces).toHaveLength(1);
    expect(sender.traces[0]).toMatchObject({
      status: "error",
      errorMessage: "Rate limit reached",
      model: "model-a",
      response: null,
    });
  });

  it("FR-002 FR-006 a network error is rethrown unchanged and traced", async () => {
    await stub.close();
    const error = await chat(request).catch((e) => e);
    expect(error).toBeInstanceOf(TypeError);
    expect(sender.traces[0]).toMatchObject({ status: "error", errorMessage: error.message });
    stub = await startStubProvider(() => next());
  });

  it("FR-003 FR-004 the trace handed to the sender has latency and token counts", async () => {
    next = () => ({ status: 200, body: completion({ model: "model-a" }) });
    await chat(request);
    expect(sender.traces).toHaveLength(1);
    const [trace] = sender.traces;
    expect(Number.isInteger(trace.latencyMs)).toBe(true);
    expect(trace.latencyMs).toBeGreaterThanOrEqual(0);
    expect(trace).toMatchObject({
      provider: "openai",
      model: "model-a",
      prompt: "user: Say hello.",
      response: "Hello there, nice day.",
      inputTokens: 12,
      outputTokens: 5,
      totalTokens: 17,
      costUsd: 0.000022,
      status: "success",
    });
    expect(Number.isNaN(Date.parse(trace.timestamp))).toBe(false);
  });

  it("FR-003 latency covers the provider's response time", async () => {
    const slowAdapter = {
      call: async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
        return { raw: {}, text: "ok", model: "model-a", inputTokens: 1, outputTokens: 1, totalTokens: 2 };
      },
    };
    await createChat({ config, adapter: slowAdapter, sender, logger })(request);
    expect(sender.traces[0].latencyMs).toBeGreaterThanOrEqual(55);
  });

  it("NFR-009 the provider key never appears in the trace", async () => {
    await chat(request);
    expect(JSON.stringify(sender.traces[0])).not.toContain("sk-test");
  });

  it("T05 a sender whose send throws does not change the result of chat()", async () => {
    const throwing = { send: () => { throw new Error("collector down"); } };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const result = await createChat({ config, adapter, sender: throwing, logger })(request);
    expect(result).toEqual(completion());
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(TRACE_FAILED_WARNING);
  });

  it("T05 a sender whose send rejects does not change the result of chat()", async () => {
    const rejecting = { send: () => Promise.reject(new Error("collector down")) };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const result = await createChat({ config, adapter, sender: rejecting, logger })(request);
    expect(result).toEqual(completion());
    await new Promise((resolve) => setImmediate(resolve));
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  it("FR-002 a sender that throws does not replace the provider's error", async () => {
    next = () => ({ status: 429, body: RATE_LIMIT_BODY });
    const throwing = { send: () => { throw new Error("collector down"); } };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    const error = await createChat({ config, adapter, sender: throwing, logger })(request).catch((e) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.status).toBe(429);
  });

  it("T05 the tracing warning never contains prompt or response text", async () => {
    const throwing = { send: () => { throw new Error("Say hello."); } };
    const adapter = createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
    await createChat({ config, adapter, sender: throwing, logger })(request);
    const logged = logger.warn.mock.calls.flat().join(" ");
    expect(logged).not.toContain("Say hello.");
    expect(logged).not.toContain("Hello there");
  });

  it("T05 stream: true is rejected with a clear message and nothing is sent", async () => {
    const error = await chat({ ...request, stream: true }).catch((e) => e);
    expect(error).toBeInstanceOf(TypeError);
    expect(error.message).toBe(STREAM_NOT_SUPPORTED);
    expect(error.message).toMatch(/stream: true is not supported/);
    expect(stub.requests).toHaveLength(0);
    expect(sender.traces).toHaveLength(0);
  });
});

describe("NFR-020 a second provider needs no change to client.js or trace-builder.js", () => {
  // A made-up provider with its own response layout; only its adapter knows that layout.
  function createStubAdapter() {
    return {
      async call(request) {
        if (request.model === "broken") {
          throw Object.assign(new Error("Quota exhausted"), { status: 402, body: { reason: "quota" } });
        }
        const raw = { output: { words: "Hi from stub" }, meta: { used: { in: 3, out: 4 } }, engine: "stub-1" };
        return { raw, text: raw.output.words, model: raw.engine, inputTokens: 3, outputTokens: 4, totalTokens: 7 };
      },
    };
  }

  const stubConfig = { provider: "stub", prices: { "stub-1": { inputPerMillion: 1, outputPerMillion: 1 } } };

  it("NFR-020 a stub adapter's response is returned and traced with neutral fields", async () => {
    const sender = recordingSender();
    const chat = createChat({ config: stubConfig, adapter: createStubAdapter(), sender });
    const result = await chat({ model: "stub", messages: [{ role: "user", content: "Hi" }] });
    expect(result).toEqual({ output: { words: "Hi from stub" }, meta: { used: { in: 3, out: 4 } }, engine: "stub-1" });
    expect(sender.traces[0]).toMatchObject({
      provider: "stub",
      model: "stub-1",
      response: "Hi from stub",
      inputTokens: 3,
      outputTokens: 4,
      totalTokens: 7,
      costUsd: 0.000007,
      status: "success",
    });
  });

  it("NFR-020 a stub adapter's error is rethrown unchanged and traced with its message", async () => {
    const sender = recordingSender();
    const chat = createChat({ config: stubConfig, adapter: createStubAdapter(), sender });
    const error = await chat({ model: "broken", messages: [] }).catch((e) => e);
    expect(error.message).toBe("Quota exhausted");
    expect(error.body).toEqual({ reason: "quota" });
    expect(sender.traces[0]).toMatchObject({ provider: "stub", status: "error", errorMessage: "Quota exhausted" });
  });
});
