import { describe, expect, it } from "vitest";
import {
  hasFilters,
  lastPage,
  pageSummary,
  readListParams,
  withPage,
} from "../src/lib/trace-list.js";

const params = (query) => new URLSearchParams(query);

describe("readListParams", () => {
  it("FR-036 page defaults to 1 when missing", () => {
    expect(readListParams(params("")).page).toBe(1);
  });

  it("FR-036 reads the page from the URL so paging survives a reload", () => {
    expect(readListParams(params("page=3")).page).toBe(3);
  });

  it("FR-036 an invalid page becomes 1", () => {
    for (const bad of ["page=0", "page=-2", "page=abc", "page=1.5", "page="]) {
      expect(readListParams(params(bad)).page).toBe(1);
    }
  });

  it("FR-036 keeps filter keys, drops empty values and unknown keys", () => {
    const { filters } = readListParams(params("model=gpt&status=&flagged=false&foo=bar&page=2"));
    expect(filters).toEqual({ model: "gpt", flagged: "false" });
  });

  it("FR-036 hasFilters is false without filters and true with one", () => {
    expect(hasFilters(readListParams(params("page=2")).filters)).toBe(false);
    expect(hasFilters(readListParams(params("q=hello")).filters)).toBe(true);
  });
});

describe("pageSummary and lastPage", () => {
  it("FR-036 first page of 200 shows Showing 1–25 of 200 traces", () => {
    expect(pageSummary(1, 25, 200, 25)).toBe("Showing 1–25 of 200 traces");
  });

  it("FR-036 last partial page counts only the rows on it", () => {
    expect(pageSummary(13, 25, 312, 12)).toBe("Showing 301–312 of 312 traces");
  });

  it("FR-036 uses thousands separators and the singular for one trace", () => {
    expect(pageSummary(1, 25, 12345, 25)).toBe("Showing 1–25 of 12,345 traces");
    expect(pageSummary(1, 25, 1, 1)).toBe("Showing 1–1 of 1 trace");
  });

  it("FR-036 lastPage rounds up and is at least 1", () => {
    expect(lastPage(25, 200)).toBe(8);
    expect(lastPage(25, 201)).toBe(9);
    expect(lastPage(25, 0)).toBe(1);
  });
});

describe("withPage", () => {
  it("FR-036 sets the page and keeps the filters", () => {
    expect(withPage(params("model=gpt&page=2"), 3).toString()).toBe("model=gpt&page=3");
  });

  it("FR-036 page 1 is removed from the URL", () => {
    expect(withPage(params("q=hi&page=2"), 1).toString()).toBe("q=hi");
  });

  it("FR-036 does not change the original parameters", () => {
    const original = params("page=2");
    withPage(original, 5);
    expect(original.toString()).toBe("page=2");
  });
});
