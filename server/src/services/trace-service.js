import { notFound } from "../errors.js";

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

// The API shows no traceId inside `evaluation`, and `failedRules` is always an array ([] when none failed).
function toEvaluation(result) {
  if (!result) return null;
  const { traceId, failedRules, ...rest } = result;
  return { ...rest, failedRules: failedRules ?? [] };
}

/**
 * Trace queries for the Dashboard.
 * @param {{ traceRepository: object, evaluationRepository: { findByTraceId(id: string): object | null },
 *   flagRepository: { find(traceId: string): object | null } }} deps
 */
export function createTraceService({ traceRepository, evaluationRepository, flagRepository }) {
  return {
    /**
     * One trace with its evaluation and manual flag (FR-039, FR-040).
     * @param {string} id
     * @returns {object} Every trace field plus `evaluation`, `manualFlag` (each object or null) and `flagged`.
     * @throws {import("../errors.js").AppError} NOT_FOUND when no trace has this id.
     */
    getDetail(id) {
      const trace = traceRepository.findById(id);
      if (!trace) throw notFound("No trace with this id.");
      const evaluation = toEvaluation(evaluationRepository.findByTraceId(id));
      const manualFlag = flagRepository.find(id);
      // BR-03: flagged by a rule check or by hand.
      const flagged = (evaluation?.rulesFlagged ?? false) || manualFlag !== null;
      return { ...trace, evaluation, manualFlag, flagged };
    },

    /**
     * @returns {{ models: string[] }} Distinct model names, sorted, for the filter dropdown.
     */
    listModels() {
      return { models: traceRepository.listModels() };
    },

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
