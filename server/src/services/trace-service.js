const PREVIEW_LENGTH = 120;

/**
 * First 120 characters, plus "…" when the text was cut. Null stays null (error traces have no response).
 * @param {string | null} text
 * @returns {string | null}
 */
export function preview(text) {
  if (text === null || text === undefined) return null;
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;
}

function toListItem(row) {
  return {
    id: row.id,
    timestamp: row.timestamp,
    model: row.model,
    promptPreview: preview(row.prompt),
    responsePreview: preview(row.response),
    latencyMs: row.latencyMs,
    costUsd: row.costUsd,
    totalTokens: row.totalTokens,
    status: row.status,
    flagged: row.flagged,
    judgeScore: row.judgeScore,
  };
}

/**
 * Trace queries for the Dashboard.
 * @param {{ traceRepository: { search(filters: object, paging: { limit: number, offset: number }): { rows: object[], total: number } } }} deps
 */
export function createTraceService({ traceRepository }) {
  return {
    /**
     * @param {{ page: number, pageSize: number } & object} query Validated query: filters plus paging.
     * @returns {{ items: object[], total: number, page: number, pageSize: number }}
     */
    search({ page, pageSize, ...filters }) {
      const { rows, total } = traceRepository.search(filters, { limit: pageSize, offset: (page - 1) * pageSize });
      return { items: rows.map(toListItem), total, page, pageSize };
    },
  };
}
