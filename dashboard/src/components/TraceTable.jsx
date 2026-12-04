import { Link, useLocation, useNavigate } from "react-router";
import StatusBadge from "./StatusBadge.jsx";
import FlagBadge from "./FlagBadge.jsx";
import { formatCost, formatDateTime, formatLatency, formatTokens } from "../lib/format.js";

const DASH = "—";

/** Column order from docs/UI_SPEC.md Screen 03 (FR-037). */
export const COLUMNS = [
  "Time",
  "Model",
  "Prompt",
  "Response",
  "Latency",
  "Cost",
  "Tokens",
  "Status",
  "Flag",
  "Score",
];

/**
 * @param {{ items: object[] }} props rows from GET /api/traces
 */
export default function TraceTable({ items }) {
  return (
    <div className="table-wrap">
      <table className="trace-table">
        <thead>
          <tr>
            {COLUMNS.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((trace) => (
            <TraceRow key={trace.id} trace={trace} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The Time cell holds a real link, so keyboard, screen readers and "open in new tab" work.
 * Clicking anywhere else on the row is a mouse convenience only.
 */
function TraceRow({ trace }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const href = `/traces/${trace.id}`;
  // "← Back to list" on the detail page returns to these filters and this page (FR-039, D16).
  const linkState = { listSearch: search };

  function handleRowClick(event) {
    if (event.target.closest("a, button")) return;
    if (window.getSelection?.().toString()) return;
    navigate(href, { state: linkState });
  }

  return (
    <tr className="trace-table__row" onClick={handleRowClick}>
      <td className="trace-table__nowrap">
        <Link to={href} state={linkState}>{formatDateTime(trace.timestamp)}</Link>
      </td>
      <td className="trace-table__nowrap">{trace.model}</td>
      <td className="trace-table__preview">{trace.promptPreview ?? DASH}</td>
      <td className="trace-table__preview">
        <ResponsePreview text={trace.responsePreview} />
      </td>
      <td className="trace-table__number">{formatLatency(trace.latencyMs)}</td>
      <td className="trace-table__number">{formatCost(trace.costUsd)}</td>
      <td className="trace-table__number">{formatTokens(trace.totalTokens)}</td>
      <td>
        <StatusBadge status={trace.status} />
      </td>
      <td>
        <FlagBadge flagged={trace.flagged} />
      </td>
      <td className="trace-table__number">{DASH}</td>
    </tr>
  );
}

/** null (error trace, no response) → "—"; an empty or whitespace-only answer → muted "(empty)". */
function ResponsePreview({ text }) {
  if (text === null || text === undefined) return DASH;
  if (text.trim() === "") return <span className="trace-table__empty">(empty)</span>;
  return text;
}
