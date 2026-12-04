import { z } from "zod";

const MIN_API_KEY_LENGTH = 32;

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
 * @returns {{ port: number, databasePath: string, apiKey: string }}
 */
export function loadConfig(env = process.env) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid configuration: ${problems.join("; ")}. See .env.example.`);
  }
  const { PORT, DATABASE_PATH, TRACKLLM_API_KEY } = result.data;
  return { port: PORT, databasePath: DATABASE_PATH, apiKey: TRACKLLM_API_KEY };
}
