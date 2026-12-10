import { describe, expect, it } from "vitest";
import { speechLanguageFor } from "./speech-engine";

describe("speechLanguageFor", () => {
  it.each([
    ["ar", "ar-EG"],
    ["en", "en-US"],
    ["en-GB", "en-US"],
    ["fr", "fr-FR"],
    ["de", "de-DE"],
    ["es", "es-ES"],
    ["it", "it-IT"],
    ["ja", "en-US"],
  ])("listens to %s as %s", (locale, lang) => {
    expect(speechLanguageFor(locale)).toBe(lang);
  });
});
