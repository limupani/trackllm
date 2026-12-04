import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { openDatabase, closeDatabase } from "./db/database.js";
import { logger } from "./lib/logger.js";

let config;
try {
  config = loadConfig();
} catch (err) {
  logger.error(err.message);
  process.exit(1);
}

const db = openDatabase(config.databasePath);
const app = createApp({ db, config });

const server = app.listen(config.port, () => {
  logger.info("TRACKllm server started", { port: config.port });
});

function shutDown(signal) {
  logger.info("TRACKllm server stopping", { signal });
  server.close(() => {
    closeDatabase(db);
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
