/** An error that maps to an HTTP status and the shared JSON error format. */
export class AppError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} code machine-readable code, e.g. "NOT_FOUND"
   * @param {string} message readable sentence for the client
   * @param {Array<{ field: string, issue: string }>} [details]
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** @returns {{ error: { code: string, message: string, details?: Array<{ field: string, issue: string }> } }} */
  toBody() {
    const error = { code: this.code, message: this.message };
    if (this.details) error.details = this.details;
    return { error };
  }
}

/**
 * @param {string} [message]
 * @param {Array<{ field: string, issue: string }>} [details]
 * @returns {AppError}
 */
export function validationError(message = "The request is not valid.", details) {
  return new AppError(400, "VALIDATION_ERROR", message, details);
}

/**
 * @param {string} [message]
 * @returns {AppError}
 */
export function unauthorized(message = "A valid API key is required.") {
  return new AppError(401, "UNAUTHORIZED", message);
}

/**
 * @param {string} [message]
 * @returns {AppError}
 */
export function notFound(message = "The requested resource was not found.") {
  return new AppError(404, "NOT_FOUND", message);
}
