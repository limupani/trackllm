import express from "express";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const FAILURE_MESSAGE = "Something went wrong, please try again";
export const INVALID_MESSAGE = "Please enter a message (up to 4,000 characters)";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));

const chatBodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(20)
    // Zod 4 runs this even when .min(1) failed, so an empty list must be handled here too.
    .refine((messages) => {
      const last = messages.at(-1);
      return last?.role === "user" && last.content.trim() !== "";
    }),
});

/**
 * Builds the Demo Application's Express app without listening, so tests can pass a fake client.
 * Every LLM call goes through trackllm.chat (FR-054).
 *
 * @param {object} deps
 * @param {{ chat: (request: object) => Promise<object> }} deps.trackllm TRACKllm client from createClient
 * @param {string} deps.model model name sent to the provider
 * @param {{ error: (message: string) => void }} [deps.logger]
 * @returns {import("express").Express}
 */
export function createDemoApp({ trackllm, model, logger = console }) {
  const app = express();

  app.use(express.json({ limit: "1mb" }));
  app.use(express.static(PUBLIC_DIR));

  app.post("/api/chat", async (req, res) => {
    const parsed = chatBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, INVALID_MESSAGE);
    }

    try {
      const completion = await trackllm.chat({ model, messages: parsed.data.messages });
      const reply = completion?.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || reply.trim() === "") {
        logger.error("Demo: LLM reply was empty");
        return sendError(res, 502, FAILURE_MESSAGE);
      }
      return res.json({ reply });
    } catch (error) {
      // Only the status: the error may carry prompt or provider text (NFR-009).
      logger.error(`Demo: LLM call failed (HTTP ${error?.status ?? "none"})`);
      return sendError(res, 502, FAILURE_MESSAGE);
    }
  });

  // Malformed JSON or an oversized body lands here.
  app.use((error, req, res, next) => {
    const status = error?.status >= 400 && error?.status < 500 ? 400 : 500;
    sendError(res, status, status === 400 ? INVALID_MESSAGE : FAILURE_MESSAGE);
  });

  return app;
}

function sendError(res, status, message) {
  return res.status(status).json({ error: { message } });
}
