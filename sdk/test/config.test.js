import { describe, it, expect, vi } from "vitest";
import { normalizeOptions, TRACING_DISABLED_WARNING } from "../src/config.js";

const full = {
  collectorUrl: "http://localhost:3000",
  apiKey: "k".repeat(32),
  provider: "openai",
  providerApiKey: "sk-test",
  prices: { "model-a": { inputPerMillion: 1, outputPerMillion: 2 } },
};

function fakeLogger() {
  return { warn: vi.fn() };
}

describe("normalizeOptions", () => {
  it("FR-009 keeps the collector address, API key and prices when all are given", () => {
    const logger = fakeLogger();
    const result = normalizeOptions(full, logger);
    expect(result).toEqual({ ...full, tracingEnabled: true });
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it.each([
    ["collectorUrl missing", { collectorUrl: undefined }],
    ["apiKey missing", { apiKey: undefined }],
    ["collectorUrl empty", { collectorUrl: "  " }],
    ["both missing", { collectorUrl: undefined, apiKey: undefined }],
  ])("FR-009 %s → one warning, tracing disabled, no throw", (_name, change) => {
    const logger = fakeLogger();
    const result = normalizeOptions({ ...full, ...change }, logger);
    expect(result.tracingEnabled).toBe(false);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(TRACING_DISABLED_WARNING);
    expect(TRACING_DISABLED_WARNING).toBe(
      "TRACKllm: tracing disabled, collectorUrl or apiKey missing",
    );
  });

  it("FR-009 the warning never contains the keys", () => {
    const logger = fakeLogger();
    normalizeOptions({ ...full, collectorUrl: undefined }, logger);
    expect(logger.warn.mock.calls[0][0]).not.toContain(full.apiKey);
    expect(logger.warn.mock.calls[0][0]).not.toContain(full.providerApiKey);
  });

  it("FR-009 prices default to an empty object", () => {
    const result = normalizeOptions({ ...full, prices: undefined }, fakeLogger());
    expect(result.prices).toEqual({});
  });

  it("T04 missing providerApiKey throws TypeError", () => {
    expect(() => normalizeOptions({ ...full, providerApiKey: undefined }, fakeLogger())).toThrow(
      TypeError,
    );
    expect(() => normalizeOptions({ ...full, providerApiKey: "" }, fakeLogger())).toThrow(TypeError);
  });

  it.each([["anthropic"], [undefined], ["OpenAI"]])(
    "T04 provider %s throws TypeError",
    (provider) => {
      expect(() => normalizeOptions({ ...full, provider }, fakeLogger())).toThrow(TypeError);
    },
  );
});
