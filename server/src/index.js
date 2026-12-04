import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { logger } from "./lib/logger.js";

let config;
try {
  config = loadConfig();
} catch (err) {
  logger.error(err.message);
  process.exit(1);
}

// The database is opened here from T02 onwards.
const app = createApp({ db: undefined, config });

app.listen(config.port, () => {
  logger.info("TRACKllm server started", { port: config.port });
});
