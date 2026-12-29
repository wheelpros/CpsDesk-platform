import { LOCALES } from "@cpsdesk/contracts";
import i18n from "i18next";
import { afterAll, describe, expect, it } from "vitest";
import { applyLocale } from "./i18n";
import { localeOf } from "./current-locale";

const ONLY_ENGLISH = "test.onlyInEnglish";

describe("i18n", () => {
  afterAll(() => applyLocale("en"));

  it("shows the English text for a key missing in another language", () => {
    i18n.addResource("en", "translation", ONLY_ENGLISH, "Only in English");
    for (const locale of LOCALES) {
      expect(i18n.getFixedT(locale)(ONLY_ENGLISH)).toBe("Only in English");
    }
  });

  it("speaks every portal language, each downloaded when it is first read", async () => {
    for (const locale of LOCALES) {
      expect(i18n.hasResourceBundle(locale, "translation")).toBe(locale === "en");
    }
    for (const locale of LOCALES) {
      await applyLocale(locale);
      expect(i18n.hasResourceBundle(locale, "translation")).toBe(true);
    }
  });

  it("turns the page right to left for Arabic only", async () => {
    for (const locale of LOCALES) {
      await applyLocale(locale);
      expect(document.documentElement.lang).toBe(locale);
      expect(document.documentElement.dir).toBe(locale === "ar" ? "rtl" : "ltr");
    }
  });

  it("reads a regional language tag as its portal language", () => {
    expect(localeOf("de-AT")).toBe("de");
    expect(localeOf("ja")).toBe("en");
  });
});
