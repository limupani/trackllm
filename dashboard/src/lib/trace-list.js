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

/**
 * New URL parameters with one filter set, or removed when the value is "".
 * Always drops `page`, so a changed filter starts again on page 1.
 * @param {URLSearchParams} searchParams
 * @param {string} key one of FILTER_KEYS
 * @param {string} value
 * @returns {URLSearchParams}
 */
export function withFilter(searchParams, key, value) {
  const next = new URLSearchParams(searchParams);
  if (value === "") next.delete(key);
  else next.set(key, value);
  next.delete("page");
  return next;
}

/**
 * The `q` value for what is typed in the search box: "" (no search) when it is only spaces,
 * otherwise the text exactly as typed.
 * @param {string} text
 * @returns {string}
 */
export function searchQueryValue(text) {
  return text.trim() === "" ? "" : text;
}

/**
 * Decide what the search box shows after `q` in the URL may have changed.
 * `knownQ` is the last `q` this filter bar pushed or already synced. When the URL still holds
 * it, the change was ours (or none), so the text being typed is kept. Any other value came from
 * outside (Clear filters, Back, a link) and replaces the text.
 * @param {{ urlQ: string, knownQ: string, text: string }} state
 * @returns {{ text: string, knownQ: string }}
 */
export function syncSearchText({ urlQ, knownQ, text }) {
  if (urlQ === knownQ) return { text, knownQ };
  return { text: urlQ, knownQ: urlQ };
}

/**
 * Model names for the Model select. A model chosen in the URL but missing from the list
 * (e.g. a bookmark) is added, so the select still shows what is being filtered.
 * @param {string[]} models from GET /api/models
 * @param {string} selected the `model` URL value, "" when none
 * @returns {string[]}
 */
export function modelOptions(models, selected) {
  if (selected === "" || models.includes(selected)) return models;
  return [...models, selected];
}

/**
 * Wait `ms` after the last call before running `fn` with the latest arguments.
 * @template {unknown[]} A
 * @param {(...args: A) => void} fn
 * @param {number} ms
 * @returns {((...args: A) => void) & { cancel: () => void }}
 */
export function debounce(fn, ms) {
  let timer = null;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, ms);
  };
  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  return debounced;
}
