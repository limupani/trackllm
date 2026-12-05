import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { apiGet } from "../api/client.js";
import { backToListHref, isNotFound, ruleLabel } from "../lib/trace-detail.js";
import { formatCost, formatDateTime, formatLatency, formatTokens } from "../lib/format.js";
import StatusBadge from "../components/StatusBadge.jsx";
import FlagBadge from "../components/FlagBadge.jsx";
import CopyButton from "../components/CopyButton.jsx";
import LoadingState from "../components/LoadingState.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorState from "../components/ErrorState.jsx";

const DASH = "—";

/** Trace Detail (docs/UI_SPEC.md Screen 04, FR-039, FR-040). */
export default function TraceDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ status: "loading" });

  useEffect(() => {
    let current = true; // ignore a response that arrives after the id changed
    setResult({ status: "loading" });
    apiGet(`/api/traces/${encodeURIComponent(id)}`)
      .then((trace) => current && setResult({ status: "success", trace }))
      .catch((error) => current && setResult({ status: isNotFound(error) ? "notFound" : "error" }));
    return () => {
      current = false;
    };
  }, [id, reloadCount]);

  return (
    <TraceDetailView
      result={result}
      backHref={backToListHref(location.state)}
      onRetry={() => setReloadCount((n) => n + 1)}
    />
  );
}

/**
 * The whole screen for one fetch result. Free of hooks so it can be tested with renderToString.
 * @param {{
 *   result: { status: "loading" } | { status: "error" } | { status: "notFound" } |
 *     { status: "success", trace: object },
 *   backHref: string,
 *   onRetry: () => void,
 * }} props
 */
export function TraceDetailView({ result, backHref, onRetry }) {
  return (
    <>
      <p>
        <Link to={backHref}>← Back to list</Link>
      </p>
      <TraceDetailBody result={result} backHref={backHref} onRetry={onRetry} />
    </>
  );
}

function TraceDetailBody({ result, backHref, onRetry }) {
  if (result.status === "loading") return <LoadingState message="Loading trace…" />;
  if (result.status === "notFound") {
    return (
      <EmptyState title="Trace not found." message="It may have been deleted, or the link is wrong.">
        <Link to={backHref}>Back to the trace list</Link>
      </EmptyState>
    );
  }
  if (result.status === "error") {
    return (
      <ErrorState
        message="Could not load this trace. Check that the TRACKllm server is running."
        onRetry={onRetry}
      />
    );
  }

  const { trace } = result;
  return (
    <>
      <TraceHeader trace={trace} />
      <MetadataGrid trace={trace} />
      <TextBlock title="Prompt" text={trace.prompt} />
      {trace.status === "error" ? (
        <ErrorBlock message={trace.errorMessage} />
      ) : (
        <TextBlock title="Response" text={trace.response} />
      )}
      <EvaluationPanel evaluation={trace.evaluation} status={trace.status} />
      {/* Manual flag panel goes here (T18). */}
    </>
  );
}

function TraceHeader({ trace }) {
  return (
    <header className="detail-header">
      <h1>Trace</h1>
      <StatusBadge status={trace.status} />
      <FlagBadge flagged={trace.flagged} />
      <span className="detail-header__meta">{trace.model}</span>
      <span className="detail-header__meta">{formatDateTime(trace.timestamp)}</span>
    </header>
  );
}

function MetadataGrid({ trace }) {
  const rows = [
    ["Provider", trace.provider ?? DASH],
    ["Model", trace.model ?? DASH],
    ["Time", formatDateTime(trace.timestamp)],
    ["Received", formatDateTime(trace.receivedAt)],
    ["Latency", formatLatency(trace.latencyMs)],
    ["Cost", formatCost(trace.costUsd)],
    ["Input tokens", formatTokens(trace.inputTokens)],
    ["Output tokens", formatTokens(trace.outputTokens)],
    ["Total tokens", formatTokens(trace.totalTokens)],
  ];
  return (
    <section className="card" aria-label="Trace details">
      <dl className="meta-grid">
        <div className="meta-grid__item">
          <dt>Trace ID</dt>
          <dd className="meta-grid__id">
            <code>{trace.id}</code>
            <CopyButton text={trace.id} label="Copy trace ID" />
          </dd>
        </div>
        {rows.map(([label, value]) => (
          <div key={label} className="meta-grid__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Full text, line breaks kept; very long text scrolls inside the block (FR-039). */
function TextBlock({ title, text }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <BlockText text={text} />
    </section>
  );
}

function BlockText({ text }) {
  if (text === null || text === undefined) return <p className="muted">{DASH}</p>;
  if (text.trim() === "") return <p className="muted">(empty)</p>;
  return <pre className="text-block">{text}</pre>;
}

/** An error trace shows the provider's error in place of the response. */
function ErrorBlock({ message }) {
  return (
    <section className="card">
      <h2>Response</h2>
      <pre className="text-block text-block--error">
        <span aria-hidden="true">✕ </span>
        {message || "The call failed. No error message was recorded."}
      </pre>
    </section>
  );
}

/** Failed rules with readable labels, and the judge (P3, so "Not scored" for now) (FR-040). */
function EvaluationPanel({ evaluation, status }) {
  return (
    <section className="card">
      <h2>Evaluation</h2>
      <h3 className="card__subtitle">Rule checks</h3>
      <RuleResults evaluation={evaluation} status={status} />
      <h3 className="card__subtitle">Judge</h3>
      <JudgeResult evaluation={evaluation} />
    </section>
  );
}

function RuleResults({ evaluation, status }) {
  // FR-019: error traces are never checked, so their empty failure list must not read as "passed".
  if (status === "error") return <p className="muted">Rule checks were skipped because the call failed.</p>;
  if (!evaluation) return <p className="muted">Rule checks have not run for this trace.</p>;
  if (evaluation.failedRules.length === 0) {
    return (
      <p className="rule-pass">
        <span aria-hidden="true">✓ </span>All rule checks passed
      </p>
    );
  }
  return (
    <ul className="rule-list">
      {evaluation.failedRules.map((ruleId) => (
        <li key={ruleId}>
          <span className="badge badge--flagged">
            <span aria-hidden="true">⚑</span>
            {ruleLabel(ruleId)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function JudgeResult({ evaluation }) {
  if (evaluation?.judgeState !== "scored") return <p className="muted">Not scored</p>;
  return (
    <>
      <p>Score: {evaluation.judgeScore} / 5</p>
      {evaluation.judgeExplanation && <p>{evaluation.judgeExplanation}</p>}
    </>
  );
}
