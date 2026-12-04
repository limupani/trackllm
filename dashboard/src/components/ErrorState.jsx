/**
 * @param {{ message: string, onRetry?: () => void }} props
 */
export default function ErrorState({ message, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <p className="state__title">{message}</p>
      {onRetry && (
        <button type="button" className="button button--primary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
