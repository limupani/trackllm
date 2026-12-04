import http from "node:http";
import { describe, it, expect, afterEach, vi } from "vitest";
import { createTraceSender, DELIVERY_WARNING } from "../src/sender.js";
import { createChat } from "../src/client.js";
import { createOpenAIAdapter } from "../src/providers/openai.js";
import { startStubProvider, completion } from "./helpers/stub-provider.js";

const API_KEY = "k".repeat(32);
const SECRET_PROMPT = "user: my secret prompt 7f3a";
const SECRET_RESPONSE = "secret response text 9c1e";

const trace = {
  timestamp: "2026-12-05T09:30:00.123Z",
  provider: "openai",
  model: "model-a",
  prompt: SECRET_PROMPT,
  response: SECRET_RESPONSE,
  inputTokens: 12,
  outputTokens: 5,
  totalTokens: 17,
  costUsd: null,
  latencyMs: 820,
  status: "success",
  errorMessage: null,
};

/** Local stand-in for the Collector API. Replies `status` after `delayMs`. */
async function startStubCollector({ status = 201, delayMs = 0, port = 0 } = {}) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let text = "";
    req.on("data", (chunk) => (text += chunk));
    req.on("end", () => {
      requests.push({ method: req.method, url: req.url, headers: req.headers, body: JSON.parse(text) });
      setTimeout(() => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(status === 201 ? { id: "id-1" } : { error: { code: "X", message: "x" } }));
      }, delayMs);
    });
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    requests,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  };
}

/** A port with nothing listening on it. */
async function deadPort() {
  const server = http.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitFor(condition, timeoutMs = 10_000) {
  const end = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > end) throw new Error("waitFor timed out");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

function percentile95(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

const cleanups = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()();
});

async function collector(options) {
  const stub = await startStubCollector(options);
  cleanups.push(stub.close);
  return stub;
}

describe("createTraceSender delivery", () => {
  it("FR-008 posts the trace JSON to /api/ingest with X-TrackLLM-Key", async () => {
    const stub = await collector();
    const sender = createTraceSender({ collectorUrl: `${stub.url}/`, apiKey: API_KEY, logger: { warn: vi.fn() } });

    sender.send(trace);
    await waitFor(() => sender.pendingCount() === 0);

    expect(stub.requests).toHaveLength(1);
    const [received] = stub.requests;
    expect(received.method).toBe("POST");
    expect(received.url).toBe("/api/ingest");
    expect(received.headers["x-trackllm-key"]).toBe(API_KEY);
    expect(received.headers["content-type"]).toBe("application/json");
    expect(received.body).toEqual(trace);
  });

  it("FR-007 send() returns at once and counts the send in flight", async () => {
    const stub = await collector({ delayMs: 500 });
    const sender = createTraceSender({ collectorUrl: stub.url, apiKey: API_KEY, logger: { warn: vi.fn() } });

    const returned = sender.send(trace);
    expect(returned).toBeUndefined();
    expect(sender.pendingCount()).toBe(1);
    await waitFor(() => sender.pendingCount() === 0);
  });

  it("FR-007 pending drops back to 0 after 2xx, non-2xx, network error and time-out", async () => {
    const logger = { warn: vi.fn() };
    const ok = await collector();
    const rejecting = await collector({ status: 401 });
    const slow = await collector({ delayMs: 2000 });
    const dead = `http://127.0.0.1:${await deadPort()}`;

    for (const [url, timeoutMs] of [[ok.url, 3000], [rejecting.url, 3000], [dead, 3000], [slow.url, 100]]) {
      const sender = createTraceSender({ collectorUrl: url, apiKey: API_KEY, timeoutMs, logger });
      sender.send(trace);
      expect(sender.pendingCount()).toBe(1);
      await waitFor(() => sender.pendingCount() === 0);
    }
  });
});

describe("createTraceSender with a dead Collector", () => {
  it("NFR-013 a full queue of failed sends drains to 0, a new send then arrives, no unhandled rejection", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    cleanups.push(async () => process.off("unhandledRejection", unhandled));

    const port = await deadPort();
    const logger = { warn: vi.fn() };
    const sender = createTraceSender({ collectorUrl: `http://127.0.0.1:${port}`, apiKey: API_KEY, maxPending: 5, logger });

    for (let i = 0; i < 5; i += 1) sender.send(trace);
    expect(sender.pendingCount()).toBe(5);
    await waitFor(() => sender.pendingCount() === 0);
    await new Promise((resolve) => setImmediate(resolve));

    const stub = await collector({ port });
    sender.send(trace);
    await waitFor(() => sender.pendingCount() === 0);

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0].body).toEqual(trace);
    expect(unhandled).not.toHaveBeenCalled();
  }, 20_000);
});

