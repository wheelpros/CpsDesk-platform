import { describe, expect, it } from "vitest";
import { browserLocale, initialLocale } from "./initial-locale";

describe("browserLocale", () => {
  it("takes the first language the app speaks, whatever the region", () => {
    expect(browserLocale(["ar-EG", "en-GB"])).toBe("ar");
    expect(browserLocale(["en-US", "ar"])).toBe("en");
    expect(browserLocale(["fr-CA", "en"])).toBe("fr");
    expect(browserLocale(["de-AT"])).toBe("de");
    expect(browserLocale(["es-MX"])).toBe("es");
    expect(browserLocale(["it-CH"])).toBe("it");
  });

  it("skips languages the app doesn't offer", () => {
    expect(browserLocale(["ja-JP", "ar-SA"])).toBe("ar");
  });

  it("finds nothing when no preferred language is offered", () => {
    expect(browserLocale(["ja-JP", "pt"])).toBeNull();
    expect(browserLocale([])).toBeNull();
  });

  it("doesn't mistake a language that merely starts with the same letters", () => {
    expect(browserLocale(["arn", "eno", "fra", "ita"])).toBeNull();
  });
});

describe("initialLocale", () => {
  it("keeps the viewer's own choice over the browser and the agency", () => {
    expect(initialLocale("en", ["ar-EG"], "ar")).toBe("en");
    expect(initialLocale("it", ["de-DE"], "fr")).toBe("it");
  });

  it("follows the browser when nothing was chosen", () => {
    expect(initialLocale(null, ["ar-EG"], "en")).toBe("ar");
    expect(initialLocale(null, ["en-US"], "ar")).toBe("en");
    expect(initialLocale(null, ["es-ES"], "en")).toBe("es");
  });

  it("falls back to the agency default for a browser language the app doesn't offer", () => {
    expect(initialLocale(null, ["ja-JP"], "ar")).toBe("ar");
    expect(initialLocale(null, ["ja-JP"], "de")).toBe("de");
  });
});
