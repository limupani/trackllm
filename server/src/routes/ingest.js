import { Router } from "express";
import { z } from "zod";
import { requireApiKey } from "../middleware/require-api-key.js";
import { validate } from "../middleware/validate.js";

// Fields not marked "Required" in the contract may be null or left out.
const count = z.number().int().nonnegative().nullish();

// Strict schema from docs/API_CONTRACT.md: unknown fields are rejected.
// Timestamps may carry an offset but are stored as UTC "Z" strings, so text order equals time order.
export const traceSchema = z.strictObject({
  timestamp: z.iso.datetime({ offset: true }).transform((ts) => new Date(ts).toISOString()),
  provider: z.string().min(1).max(30),
  model: z.string().min(1).max(100),
  prompt: z.string(),
  response: z.string().nullish(),
  inputTokens: count,
  outputTokens: count,
  totalTokens: count,
  costUsd: z.number().nonnegative().nullish(),
  latencyMs: z.number().int().nonnegative(),
  status: z.enum(["success", "error"]),
  errorMessage: z.string().nullish(),
});

/**
 * POST /api/ingest: check the key, validate the trace, store it, reply 201 { id }.
 * @param {{ ingestService: { ingest(trace: object): string }, apiKey: string }} deps
 * @returns {import("express").Router}
 */
export function createIngestRouter({ ingestService, apiKey }) {
  const router = Router();
  router.post("/api/ingest", requireApiKey(apiKey), validate({ body: traceSchema }), (req, res) => {
    const id = ingestService.ingest(req.body);
    res.status(201).json({ id });
  });
  return router;
}
