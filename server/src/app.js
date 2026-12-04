import express from "express";
import helmet from "helmet";
import { notFound } from "./errors.js";
import { errorHandler } from "./middleware/error-handler.js";

/**
 * Build the Express app without listening, so tests can use Supertest.
 * @param {{ db?: unknown, config: { port: number, databasePath: string, apiKey: string } }} deps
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

  app.use("/api", (req, res, next) => {
    next(notFound(`No API route for ${req.method} ${req.originalUrl}.`));
  });

  app.use(errorHandler);
  return app;
}
