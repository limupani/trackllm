import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { loadRules } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";
import { createEvaluationRepository } from "../src/repositories/evaluation-repository.js";
import { preview } from "../src/services/trace-service.js";

const config = { port: 3000, databasePath: ":memory:", apiKey: "k".repeat(40), rules: loadRules() };

function makeTrace(overrides) {
  return {
    timestamp: "2026-12-01T10:00:00.000Z",
    receivedAt: "2026-12-05T00:00:00.000Z",
    provider: "openai",
    model: "gpt-a",
    prompt: "user: hello",
    response: "Hello, how can I help you today?",
    inputTokens: 10,
    outputTokens: 20,
    totalTokens: 30,
    costUsd: 0.001,
    latencyMs: 100,
    status: "success",
    errorMessage: null,
    ...overrides,
  };
}

// Four traces, one per day, chosen so every filter splits them differently.
const A = makeTrace({ id: "aaaaaaaa-0000-0000-0000-000000000000", prompt: "user: I want a refund", response: "Sure." });
const B = makeTrace({
  id: "bbbbbbbb-0000-0000-0000-000000000000",
  timestamp: "2026-12-02T10:00:00.000Z",
  model: "gpt-b",
  response: "Your REFUND is on its way.",
  costUsd: 0.005,
  latencyMs: 500,
});
const C = makeTrace({
  id: "cccccccc-0000-0000-0000-000000000000",
  timestamp: "2026-12-03T10:00:00.000Z",
  response: null,
  outputTokens: null,
  totalTokens: null,
  costUsd: null,
  latencyMs: 900,
  status: "error",
  errorMessage: "Rate limit reached",
});
const D = makeTrace({
  id: "dddddddd-0000-0000-0000-000000000000",
  timestamp: "2026-12-04T10:00:00.000Z",
  model: "gpt-b",
  prompt: "user: 50% off_now",
  response: "That offer is not available any more.",
  costUsd: 0.01,
  latencyMs: 2000,
});

