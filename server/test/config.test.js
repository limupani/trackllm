import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config.js";

const validKey = "k".repeat(32);

describe("loadConfig", () => {
  it("NFR-008 stops start-up when TRACKLLM_API_KEY is missing", () => {
    expect(() => loadConfig({})).toThrow(/TRACKLLM_API_KEY is required/);
  });

  it("NFR-008 stops start-up when TRACKLLM_API_KEY is shorter than 32 characters", () => {
    expect(() => loadConfig({ TRACKLLM_API_KEY: "short-secret-value" })).toThrow(
      /TRACKLLM_API_KEY must be at least 32 characters/,
    );
  });

  it("NFR-008 never shows the key value in the error message", () => {
    const secret = "short-secret-value";
    try {
      loadConfig({ TRACKLLM_API_KEY: secret });
      expect.unreachable();
    } catch (err) {
      expect(err.message).not.toContain(secret);
    }
  });

  it("NFR-008 accepts a key of exactly 32 characters", () => {
    expect(loadConfig({ TRACKLLM_API_KEY: validKey }).apiKey).toBe(validKey);
  });

  it("T01 uses defaults for PORT and DATABASE_PATH", () => {
    const config = loadConfig({ TRACKLLM_API_KEY: validKey });
    expect(config.port).toBe(3000);
    expect(config.databasePath).toBe("../data/trackllm.db");
  });

  it("T01 reads PORT as a number and rejects a bad one", () => {
    expect(loadConfig({ TRACKLLM_API_KEY: validKey, PORT: "4000" }).port).toBe(4000);
    expect(() => loadConfig({ TRACKLLM_API_KEY: validKey, PORT: "abc" })).toThrow(/PORT/);
  });
});
