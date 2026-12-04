/** Error from the TRACKllm API, or a network failure (status 0). */
export class ApiError extends Error {
  /**
   * @param {number} status HTTP status, 0 when the server could not be reached
   * @param {string} code error code from the API, e.g. "NOT_FOUND"
   * @param {string} message plain-language message
   */
  constructor(status, code, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Build a query string. Skips only undefined, null and "", so false and 0 are kept
 * (e.g. flagged=false, minCost=0).
 * @param {Record<string, unknown>} [params]
 * @returns {string} "" or "?a=1&b=2"
 */
export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.append(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/**
 * GET a JSON resource from the API.
 * @param {string} path e.g. "/api/traces"
 * @param {Record<string, unknown>} [params] query parameters
 * @returns {Promise<any>} parsed JSON body
 * @throws {ApiError} on a non-2xx response, a body that is not JSON, or a network failure
 */
export async function apiGet(path, params) {
  let response;
  try {
    response = await fetch(path + buildQuery(params), {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the TRACKllm server.");
  }

  const body = await readJson(response);
  if (!response.ok) {
    const error = body?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "HTTP_ERROR",
      error?.message ?? `Request failed with status ${response.status}.`,
    );
  }
  if (body === undefined) {
    throw new ApiError(response.status, "INVALID_RESPONSE", "The server sent an unreadable response.");
  }
  return body;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}
