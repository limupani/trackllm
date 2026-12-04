import { randomUUID } from "node:crypto";
import { logger } from "../lib/logger.js";

/**
 * Stores incoming traces. `onStored(id)` runs after the insert, outside the
 * request (setImmediate), and its failure never affects storage (D8).
 * @param {{ traceRepository: { insert(trace: object): void }, onStored?: (id: string) => void }} deps
 */
export function createIngestService({ traceRepository, onStored }) {
  return {
    /**
     * @param {object} trace A validated trace with camelCase fields.
     * @returns {string} The new trace id.
     */
    ingest(trace) {
      const id = randomUUID();
      traceRepository.insert({ ...trace, id, receivedAt: new Date().toISOString() });
      if (onStored) {
        setImmediate(() => {
          try {
            onStored(id);
          } catch (err) {
            logger.error("onStored hook failed", { traceId: id, stack: err.stack });
          }
        });
      }
      return id;
    },
  };
}
