import { describe, expect, it } from "vitest";
import { speechLanguageFor } from "./speech-engine";

describe("speechLanguageFor", () => {
  it.each([
    ["ar", "ar-EG"],
    ["en", "en-US"],
    ["en-GB", "en-US"],
    ["fr", "en-US"],
  ])("listens to %s as %s", (locale, lang) => {
    expect(speechLanguageFor(locale)).toBe(lang);
  });
});
