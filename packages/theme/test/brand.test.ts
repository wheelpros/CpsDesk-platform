import { describe, expect, it } from "vitest";
import {
  DEFAULT_BRAND,
  SURFACES,
  TEXT_CONTRAST,
  contrastRatio,
  deriveBrandTheme,
  relativeLuminance,
} from "../src";

describe("WCAG contrast maths", () => {
  it("matches the spec's reference points", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBe(1);
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });

  it("agrees with published ratios", () => {
    // Values from WebAIM's contrast checker.
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#1b1e3a", "#ffffff")).toBeCloseTo(16.24, 1);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#c9000b", "#f6f7fb")).toBe(contrastRatio("#f6f7fb", "#c9000b"));
  });
});

const COLOURS = [
  DEFAULT_BRAND,
  "#ffd400", // yellow: too light for white text
  "#ffffff",
  "#000000",
  "#0f766e",
  "#c9000b",
  "#7dd3fc",
  "#4b0082",
];

describe("deriveBrandTheme", () => {
  it.each(COLOURS)("keeps %s readable in both themes", (colour) => {
    const theme = deriveBrandTheme(colour);
    for (const scheme of ["light", "dark"] as const) {
      const { brand, brandInk, brandHover } = theme[scheme];
      const { surface, canvas } = SURFACES[scheme];
      expect(contrastRatio(brand, brandInk)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      expect(contrastRatio(brandHover, brandInk)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      expect(contrastRatio(brand, surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      expect(contrastRatio(brand, canvas)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    }
  });

  it("leaves a colour that already reads well alone", () => {
    const theme = deriveBrandTheme(DEFAULT_BRAND);
    expect(theme.light.brand).toBe(DEFAULT_BRAND);
    expect(theme.adjusted.light).toBe(false);
  });

  it("says when it had to move a colour, per theme", () => {
    const yellow = deriveBrandTheme("#ffd400");
    expect(yellow.adjusted).toEqual({ light: true, dark: false });
    expect(yellow.dark.brand).toBe("#ffd400");
    expect(deriveBrandTheme(DEFAULT_BRAND).adjusted.dark).toBe(true);
  });

  it("accepts upper case and rejects anything that isn't #rrggbb", () => {
    expect(deriveBrandTheme("#0F766E").light.brand).toBe("#0f766e");
    for (const bad of ["red", "#fff", "1b1e3a", "#1b1e3az", "url(x)"]) {
      expect(() => deriveBrandTheme(bad)).toThrow();
    }
  });
});

describe("derived shades", () => {
  it("reproduce the original portal's navy, hover and tint", () => {
    const { light } = deriveBrandTheme(DEFAULT_BRAND);
    expect(light.brandHover).toBe("#262b52");
    expect(light.brandSoft).toBe("#eeeef7");
  });

  it("keep the hue when a colour has to move", () => {
    const { dark } = deriveBrandTheme(DEFAULT_BRAND);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(dark.brand.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r! + 40);
    expect(b).toBeGreaterThan(g! + 40);
  });
});
