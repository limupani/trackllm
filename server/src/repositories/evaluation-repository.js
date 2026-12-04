function fromRow(row) {
  return {
    traceId: row.trace_id,
    rulesFlagged: row.rules_flagged === 1,
    failedRules: row.failed_rules === null ? null : JSON.parse(row.failed_rules),
    evaluatedAt: row.evaluated_at,
    judgeState: row.judge_state,
    judgeScore: row.judge_score,
    judgeExplanation: row.judge_explanation,
    judgeModel: row.judge_model,
  };
}

/**
 * Data access for the evaluation_results table (one row per trace). All SQL uses bound parameters.
 * @param {import("better-sqlite3").Database} db
 */
export function createEvaluationRepository(db) {
  // Upsert, not INSERT OR REPLACE: a re-run replaces the rule columns but keeps the judge columns (P3).
  const saveStatement = db.prepare(
    `INSERT INTO evaluation_results (trace_id, rules_flagged, failed_rules, evaluated_at)
     VALUES (@trace_id, @rules_flagged, @failed_rules, @evaluated_at)
     ON CONFLICT (trace_id) DO UPDATE SET
       rules_flagged = excluded.rules_flagged,
       failed_rules  = excluded.failed_rules,
       evaluated_at  = excluded.evaluated_at`,
  );
  const findStatement = db.prepare("SELECT * FROM evaluation_results WHERE trace_id = ?");

  return {
    /**
     * Store the rule-check result of a trace, replacing any earlier one.
     * @param {{ traceId: string, rulesFlagged: boolean, failedRules: string[] | null, evaluatedAt: string }} result
     */
    save(result) {
      saveStatement.run({
        trace_id: result.traceId,
        rules_flagged: result.rulesFlagged ? 1 : 0,
        failed_rules: result.failedRules && result.failedRules.length > 0 ? JSON.stringify(result.failedRules) : null,
        evaluated_at: result.evaluatedAt,
      });
    },

    /**
     * @param {string} traceId
     * @returns {object | null} The result with camelCase fields, or null if there is none.
     */
    findByTraceId(traceId) {
      const row = findStatement.get(traceId);
      return row ? fromRow(row) : null;
    },
  };
}
