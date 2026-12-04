import { describe, it, expect, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";
import {
  DEFAULT_COUNT,
  MAX_COUNT,
  SEED_PRICES,
  anchorTime,
  assertFileDatabase,
  generateTraces,
  parseSeedArgs,
  seedDatabase,
} from "../scripts/seed.js";

const SCRIPT = fileURLToPath(new URL("../scripts/seed.js", import.meta.url));
const settings = loadRules();
const ANCHOR = new Date("2026-12-05T10:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

const openDbs = [];
const tempDirs = [];
afterEach(() => {
  openDbs.splice(0).forEach(closeDatabase);
  tempDirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true }));
});

function memoryDb() {
  const db = openDatabase(":memory:");
  openDbs.push(db);
  return db;
}

function tempDbPath() {
  const dir = mkdtempSync(join(tmpdir(), "trackllm-seed-"));
  tempDirs.push(dir);
  return join(dir, "seed.db");
}

// The CLI runs without ../.env, with only the variables it needs.
function runSeed(databasePath, args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, DATABASE_PATH: databasePath, TRACKLLM_API_KEY: "k".repeat(40) },
    encoding: "utf8",
  });
}

function readAll(databasePath) {
  const db = openDatabase(databasePath);
  try {
    return db
      .prepare(
        `SELECT t.timestamp, t.received_at, t.model, t.prompt, t.response, t.input_tokens, t.output_tokens,
                t.total_tokens, t.cost_usd, t.latency_ms, t.status, t.error_message, e.rules_flagged, e.failed_rules
         FROM traces t LEFT JOIN evaluation_results e ON e.trace_id = t.id
         ORDER BY t.timestamp, t.prompt`,
      )
      .all();
  } finally {
    closeDatabase(db);
  }
}

describe("seed options", () => {
  it("T11 defaults to 200 traces without reset", () => {
    expect(parseSeedArgs([])).toEqual({ count: DEFAULT_COUNT, reset: false });
    expect(DEFAULT_COUNT).toBe(200);
  });

  it("T11 reads --count and --reset", () => {
    expect(parseSeedArgs(["--count", "500", "--reset"])).toEqual({ count: 500, reset: true });
    expect(parseSeedArgs(["--count", String(MAX_COUNT)])).toEqual({ count: 20_000, reset: false });
  });

  it.each([["0"], ["20001"], ["abc"], ["1.5"], ["-3"]])("T11 rejects --count %s", (value) => {
    expect(() => parseSeedArgs([`--count=${value}`])).toThrow(/--count must be a whole number from 1 to 20000/);
  });

  it("T11 rejects unknown options", () => {
    expect(() => parseSeedArgs(["--wipe"])).toThrow();
  });

  it("T11 refuses an in-memory database", () => {
    expect(() => assertFileDatabase(":memory:")).toThrow(/:memory:/);
    expect(() => assertFileDatabase("../data/trackllm.db")).not.toThrow();
  });

  it("T11 anchors time at the start of the current UTC hour", () => {
    expect(anchorTime(new Date("2026-12-05T10:42:17.345Z")).toISOString()).toBe("2026-12-05T10:00:00.000Z");
  });
});

describe("generated traces", () => {
  it("T11 the same command gives the same data", () => {
    expect(generateTraces(200, ANCHOR)).toEqual(generateTraces(200, ANCHOR));
  });

  it("T11 uses only the fake seed models with their fake prices", () => {
    const traces = generateTraces(500, ANCHOR);
    expect(new Set(traces.map((t) => t.model))).toEqual(new Set(Object.keys(SEED_PRICES)));
    expect(traces.every((t) => t.model.startsWith("seed-model-"))).toBe(true);
  });

  it("T11 spreads timestamps over the last 30 days", () => {
    const times = generateTraces(1000, ANCHOR).map((t) => Date.parse(t.timestamp));
    expect(Math.min(...times)).toBeGreaterThanOrEqual(ANCHOR.getTime() - 30 * DAY_MS);
    expect(Math.max(...times)).toBeLessThan(ANCHOR.getTime());
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(25 * DAY_MS);
  });

  it("T11 makes about 8% errors with no response, tokens or cost", () => {
    const traces = generateTraces(2000, ANCHOR);
    const errors = traces.filter((t) => t.status === "error");
    expect(errors.length / traces.length).toBeGreaterThan(0.05);
    expect(errors.length / traces.length).toBeLessThan(0.11);
    for (const t of errors) {
      expect(t).toMatchObject({ response: null, inputTokens: null, costUsd: null });
      expect(t.errorMessage).toMatch(/timed out|Rate limit/);
    }
  });

  it("T11 success traces have tokens, a cost and varied answer lengths", () => {
    const success = generateTraces(500, ANCHOR).filter((t) => t.status === "success");
    for (const t of success) {
      expect(t.totalTokens).toBe(t.inputTokens + t.outputTokens);
      expect(t.costUsd).toBeGreaterThanOrEqual(0);
      expect(Date.parse(t.receivedAt)).toBeGreaterThan(Date.parse(t.timestamp));
    }
    const lengths = success.map((t) => t.response.length);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(300);
  });
});

