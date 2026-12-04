import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";
import { loadRules } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";
import { createEvaluationRepository } from "../src/repositories/evaluation-repository.js";
import { createEvaluationService } from "../src/services/evaluation-service.js";
import { createIngestService } from "../src/services/ingest-service.js";
import { errorKeyword } from "../src/evaluation/rules/error-keyword.js";
import { logger } from "../src/lib/logger.js";

const readJson = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const sample = readJson("sample-trace.json");
const fixtures = readJson("responses.json");
const settings = loadRules();
const API_KEY = "k".repeat(40);
const nextTick = () => new Promise((resolve) => setImmediate(resolve));

describe("rule settings (D9)", () => {
  it("T08 loads server/config/rules.json", () => {
    expect(settings.minResponseLength).toBe(20);
    expect(settings.errorKeywords).toContain("something went wrong");
  });

  it("T08 rejects invalid rule settings", () => {
    const path = join(mkdtempSync(join(tmpdir(), "trackllm-rules-")), "rules.json");
    writeFileSync(path, JSON.stringify({ minResponseLength: -1, errorKeywords: [""] }));
    expect(() => loadRules(path)).toThrow(/Invalid rule settings: minResponseLength.*errorKeywords/);
  });

  it("T08 fixtures hold at least 10 good and 10 bad responses", () => {
    expect(fixtures.good.length).toBeGreaterThanOrEqual(10);
    expect(fixtures.bad.length).toBeGreaterThanOrEqual(10);
  });
});

describe("EvaluationService", () => {
  let db;
  let traces;
  let results;
  let service;
  const store = (fields = {}) => {
    const id = randomUUID();
    traces.insert({ ...sample, ...fields, id, receivedAt: new Date().toISOString() });
    return id;
  };
  const rawRow = (id) => db.prepare("SELECT * FROM evaluation_results WHERE trace_id = ?").get(id);

  beforeEach(() => {
    db = openDatabase(":memory:");
    traces = createTraceRepository(db);
    results = createEvaluationRepository(db);
    service = createEvaluationService({ traceRepository: traces, evaluationRepository: results, settings });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    closeDatabase(db);
  });

  it.each(fixtures.good)("FR-016 FR-017 FR-018 good response passes: $description", ({ response }) => {
    const id = store({ response });
    service.evaluate(id);
    expect(results.findByTraceId(id)).toMatchObject({ rulesFlagged: false, failedRules: null });
  });

  it.each(fixtures.bad)("FR-016 FR-017 FR-018 bad response fails $expected: $description", ({ response, expected }) => {
    const id = store({ response });
    service.evaluate(id);
    expect(results.findByTraceId(id)).toMatchObject({ rulesFlagged: true, failedRules: expected });
  });

  it("FR-017 uses the configured minimum length", () => {
    const strict = createEvaluationService({
      traceRepository: traces,
      evaluationRepository: results,
      settings: { minResponseLength: 5, errorKeywords: [] },
    });
    const short = store({ response: "Four" });
    const exact = store({ response: "Five!" });
    strict.evaluate(short);
    strict.evaluate(exact);
    expect(results.findByTraceId(short).failedRules).toEqual(["too_short"]);
    expect(results.findByTraceId(exact).failedRules).toBeNull();
  });

  it("FR-016 FR-017 an empty response counts once, not also as too short", () => {
    const id = store({ response: "  " });
    service.evaluate(id);
    expect(results.findByTraceId(id).failedRules).toEqual(["empty_response"]);
  });

  it("FR-019 stores two failures together, in rule order", () => {
    const id = store({ response: "An error occurred." });
    service.evaluate(id);
    expect(rawRow(id).failed_rules).toBe('["too_short","error_keyword"]');
  });

  it("FR-019 skips the checks for an error trace but still writes a row with no failures", () => {
    const id = store({ status: "error", response: null, errorMessage: "provider time-out" });
    service.evaluate(id);
    const row = rawRow(id);
    expect(row.rules_flagged).toBe(0);
    expect(row.failed_rules).toBeNull();
    expect(Number.isNaN(Date.parse(row.evaluated_at))).toBe(false);
  });

  it("FR-020 sets rules_flagged = 1 when any rule failed, 0 when none did", () => {
    const bad = store({ response: "Yes." });
    const good = store();
    service.evaluate(bad);
    service.evaluate(good);
    expect(rawRow(bad).rules_flagged).toBe(1);
    expect(rawRow(good).rules_flagged).toBe(0);
  });

  it("T08 keeps at most one evaluation row per trace: a second run replaces the first", () => {
    const id = store({ response: "Yes." });
    service.evaluate(id);
    const lenient = createEvaluationService({
      traceRepository: traces,
      evaluationRepository: results,
      settings: { minResponseLength: 1, errorKeywords: [] },
    });
    lenient.evaluate(id);
    const count = db.prepare("SELECT COUNT(*) AS n FROM evaluation_results WHERE trace_id = ?").get(id).n;
    expect(count).toBe(1);
    expect(results.findByTraceId(id)).toMatchObject({ rulesFlagged: false, failedRules: null });
  });

  it("NFR-014 a throwing rule is logged with the trace id only and stores no result", () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    vi.spyOn(errorKeyword, "check").mockImplementation(() => {
      throw new Error(`rule broke on: ${sample.response}`);
    });
    const id = store();
    expect(() => service.evaluate(id)).not.toThrow();
    expect(rawRow(id)).toBeUndefined();
    expect(errorSpy).toHaveBeenCalledWith("evaluation failed", { traceId: id });
  });

  it("NFR-014 an unknown trace id is logged, not thrown", () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    expect(() => service.evaluate("no-such-id")).not.toThrow();
    expect(errorSpy).toHaveBeenCalledWith("evaluation failed", { traceId: "no-such-id" });
  });
});

