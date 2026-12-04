import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createDemoApp, FAILURE_MESSAGE } from "../src/app.js";

const MODEL = "test-model";
const SECRET_PROMPT = "my secret prompt text";

function completion(content) {
  return { choices: [{ message: { role: "assistant", content } }] };
}

function setup(chatImpl = async () => completion("Hello there")) {
  const trackllm = { chat: vi.fn(chatImpl) };
  const logger = { error: vi.fn() };
  const app = createDemoApp({ trackllm, model: MODEL, logger });
  return { app, trackllm, logger };
}

function userMessage(content = "Hi") {
  return { role: "user", content };
}

describe("POST /api/chat success", () => {
  it("FR-053 replies with the first choice's text", async () => {
    const { app } = setup();
    const res = await request(app).post("/api/chat").send({ messages: [userMessage()] });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ reply: "Hello there" });
  });

  it("FR-054 sends the whole history and the configured model through trackllm.chat", async () => {
    const { app, trackllm } = setup();
    const messages = [userMessage("Hi"), { role: "assistant", content: "Hello" }, userMessage("How are you?")];
    await request(app).post("/api/chat").send({ messages });
    expect(trackllm.chat).toHaveBeenCalledTimes(1);
    expect(trackllm.chat).toHaveBeenCalledWith({ model: MODEL, messages });
  });

  it("FR-053 accepts 20 messages and 4,000-character content", async () => {
    const { app } = setup();
    const messages = Array.from({ length: 20 }, (_, i) =>
      i % 2 === 1 ? { role: "assistant", content: "ok" } : userMessage("x".repeat(4000)),
    );
    messages[19] = userMessage("last");
    const res = await request(app).post("/api/chat").send({ messages });
    expect(res.status).toBe(200);
  });
});

describe("POST /api/chat validation (400)", () => {
  const invalidBodies = {
    "no body": undefined,
    "no messages field": {},
    "an empty list": { messages: [] },
    "21 messages": { messages: Array.from({ length: 21 }, () => userMessage()) },
    "content over 4,000 characters": { messages: [userMessage("x".repeat(4001))] },
    "empty content": { messages: [userMessage("")] },
    "a blank last message": { messages: [userMessage("   \n ")] },
    "an assistant last message": { messages: [userMessage(), { role: "assistant", content: "Hi" }] },
    "an unknown role": { messages: [{ role: "system", content: "Hi" }] },
    "content that is not a string": { messages: [{ role: "user", content: 42 }] },
  };

  for (const [name, body] of Object.entries(invalidBodies)) {
    it(`FR-053 rejects ${name} and never calls the LLM`, async () => {
      const { app, trackllm } = setup();
      const res = await request(app).post("/api/chat").send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.message).toEqual(expect.any(String));
      expect(trackllm.chat).not.toHaveBeenCalled();
    });
  }

  it("FR-053 rejects malformed JSON with 400", async () => {
    const { app, trackllm } = setup();
    const res = await request(app)
      .post("/api/chat")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.error.message).toEqual(expect.any(String));
    expect(trackllm.chat).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat failures (502)", () => {
  async function expectFailure(chatImpl) {
    const { app, logger } = setup(chatImpl);
    const res = await request(app).post("/api/chat").send({ messages: [userMessage(SECRET_PROMPT)] });
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: { message: FAILURE_MESSAGE } });
    return logger;
  }

  it("FR-055 a provider error gives the friendly message and logs only the status", async () => {
    const providerError = Object.assign(new Error(`Bad request about ${SECRET_PROMPT}`), {
      status: 400,
      body: { error: { message: SECRET_PROMPT } },
    });
    const logger = await expectFailure(async () => {
      throw providerError;
    });
    expect(logger.error).toHaveBeenCalledTimes(1);
    const logged = logger.error.mock.calls.flat().join(" ");
    expect(logged).toContain("400");
    expect(logged).not.toContain(SECRET_PROMPT);
  });

  it("FR-055 a network error gives the friendly message", async () => {
    const logger = await expectFailure(async () => {
      throw new TypeError("fetch failed");
    });
    expect(logger.error.mock.calls.flat().join(" ")).not.toContain("fetch failed");
  });

  for (const [name, content] of [["null", null], ["empty", ""], ["blank", "  "]]) {
    it(`FR-055 a ${name} reply gives the friendly message instead of a null reply`, async () => {
      await expectFailure(async () => completion(content));
    });
  }

  it("FR-055 a response without choices gives the friendly message", async () => {
    await expectFailure(async () => ({ choices: [] }));
  });
});

describe("Demo Chat Page", () => {
  it("FR-053 serves the chat page with a labelled text area and a live conversation list", async () => {
    const { app } = setup();
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toContain('<label for="message">');
    expect(res.text).toMatch(/id="conversation"[^>]*aria-live="polite"/);
  });

  it("FR-055 the page script shows the same failure message", async () => {
    const { app } = setup();
    const res = await request(app).get("/chat.js");
    expect(res.status).toBe(200);
    expect(res.text).toContain(FAILURE_MESSAGE);
  });

  it("NFR-009 nothing key-related reaches the page, and only server.js reads the OpenAI key", () => {
    const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
    for (const file of ["../public/index.html", "../public/chat.js", "../src/app.js"]) {
      const text = read(file);
      expect(text).not.toMatch(/OPENAI|apiKey|api_key|process\.env|sk-/i);
    }
    expect(read("../server.js")).toContain("process.env.OPENAI_API_KEY");
  });
});
