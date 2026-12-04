import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";

const MEMORY_PATH = ":memory:";
const schemaSql = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

/**
 * Open the SQLite database, create its folder if needed and make sure all tables exist.
 * @param {string} path File path, or ":memory:" for tests.
 * @returns {import("better-sqlite3").Database}
 */
export function openDatabase(path) {
  const inMemory = path === MEMORY_PATH;
  if (!inMemory) {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new Database(path);
  if (!inMemory) {
    db.pragma("journal_mode = WAL");
  }
  db.pragma("foreign_keys = ON");
  db.exec(schemaSql);
  return db;
}

/**
 * Close the connection. Safe to call on an already closed connection.
 * @param {import("better-sqlite3").Database} db
 */
export function closeDatabase(db) {
  if (db.open) {
    db.close();
  }
}
