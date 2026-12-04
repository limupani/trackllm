/**
 * Trace status as icon plus word, not colour only (NFR-018).
 * @param {{ status: "success" | "error" }} props
 */
export default function StatusBadge({ status }) {
  if (status === "error") {
    return (
      <span className="badge badge--error">
        <span aria-hidden="true">✕</span>
        Error
      </span>
    );
  }
  return (
    <span className="badge badge--success">
      <span aria-hidden="true">✓</span>
      Success
    </span>
  );
}
