import { logger } from "../lib/logger.js";
import { emptyResponse } from "../evaluation/rules/empty-response.js";
import { minLength } from "../evaluation/rules/min-length.js";
import { errorKeyword } from "../evaluation/rules/error-keyword.js";

// The order here is the order of failedRules (docs/EVALUATION_RULES.md).
const RULES = [emptyResponse, minLength, errorKeyword];

/**
 * Run every rule in order. `too_short` is skipped after `empty_response`, so one empty answer counts once.
 * @param {object} trace
 * @param {{ minResponseLength: number, errorKeywords: string[] }} settings
 * @returns {string[]} Names of the failed rules.
 */
function runRules(trace, settings) {
  const failed = [];
  for (const rule of RULES) {
    if (rule === minLength && failed.includes(emptyResponse.name)) continue;
    const outcome = rule.check(trace, settings);
    if (outcome) failed.push(outcome.rule);
  }
  return failed;
}

/**
 * Rule-based checks for stored traces (FR-016 to FR-020). Never throws (NFR-014).
 * @param {{ traceRepository: { findById(id: string): object | null }, evaluationRepository: { save(result: object): void }, settings: { minResponseLength: number, errorKeywords: string[] } }} deps
 */
export function createEvaluationService({ traceRepository, evaluationRepository, settings }) {
  return {
    /**
     * Evaluate one trace and store the result. A failure is logged with the trace id only.
     * @param {string} traceId
     */
    evaluate(traceId) {
      try {
        const trace = traceRepository.findById(traceId);
        if (!trace) throw new Error("trace not found");
        // FR-019: error traces get a row, but no checks run.
        const failedRules = trace.status === "error" ? [] : runRules(trace, settings);
        evaluationRepository.save({
          traceId,
          rulesFlagged: failedRules.length > 0,
          failedRules: failedRules.length > 0 ? failedRules : null,
          evaluatedAt: new Date().toISOString(),
        });
      } catch {
        // The error message could quote the response text, so only the id is logged.
        logger.error("evaluation failed", { traceId });
      }
    },
  };
}
