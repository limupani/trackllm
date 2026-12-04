// Helpers for the Trace Detail screen (docs/UI_SPEC.md Screen 04).

const RULE_LABELS = {
  empty_response: "Empty response",
  too_short: "Response too short",
  error_keyword: "Contains an error phrase",
};

/**
 * Readable label for a rule id from docs/EVALUATION_RULES.md. An unknown id is shown as it is.
 * @param {string} ruleId e.g. "too_short"
 * @returns {string}
 */
export function ruleLabel(ruleId) {
  return RULE_LABELS[ruleId] ?? ruleId;
}

/**
 * Where "← Back to list" goes. The Trace List passes its query string in router state
 * (`{ listSearch: "?page=2&status=error" }`); anything else falls back to plain `/traces`.
 * @param {unknown} state location.state of the detail page
 * @returns {string}
 */
export function backToListHref(state) {
  const search = state?.listSearch;
  if (typeof search === "string" && search.startsWith("?") && search.length > 1) {
    return `/traces${search}`;
  }
  return "/traces";
}

/**
 * True when the API says the trace does not exist. A malformed id (400) cannot exist either,
 * so it is shown as "Trace not found." too.
 * @param {unknown} error from apiGet
 * @returns {boolean}
 */
export function isNotFound(error) {
  return error?.status === 404 || error?.status === 400;
}
