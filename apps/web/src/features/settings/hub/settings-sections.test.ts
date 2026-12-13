import { describe, expect, it } from "vitest";
import { isSettingsSection, sectionsFor } from "./settings-sections";

describe("sectionsFor", () => {
  it("gives the Director every section, in hub order", () => {
    expect(sectionsFor(() => true)).toEqual([
      "general",
      "branding",
      "sign-in",
      "staff",
      "permissions",
      "departments",
    ]);
  });

  it("gives someone granted one key only the sections it opens", () => {
    expect(sectionsFor((key) => key === "staff.manage")).toEqual(["staff"]);
    expect(sectionsFor(() => false)).toEqual([]);
  });
});

describe("isSettingsSection", () => {
  it("knows its sections and nothing else", () => {
    expect(isSettingsSection("sign-in")).toBe(true);
    expect(isSettingsSection("security")).toBe(false);
  });
});
