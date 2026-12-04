import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import App from "../src/App.jsx";

const renderAt = (path) =>
  renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe("App routes", () => {
  it("FR-037 /traces renders the layout with the Traces page, loading first", () => {
    const html = renderAt("/traces");
    expect(html).toContain("TRACKllm");
    expect(html).toContain("<h1>Traces</h1>");
    expect(html).toContain("Loading traces…");
  });

  it("FR-039 /traces/:id renders the detail page with a back link, loading first", () => {
    const html = renderAt("/traces/abc-123");
    expect(html).toContain("Back to list");
    expect(html).toContain('href="/traces"');
    expect(html).toContain("Loading trace…");
  });

  it("NFR-019 an unknown route renders Page not found inside the layout", () => {
    const html = renderAt("/no-such-page");
    expect(html).toContain("Page not found.");
    expect(html).toContain("TRACKllm");
  });

  it("FR-037 the navigation hides Overview and Log out until they exist (D17)", () => {
    const html = renderAt("/traces");
    expect(html).not.toContain("Overview");
    expect(html).not.toContain("Log out");
  });
});
