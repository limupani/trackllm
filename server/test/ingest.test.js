import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import request from "supertest";
import { createApp } from "../src/app.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createIngestService } from "../src/services/ingest-service.js";
import { logger } from "../src/lib/logger.js";

const API_KEY = "k".repeat(40);
const config = { port: 3000, databasePath: ":memory:", apiKey: API_KEY };
const sample = JSON.parse(readFileSync(new URL("./fixtures/sample-trace.json", import.meta.url), "utf8"));
const REQUIRED = ["timestamp", "provider", "model", "prompt", "latencyMs", "status"];

describe("POST /api/ingest", () => {
  let db;
  let app;
  const countRows = () => db.prepare("SELECT COUNT(*) AS n FROM traces").get().n;
  const post = (body, key = API_KEY) => {
    const req = request(app).post("/api/ingest");
    if (key !== null) req.set("X-TrackLLM-Key", key);
    return req.send(body);
  };

  beforeEach(() => {
    db = openDatabase(":memory:");
    app = createApp({ db, config });
  });
  afterEach(() => closeDatabase(db));

  it("FR-011 stores a valid trace and returns 201 with its id", async () => {
    const res = await post(sample);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/) });

    const row = db.prepare("SELECT * FROM traces WHERE id = ?").get(res.body.id);
    expect(row.model).toBe(sample.model);
    expect(row.prompt).toBe(sample.prompt);
    expect(row.total_tokens).toBe(60);
    expect(row.status).toBe("success");
    expect(Number.isNaN(Date.parse(row.received_at))).toBe(false);
  });

  it("FR-011 accepts a trace with only the required fields and stores nulls", async () => {
    const minimal = Object.fromEntries(REQUIRED.map((field) => [field, sample[field]]));
    const res = await post(minimal);
    expect(res.status).toBe(201);
    const row = db.prepare("SELECT response, cost_usd, error_message FROM traces WHERE id = ?").get(res.body.id);
    expect(row).toEqual({ response: null, cost_usd: null, error_message: null });
  });

  it("FR-011 normalises a timestamp with an offset to UTC", async () => {
    const res = await post({ ...sample, timestamp: "2026-12-05T14:30:00+05:00" });
    expect(res.status).toBe(201);
    const row = db.prepare("SELECT timestamp FROM traces WHERE id = ?").get(res.body.id);
    expect(row.timestamp).toBe("2026-12-05T09:30:00.000Z");
  });

  it("FR-012 rejects a missing API key with 401 and stores nothing", async () => {
    const res = await post(sample, null);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
    expect(countRows()).toBe(0);
  });

  it("FR-012 rejects a wrong API key with 401 and stores nothing", async () => {
    for (const key of ["x".repeat(40), API_KEY.slice(0, -1), `${API_KEY}k`, ""]) {
      const res = await post(sample, key);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    }
    expect(countRows()).toBe(0);
  });

  it("NFR-008 never writes the API key to the log", async () => {
    const spies = ["info", "warn", "error"].map((level) => vi.spyOn(logger, level).mockImplementation(() => {}));
    await post(sample, "wrong-key-value-that-is-long-enough!!");
    await post(sample);
    for (const spy of spies) {
      expect(JSON.stringify(spy.mock.calls)).not.toContain("wrong-key-value");
      expect(JSON.stringify(spy.mock.calls)).not.toContain(API_KEY);
      spy.mockRestore();
    }
  });

  it.each(REQUIRED)("FR-013 a missing %s returns 400 naming that field and stores nothing", async (field) => {
    const body = { ...sample };
    delete body[field];
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details).toContainEqual({ field, issue: "Required" });
    expect(countRows()).toBe(0);
  });

  it("FR-013 names every bad field in one response", async () => {
    const res = await post({ ...sample, model: "", latencyMs: -1, status: "maybe" });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((detail) => detail.field).sort();
    expect(fields).toEqual(["latencyMs", "model", "status"]);
  });

  it("FR-013 rejects an unknown field with 400 and stores nothing", async () => {
    const res = await post({ ...sample, apiKey: "should-not-be-here" });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({ field: "apiKey", issue: "Unknown field" });
    expect(countRows()).toBe(0);
  });

  it("FR-013 rejects wrong types and a timestamp that is not ISO 8601", async () => {
    const res = await post({ ...sample, timestamp: "5 Dec 2026", inputTokens: 1.5, costUsd: -1, response: 42 });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((detail) => detail.field).sort();
    expect(fields).toEqual(["costUsd", "inputTokens", "response", "timestamp"]);
    expect(countRows()).toBe(0);
  });

  it("FR-013 rejects a missing body with 400", async () => {
    const res = await request(app).post("/api/ingest").set("X-TrackLLM-Key", API_KEY);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("FR-014 100 valid posts give 100 rows with 100 different ids", async () => {
    const ids = [];
    for (let i = 0; i < 100; i += 1) {
      const res = await post({ ...sample, prompt: `user: question ${i}` });
      expect(res.status).toBe(201);
      ids.push(res.body.id);
    }
    expect(new Set(ids).size).toBe(100);
    expect(countRows()).toBe(100);
  });

  it("T03 a body over 1 MB returns 413 PAYLOAD_TOO_LARGE", async () => {
    const res = await post({ ...sample, prompt: "x".repeat(1024 * 1024 + 10) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(countRows()).toBe(0);
  });

  it("NFR-015 a failing database write returns 500 and the next valid request succeeds", async () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    db.exec("CREATE TEMP TRIGGER fail_insert BEFORE INSERT ON traces BEGIN SELECT RAISE(ABORT, 'disk full'); END;");

    const failed = await post(sample);
    expect(failed.status).toBe(500);
    expect(failed.body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Something went wrong on the server." } });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(sample.prompt);

    db.exec("DROP TRIGGER fail_insert");
    const next = await post(sample);
    expect(next.status).toBe(201);
    expect(countRows()).toBe(1);
    errorSpy.mockRestore();
  });
});

describe("createIngestService", () => {
  it("T03 calls onStored with the id after the insert, outside the request", async () => {
    const inserted = [];
    const onStored = vi.fn();
    const service = createIngestService({ traceRepository: { insert: (t) => inserted.push(t) }, onStored });

    const id = service.ingest({ ...sample });
    expect(inserted[0].id).toBe(id);
    expect(onStored).not.toHaveBeenCalled();
    await new Promise((resolve) => setImmediate(resolve));
    expect(onStored).toHaveBeenCalledWith(id);
  });

  it("T03 a failing onStored hook is logged and swallowed", async () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    const service = createIngestService({
      traceRepository: { insert: () => {} },
      onStored: () => {
        throw new Error("rule check broke");
      },
    });
    const id = service.ingest({ ...sample });
    await new Promise((resolve) => setImmediate(resolve));
    expect(errorSpy).toHaveBeenCalledWith("onStored hook failed", expect.objectContaining({ traceId: id }));
    errorSpy.mockRestore();
  });

  it("T03 does not call onStored when the insert throws", async () => {
    const onStored = vi.fn();
    const service = createIngestService({
      traceRepository: {
        insert: () => {
          throw new Error("db down");
        },
      },
      onStored,
    });
    expect(() => service.ingest({ ...sample })).toThrow("db down");
    await new Promise((resolve) => setImmediate(resolve));
    expect(onStored).not.toHaveBeenCalled();
  });
});
