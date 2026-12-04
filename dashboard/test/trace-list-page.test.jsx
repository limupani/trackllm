import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { TraceListView } from "../src/pages/TraceListPage.jsx";
import TraceTable, { COLUMNS } from "../src/components/TraceTable.jsx";
import Pagination from "../src/components/Pagination.jsx";

const noop = () => {};
const longPrompt = `${"p".repeat(120)}…`;

const successTrace = {
  id: "11111111-1111-4111-8111-111111111111",
  timestamp: "2026-12-05T14:32:05.000Z",
  model: "seed-model-a",
  promptPreview: longPrompt,
  responsePreview: "Short answer.",
  latencyMs: 1240,
  costUsd: 0.000123,
  totalTokens: 12345,
  status: "success",
  flagged: false,
  judgeScore: null,
};

const errorTrace = {
  ...successTrace,
  id: "22222222-2222-4222-8222-222222222222",
  promptPreview: "Hello",
  responsePreview: null,
  latencyMs: 820,
  costUsd: null,
  totalTokens: null,
  status: "error",
  flagged: true,
};

const inRouter = (element) => renderToString(<MemoryRouter>{element}</MemoryRouter>);

const renderView = (result, { page = 1, filtered = false } = {}) =>
  inRouter(
    <TraceListView
      result={result}
      page={page}
      filtered={filtered}
      onRetry={noop}
      onPageChange={noop}
      onClearFilters={noop}
    />,
  );

const success = (items, total = items.length, pageSize = 25) => ({
  status: "success",
  data: { items, total, page: 1, pageSize },
});

const headerTexts = (html) => [...html.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]);
const firstRow = (html) => html.match(/<tr class="trace-table__row">.*?<\/tr>/)[0];

describe("TraceTable", () => {
  it("FR-037 shows every column in the order of the UI spec", () => {
    const html = inRouter(<TraceTable items={[successTrace]} />);
    expect(headerTexts(html)).toEqual([
      "Time", "Model", "Prompt", "Response", "Latency", "Cost", "Tokens", "Status", "Flag", "Score",
    ]);
    expect(COLUMNS).toHaveLength(10);
  });

  it("FR-037 a row shows model, previews, formatted latency, cost and tokens, and Score —", () => {
    const row = firstRow(inRouter(<TraceTable items={[successTrace]} />));
    expect(row).toContain("seed-model-a");
    expect(row).toContain("Short answer.");
    expect(row).toContain("1.24 s");
    expect(row).toContain("$0.000123");
    expect(row).toContain("12,345");
    expect(row).toMatch(/<td class="trace-table__number">—<\/td><\/tr>$/);
    expect(row.match(/<td/g)).toHaveLength(10);
  });

  it("FR-038 shows long previews as the API gives them, ending with …", () => {
    const html = inRouter(<TraceTable items={[successTrace]} />);
    expect(html).toContain(longPrompt);
  });

  it("FR-039 the Time cell is a real link to the trace detail", () => {
    const html = inRouter(<TraceTable items={[successTrace]} />);
    expect(html).toContain(`<a href="/traces/${successTrace.id}"`);
  });

  it("FR-039 rows are not given a fake link role or tabindex", () => {
    const html = inRouter(<TraceTable items={[successTrace]} />);
    expect(html).not.toContain('role="link"');
    expect(html).not.toContain("tabindex");
  });

  it("NFR-018 status and flag are readable as text, not colour only", () => {
    const html = inRouter(<TraceTable items={[successTrace, errorTrace]} />);
    expect(html).toContain("Success");
    expect(html).toContain("Error");
    expect(html).toContain("Flagged");
  });

  it("FR-037 an empty or whitespace-only response shows a muted (empty), not —", () => {
    for (const responsePreview of ["", "   ", "\n\t"]) {
      const row = firstRow(inRouter(<TraceTable items={[{ ...successTrace, responsePreview }]} />));
      expect(row).toContain('<span class="trace-table__empty">(empty)</span>');
      expect(row.match(/>—</g)).toHaveLength(1); // only Score
    }
  });

  it("FR-037 an error trace shows — for a missing response, cost and tokens", () => {
    const row = inRouter(<TraceTable items={[errorTrace]} />);
    expect(row).toContain("820 ms");
    expect(row.match(/>—</g).length).toBe(4); // response, cost, tokens, score
  });
});

describe("Pagination", () => {
  const render = (page, total, itemCount) =>
    renderToString(
      <Pagination page={page} pageSize={25} total={total} itemCount={itemCount} onPageChange={noop} />,
    );
  const disabled = (html, label) => new RegExp(`<button[^>]*disabled=""[^>]*>${label}</button>`).test(html);

  it("FR-036 first page: summary shown, Previous disabled, Next enabled", () => {
    const html = render(1, 200, 25);
    expect(html).toContain("Showing 1–25 of 200 traces");
    expect(disabled(html, "Previous")).toBe(true);
    expect(disabled(html, "Next")).toBe(false);
  });

  it("FR-036 last page: Next disabled, Previous enabled", () => {
    const html = render(8, 200, 25);
    expect(html).toContain("Showing 176–200 of 200 traces");
    expect(disabled(html, "Previous")).toBe(false);
    expect(disabled(html, "Next")).toBe(true);
  });

  it("FR-036 a single page disables both buttons", () => {
    const html = render(1, 3, 3);
    expect(disabled(html, "Previous")).toBe(true);
    expect(disabled(html, "Next")).toBe(true);
  });
});

describe("TraceListView states (SRS 3.1)", () => {
  it("FR-036 loading shows Loading traces…", () => {
    expect(renderView({ status: "loading" })).toContain("Loading traces…");
  });

  it("FR-036 no traces and no filters shows the SDK hint", () => {
    const html = renderView(success([], 0));
    expect(html).toContain("No traces yet.");
    expect(html).toContain("Connect the SDK to your application to start recording LLM calls.");
  });

  it("FR-036 no matches with filters shows Clear filters", () => {
    const html = renderView(success([], 0), { filtered: true });
    expect(html).toContain("No traces match your filters.");
    expect(html).toContain("Clear filters");
    expect(html).not.toContain("No traces yet.");
  });

  it("FR-036 error shows the server message and a Retry button", () => {
    const html = renderView({ status: "error" });
    expect(html).toContain("Could not load traces. Check that the TRACKllm server is running.");
    expect(html).toContain("Retry");
    expect(html).toContain('role="alert"');
  });

  it("FR-036 a page past the end offers to go to the first page", () => {
    const html = renderView(success([], 200), { page: 99 });
    expect(html).toContain("No traces on this page.");
    expect(html).toContain("Go to first page");
  });

  it("FR-036 success shows the table and the paging summary", () => {
    const html = renderView(success([successTrace, errorTrace], 2));
    expect(html).toContain("<table");
    expect(html).toContain("Showing 1–2 of 2 traces");
  });
});
