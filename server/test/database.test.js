import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";

function sampleTrace(overrides = {}) {
  return {
    id: "3f1c2a9e-0b7d-4c55-9a51-2f0e6b8d1a01",
    timestamp: "2026-12-05T09:30:00.123Z",
    receivedAt: "2026-12-05T09:30:01.456Z",
    provider: "openai",
    model: "test-model",
    prompt: "user: Hello",
    response: "assistant: Hi there",
    inputTokens: 5,
    outputTokens: 3,
    totalTokens: 8,
    costUsd: 0.00001234,
    latencyMs: 812,
    status: "success",
    errorMessage: null,
    ...overrides,
  };
}

describe("openDatabase", () => {
  let db;
  beforeEach(() => {
    db = openDatabase(":memory:");
  });
  afterEach(() => closeDatabase(db));

  it("T02 creates all 5 tables and the indexes", () => {
    const names = (type) =>
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = ? AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all(type)
        .map((row) => row.name);

    expect(names("table")).toEqual([
      "evaluation_results",
      "login_attempts",
      "manual_flags",
      "sessions",
      "traces",
    ]);
    expect(names("index")).toEqual([
      "idx_eval_flagged",
      "idx_login_attempts_time",
      "idx_sessions_activity",
      "idx_traces_cost",
      "idx_traces_latency",
      "idx_traces_model",
      "idx_traces_status",
      "idx_traces_timestamp",
    ]);
  });

  it("T02 turns on foreign keys", () => {
    expect(db.pragma("foreign_keys", { simple: true })).toBe(1);
  });

  it("NFR-024 schema avoids SQLite-only syntax", () => {
    const sql = readFileSync(new URL("../src/db/schema.sql", import.meta.url), "utf8");
    expect(sql).not.toMatch(/AUTOINCREMENT|WITHOUT ROWID/i);
  });
});

describe("TraceRepository", () => {
  let db;
  let traces;
  beforeEach(() => {
    db = openDatabase(":memory:");
    traces = createTraceRepository(db);
  });
  afterEach(() => closeDatabase(db));

  it("FR-014 insert then findById returns the same trace with camelCase fields", () => {
    const trace = sampleTrace();
    traces.insert(trace);
    expect(traces.findById(trace.id)).toEqual(trace);
  });

  it("FR-014 keeps nulls for an error trace", () => {
    const trace = sampleTrace({
      response: null,
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
      costUsd: null,
      status: "error",
      errorMessage: "Provider timed out",
    });
    traces.insert(trace);
    expect(traces.findById(trace.id)).toEqual(trace);
  });

  it("FR-014 inserting the same id twice throws", () => {
    traces.insert(sampleTrace());
    expect(() => traces.insert(sampleTrace())).toThrow(/UNIQUE|PRIMARY KEY/);
  });

  it("FR-014 findById returns null for an unknown id", () => {
    expect(traces.findById("no-such-id")).toBeNull();
  });
});

describe("file database", () => {
  let folder;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "trackllm-"));
  });
  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  it("FR-015 a stored trace survives close and reopen", () => {
    const path = join(folder, "nested", "trackllm.db");
    const trace = sampleTrace();

    const first = openDatabase(path);
    expect(first.pragma("journal_mode", { simple: true })).toBe("wal");
    createTraceRepository(first).insert(trace);
    closeDatabase(first);

    const second = openDatabase(path);
    expect(createTraceRepository(second).findById(trace.id)).toEqual(trace);
    closeDatabase(second);
  });
});
