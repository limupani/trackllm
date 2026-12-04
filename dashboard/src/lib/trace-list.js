// URL ↔ API parameters and the paging summary for the Trace List (docs/UI_SPEC.md Screen 03).

/** Query parameters of GET /api/traces that count as filters (D16: they live in the URL). */
export const FILTER_KEYS = [
  "q",
  "model",
  "status",
  "flagged",
  "from",
  "to",
  "minCost",
  "maxCost",
  "minLatency",
  "maxLatency",
];

export const PAGE_SIZE = 25;

/**
 * Read the page number and the filters from the URL.
 * A missing or invalid page becomes 1; empty filter values are dropped.
 * @param {URLSearchParams} searchParams
 * @returns {{ page: number, filters: Record<string, string> }}
 */
export function readListParams(searchParams) {
  const filters = {};
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value !== null && value !== "") filters[key] = value;
  }
  return { page: parsePage(searchParams.get("page")), filters };
}

function parsePage(value) {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return page >= 1 ? page : 1;
}

/**
 * @param {Record<string, string>} filters as returned by readListParams
 * @returns {boolean}
 */
export function hasFilters(filters) {
  return Object.keys(filters).length > 0;
}

/**
 * "Showing 1–25 of 312 traces". Singular "trace" when the total is 1.
 * @param {number} page
 * @param {number} pageSize
 * @param {number} total
 * @param {number} itemCount rows actually on this page
 * @returns {string}
 */
export function pageSummary(page, pageSize, total, itemCount) {
  const first = (page - 1) * pageSize + 1;
  const last = first + itemCount - 1;
  const noun = total === 1 ? "trace" : "traces";
  return `Showing ${first}–${last} of ${formatCount(total)} ${noun}`;
}

/**
 * @param {number} pageSize
 * @param {number} total
 * @returns {number} last page number, at least 1
 */
export function lastPage(pageSize, total) {
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * New URL parameters for another page, keeping every other parameter (the filters).
 * Page 1 is left out of the URL.
 * @param {URLSearchParams} searchParams
 * @param {number} page
 * @returns {URLSearchParams}
 */
export function withPage(searchParams, page) {
  const next = new URLSearchParams(searchParams);
  if (page <= 1) next.delete("page");
  else next.set("page", String(page));
  return next;
}

const countFormat = new Intl.NumberFormat("en-US");
const formatCount = (n) => countFormat.format(n);
