import { describe, expect, it } from "vitest";
import { formatCost, formatDateTime, formatLatency, formatTokens, truncate } from "../src/lib/format.js";

describe("formatCost", () => {
  it("FR-037 shows up to 6 decimals in US dollars", () => {
    expect(formatCost(0.000123)).toBe("$0.000123");
  });

  it("FR-037 removes trailing zeros", () => {
    expect(formatCost(0.5)).toBe("$0.5");
    expect(formatCost(1.2)).toBe("$1.2");
    expect(formatCost(3)).toBe("$3");
  });

  it("FR-037 rounds to 6 decimals", () => {
    expect(formatCost(0.0001234567)).toBe("$0.000123");
  });

  it("FR-037 shows — for null and undefined", () => {
    expect(formatCost(null)).toBe("—");
    expect(formatCost(undefined)).toBe("—");
  });

  it("FR-037 shows $0 for a zero cost (trailing zeros removed), not —", () => {
    expect(formatCost(0)).toBe("$0");
  });

  it("FR-037 shows < $0.000001 for a positive cost that rounds to zero", () => {
    expect(formatCost(0.0000001)).toBe("< $0.000001");
    expect(formatCost(0.00000049)).toBe("< $0.000001");
  });

  it("FR-037 shows the smallest cost that does not round to zero", () => {
    expect(formatCost(0.000001)).toBe("$0.000001");
  });
});

describe("formatLatency", () => {
  it("FR-037 shows milliseconds below one second", () => {
    expect(formatLatency(820)).toBe("820 ms");
    expect(formatLatency(999)).toBe("999 ms");
  });

  it("FR-037 shows seconds with 2 decimals from 1,000 ms", () => {
    expect(formatLatency(1000)).toBe("1.00 s");
    expect(formatLatency(1240)).toBe("1.24 s");
  });

  it("FR-037 shows 0 ms for zero latency", () => {
    expect(formatLatency(0)).toBe("0 ms");
  });

  it("FR-037 shows — for null and undefined", () => {
    expect(formatLatency(null)).toBe("—");
    expect(formatLatency(undefined)).toBe("—");
  });
});

describe("formatDateTime", () => {
  it("FR-037 formats as 5 Dec 2026, 14:32:05 in the given time zone", () => {
    expect(formatDateTime("2026-12-05T14:32:05.123Z", "UTC")).toBe("5 Dec 2026, 14:32:05");
  });

  it("FR-037 converts to the given time zone", () => {
    expect(formatDateTime("2026-12-05T14:32:05Z", "Asia/Karachi")).toBe("5 Dec 2026, 19:32:05");
  });

  it("FR-037 uses 24-hour time with leading zeros and midnight as 00", () => {
    expect(formatDateTime("2026-01-09T00:05:09Z", "UTC")).toBe("9 Jan 2026, 00:05:09");
  });

  it("FR-037 uses three-letter month names", () => {
    expect(formatDateTime("2026-09-15T12:00:00Z", "UTC")).toBe("15 Sep 2026, 12:00:00");
  });

  it("FR-037 accepts a Date object", () => {
    expect(formatDateTime(new Date("2026-12-05T14:32:05Z"), "UTC")).toBe("5 Dec 2026, 14:32:05");
  });

  it("FR-037 uses the local time zone when none is given", () => {
    expect(formatDateTime("2026-12-05T14:32:05Z")).toMatch(/^\d{1,2} [A-Z][a-z]{2} 2026, \d{2}:\d{2}:\d{2}$/);
  });

  it("FR-037 shows — for null, undefined and an invalid date", () => {
    expect(formatDateTime(null, "UTC")).toBe("—");
    expect(formatDateTime(undefined, "UTC")).toBe("—");
    expect(formatDateTime("not a date", "UTC")).toBe("—");
  });
});

describe("formatTokens", () => {
  it("FR-037 adds thousands separators", () => {
    expect(formatTokens(1234567)).toBe("1,234,567");
    expect(formatTokens(999)).toBe("999");
  });

  it("FR-037 shows 0 for zero tokens, not —", () => {
    expect(formatTokens(0)).toBe("0");
  });

  it("FR-037 shows — for null and undefined", () => {
    expect(formatTokens(null)).toBe("—");
    expect(formatTokens(undefined)).toBe("—");
  });
});

describe("truncate", () => {
  it("FR-038 cuts text longer than 120 characters and adds an ellipsis", () => {
    const result = truncate("a".repeat(130));
    expect(result).toBe(`${"a".repeat(120)}…`);
  });

  it("FR-038 keeps text of 120 characters or fewer unchanged", () => {
    expect(truncate("a".repeat(120))).toBe("a".repeat(120));
    expect(truncate("short")).toBe("short");
  });

  it("FR-038 accepts a custom length", () => {
    expect(truncate("abcdef", 3)).toBe("abc…");
  });

  it("FR-038 keeps an empty string and shows — for null", () => {
    expect(truncate("")).toBe("");
    expect(truncate(null)).toBe("—");
    expect(truncate(undefined)).toBe("—");
  });
});
