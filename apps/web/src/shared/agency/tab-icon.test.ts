import { afterEach, describe, expect, it } from "vitest";
import { applyTabIcon, tabIconUrl } from "./tab-icon";

const svgOf = (url: string) => decodeURIComponent(url.replace("data:image/svg+xml,", ""));
const letterOn = (url: string) =>
  new DOMParser().parseFromString(svgOf(url), "image/svg+xml").querySelector("text")?.textContent;

describe("tabIconUrl", () => {
  it("draws the agency's initial on its colour", () => {
    const icon = tabIconUrl("orbsAI", "#0f766e");
    expect(letterOn(icon)).toBe("O");
    expect(svgOf(icon)).toContain('fill="#0f766e"');
  });

  it("uses the portal's navy when the agency has no colour", () => {
    expect(svgOf(tabIconUrl("Acme", null))).toContain('fill="#1b1e3a"');
  });

  it("darkens a colour that white can't be read on", () => {
    expect(svgOf(tabIconUrl("Acme", "#ffd400"))).toContain('fill="#856e00"');
  });

  it.each([
    ["«وكالة»", "و"],
    ["  <b>Studio", "B"],
    ["24/7 Media", "2"],
    ["&", ""],
  ])("takes the first letter or digit of %s", (name, letter) => {
    expect(letterOn(tabIconUrl(name, null))).toBe(letter);
  });
});

describe("applyTabIcon", () => {
  afterEach(() => document.head.replaceChildren());

  it("replaces the page's empty icon", () => {
    document.head.innerHTML = '<link rel="icon" href="data:," />';
    applyTabIcon({ name: "Acme", brand: { color: null, logoUrl: null, logoDarkUrl: null } });
    const icon = document.head.querySelector('link[rel="icon"]')!.getAttribute("href")!;
    expect(letterOn(icon)).toBe("A");
  });
});
