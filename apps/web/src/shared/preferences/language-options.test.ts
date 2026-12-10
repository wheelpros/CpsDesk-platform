import { LOCALES } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { LANGUAGE_OPTIONS, languageOption } from "./language-options";

describe("LANGUAGE_OPTIONS", () => {
  it("offers every portal language once", () => {
    expect(LANGUAGE_OPTIONS.map((option) => option.value).sort()).toEqual([...LOCALES].sort());
  });

  it("finds each language by its code", () => {
    expect(languageOption("de").name).toBe("Deutsch");
    expect(languageOption("ar").short).toBe("عربي");
  });
});
