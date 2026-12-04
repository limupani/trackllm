const WARNING_INTERVAL_MS = 30_000;

export const DELIVERY_WARNING = "TRACKllm: trace not delivered";

/**
 * Creates the TraceSender: posts each trace to the Collector API without anyone waiting (D5, FR-007, FR-008).
 * A failed or dropped trace is lost; there are no retries. Nothing here can throw to the caller (NFR-013).
 *
 * @param {object} options
 * @param {string} options.collectorUrl e.g. http://localhost:3000
 * @param {string} options.apiKey sent as X-TrackLLM-Key (D4)
 * @param {number} [options.timeoutMs] time-out for one send
 * @param {number} [options.maxPending] sends in flight before new traces are dropped
 * @param {{ warn: (message: string) => void }} [options.logger]
 * @param {() => number} [options.now] clock for the warning limit, replaced in tests
 * @returns {{ send: (trace: object) => void, pendingCount: () => number }}
 */
export function createTraceSender({
  collectorUrl,
  apiKey,
  timeoutMs = 3000,
  maxPending = 100,
  logger = console,
  now = Date.now,
}) {
  const url = `${String(collectorUrl).replace(/\/+$/, "")}/api/ingest`;
  let pending = 0;
  let lastWarningAt = -Infinity;

  // Only the reason and HTTP status are logged: traces hold prompts and responses.
  function warn(reason) {
    try {
      const time = now();
      if (time - lastWarningAt < WARNING_INTERVAL_MS) return;
      lastWarningAt = time;
      logger.warn(`${DELIVERY_WARNING} (${reason})`);
    } catch {
      // A broken logger must not reach the Host Application.
    }
  }

  async function deliver(body) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-TrackLLM-Key": apiKey },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) warn(`HTTP ${response.status}`);
      // Reading the reply to the end frees the connection for the next trace.
      await response.arrayBuffer();
    } catch (error) {
      warn(error?.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : "network error");
    } finally {
      pending -= 1;
    }
  }

  function send(trace) {
    try {
      if (pending >= maxPending) {
        warn(`${maxPending} traces already in flight, trace dropped`);
        return;
      }
      const body = JSON.stringify(trace);
      pending += 1;
      // deliver() already catches everything; this .catch makes an unhandled rejection impossible.
      deliver(body).catch(() => {});
    } catch {
      warn("trace could not be sent");
    }
  }

  return { send, pendingCount: () => pending };
}
