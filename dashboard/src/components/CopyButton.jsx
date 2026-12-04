import { useState } from "react";

/**
 * Copies `text` to the clipboard and says whether it worked, in words.
 * @param {{ text: string, label?: string }} props label: accessible name, e.g. "Copy trace ID"
 */
export default function CopyButton({ text, label = "Copy" }) {
  const [result, setResult] = useState(null);

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("Copied");
    } catch {
      setResult("Copy failed");
    }
  }

  return (
    <>
      <button type="button" className="button button--small" aria-label={label} onClick={handleClick}>
        Copy
      </button>
      <span className="copy-result" role="status">
        {result}
      </span>
    </>
  );
}
