import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { apiGet } from "../api/client.js";
import { hasFilters, PAGE_SIZE, readListParams, withPage } from "../lib/trace-list.js";
import FilterBar from "../components/FilterBar.jsx";
import TraceTable from "../components/TraceTable.jsx";
import Pagination from "../components/Pagination.jsx";
import LoadingState from "../components/LoadingState.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorState from "../components/ErrorState.jsx";

/** Trace List (docs/UI_SPEC.md Screen 03). Page and filters come from the URL (D16). */
export default function TraceListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, filters } = readListParams(searchParams);
  const query = searchParams.toString();
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ status: "loading" });
  const [clearCount, setClearCount] = useState(0);

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
    setClearCount((n) => n + 1);
  };

  useEffect(() => {
    let current = true; // ignore a response that arrives after the URL changed again
    setResult({ status: "loading" });
    apiGet("/api/traces", { ...filters, page, pageSize: PAGE_SIZE })
      .then((data) => current && setResult({ status: "success", data }))
      .catch(() => current && setResult({ status: "error" }));
    return () => {
      current = false;
    };
    // `query` stands for page and filters: they are new objects on every render, the string is not.
  }, [query, reloadCount]);

  return (
    <>
      <h1>Traces</h1>
      <FilterBar clearCount={clearCount} onClear={clearFilters} />
      <TraceListView
        result={result}
        page={page}
        filtered={hasFilters(filters)}
        onRetry={() => setReloadCount((n) => n + 1)}
        onPageChange={(next) => setSearchParams(withPage(searchParams, next))}
        onClearFilters={clearFilters}
      />
    </>
  );
}

/**
 * Everything below the heading, for one fetch result. Kept free of hooks so it can be tested
 * with renderToString.
 * @param {{
 *   result: { status: "loading" } | { status: "error" } |
 *     { status: "success", data: { items: object[], total: number, pageSize: number } },
 *   page: number,
 *   filtered: boolean,
 *   onRetry: () => void,
 *   onPageChange: (page: number) => void,
 *   onClearFilters: () => void,
 * }} props
 */
export function TraceListView({ result, page, filtered, onRetry, onPageChange, onClearFilters }) {
  if (result.status === "loading") return <LoadingState message="Loading traces…" />;
  if (result.status === "error") {
    return (
      <ErrorState
        message="Could not load traces. Check that the TRACKllm server is running."
        onRetry={onRetry}
      />
    );
  }

  const { items, total, pageSize } = result.data;
  if (total === 0 && !filtered) {
    return (
      <EmptyState
        title="No traces yet."
        message="Connect the SDK to your application to start recording LLM calls."
      />
    );
  }
  if (total === 0) {
    return (
      <EmptyState title="No traces match your filters.">
        <button type="button" className="button" onClick={onClearFilters}>
          Clear filters
        </button>
      </EmptyState>
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState title="No traces on this page.">
        <button type="button" className="button" onClick={() => onPageChange(1)}>
          Go to first page
        </button>
      </EmptyState>
    );
  }

  return (
    <>
      <TraceTable items={items} />
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        itemCount={items.length}
        onPageChange={onPageChange}
      />
    </>
  );
}
