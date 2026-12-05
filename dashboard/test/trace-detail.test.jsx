import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { TraceDetailView } from "../src/pages/TraceDetailPage.jsx";
import { backToListHref, isNotFound, ruleLabel } from "../src/lib/trace-detail.js";
import { ApiError } from "../src/api/client.js";

const noop = () => {};

const successTrace = {
  id: "11111111-1111-4111-8111-111111111111",
  timestamp: "2026-12-05T14:32:05.000Z",
  receivedAt: "2026-12-05T14:32:06.000Z",
  provider: "openai",
  model: "seed-model-small",
  prompt: "First line\nSecond line",
  response: "Answer line one\n\nAnswer line three",
  latencyMs: 1240,
  inputTokens: 1200,
  outputTokens: 48,
  totalTokens: 1248,
  costUsd: 0.000123,
  status: "success",
  errorMessage: null,
  evaluation: {
    rulesFlagged: true,
    failedRules: ["too_short", "error_keyword"],
    evaluatedAt: "2026-12-05T14:32:06.000Z",
    judgeState: "not_scored",
    judgeScore: null,
    judgeExplanation: null,
    judgeModel: null,
  },
  manualFlag: null,
  flagged: true,
};

const passedEvaluation = { ...successTrace.evaluation, rulesFlagged: false, failedRules: [] };

const errorTrace = {
  ...successTrace,
  id: "22222222-2222-4222-8222-222222222222",
  response: null,
  status: "error",
  errorMessage: "Rate limit reached for requests",
  costUsd: null,
  inputTokens: null,
  outputTokens: null,
  totalTokens: null,
  evaluation: passedEvaluation,
  flagged: false,
};

const render = (result, backHref = "/traces") =>
  renderToString(
    <MemoryRouter>
      <TraceDetailView result={result} backHref={backHref} onRetry={noop} />
    </MemoryRouter>,
  );

const success = (trace) => render({ status: "success", trace });

// React separates adjacent text nodes with <!-- --> in server output; drop them for text checks.
const text = (html) => html.replaceAll("<!-- -->", "");

describe("ruleLabel", () => {
  it("FR-040 gives readable labels for the three rules", () => {
    expect(ruleLabel("empty_response")).toBe("Empty response");
    expect(ruleLabel("too_short")).toBe("Response too short");
    expect(ruleLabel("error_keyword")).toBe("Contains an error phrase");
  });

  it("FR-040 shows an unknown rule id as it is", () => {
    expect(ruleLabel("new_rule")).toBe("new_rule");
  });
});

describe("backToListHref", () => {
  it("FR-039 returns to the list with the query string it came from", () => {
    expect(backToListHref({ listSearch: "?page=2&status=error" })).toBe(
      "/traces?page=2&status=error",
    );
  });

  it("FR-039 falls back to plain /traces without usable state", () => {
    for (const state of [null, undefined, {}, { listSearch: "" }, { listSearch: "?" }, { listSearch: "//evil" }, { listSearch: 5 }]) {
      expect(backToListHref(state)).toBe("/traces");
    }
  });
});

describe("isNotFound", () => {
  it("FR-039 treats 404 and a malformed id (400) as not found, other errors not", () => {
    expect(isNotFound(new ApiError(404, "NOT_FOUND", "x"))).toBe(true);
    expect(isNotFound(new ApiError(400, "VALIDATION_ERROR", "x"))).toBe(true);
    expect(isNotFound(new ApiError(500, "INTERNAL_ERROR", "x"))).toBe(false);
    expect(isNotFound(new ApiError(0, "NETWORK_ERROR", "x"))).toBe(false);
  });
});

