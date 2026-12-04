/**
 * @param {{ message?: string }} props
 */
export default function LoadingState({ message = "Loading…" }) {
  return (
    <div className="state" role="status">
      <p className="state__message">{message}</p>
    </div>
  );
}
