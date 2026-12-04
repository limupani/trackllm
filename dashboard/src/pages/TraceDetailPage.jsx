import { Link, useParams } from "react-router";
import EmptyState from "../components/EmptyState.jsx";

/** Placeholder until T15 builds the Trace Detail screen. */
export default function TraceDetailPage() {
  const { id } = useParams();
  return (
    <>
      <p>
        <Link to="/traces">← Back to list</Link>
      </p>
      <h1>Trace</h1>
      <EmptyState title="Trace detail coming soon." message={`Trace ID: ${id}`} />
    </>
  );
}
