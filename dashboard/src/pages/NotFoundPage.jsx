import { Link } from "react-router";
import EmptyState from "../components/EmptyState.jsx";

export default function NotFoundPage() {
  return (
    <EmptyState title="Page not found." message="The page you asked for does not exist.">
      <Link to="/traces">Go to traces</Link>
    </EmptyState>
  );
}
