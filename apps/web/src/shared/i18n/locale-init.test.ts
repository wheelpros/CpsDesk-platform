import { readFileSync } from "node:fs";
import { FALLBACK_LOCALE, LOCALES, textDirectionOf } from "@cpsdesk/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initialLocale } from "./initial-locale";
import { savedLocale } from "./i18n";

const script = readFileSync("public/locale-init.js", "utf8");
const page = document.documentElement;

function openPage(saved: string | null, languages: string[]) {
  localStorage.clear();
  if (saved) localStorage.setItem("cpsdesk.locale", saved);
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
  new Function(script)();
}

beforeEach(() => {
  // As index.html has it.
  page.lang = FALLBACK_LOCALE;
  page.dir = "ltr";
});
afterEach(() => vi.restoreAllMocks());

describe("the page before the app loads", () => {
  it.each([
    ...LOCALES.map((locale) => [locale, ["en-US"]] as const),
    ...LOCALES.map((locale) => [null, [locale]] as const),
    ["ar", ["fr-FR"]] as const,
    [null, ["ar-EG", "en"]] as const,
    [null, ["ja-JP", "de-AT"]] as const,
    [null, ["ja-JP"]] as const,
    ["klingon", ["it-IT"]] as const,
  ])("has the language the app will choose (saved %s, browser %s)", (saved, languages) => {
    openPage(saved, [...languages]);
    const chosen = initialLocale(savedLocale(), languages, FALLBACK_LOCALE);
    expect(page.lang).toBe(chosen);
    expect(page.dir).toBe(textDirectionOf(chosen));
  });
});