describe("TraceDetailView", () => {
  it("FR-039 shows every metadata field with its formatted value", () => {
    const html = text(success(successTrace));
    const labels = [...html.matchAll(/<dt>([^<]*)<\/dt>/g)].map((m) => m[1]);
    expect(labels).toEqual([
      "Trace ID", "Provider", "Model", "Time", "Received", "Latency", "Cost",
      "Input tokens", "Output tokens", "Total tokens",
    ]);
    expect(html).toContain(`<code>${successTrace.id}</code>`);
    expect(html).toContain("Copy trace ID");
    expect(html).toContain("<dd>openai</dd>");
    expect(html).toContain("<dd>1.24 s</dd>");
    expect(html).toContain("<dd>$0.000123</dd>");
    expect(html).toContain("<dd>1,200</dd>");
    expect(html).toContain("<dd>48</dd>");
    expect(html).toContain("<dd>1,248</dd>");
  });

  it("FR-039 header shows status, flag, model and the back link", () => {
    const html = success(successTrace);
    expect(html).toContain("Success");
    expect(html).toContain("Flagged");
    expect(html).toContain("seed-model-small");
    expect(html).toContain('href="/traces"');
    expect(html).toContain("← Back to list");
  });

  it("FR-039 the back link keeps the list's query string", () => {
    const html = render({ status: "success", trace: successTrace }, "/traces?page=3&flagged=true");
    expect(html).toContain('href="/traces?page=3&amp;flagged=true"');
  });

  it("FR-039 shows the full prompt and response in pre blocks, line breaks kept", () => {
    const html = success(successTrace);
    expect(html).toContain('<pre class="text-block">First line\nSecond line</pre>');
    expect(html).toContain('<pre class="text-block">Answer line one\n\nAnswer line three</pre>');
  });

  it("FR-039 a 3,000-word response is shown in full inside a scrolling block", () => {
    const long = Array.from({ length: 3000 }, (_, i) => `word${i}`).join(" ");
    const html = success({ ...successTrace, response: long });
    expect(html).toContain(`<pre class="text-block">${long}</pre>`);
    const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
    const rule = css.match(/\.text-block \{[^}]*\}/)[0];
    expect(rule).toContain("max-height");
    expect(rule).toContain("overflow: auto");
    expect(rule).toContain("white-space: pre-wrap");
  });

  it("FR-039 an error trace shows the error message in place of the response", () => {
    const html = text(success(errorTrace));
    expect(html).toContain("Error");
    expect(html).toContain('<pre class="text-block text-block--error">');
    expect(html).toContain("Rate limit reached for requests");
    expect(html.match(/<h2>Response<\/h2>/g)).toHaveLength(1);
    expect(html.match(/<dd>—<\/dd>/g)).toHaveLength(4); // cost and three token counts
  });

  it("FR-039 an error trace without a message says so", () => {
    const html = success({ ...errorTrace, errorMessage: null });
    expect(html).toContain("The call failed. No error message was recorded.");
  });

  it("FR-039 an empty or whitespace-only response shows a muted (empty)", () => {
    for (const response of ["", "  \n "]) {
      expect(success({ ...successTrace, response })).toContain('<p class="muted">(empty)</p>');
    }
  });

  it("FR-040 lists each failed rule with its readable label", () => {
    const html = text(success(successTrace));
    expect(html).toContain("Response too short");
    expect(html).toContain("Contains an error phrase");
    expect(html).not.toContain("All rule checks passed");
  });

  it("FR-040 says All rule checks passed when no rule failed", () => {
    const html = text(success({ ...successTrace, evaluation: passedEvaluation, flagged: false }));
    expect(html).toContain("All rule checks passed");
    expect(html).not.toContain("Flagged");
  });

  it("FR-040 says rule checks have not run when there is no evaluation", () => {
    const html = success({ ...successTrace, evaluation: null });
    expect(html).toContain("Rule checks have not run for this trace.");
    expect(html).not.toContain("All rule checks passed");
    expect(html).toContain("Not scored");
  });

  it("FR-019 FR-040 an error trace says its rule checks were skipped, not passed", () => {
    const html = text(success(errorTrace));
    expect(html).toContain('<p class="muted">Rule checks were skipped because the call failed.</p>');
    expect(html).not.toContain("All rule checks passed");
    expect(html).not.toContain("rule-pass");
    expect(html).not.toContain("✓");
  });

  it("FR-040 the judge shows Not scored", () => {
    expect(success(successTrace)).toContain('<p class="muted">Not scored</p>');
  });

  it("FR-039 loading state", () => {
    expect(render({ status: "loading" })).toContain("Loading trace…");
  });

  it("FR-039 an unknown id shows Trace not found. with a link back", () => {
    const html = render({ status: "notFound" }, "/traces?page=2");
    expect(html).toContain("Trace not found.");
    expect(html).toContain("Back to the trace list");
    expect(html.match(/href="\/traces\?page=2"/g)).toHaveLength(2);
  });

  it("NFR-019 a load error shows a plain message and Retry", () => {
    const html = render({ status: "error" });
    expect(html).toContain("Could not load this trace. Check that the TRACKllm server is running.");
    expect(html).toContain("Retry");
    expect(html).toContain('role="alert"');
  });
});

describe("Escaping of trace text", () => {
  const payloads = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>"];

  it("FR-039 HTML in a prompt and response renders as literal escaped text", () => {
    for (const payload of payloads) {
      const html = success({ ...successTrace, prompt: payload, response: payload, model: payload });
      expect(html).not.toContain("<script>");
      expect(html).not.toContain("<img");
    }
    const script = success({ ...successTrace, prompt: payloads[0], response: payloads[0] });
    expect(script.match(/<pre class="text-block">&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/pre>/g)).toHaveLength(2);
    const img = success({ ...successTrace, prompt: payloads[1], response: payloads[1] });
    expect(img.match(/<pre class="text-block">&lt;img src=x onerror=alert\(1\)&gt;<\/pre>/g)).toHaveLength(2);
  });

  it("FR-039 an error message with HTML is escaped too", () => {
    const html = success({ ...errorTrace, errorMessage: payloads[1] });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("FR-039 dangerouslySetInnerHTML is not used anywhere in dashboard/src", () => {
    const srcDir = fileURLToPath(new URL("../src", import.meta.url));
    const files = listFiles(srcDir).filter((f) => /\.(jsx?|mjs)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((f) => readFileSync(f, "utf8").includes("dangerouslySetInnerHTML"));
    expect(offenders).toEqual([]);
  });
});

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}
