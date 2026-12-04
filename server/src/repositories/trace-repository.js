// Column name ↔ JSON field name, kept in one place (docs/DATABASE_SCHEMA.md).
const COLUMNS = {
  id: "id",
  timestamp: "timestamp",
  received_at: "receivedAt",
  provider: "provider",
  model: "model",
  prompt: "prompt",
  response: "response",
  input_tokens: "inputTokens",
  output_tokens: "outputTokens",
  total_tokens: "totalTokens",
  cost_usd: "costUsd",
  latency_ms: "latencyMs",
  status: "status",
  error_message: "errorMessage",
};

const columnNames = Object.keys(COLUMNS);

function toRow(trace) {
  const row = {};
  for (const [column, field] of Object.entries(COLUMNS)) {
    row[column] = trace[field] ?? null;
  }
  return row;
}

function fromRow(row) {
  const trace = {};
  for (const [column, field] of Object.entries(COLUMNS)) {
    trace[field] = row[column];
  }
  return trace;
}

/**
 * Data access for the traces table. All SQL uses bound parameters.
 * @param {import("better-sqlite3").Database} db
 */
export function createTraceRepository(db) {
  const insertStatement = db.prepare(
    `INSERT INTO traces (${columnNames.join(", ")})
     VALUES (${columnNames.map((name) => `@${name}`).join(", ")})`,
  );
  const findByIdStatement = db.prepare(`SELECT ${columnNames.join(", ")} FROM traces WHERE id = ?`);

  return {
    /**
     * Store one trace. Throws if the id already exists.
     * @param {object} trace Trace with camelCase fields.
     */
    insert(trace) {
      insertStatement.run(toRow(trace));
    },

    /**
     * @param {string} id
     * @returns {object | null} The trace with camelCase fields, or null if not found.
     */
    findById(id) {
      const row = findByIdStatement.get(id);
      return row ? fromRow(row) : null;
    },
  };
}
