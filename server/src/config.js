import { readFileSync } from "node:fs";
import { z } from "zod";

const MIN_API_KEY_LENGTH = 32;

const DEFAULT_RULES_PATH = new URL("../config/rules.json", import.meta.url);

const rulesSchema = z.object({
  minResponseLength: z.number().int().min(0),
  errorKeywords: z.array(z.string().trim().min(1)),
});

/**
 * Read and validate the rule-check settings (D9).
 * @param {string | URL} [path] Defaults to server/config/rules.json.
 * @returns {{ minResponseLength: number, errorKeywords: string[] }}
 */
export function loadRules(path = DEFAULT_RULES_PATH) {
  const result = rulesSchema.safeParse(JSON.parse(readFileSync(path, "utf8")));
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid rule settings: ${problems.join("; ")}. See docs/EVALUATION_RULES.md.`);
  }
  return result.data;
}

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_PATH: z.string().min(1).default("../data/trackllm.db"),
  TRACKLLM_API_KEY: z
    .string({ error: "is required" })
    .min(MIN_API_KEY_LENGTH, `must be at least ${MIN_API_KEY_LENGTH} characters`),
});

/**
 * Read and validate server settings from environment variables.
 * The error message names the bad variables but never shows their values.
 * @param {Record<string, string | undefined>} [env]
 * @returns {{ port: number, databasePath: string, apiKey: string, rules: { minResponseLength: number, errorKeywords: string[] } }}
 */
export function loadConfig(env = process.env) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid configuration: ${problems.join("; ")}. See .env.example.`);
  }
  const { PORT, DATABASE_PATH, TRACKLLM_API_KEY } = result.data;
  return { port: PORT, databasePath: DATABASE_PATH, apiKey: TRACKLLM_API_KEY, rules: loadRules() };
}
