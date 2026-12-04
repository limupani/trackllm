import http from "node:http";

/**
 * Local stand-in for the OpenAI API (D14). `reply(request)` returns
 * { status, body } where body is an object (sent as JSON) or a string (sent as is).
 */
export async function startStubProvider(reply) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let text = "";
    req.on("data", (chunk) => (text += chunk));
    req.on("end", () => {
      const received = { method: req.method, url: req.url, headers: req.headers, body: JSON.parse(text) };
      requests.push(received);
      const { status = 200, body } = reply(received);
      const payload = typeof body === "string" ? body : JSON.stringify(body);
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(payload);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}/v1`,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function completion(overrides = {}) {
  return {
    id: "chatcmpl-1",
    object: "chat.completion",
    created: 1764927000,
    model: "model-a-2026-01-01",
    choices: [
      { index: 0, message: { role: "assistant", content: "Hello there, nice day." }, finish_reason: "stop" },
    ],
    usage: { prompt_tokens: 12, completion_tokens: 5, total_tokens: 17 },
    ...overrides,
  };
}

export const RATE_LIMIT_BODY = {
  error: { message: "Rate limit reached", type: "requests", param: null, code: "rate_limit_exceeded" },
};
