import { describe, expect, it } from "vitest";
import { applyBrand } from "./brand";

const noLogo = { logoUrl: null, logoDarkUrl: null };

describe("applyBrand", () => {
  it("sets a readable shade of the agency colour for each theme", () => {
    const root = document.createElement("div");
    applyBrand({ color: "#ffd400", ...noLogo }, root);
    // Yellow can't carry white text, so the light theme gets a darker shade of it.
    expect(root.style.getPropertyValue("--agency-brand")).toBe("#856e00");
    expect(root.style.getPropertyValue("--agency-brand-dark")).toBe("#ffd400");
    expect(root.style.getPropertyValue("--agency-brand-ink")).toBe("#ffffff");
  });

  it("goes back to the default theme when the agency has no colour", () => {
    const root = document.createElement("div");
    applyBrand({ color: "#0f766e", ...noLogo }, root);
    applyBrand({ color: null, ...noLogo }, root);
    expect(root.getAttribute("style")).toBe("");
  });
});
