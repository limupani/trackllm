import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { loadRules } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";
import { createEvaluationRepository } from "../src/repositories/evaluation-repository.js";

const config = { port: 3000, databasePath: ":memory:", apiKey: "k".repeat(40), rules: loadRules() };

function makeTrace(overrides) {
  return {
    timestamp: "2026-12-01T10:00:00.000Z",
    receivedAt: "2026-12-01T10:00:01.000Z",
    provider: "openai",
    model: "gpt-b",
    prompt: "user: hello",
    response: "Hi.",
    inputTokens: 10,
    outputTokens: 2,
    totalTokens: 12,
    costUsd: 0.000012,
    latencyMs: 820,
    status: "success",
    errorMessage: null,
    ...overrides,
  };
}

// Valid v4 UUIDs: the route checks ids with z.uuid() (RFC 9562).
const FLAGGED = makeTrace({ id: "11111111-1111-4111-8111-111111111111" });
const ERROR = makeTrace({
  id: "22222222-2222-4222-8222-222222222222",
  model: "gpt-a",
  response: null,
  outputTokens: null,
  totalTokens: null,
  costUsd: null,
  status: "error",
  errorMessage: "Rate limit reached",
});
const NOT_EVALUATED = makeTrace({ id: "33333333-3333-4333-8333-333333333333" });
const UNKNOWN_ID = "44444444-4444-4444-8444-444444444444";

describe("GET /api/traces/:id and GET /api/models", () => {
  let db;
  let app;
  let evaluations;

  const getDetail = (id) => request(app).get(`/api/traces/${id}`);
  const addManualFlag = (traceId, note) =>
    db
      .prepare("INSERT INTO manual_flags (trace_id, note, flagged_at) VALUES (?, ?, ?)")
      .run(traceId, note, "2026-12-02T00:00:00.000Z");

  beforeEach(() => {
    db = openDatabase(":memory:");
    app = createApp({ db, config });
    evaluations = createEvaluationRepository(db);
    const traces = createTraceRepository(db);
    for (const trace of [FLAGGED, ERROR, NOT_EVALUATED]) traces.insert(trace);
    evaluations.save({
      traceId: FLAGGED.id,
      rulesFlagged: true,
      failedRules: ["too_short"],
      evaluatedAt: "2026-12-01T10:00:02.000Z",
    });
    evaluations.save({
      traceId: ERROR.id,
      rulesFlagged: false,
      failedRules: null,
      evaluatedAt: "2026-12-01T10:00:02.000Z",
    });
  });
  afterEach(() => closeDatabase(db));

  describe("GET /api/traces/:id (FR-039, FR-040)", () => {
    it("FR-039 FR-040 returns every field of a flagged trace, failedRules as an array and flagged: true", async () => {
      const res = await getDetail(FLAGGED.id);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        ...FLAGGED,
        evaluation: {
          rulesFlagged: true,
          failedRules: ["too_short"],
          evaluatedAt: "2026-12-01T10:00:02.000Z",
          judgeState: "not_scored",
          judgeScore: null,
          judgeExplanation: null,
          judgeModel: null,
        },
        manualFlag: null,
        flagged: true,
      });
    });

    it("FR-039 an error trace has response: null and its errorMessage", async () => {
      const res = await getDetail(ERROR.id);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("error");
      expect(res.body.response).toBeNull();
      expect(res.body.errorMessage).toBe("Rate limit reached");
    });

    it("FR-040 an evaluated trace with no failed rules has failedRules [] and flagged: false", async () => {
      const res = await getDetail(ERROR.id);
      expect(res.body.evaluation.rulesFlagged).toBe(false);
      expect(res.body.evaluation.failedRules).toEqual([]);
      expect(res.body.flagged).toBe(false);
    });

    it("FR-040 before evaluation ran, evaluation is null and the trace is not flagged", async () => {
      const res = await getDetail(NOT_EVALUATED.id);
      expect(res.status).toBe(200);
      expect(res.body.evaluation).toBeNull();
      expect(res.body.manualFlag).toBeNull();
      expect(res.body.flagged).toBe(false);
    });

    it("FR-040 a manual flag is returned with its note and makes the trace flagged (BR-03)", async () => {
      addManualFlag(NOT_EVALUATED.id, "Wrong answer");
      const res = await getDetail(NOT_EVALUATED.id);
      expect(res.body.manualFlag).toEqual({ note: "Wrong answer", flaggedAt: "2026-12-02T00:00:00.000Z" });
      expect(res.body.flagged).toBe(true);
    });

    it("FR-040 a manual flag without a note returns note: null", async () => {
      addManualFlag(ERROR.id, null);
      const res = await getDetail(ERROR.id);
      expect(res.body.manualFlag).toEqual({ note: null, flaggedAt: "2026-12-02T00:00:00.000Z" });
      expect(res.body.flagged).toBe(true);
    });

    it("FR-039 an unknown id returns 404 NOT_FOUND", async () => {
      const res = await getDetail(UNKNOWN_ID);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("FR-039 a malformed id returns 400 VALIDATION_ERROR naming the id", async () => {
      for (const id of ["not-a-uuid", "1234", "aaaaaaaa-0000-0000-0000-000000000000", "' OR 1=1 --"]) {
        const res = await getDetail(encodeURIComponent(id));
        expect(res.status, id).toBe(400);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
        expect(res.body.error.details).toEqual([{ field: "id", issue: expect.any(String) }]);
      }
    });
  });

  describe("GET /api/models (FR-029)", () => {
    it("FR-029 returns distinct model names, sorted", async () => {
      const res = await request(app).get("/api/models");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ models: ["gpt-a", "gpt-b"] });
    });

    it("FR-029 returns an empty list when there are no traces", async () => {
      const emptyDb = openDatabase(":memory:");
      const res = await request(createApp({ db: emptyDb, config })).get("/api/models");
      closeDatabase(emptyDb);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ models: [] });
    });
  });
});
