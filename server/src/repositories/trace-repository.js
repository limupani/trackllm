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

// BR-03. EXISTS, not a join, so manual flags can never duplicate a row or inflate the total.
// COALESCE: a trace with no evaluation row yet counts as not flagged.
const FLAGGED_SQL = `(COALESCE(e.rules_flagged, 0) = 1
  OR EXISTS (SELECT 1 FROM manual_flags f WHERE f.trace_id = t.id))`;

const FROM_SQL = "FROM traces t LEFT JOIN evaluation_results e ON e.trace_id = t.id";

/** Make `%`, `_` and `\` in search text match themselves in a LIKE pattern with ESCAPE '\'. */
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

// Each present filter adds one fixed SQL fragment; user values only ever go into `params`.
function buildWhere(filters) {
  const clauses = [];
  const params = [];
  const add = (sql, ...values) => {
    clauses.push(sql);
    params.push(...values);
  };

  if (filters.model !== undefined) add("t.model = ?", filters.model);
  if (filters.status !== undefined) add("t.status = ?", filters.status);
  if (filters.flagged !== undefined) add(filters.flagged ? FLAGGED_SQL : `NOT ${FLAGGED_SQL}`);
  if (filters.from !== undefined) add("t.timestamp >= ?", filters.from);
  if (filters.to !== undefined) add("t.timestamp <= ?", filters.to);
  // `>=` and `<=` are never true for NULL, so traces without a cost drop out (API contract).
  if (filters.minCost !== undefined) add("t.cost_usd >= ?", filters.minCost);
  if (filters.maxCost !== undefined) add("t.cost_usd <= ?", filters.maxCost);
  if (filters.minLatency !== undefined) add("t.latency_ms >= ?", filters.minLatency);
  if (filters.maxLatency !== undefined) add("t.latency_ms <= ?", filters.maxLatency);
  if (filters.q !== undefined) {
    const pattern = `%${escapeLike(filters.q)}%`;
    add("(t.prompt LIKE ? ESCAPE '\\' OR t.response LIKE ? ESCAPE '\\')", pattern, pattern);
  }

  return { sql: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

function fromSearchRow(row) {
  return {
    id: row.id,
    timestamp: row.timestamp,
    model: row.model,
    prompt: row.prompt,
    response: row.response,
    latencyMs: row.latency_ms,
    costUsd: row.cost_usd,
    totalTokens: row.total_tokens,
    status: row.status,
    flagged: row.flagged === 1,
    judgeScore: row.judge_score,
  };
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
  const listModelsStatement = db.prepare("SELECT DISTINCT model FROM traces ORDER BY model");
  const deleteAllStatement = db.prepare("DELETE FROM traces");

  return {
    /**
     * Delete every trace. Evaluation results and manual flags go with them (ON DELETE CASCADE).
     * Used only by the seed script's --reset.
     * @returns {number} How many traces were deleted.
     */
    deleteAll() {
      return deleteAllStatement.run().changes;
    },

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

    /**
     * @returns {string[]} Distinct model names, sorted.
     */
    listModels() {
      return listModelsStatement.all().map((row) => row.model);
    },

    /**
     * Find traces matching every given filter, newest first (FR-029 to FR-036).
     * @param {{ model?: string, status?: string, flagged?: boolean, from?: string, to?: string,
     *   minCost?: number, maxCost?: number, minLatency?: number, maxLatency?: number, q?: string }} filters
     *   Absent (undefined) filters are not applied. `from` and `to` are UTC ISO strings.
     * @param {{ limit: number, offset: number }} paging
     * @returns {{ rows: object[], total: number }} Rows with camelCase fields and a boolean `flagged`.
     */
    search(filters, { limit, offset }) {
      const where = buildWhere(filters);
      // Fixed fragments only: the statement text never contains user input.
      const rows = db
        .prepare(
          `SELECT t.id, t.timestamp, t.model, t.prompt, t.response, t.latency_ms, t.cost_usd,
                  t.total_tokens, t.status, e.judge_score, ${FLAGGED_SQL} AS flagged
           ${FROM_SQL} ${where.sql}
           ORDER BY t.timestamp DESC, t.id DESC
           LIMIT ? OFFSET ?`,
        )
        .all(...where.params, limit, offset);
      const { total } = db.prepare(`SELECT COUNT(*) AS total ${FROM_SQL} ${where.sql}`).get(...where.params);
      return { rows: rows.map(fromSearchRow), total };
    },
  };
}
