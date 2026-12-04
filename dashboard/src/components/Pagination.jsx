import { lastPage, pageSummary } from "../lib/trace-list.js";

/**
 * "Showing 1–25 of 312 traces" plus Previous / Next (FR-036).
 * @param {{ page: number, pageSize: number, total: number, itemCount: number,
 *   onPageChange: (page: number) => void }} props
 */
export default function Pagination({ page, pageSize, total, itemCount, onPageChange }) {
  const isFirst = page <= 1;
  const isLast = page >= lastPage(pageSize, total);

  return (
    <nav className="pagination" aria-label="Pages">
      <p className="pagination__summary" aria-live="polite">
        {pageSummary(page, pageSize, total, itemCount)}
      </p>
      <div className="pagination__buttons">
        <button type="button" className="button" disabled={isFirst} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <button type="button" className="button" disabled={isLast} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </nav>
  );
}
