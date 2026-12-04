import { describe, it, expect, vi, afterEach } from "vitest";
import { createClient, ProviderError } from "../src/index.js";

describe("createClient", () => {
  afterEach(() => vi.restoreAllMocks());

  it("FR-001 returns a client with chat() and exports ProviderError", () => {
    const client = createClient({
      collectorUrl: "http://localhost:3000",
      apiKey: "k".repeat(32),
      provider: "openai",
      providerApiKey: "sk-test",
    });
    expect(typeof client.chat).toBe("function");
    expect(new ProviderError("x", { status: 500, body: null })).toBeInstanceOf(Error);
  });

  it("FR-009 missing collector settings warn once but still give a client", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = createClient({ provider: "openai", providerApiKey: "sk-test" });
    expect(typeof client.chat).toBe("function");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("FR-001 a missing providerApiKey throws", () => {
    expect(() => createClient({ provider: "openai" })).toThrow(TypeError);
  });
});
