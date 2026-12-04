// Prints how many traces are stored and the newest five. Never prints prompt or response text.
import { loadConfig } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";

const { databasePath } = loadConfig();
const db = openDatabase(databasePath);

try {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM traces").get();
  const latest = db
    .prepare(
      // A short id keeps the table inside a normal terminal width.
      `SELECT substr(id, 1, 8) AS id, timestamp, model, status, latency_ms,
              input_tokens, output_tokens, cost_usd
       FROM traces ORDER BY timestamp DESC, id DESC LIMIT 5`,
    )
    .all();

  console.log(`Database: ${databasePath}`);
  console.log(`Traces stored: ${count}`);
  if (latest.length > 0) {
    console.table(latest);
  }
} finally {
  closeDatabase(db);
}
