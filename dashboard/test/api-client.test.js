import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiGet, buildQuery } from "../src/api/client.js";

function stubFetch(impl) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const jsonResponse = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildQuery", () => {
  it("FR-037 builds a query string from params", () => {
    expect(buildQuery({ q: "hello world", page: 2 })).toBe("?q=hello+world&page=2");
  });

  it("FR-037 skips undefined, null and empty string", () => {
    expect(buildQuery({ a: undefined, b: null, c: "", d: "x" })).toBe("?d=x");
  });

  it("FR-037 keeps false and 0 (flagged=false, minCost=0)", () => {
    expect(buildQuery({ flagged: false, minCost: 0 })).toBe("?flagged=false&minCost=0");
  });

  it("FR-037 returns an empty string when nothing is left", () => {
    expect(buildQuery({})).toBe("");
    expect(buildQuery()).toBe("");
    expect(buildQuery({ q: "" })).toBe("");
  });
});

describe("apiGet", () => {
  it("FR-037 requests the path with the query string and returns parsed JSON", async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, { items: [], total: 0 }));

    const body = await apiGet("/api/traces", { q: "hi", flagged: false, minCost: 0, model: "" });

    expect(body).toEqual({ items: [], total: 0 });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/traces?q=hi&flagged=false&minCost=0");
  });

  it("FR-037 requests the bare path when there are no params", async () => {
    const fetchMock = stubFetch(async () => jsonResponse(200, { status: "ok" }));

    await apiGet("/api/health");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/health");
  });

  it("FR-039 throws ApiError with status, code and message from the error body", async () => {
    stubFetch(async () => jsonResponse(404, { error: { code: "NOT_FOUND", message: "Trace not found." } }));

    const error = await apiGet("/api/traces/x").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "NOT_FOUND", message: "Trace not found." });
  });

  it("FR-037 throws ApiError with a fallback when an error response is not JSON", async () => {
    stubFetch(async () => new Response("<html>Bad gateway</html>", { status: 502 }));

    const error = await apiGet("/api/traces").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: "HTTP_ERROR", message: "Request failed with status 502." });
  });

  it("FR-037 throws ApiError when a 200 response is not JSON", async () => {
    stubFetch(async () => new Response("<html></html>", { status: 200 }));

    const error = await apiGet("/api/traces").catch((e) => e);

    expect(error).toMatchObject({ status: 200, code: "INVALID_RESPONSE" });
  });

  it("FR-037 throws ApiError with status 0 on a network failure", async () => {
    stubFetch(async () => {
      throw new TypeError("Failed to fetch");
    });

    const error = await apiGet("/api/traces").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR", message: "Could not reach the TRACKllm server." });
  });
});
