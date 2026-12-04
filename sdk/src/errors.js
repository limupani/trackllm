/**
 * Thrown by chat() when the LLM provider answers with an HTTP error (FR-002).
 * `message` is the provider's own readable message when it gave one;
 * `body` is the provider's error JSON, unchanged.
 */
export class ProviderError extends Error {
  /**
   * @param {string} message readable provider message
   * @param {{ status: number, body: any }} details
   */
  constructor(message, { status, body }) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.body = body;
  }
}
