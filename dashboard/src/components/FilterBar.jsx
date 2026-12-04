import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { apiGet } from "../api/client.js";
import {
  debounce,
  modelOptions,
  searchQueryValue,
  syncSearchText,
  withFilter,
} from "../lib/trace-list.js";

export const SEARCH_DELAY_MS = 300;

/** [URL value, label]; "" means the filter is off. */
export const STATUS_OPTIONS = [
  ["", "All"],
  ["success", "Success"],
  ["error", "Error"],
];

export const FLAGGED_OPTIONS = [
  ["", "All"],
  ["true", "Flagged only"],
  ["false", "Not flagged"],
];

/**
 * Filter bar above the Trace List (docs/UI_SPEC.md Screen 03, 6 Dec scope: search, model,
 * status, flagged, Clear filters). Every value lives in the URL (D16); any change goes back to
 * page 1. Typing in the search box updates the URL 300 ms after the last key, or on Enter.
 * @param {{ clearCount: number, onClear: () => void }} props
 *   clearCount goes up on every "Clear filters" (from this bar or from the empty state), so a
 *   search still waiting for its 300 ms is dropped and the box is emptied.
 */
export default function FilterBar({ clearCount, onClear }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const [text, setText] = useState(urlQ);
  const knownQ = useRef(urlQ);
  const models = useModels();

  // The debounced call outlives the render that started it, so it reads the newest values here.
  const latest = useRef(null);
  useEffect(() => {
    latest.current = { setSearchParams, urlQ };
  });

  const applySearch = (value) => {
    const q = searchQueryValue(value);
    knownQ.current = q;
    if (q === latest.current.urlQ) return; // same search: keep the page the user is on
    latest.current.setSearchParams((prev) => withFilter(prev, "q", q), { replace: true });
  };
  const applySearchRef = useRef(applySearch);
  applySearchRef.current = applySearch;

  const delayedSearch = useMemo(
    () => debounce((value) => applySearchRef.current(value), SEARCH_DELAY_MS),
    [],
  );
  useEffect(() => () => delayedSearch.cancel(), [delayedSearch]);

  useEffect(() => {
    const next = syncSearchText({ urlQ, knownQ: knownQ.current, text });
    knownQ.current = next.knownQ;
    if (next.text !== text) {
      delayedSearch.cancel();
      setText(next.text);
    }
  }, [urlQ]); // only an outside change of q may replace what is being typed

  const seenClearCount = useRef(clearCount);
  useEffect(() => {
    if (clearCount === seenClearCount.current) return;
    seenClearCount.current = clearCount;
    delayedSearch.cancel();
    knownQ.current = "";
    setText("");
  }, [clearCount]);

  return (
    <FilterBarView
      searchText={text}
      model={searchParams.get("model") ?? ""}
      status={searchParams.get("status") ?? ""}
      flagged={searchParams.get("flagged") ?? ""}
      models={models}
      onSearchChange={(value) => {
        setText(value);
        delayedSearch(value);
      }}
      onSearchSubmit={() => {
        delayedSearch.cancel();
        applySearch(text);
      }}
      onFilterChange={(key, value) => setSearchParams((prev) => withFilter(prev, key, value))}
      onClear={onClear}
    />
  );
}

/** Model names for the dropdown; an empty list when the request fails (only "All models"). */
function useModels() {
  const [models, setModels] = useState([]);
  useEffect(() => {
    let current = true;
    apiGet("/api/models")
      .then((data) => current && Array.isArray(data?.models) && setModels(data.models))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  return models;
}

/**
 * The filter controls, without hooks so they can be tested with renderToString.
 * DOM order is the keyboard order: search, model, status, flagged, Clear filters.
 * @param {{
 *   searchText: string, model: string, status: string, flagged: string, models: string[],
 *   onSearchChange: (text: string) => void, onSearchSubmit: () => void,
 *   onFilterChange: (key: string, value: string) => void, onClear: () => void,
 * }} props
 */
export function FilterBarView({
  searchText,
  model,
  status,
  flagged,
  models,
  onSearchChange,
  onSearchSubmit,
  onFilterChange,
  onClear,
}) {
  const modelChoices = [["", "All models"], ...modelOptions(models, model).map((m) => [m, m])];
  return (
    <form
      className="filter-bar"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearchSubmit();
      }}
    >
      <div className="filter-bar__field filter-bar__field--search">
        <label htmlFor="filter-q">Search prompts and responses</label>
        <input
          id="filter-q"
          type="search"
          maxLength={200}
          value={searchText}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
      <SelectField
        id="filter-model"
        label="Model"
        value={model}
        options={modelChoices}
        onChange={(value) => onFilterChange("model", value)}
      />
      <SelectField
        id="filter-status"
        label="Status"
        value={status}
        options={STATUS_OPTIONS}
        onChange={(value) => onFilterChange("status", value)}
      />
      <SelectField
        id="filter-flagged"
        label="Flagged"
        value={flagged}
        options={FLAGGED_OPTIONS}
        onChange={(value) => onFilterChange("flagged", value)}
      />
      <button type="button" className="button" onClick={onClear}>
        Clear filters
      </button>
    </form>
  );
}

function SelectField({ id, label, value, options, onChange }) {
  return (
    <div className="filter-bar__field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}