describe("GET /api/traces", () => {
  let db;
  let app;

  const get = (query = "") => request(app).get(`/api/traces${query}`);
  const ids = (res) => res.body.items.map((item) => item.id);
  const addManualFlag = (traceId) =>
    db
      .prepare("INSERT INTO manual_flags (trace_id, note, flagged_at) VALUES (?, ?, ?)")
      .run(traceId, "Wrong answer", "2026-12-05T00:00:00.000Z");
  const expectFieldError = (res, field) => {
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.map((detail) => detail.field)).toContain(field);
  };

  beforeEach(() => {
    db = openDatabase(":memory:");
    app = createApp({ db, config });
    const traces = createTraceRepository(db);
    const evaluations = createEvaluationRepository(db);
    for (const trace of [A, B, C, D]) traces.insert(trace);
    // A: flagged by rules. B: evaluated, not flagged. C: no evaluation, manual flag. D: not evaluated yet.
    evaluations.save({ traceId: A.id, rulesFlagged: true, failedRules: ["too_short"], evaluatedAt: A.receivedAt });
    evaluations.save({ traceId: B.id, rulesFlagged: false, failedRules: null, evaluatedAt: B.receivedAt });
    addManualFlag(C.id);
  });
  afterEach(() => closeDatabase(db));

  describe("filters (FR-029 to FR-033)", () => {
    it("FR-029 filters by model", async () => {
      const res = await get("?model=gpt-a");
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual([C.id, A.id]);
    });

    it("FR-030 filters by a date range including both ends", async () => {
      const res = await get("?from=2026-12-02T10:00:00Z&to=2026-12-03T10:00:00Z");
      expect(ids(res)).toEqual([C.id, B.id]);
    });

    it("FR-030 accepts a date-time with an offset and compares it as UTC", async () => {
      // 15:00 at +05:00 is 10:00 UTC, the exact timestamp of B.
      const res = await get(`?to=${encodeURIComponent("2026-12-02T15:00:00+05:00")}`);
      expect(ids(res)).toEqual([B.id, A.id]);
    });

    it("FR-031 filters by a cost range and leaves out traces without a cost", async () => {
      expect(ids(await get("?minCost=0.005"))).toEqual([D.id, B.id]);
      expect(ids(await get("?maxCost=0.005"))).toEqual([B.id, A.id]);
      expect(ids(await get("?minCost=0&maxCost=1"))).toEqual([D.id, B.id, A.id]);
    });

    it("FR-032 filters by a latency range, inclusive", async () => {
      const res = await get("?minLatency=500&maxLatency=900");
      expect(ids(res)).toEqual([C.id, B.id]);
    });

    it("FR-033 filters by status", async () => {
      expect(ids(await get("?status=error"))).toEqual([C.id]);
      expect(ids(await get("?status=success"))).toEqual([D.id, B.id, A.id]);
    });

    it("FR-033 flagged=true returns traces flagged by rules or by hand (BR-03)", async () => {
      const res = await get("?flagged=true");
      expect(ids(res)).toEqual([C.id, A.id]);
      expect(res.body.items.every((item) => item.flagged === true)).toBe(true);
    });

    it("FR-033 flagged=false includes a trace with no evaluation row yet", async () => {
      const res = await get("?flagged=false");
      expect(ids(res)).toEqual([D.id, B.id]);
      expect(res.body.items.every((item) => item.flagged === false)).toBe(true);
    });

    it("FR-033 a trace flagged by rules and by hand appears once and is counted once", async () => {
      addManualFlag(A.id);
      const res = await get("?flagged=true");
      expect(ids(res)).toEqual([C.id, A.id]);
      expect(res.body.total).toBe(2);
      expect((await get()).body.total).toBe(4);
    });

    it("FR-033 the schema allows only one manual flag per trace", () => {
      expect(() => addManualFlag(C.id)).toThrow(/UNIQUE constraint failed: manual_flags.trace_id/);
    });

    it("FR-033 rejects a flagged value other than true or false", async () => {
      expectFieldError(await get("?flagged=yes"), "flagged");
      expectFieldError(await get("?status=failed"), "status");
    });
  });

  describe("text search (FR-034)", () => {
    it("FR-034 finds REFUND in a prompt and in a response, ignoring case", async () => {
      const res = await get("?q=REFUND");
      expect(ids(res)).toEqual([B.id, A.id]);
    });

    it("FR-034 treats % and _ in the search text as plain characters", async () => {
      expect(ids(await get(`?q=${encodeURIComponent("%")}`))).toEqual([D.id]);
      expect(ids(await get("?q=_"))).toEqual([D.id]);
      expect(ids(await get(`?q=${encodeURIComponent("50%_")}`))).toEqual([]);
      expect(ids(await get(`?q=${encodeURIComponent("\\")}`))).toEqual([]);
    });

    it("FR-034 rejects empty search text and text over 200 characters", async () => {
      expectFieldError(await get("?q="), "q");
      expectFieldError(await get(`?q=${"x".repeat(201)}`), "q");
      expect((await get(`?q=${"x".repeat(200)}`)).status).toBe(200);
    });
  });

  describe("combined filters (FR-035)", () => {
    it("FR-035 returns only traces matching both a model filter and search text", async () => {
      expect(ids(await get("?model=gpt-a&q=refund"))).toEqual([A.id]);
      expect(ids(await get("?model=gpt-b&status=error"))).toEqual([]);
    });
  });

  describe("order and paging (FR-036, D11)", () => {
    it("FR-036 returns newest first with the total and default paging", async () => {
      const res = await get();
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual([D.id, C.id, B.id, A.id]);
      expect(res.body).toMatchObject({ total: 4, page: 1, pageSize: 25 });
    });

    it("FR-036 page 2 returns the next rows and the same total", async () => {
      expect(ids(await get("?pageSize=2&page=1"))).toEqual([D.id, C.id]);
      const res = await get("?pageSize=2&page=2");
      expect(ids(res)).toEqual([B.id, A.id]);
      expect(res.body).toMatchObject({ total: 4, page: 2, pageSize: 2 });
    });

    it("FR-036 orders traces with the same timestamp by id, newest id first", async () => {
      const twin = makeTrace({ id: "eeeeeeee-0000-0000-0000-000000000000", timestamp: D.timestamp });
      createTraceRepository(db).insert(twin);
      expect(ids(await get("?pageSize=2"))).toEqual([twin.id, D.id]);
    });

    it("FR-036 rejects pageSize over 100 and page below 1", async () => {
      expectFieldError(await get("?pageSize=101"), "pageSize");
      expectFieldError(await get("?page=0"), "page");
      expect((await get("?pageSize=100")).status).toBe(200);
    });
  });

  describe("range checks", () => {
    it("FR-031 FR-032 rejects a minimum greater than its maximum", async () => {
      expectFieldError(await get("?minCost=2&maxCost=1"), "minCost");
      expectFieldError(await get("?minLatency=900&maxLatency=100"), "minLatency");
    });

    it("FR-030 rejects from after to", async () => {
      expectFieldError(await get("?from=2026-12-04T00:00:00Z&to=2026-12-01T00:00:00Z"), "from");
      expectFieldError(await get("?from=yesterday"), "from");
    });

    it("FR-031 rejects a cost that is not a number", async () => {
      expectFieldError(await get("?minCost=cheap"), "minCost");
    });
  });

  describe("list items and safety", () => {
    it("FR-036 returns the contract's item fields with previews", async () => {
      const res = await get("?status=error");
      expect(res.body.items[0]).toEqual({
        id: C.id,
        timestamp: C.timestamp,
        model: "gpt-a",
        promptPreview: "user: hello",
        responsePreview: null,
        latencyMs: 900,
        costUsd: null,
        totalTokens: null,
        status: "error",
        flagged: true,
        judgeScore: null,
      });
    });

    it("FR-036 cuts previews at 120 characters and adds an ellipsis", () => {
      expect(preview("x".repeat(120))).toBe("x".repeat(120));
      expect(preview("x".repeat(121))).toBe(`${"x".repeat(120)}…`);
      expect(preview(null)).toBeNull();
    });

    it("T09 a search for ' OR 1=1 -- returns no rows and no error", async () => {
      const injection = encodeURIComponent("' OR 1=1 --");
      for (const res of [await get(`?q=${injection}`), await get(`?model=${injection}`)]) {
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ items: [], total: 0 });
      }
      expect((await get()).body.total).toBe(4);
    });

    it("T09 ignores unknown query parameters", async () => {
      const res = await get("?foo=bar&model=gpt-b");
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual([D.id, B.id]);
    });
  });
});

describe("NFR-002 first check", () => {
  it("NFR-002 a filtered search over 10,000 traces returns its first page within 2 seconds", () => {
    const db = openDatabase(":memory:");
    try {
      const traces = createTraceRepository(db);
      db.transaction(() => {
        for (let i = 0; i < 10_000; i += 1) {
          traces.insert(
            makeTrace({
              id: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`,
              timestamp: new Date(Date.UTC(2026, 11, 1) + i * 60_000).toISOString(),
              model: i % 2 === 0 ? "gpt-a" : "gpt-b",
              prompt: `user: question number ${i} about a refund`,
              latencyMs: i % 3000,
              status: i % 10 === 0 ? "error" : "success",
            }),
          );
        }
      })();

      const started = performance.now();
      const { rows, total } = traces.search(
        { model: "gpt-a", status: "success", q: "refund", minLatency: 100, flagged: false },
        { limit: 25, offset: 0 },
      );
      const elapsedMs = performance.now() - started;

      expect(rows).toHaveLength(25);
      expect(total).toBeGreaterThan(1000);
      expect(elapsedMs).toBeLessThan(2000);
    } finally {
      closeDatabase(db);
    }
  });
});
