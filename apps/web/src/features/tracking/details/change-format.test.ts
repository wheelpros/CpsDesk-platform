import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { formatChange } from "./change-format";

const t = ((key: string, options?: { count?: number }) =>
  options?.count === undefined ? key : `${key}:${options.count}`) as unknown as TFunction;

describe("a changed value, as the reader sees it", () => {
  it("says nothing for an empty value", () => {
    expect(formatChange({ kind: "text" }, "", t, "en")).toBeNull();
    expect(formatChange({ kind: "people" }, [], t, "en")).toBeNull();
  });

  it("formats dates, lengths and percentages", () => {
    expect(formatChange({ kind: "date" }, "2026-12-20", t, "en")).toBe("20 Dec 2026");
    expect(formatChange({ kind: "minutes" }, 30, t, "en")).toBe("tracking.minutes:30");
    expect(formatChange({ kind: "percent" }, 40, t, "en")).toBe("40%");
  });

  it("translates a status and lists people, marking anyone removed", () => {
    expect(formatChange({ kind: "status", of: "project" }, "active", t, "en")).toBe(
      "tracking.status.project.active",
    );
    expect(formatChange({ kind: "people" }, ["Sara", null], t, "en")).toBe(
      "Sara, tracking.removed",
    );
    expect(formatChange({ kind: "people" }, ["سارة", "عمر"], t, "ar")).toBe("سارة، عمر");
  });
});

it("says a permission's choice in words", () => {
  expect(formatChange({ kind: "permission" }, "inherited", t, "en")).toBe(
    "tracking.permission.inherited",
  );
});
