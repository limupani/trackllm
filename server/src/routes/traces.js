import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";

const number = z.coerce.number().nonnegative();
// UTC "Z" form, the same as stored timestamps (D22), so text comparison in SQL equals time order.
const dateTime = z.iso.datetime({ offset: true }).transform((ts) => new Date(ts).toISOString());

function minNotAboveMax(query, ctx, min, max) {
  if (query[min] !== undefined && query[max] !== undefined && query[min] > query[max]) {
    ctx.addIssue({ code: "custom", path: [min], message: `Must not be greater than ${max}` });
  }
}

// Not strict: unknown keys are dropped, so extra parameters in a Dashboard URL do no harm.
export const searchQuerySchema = z
  .object({
    model: z.string().min(1).max(100).optional(),
    status: z.enum(["success", "error"]).optional(),
    flagged: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
    from: dateTime.optional(),
    to: dateTime.optional(),
    minCost: number.optional(),
    maxCost: number.optional(),
    minLatency: number.int().optional(),
    maxLatency: number.int().optional(),
    q: z.string().min(1).max(200).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  })
  .superRefine((query, ctx) => {
    minNotAboveMax(query, ctx, "minCost", "maxCost");
    minNotAboveMax(query, ctx, "minLatency", "maxLatency");
    minNotAboveMax(query, ctx, "from", "to");
  });

// Strict RFC 9562 UUID: the server creates ids with crypto.randomUUID() (v4).
const idParamsSchema = z.object({ id: z.uuid() });

/**
 * GET /api/traces (filtered, paged list, newest first), GET /api/traces/:id (detail)
 * and GET /api/models (model names for the filter dropdown).
 * @param {{ traceService: { search(query: object): object, getDetail(id: string): object, listModels(): object } }} deps
 * @returns {import("express").Router}
 */
export function createTracesRouter({ traceService }) {
  const router = Router();
  router.get("/api/traces", validate({ query: searchQuerySchema }), (req, res) => {
    res.json(traceService.search(req.query));
  });
  router.get("/api/traces/:id", validate({ params: idParamsSchema }), (req, res) => {
    res.json(traceService.getDetail(req.params.id));
  });
  router.get("/api/models", (req, res) => {
    res.json(traceService.listModels());
  });
  return router;
}
