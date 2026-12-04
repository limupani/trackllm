import { AppError } from "../errors.js";
import { logger } from "../lib/logger.js";

/**
 * Express error handler: turns any error into the shared JSON error format.
 * Unknown errors are logged with their stack and returned as a generic 500.
 * @type {import("express").ErrorRequestHandler}
 */
// Express recognises error handlers by their four parameters, so `next` must stay.
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json(err.toBody());
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json(new AppError(400, "VALIDATION_ERROR", "The request body is not valid JSON.").toBody());
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json(new AppError(413, "PAYLOAD_TOO_LARGE", "The request body is too large.").toBody());
  }
  logger.error("Unhandled error", { method: req.method, path: req.path, stack: err.stack });
  return res.status(500).json(new AppError(500, "INTERNAL_ERROR", "Something went wrong on the server.").toBody());
}
