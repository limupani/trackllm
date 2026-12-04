import { describe, it, expect } from "vitest";
import { estimateCost, findPriceKey } from "../src/cost.js";

const prices = {
  "model-a": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
  "model-a-mini": { inputPerMillion: 0.1, outputPerMillion: 0.4 },
  free: { inputPerMillion: 0, outputPerMillion: 0 },
};

describe("estimateCost", () => {
  it("FR-005 BR-01 cost = (in × inPrice + out × outPrice) / 1,000,000", () => {
    // (1000 × 0.15 + 500 × 0.6) / 1e6 = 450 / 1e6
    expect(estimateCost("model-a", 1000, 500, prices)).toBe(0.00045);
  });

  it("FR-005 rounds to 8 decimals", () => {
    // (7 × 0.15 + 3 × 0.6) / 1e6 = 2.85e-6, exact in 8 decimals
    expect(estimateCost("model-a", 7, 3, prices)).toBe(0.00000285);
    // 1 × 0.333 / 1e6 = 3.33e-7 → 0.00000033 after rounding
    expect(estimateCost("r", 1, 0, { r: { inputPerMillion: 0.333, outputPerMillion: 0 } })).toBe(
      0.00000033,
    );
  });

  it("FR-005 a zero price gives cost 0, not null", () => {
    expect(estimateCost("free", 100, 100, prices)).toBe(0);
  });

  it("FR-005 BR-01 model without a price → null", () => {
    expect(estimateCost("unknown-model", 10, 10, prices)).toBeNull();
    expect(estimateCost("model-a", 10, 10, {})).toBeNull();
    expect(estimateCost("model-a", 10, 10, undefined)).toBeNull();
  });

  it("FR-005 missing or invalid token counts → null", () => {
    expect(estimateCost("model-a", null, 10, prices)).toBeNull();
    expect(estimateCost("model-a", 10, undefined, prices)).toBeNull();
    expect(estimateCost("model-a", -1, 10, prices)).toBeNull();
    expect(estimateCost("model-a", 1.5, 10, prices)).toBeNull();
  });

  it("FR-005 an incomplete price entry → null (never invent a price, D10)", () => {
    const broken = { m: { inputPerMillion: 1 }, n: { inputPerMillion: "1", outputPerMillion: 1 } };
    expect(estimateCost("m", 10, 10, broken)).toBeNull();
    expect(estimateCost("n", 10, 10, broken)).toBeNull();
  });

  it("FR-005 inherited object keys are not prices", () => {
    expect(estimateCost("constructor", 10, 10, prices)).toBeNull();
  });
});

describe("findPriceKey", () => {
  it("FR-005 exact response model wins", () => {
    expect(findPriceKey(prices, "model-a-mini", "model-a")).toBe("model-a-mini");
  });

  it("FR-005 falls back to the requested model", () => {
    expect(findPriceKey(prices, "something-else", "model-a")).toBe("model-a");
  });

  it("FR-005 dated response model uses its base name without the -YYYY-MM-DD suffix", () => {
    expect(findPriceKey(prices, "model-a-mini-2024-07-18", undefined)).toBe("model-a-mini");
    expect(findPriceKey(prices, "model-a-2024-08-06", "not-priced")).toBe("model-a");
  });

  it("FR-005 requested model is tried before stripping the date", () => {
    expect(findPriceKey(prices, "model-a-mini-2024-07-18", "model-a")).toBe("model-a");
  });

  it("FR-005 D10 no general prefix matching: a priced base never prices a longer model name", () => {
    expect(findPriceKey(prices, "model-a-turbo", undefined)).toBeNull();
    expect(findPriceKey(prices, "model-a-turbo-2024-07-18", undefined)).toBeNull();
    expect(findPriceKey(prices, "model-a-preview", "not-priced")).toBeNull();
  });

  it("FR-005 only a full -YYYY-MM-DD suffix is stripped", () => {
    expect(findPriceKey(prices, "model-a-2024", undefined)).toBeNull();
    expect(findPriceKey(prices, "model-a-0806", undefined)).toBeNull();
    expect(findPriceKey(prices, "model-a-2024-08-06-extra", undefined)).toBeNull();
  });

  it("FR-005 no match → null", () => {
    expect(findPriceKey(prices, "other-2024", "other")).toBeNull();
    expect(findPriceKey({}, "model-a", "model-a")).toBeNull();
    expect(findPriceKey(undefined, "model-a", "model-a")).toBeNull();
  });
});
