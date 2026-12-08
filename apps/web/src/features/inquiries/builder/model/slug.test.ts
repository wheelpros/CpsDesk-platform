import { describe, expect, it } from "vitest";
import { isSlug, slugFrom } from "./slug";

describe("slugFrom", () => {
  it("turns a title into a link", () => {
    expect(slugFrom("Free Growth Consultation!")).toBe("free-growth-consultation");
  });

  it("drops accents and anything outside Latin letters and digits", () => {
    expect(slugFrom("Café  2026 — استشارة")).toBe("cafe-2026");
  });

  it("gives nothing for a title with no Latin letters, so the link must be typed", () => {
    expect(slugFrom("استشارة مجانية")).toBe("");
  });

  it("stays within the limit without a trailing hyphen", () => {
    const slug = slugFrom(`${"a".repeat(59)} b`);
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("isSlug", () => {
  it("takes lowercase words joined by single hyphens", () => {
    expect(isSlug("growth-2026")).toBe(true);
    expect(isSlug("Growth")).toBe(false);
    expect(isSlug("a--b")).toBe(false);
    expect(isSlug("-a")).toBe(false);
  });
});
