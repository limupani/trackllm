import express from "express";
import helmet from "helmet";
import { notFound } from "./errors.js";
import { errorHandler } from "./middleware/error-handler.js";
import { loadRules } from "./config.js";
import { createTraceRepository } from "./repositories/trace-repository.js";
import { createEvaluationRepository } from "./repositories/evaluation-repository.js";
import { createFlagRepository } from "./repositories/flag-repository.js";
import { createIngestService } from "./services/ingest-service.js";
import { createEvaluationService } from "./services/evaluation-service.js";
import { createIngestRouter } from "./routes/ingest.js";
import { createTraceService } from "./services/trace-service.js";
import { createTracesRouter } from "./routes/traces.js";

/**
 * Build the Express app without listening, so tests can use Supertest.
 * @param {{ db?: import("better-sqlite3").Database, config: { port: number, databasePath: string, apiKey: string, rules?: object } }} deps
 *   Without `config.rules`, the rule settings come from server/config/rules.json.
 * @returns {import("express").Express}
 */
export function createApp({ db, config }) {
  const app = express();
  app.locals.db = db;
  app.locals.config = config;

  app.use(helmet());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Routes that need storage are only mounted with a database (the T01 tests build the app without one).
  if (db) {
    const traceRepository = createTraceRepository(db);
    const evaluationRepository = createEvaluationRepository(db);
    const evaluationService = createEvaluationService({
      traceRepository,
      evaluationRepository,
      settings: config.rules ?? loadRules(),
    });
    // D8: evaluation runs in setImmediate, after the 201 reply.
    const ingestService = createIngestService({
      traceRepository,
      onStored: (id) => evaluationService.evaluate(id),
    });
    app.use(createIngestRouter({ ingestService, apiKey: config.apiKey }));
    const traceService = createTraceService({
      traceRepository,
      evaluationRepository,
      flagRepository: createFlagRepository(db),
    });
    app.use(createTracesRouter({ traceService }));
  }

  app.use("/api", (req, res, next) => {
    next(notFound(`No API route for ${req.method} ${req.originalUrl}.`));
  });

  app.use(errorHandler);
  return app;
}
