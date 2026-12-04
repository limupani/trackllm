import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import FilterBar, { FilterBarView } from "../src/components/FilterBar.jsx";

const noop = () => {};

const renderBar = (props = {}) =>
  renderToString(
    <FilterBarView
      searchText=""
      model=""
      status=""
      flagged=""
      models={[]}
      onSearchChange={noop}
      onSearchSubmit={noop}
      onFilterChange={noop}
      onClear={noop}
      {...props}
    />,
  );

/** Option labels of one select, in order. */
const optionLabels = (html, id) => {
  const select = html.match(new RegExp(`<select id="${id}"[^>]*>(.*?)</select>`))[1];
  return [...select.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map((m) => m[1]);
};

const selectedOption = (html, id) => {
  const select = html.match(new RegExp(`<select id="${id}"[^>]*>(.*?)</select>`))[1];
  return select.match(/<option[^>]*selected=""[^>]*>([^<]*)<\/option>/)?.[1];
};

describe("FilterBarView", () => {
  it("UI spec: every control has a visible label tied to it", () => {
    const html = renderBar();
    for (const [id, label] of [
      ["filter-q", "Search prompts and responses"],
      ["filter-model", "Model"],
      ["filter-status", "Status"],
      ["filter-flagged", "Flagged"],
    ]) {
      expect(html).toContain(`<label for="${id}">${label}</label>`);
      expect(html).toContain(`id="${id}"`);
    }
  });

  it("UI spec: keyboard order is search, model, status, flagged, Clear filters", () => {
    const html = renderBar();
    const order = [
      'id="filter-q"',
      'id="filter-model"',
      'id="filter-status"',
      'id="filter-flagged"',
      "Clear filters",
    ].map((marker) => html.indexOf(marker));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain("tabindex");
  });

  it("FR-029 model options start with All models, then the names from the API", () => {
    const html = renderBar({ models: ["seed-model-large", "seed-model-small"] });
    expect(optionLabels(html, "filter-model")).toEqual([
      "All models",
      "seed-model-large",
      "seed-model-small",
    ]);
  });

  it("FR-029 when /api/models failed (no names) the select still offers All models", () => {
    expect(optionLabels(renderBar({ models: [] }), "filter-model")).toEqual(["All models"]);
  });

  it("FR-029 a bookmarked model that is not in the list is still shown as selected", () => {
    const html = renderBar({ models: ["seed-model-small"], model: "old-model" });
    expect(optionLabels(html, "filter-model")).toEqual(["All models", "seed-model-small", "old-model"]);
    expect(selectedOption(html, "filter-model")).toBe("old-model");
  });

  it("FR-033 status and flagged offer the options of the UI spec", () => {
    const html = renderBar();
    expect(optionLabels(html, "filter-status")).toEqual(["All", "Success", "Error"]);
    expect(optionLabels(html, "filter-flagged")).toEqual(["All", "Flagged only", "Not flagged"]);
  });

  it("FR-039 the controls show the filters read from the URL", () => {
    const html = renderBar({
      models: ["seed-model-small"],
      model: "seed-model-small",
      status: "error",
      flagged: "false",
      searchText: "refund",
    });
    expect(selectedOption(html, "filter-model")).toBe("seed-model-small");
    expect(selectedOption(html, "filter-status")).toBe("Error");
    expect(selectedOption(html, "filter-flagged")).toBe("Not flagged");
    expect(html).toMatch(/<input id="filter-q"[^>]*value="refund"/);
  });

  it("FR-034 search box takes at most 200 characters and renders typed HTML as text", () => {
    const html = renderBar({ searchText: '<img src=x onerror="alert(1)">' });
    expect(html).toContain('maxLength="200"');
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("FR-035 Clear filters is a plain button that does not submit the form", () => {
    expect(renderBar()).toMatch(/<button type="button" class="button">Clear filters<\/button>/);
  });
});

describe("FilterBar", () => {
  it("FR-039 fills every control from the URL on first render (reload keeps the view)", () => {
    const html = renderToString(
      <MemoryRouter initialEntries={["/traces?q=hello&status=error&flagged=true&model=m1"]}>
        <FilterBar clearCount={0} onClear={noop} />
      </MemoryRouter>,
    );
    expect(html).toMatch(/<input id="filter-q"[^>]*value="hello"/);
    expect(selectedOption(html, "filter-status")).toBe("Error");
    expect(selectedOption(html, "filter-flagged")).toBe("Flagged only");
    expect(selectedOption(html, "filter-model")).toBe("m1");
  });
});
