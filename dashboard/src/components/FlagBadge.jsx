/**
 * Flag icon plus the word "Flagged" (NFR-018). Renders nothing when not flagged.
 * @param {{ flagged: boolean }} props
 */
export default function FlagBadge({ flagged }) {
  if (!flagged) return null;
  return (
    <span className="badge badge--flagged">
      <span aria-hidden="true">⚑</span>
      Flagged
    </span>
  );
}
