import { createHash, timingSafeEqual } from "node:crypto";
import { unauthorized } from "../errors.js";

// Hashing both sides gives two 32-byte buffers, so timingSafeEqual never sees
// different lengths and the comparison time does not reveal the key length.
function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest();
}

/**
 * Express middleware: the request must carry the configured key in `X-TrackLLM-Key`.
 * Missing or wrong key → 401 UNAUTHORIZED. The key is never logged.
 * @param {string} apiKey The configured TRACKLLM_API_KEY.
 * @returns {import("express").RequestHandler}
 */
export function requireApiKey(apiKey) {
  const expected = sha256(apiKey);
  return (req, res, next) => {
    const given = req.get("X-TrackLLM-Key");
    if (typeof given !== "string" || given.length === 0 || !timingSafeEqual(sha256(given), expected)) {
      return next(unauthorized());
    }
    return next();
  };
}