describe("evaluation after ingest (D8)", () => {
  let db;
  let app;
  const post = (body) => request(app).post("/api/ingest").set("X-TrackLLM-Key", API_KEY).send(body);

  beforeEach(() => {
    db = openDatabase(":memory:");
    app = createApp({ db, config: { port: 3000, databasePath: ":memory:", apiKey: API_KEY, rules: settings } });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    closeDatabase(db);
  });

  it("NFR-004 the ingest call returns before the evaluation runs", async () => {
    const traceRepository = createTraceRepository(db);
    const evaluationRepository = createEvaluationRepository(db);
    const evaluation = createEvaluationService({ traceRepository, evaluationRepository, settings });
    const ingest = createIngestService({ traceRepository, onStored: (id) => evaluation.evaluate(id) });

    const id = ingest.ingest({ ...sample, response: "Yes." });
    expect(evaluationRepository.findByTraceId(id)).toBeNull();
    await nextTick();
    expect(evaluationRepository.findByTraceId(id)).toMatchObject({ rulesFlagged: true, failedRules: ["too_short"] });
  });

  it("FR-019 POST /api/ingest stores a rule result for the new trace", async () => {
    const res = await post({ ...sample, response: "Something went wrong." });
    expect(res.status).toBe(201);
    await nextTick();
    const result = createEvaluationRepository(db).findByTraceId(res.body.id);
    expect(result).toMatchObject({ rulesFlagged: true, failedRules: ["error_keyword"] });
  });

  it("NFR-014 a rule that throws leaves the trace stored and the 201 unchanged", async () => {
    vi.spyOn(logger, "error").mockImplementation(() => {});
    vi.spyOn(errorKeyword, "check").mockImplementation(() => {
      throw new Error("forced failure");
    });
    const res = await post(sample);
    await nextTick();
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect(createTraceRepository(db).findById(res.body.id)).not.toBeNull();
    expect(createEvaluationRepository(db).findByTraceId(res.body.id)).toBeNull();
    expect(logger.error).toHaveBeenCalledWith("evaluation failed", { traceId: res.body.id });
  });
});
