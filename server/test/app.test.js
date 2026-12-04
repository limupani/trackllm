import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import { createApp } from "../src/app.js";
import { errorHandler } from "../src/middleware/error-handler.js";
import { logger } from "../src/lib/logger.js";

const config = { port: 3000, databasePath: ":memory:", apiKey: "k".repeat(32) };

describe("createApp", () => {
  let app;
  beforeEach(() => {
    app = createApp({ db: undefined, config });
  });

  it("T01 GET /api/health returns 200 { status: ok }", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("T01 unknown /api route returns 404 in the error format", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
    expect(typeof res.body.error.message).toBe("string");
  });

  it("T01 malformed JSON body returns 400 VALIDATION_ERROR", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{ not json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("T01 body larger than 1 MB returns 413 PAYLOAD_TOO_LARGE", async () => {
    const big = JSON.stringify({ text: "x".repeat(1024 * 1024 + 10) });
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send(big);
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("T01 sets Helmet security headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});

describe("errorHandler", () => {
  let errorSpy;
  beforeEach(() => {
    errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it("NFR-015 a route that throws returns 500 INTERNAL_ERROR without a stack and the server keeps running", async () => {
    const app = express();
    app.get("/boom", () => {
      throw new Error("secret internal detail");
    });
    app.get("/ok", (req, res) => res.json({ ok: true }));
    app.use(errorHandler);

    const res = await request(app).get("/boom");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong on the server." },
    });
    expect(res.text).not.toContain("secret internal detail");
    expect(res.text).not.toMatch(/at .*\.js/);
    expect(errorSpy).toHaveBeenCalledOnce();
    expect(errorSpy.mock.calls[0][1].stack).toContain("secret internal detail");

    const next = await request(app).get("/ok");
    expect(next.status).toBe(200);
  });
});
