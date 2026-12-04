/**
 * Data access for the manual_flags table (one row per trace). All SQL uses bound parameters.
 * Adding and removing flags comes in T18.
 * @param {import("better-sqlite3").Database} db
 */
export function createFlagRepository(db) {
  const findStatement = db.prepare("SELECT note, flagged_at FROM manual_flags WHERE trace_id = ?");

  return {
    /**
     * @param {string} traceId
     * @returns {{ note: string | null, flaggedAt: string } | null} The manual flag, or null if there is none.
     */
    find(traceId) {
      const row = findStatement.get(traceId);
      return row ? { note: row.note, flaggedAt: row.flagged_at } : null;
    },
  };
}
