import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hasFilters,
  lastPage,
  pageSummary,
  readListParams,
  withPage,
  withFilter,
  searchQueryValue,
  syncSearchText,
  modelOptions,
  debounce,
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

describe("withFilter", () => {
  it("FR-029 sets a filter in the URL and goes back to page 1", () => {
    const next = withFilter(params("page=4&status=error"), "model", "seed-model-small");
    expect(next.toString()).toBe("status=error&model=seed-model-small");
  });

  it("FR-035 keeps the other filters, so two filters narrow the list together", () => {
    const next = withFilter(params("model=seed-model-small"), "status", "error");
    expect(readListParams(next).filters).toEqual({ model: "seed-model-small", status: "error" });
  });

  it("FR-033 replaces an existing value and removes the filter for an empty value", () => {
    expect(withFilter(params("flagged=true"), "flagged", "false").toString()).toBe("flagged=false");
    expect(withFilter(params("flagged=true&page=2"), "flagged", "").toString()).toBe("");
  });

  it("FR-034 encodes search text safely in the URL and reads it back unchanged", () => {
    const text = "a&b=c ?#100% café";
    expect(readListParams(withFilter(params(""), "q", text)).filters.q).toBe(text);
  });

  it("does not change the URL parameters it was given", () => {
    const original = params("page=2");
    withFilter(original, "q", "x");
    expect(original.toString()).toBe("page=2");
  });
});

describe("searchQueryValue", () => {
  it("FR-034 keeps the text exactly as typed, inner and outer spaces included", () => {
    expect(searchQueryValue(" hello world ")).toBe(" hello world ");
  });

  it("FR-034 treats an empty or spaces-only box as no search", () => {
    expect(searchQueryValue("")).toBe("");
    expect(searchQueryValue("   ")).toBe("");
  });
});

describe("syncSearchText", () => {
  it("FR-034 keeps text being typed when the URL holds the q this bar pushed", () => {
    expect(syncSearchText({ urlQ: "hel", knownQ: "hel", text: "hello" })).toEqual({
      text: "hello",
      knownQ: "hel",
    });
  });

  it("FR-034 keeps the text when nothing was pushed yet and the URL has no q", () => {
    expect(syncSearchText({ urlQ: "", knownQ: "", text: "typing" }).text).toBe("typing");
  });

  it("FR-035 empties the box when q is removed from outside (Clear filters)", () => {
    expect(syncSearchText({ urlQ: "", knownQ: "hello", text: "hello" })).toEqual({
      text: "",
      knownQ: "",
    });
  });

  it("FR-039 shows the q from the URL after Back or a link changes it from outside", () => {
    expect(syncSearchText({ urlQ: "timeout", knownQ: "hello", text: "hello" })).toEqual({
      text: "timeout",
      knownQ: "timeout",
    });
  });
});

describe("modelOptions", () => {
  it("FR-029 lists the models from the API unchanged", () => {
    expect(modelOptions(["a", "b"], "")).toEqual(["a", "b"]);
    expect(modelOptions(["a", "b"], "b")).toEqual(["a", "b"]);
  });

  it("FR-029 adds a model from the URL that is not in the list (bookmark)", () => {
    expect(modelOptions(["a"], "old-model")).toEqual(["a", "old-model"]);
    expect(modelOptions([], "old-model")).toEqual(["old-model"]);
  });
});

describe("debounce", () => {
  afterEach(() => vi.useRealTimers());

  it("FR-034 runs once, 300 ms after the last call, with the latest value", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 300);
    debounced("h");
    vi.advanceTimersByTime(200);
    debounced("he");
    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("he");
  });

  it("cancel drops the waiting call (unmount, Enter, Clear filters)", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 300);
    debounced("x");
    debounced.cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });
});
