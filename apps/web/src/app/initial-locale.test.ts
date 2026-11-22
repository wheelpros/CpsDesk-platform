import { describe, expect, it } from "vitest";
import { browserLocale, initialLocale } from "./initial-locale";

describe("browserLocale", () => {
  it("takes the first language the app speaks, whatever the region", () => {
    expect(browserLocale(["ar-EG", "en-GB"])).toBe("ar");
    expect(browserLocale(["en-US", "ar"])).toBe("en");
  });

  it("skips languages the app doesn't offer", () => {
    expect(browserLocale(["fr-FR", "ar-SA"])).toBe("ar");
  });

  it("finds nothing when no preferred language is offered", () => {
    expect(browserLocale(["fr-FR", "de"])).toBeNull();
    expect(browserLocale([])).toBeNull();
  });

  it("doesn't mistake a language that merely starts with the same letters", () => {
    expect(browserLocale(["arn", "eno"])).toBeNull();
  });
});

describe("initialLocale", () => {
  it("keeps the viewer's own choice over the browser and the agency", () => {
    expect(initialLocale("en", ["ar-EG"], "ar")).toBe("en");
  });

  it("follows the browser when nothing was chosen", () => {
    expect(initialLocale(null, ["ar-EG"], "en")).toBe("ar");
    expect(initialLocale(null, ["en-US"], "ar")).toBe("en");
  });

  it("falls back to the agency default for a browser language the app doesn't offer", () => {
    expect(initialLocale(null, ["fr-FR"], "ar")).toBe("ar");
  });
});