describe("createTraceSender limits and warnings", () => {
  it("NFR-013 above maxPending traces are dropped with one warning and pending never grows", async () => {
    const stub = await collector({ delayMs: 300 });
    const logger = { warn: vi.fn() };
    const sender = createTraceSender({ collectorUrl: stub.url, apiKey: API_KEY, maxPending: 100, logger });

    for (let i = 0; i < 1000; i += 1) {
      sender.send(trace);
      expect(sender.pendingCount()).toBeLessThanOrEqual(100);
    }
    expect(sender.pendingCount()).toBe(100);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.warn.mock.calls[0][0]).toContain("dropped");

    await waitFor(() => sender.pendingCount() === 0);
    expect(stub.requests).toHaveLength(100);
  });

  it("NFR-013 failures log at most one warning per 30 seconds", () => {
    let clock = 0;
    const logger = { warn: vi.fn() };
    const sender = createTraceSender({
      collectorUrl: "http://127.0.0.1:1", apiKey: API_KEY, maxPending: 0, logger, now: () => clock,
    });

    sender.send(trace);
    clock = 29_999;
    sender.send(trace);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    clock = 30_000;
    sender.send(trace);
    expect(logger.warn).toHaveBeenCalledTimes(2);
  });

  it("NFR-013 warnings give reason and HTTP status but never prompt or response text", async () => {
    const rejecting = await collector({ status: 401 });
    const slow = await collector({ delayMs: 2000 });
    const dead = `http://127.0.0.1:${await deadPort()}`;
    const messages = [];
    const logger = { warn: (message) => messages.push(message) };

    const cases = [
      { collectorUrl: rejecting.url },
      { collectorUrl: slow.url, timeoutMs: 100 },
      { collectorUrl: dead },
      { collectorUrl: rejecting.url, maxPending: 0 },
    ];
    for (const options of cases) {
      const sender = createTraceSender({ apiKey: API_KEY, logger, ...options });
      sender.send(trace);
      await waitFor(() => sender.pendingCount() === 0);
    }
    const circular = { ...trace };
    circular.self = circular;
    createTraceSender({ collectorUrl: rejecting.url, apiKey: API_KEY, logger }).send(circular);

    expect(messages).toEqual([
      `${DELIVERY_WARNING} (HTTP 401)`,
      `${DELIVERY_WARNING} (timed out after 100 ms)`,
      `${DELIVERY_WARNING} (network error)`,
      `${DELIVERY_WARNING} (0 traces already in flight, trace dropped)`,
      `${DELIVERY_WARNING} (trace could not be sent)`,
    ]);
    for (const message of messages) {
      expect(message).not.toContain(SECRET_PROMPT);
      expect(message).not.toContain(SECRET_RESPONSE);
      expect(message).not.toContain(API_KEY);
    }
  }, 20_000);

  it("NFR-013 a logger that throws never reaches the caller", () => {
    const logger = { warn: () => { throw new Error("logger broken"); } };
    const sender = createTraceSender({ collectorUrl: "http://127.0.0.1:1", apiKey: API_KEY, maxPending: 0, logger });
    expect(() => sender.send(trace)).not.toThrow();
  });
});

describe("chat() with the real TraceSender", () => {
  const config = { provider: "openai", prices: {} };
  const request = { model: "model-a", messages: [{ role: "user", content: SECRET_PROMPT }] };

  async function provider() {
    const stub = await startStubProvider(() => ({ status: 200, body: completion() }));
    cleanups.push(stub.close);
    return createOpenAIAdapter({ apiKey: "sk-test", baseUrl: stub.baseUrl });
  }

  it("FR-007 with a Collector that waits 2 s, chat() resolves in under 300 ms", async () => {
    const stub = await collector({ delayMs: 2000 });
    const sender = createTraceSender({ collectorUrl: stub.url, apiKey: API_KEY, logger: { warn: vi.fn() } });
    const chat = createChat({ config, adapter: await provider(), sender, logger: { warn: vi.fn() } });

    const start = performance.now();
    const result = await chat(request);
    const elapsed = performance.now() - start;

    expect(result).toEqual(completion());
    expect(elapsed).toBeLessThan(300);
    expect(sender.pendingCount()).toBe(1);
    await waitFor(() => stub.requests.length === 1);
    expect(stub.requests[0].body.prompt).toBe(`user: ${SECRET_PROMPT}`);
  });

  it("NFR-013 with nothing on the Collector port, 50 chat() calls resolve and p95 extra delay is under 200 ms", async () => {
    const adapter = await provider();
    const providerTimes = [];
    const timedAdapter = {
      async call(req) {
        const start = performance.now();
        try {
          return await adapter.call(req);
        } finally {
          providerTimes.push(performance.now() - start);
        }
      },
    };
    const logger = { warn: vi.fn() };
    const sender = createTraceSender({ collectorUrl: `http://127.0.0.1:${await deadPort()}`, apiKey: API_KEY, logger });
    const chat = createChat({ config, adapter: timedAdapter, sender, logger });

    const extra = [];
    for (let i = 0; i < 50; i += 1) {
      const start = performance.now();
      const result = await chat(request);
      extra.push(performance.now() - start - providerTimes[i]);
      expect(result).toEqual(completion());
    }

    expect(extra).toHaveLength(50);
    expect(percentile95(extra)).toBeLessThan(200);
    await waitFor(() => sender.pendingCount() === 0);
    expect(logger.warn).toHaveBeenCalledTimes(1);
  }, 20_000);
});
