/**
 * @param {{ title: string, message?: string, children?: import("react").ReactNode }} props
 *   children: an optional action, such as a "Clear filters" button.
 */
export default function EmptyState({ title, message, children }) {
  return (
    <div className="state">
      <p className="state__title">{title}</p>
      {message && <p className="state__message">{message}</p>}
      {children}
    </div>
  );
}