describe("seedDatabase", () => {
  it("NFR-023 stores 200 traces with a mix of statuses and flags (FR-016 to FR-019)", () => {
    const db = memoryDb();
    const result = seedDatabase(db, { traces: generateTraces(200, ANCHOR), settings });
    const repo = createTraceRepository(db);

    expect(result.count).toBe(200);
    expect(repo.search({}, { limit: 1, offset: 0 }).total).toBe(200);
    expect(repo.search({ status: "error" }, { limit: 1, offset: 0 }).total).toBeGreaterThan(0);
    const flagged = repo.search({ flagged: true }, { limit: 200, offset: 0 });
    expect(result.flagged).toBe(flagged.total);
    expect(result.flagged).toBeGreaterThan(5);
    expect(result.flagged).toBeLessThan(40);
    // Only the deliberately bad answers are flagged, never a normal explanation.
    expect(flagged.rows.every((row) => !row.response?.startsWith("Here is a short explanation"))).toBe(true);
    const { evaluated } = db.prepare("SELECT COUNT(*) AS evaluated FROM evaluation_results").get();
    expect(evaluated).toBe(200);
  });

  it("T11 --reset deletes traces, evaluations and manual flags first", () => {
    const db = memoryDb();
    seedDatabase(db, { traces: generateTraces(50, ANCHOR), settings });
    const anyId = db.prepare("SELECT id FROM traces LIMIT 1").get().id;
    db.prepare("INSERT INTO manual_flags (trace_id, flagged_at) VALUES (?, ?)").run(anyId, ANCHOR.toISOString());

    const result = seedDatabase(db, { traces: generateTraces(30, ANCHOR), reset: true, settings });

    expect(result.deleted).toBe(50);
    const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    expect([count("traces"), count("evaluation_results"), count("manual_flags")]).toEqual([30, 30, 0]);
  });

  it("T11 without --reset adds traces next to the existing ones", () => {
    const db = memoryDb();
    seedDatabase(db, { traces: generateTraces(20, ANCHOR), settings });
    const result = seedDatabase(db, { traces: generateTraces(20, ANCHOR), settings });
    expect(result.deleted).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM traces").get().n).toBe(40);
  });
});

describe("seed command line", () => {
  it("T11 refuses to run against :memory:", () => {
    const run = runSeed(":memory:", ["--count", "5"]);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/Seed failed: DATABASE_PATH is :memory:/);
  });

  it("T11 rejects a bad --count with a readable message", () => {
    const run = runSeed(tempDbPath(), ["--count", "0"]);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/--count must be a whole number from 1 to 20000/);
  });

  it("T11 running twice with --reset gives the same data", () => {
    const path = tempDbPath();
    const anchorBefore = anchorTime(new Date()).getTime();
    const first = runSeed(path, ["--count", "200", "--reset"]);
    expect(first.status).toBe(0);
    expect(first.stderr).toMatch(/Warning: --reset deletes every trace/);
    expect(first.stdout).toMatch(/Seeded 200 traces, \d+ flagged, in [\d.]+ s/);
    const before = readAll(path);

    const second = runSeed(path, ["--count", "200", "--reset"]);
    expect(second.status).toBe(0);
    expect(second.stdout).toMatch(/Deleted 200 existing traces/);
    // If the two runs straddle a full UTC hour, the anchor moves and only the times differ.
    const strip = (rows) => rows.map(({ timestamp, received_at, ...rest }) => rest);
    const after = readAll(path);
    expect(strip(after)).toEqual(strip(before));
    if (anchorTime(new Date()).getTime() === anchorBefore) expect(after).toEqual(before);
  });

  it("T11 never reads the provider key", () => {
    const source = readFileSync(SCRIPT, "utf8");
    // It reads settings only through loadConfig() and never takes the key out of it.
    expect(source).not.toMatch(/OPENAI_API_KEY|process\.env|apiKey/);
  });
});
