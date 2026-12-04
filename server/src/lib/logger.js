// Callers must never pass prompts, responses, API keys or passwords in fields.

function write(stream, level, message, fields = {}) {
  const line = { time: new Date().toISOString(), level, message, ...fields };
  stream.write(`${JSON.stringify(line)}\n`);
}

/** Logger writing one JSON line per call. */
export const logger = {
  /** @param {string} message @param {object} [fields] */
  info: (message, fields) => write(process.stdout, "info", message, fields),
  /** @param {string} message @param {object} [fields] */
  warn: (message, fields) => write(process.stderr, "warn", message, fields),
  /** @param {string} message @param {object} [fields] */
  error: (message, fields) => write(process.stderr, "error", message, fields),
};
