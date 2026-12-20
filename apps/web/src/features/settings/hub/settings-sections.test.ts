import { describe, expect, it } from "vitest";
import { isSettingsSection, sectionsFor } from "./settings-sections";

describe("sectionsFor", () => {
  it("gives the Director every section, in hub order", () => {
    expect(sectionsFor(() => true, false, true)).toEqual([
      "general",
      "branding",
      "sign-in",
      "staff",
      "permissions",
      "departments",
    ]);
  });

  it("gives someone granted one key only the sections it opens", () => {
    expect(sectionsFor((key) => key === "staff.manage")).toEqual([]);
    expect(sectionsFor((key) => key === "permissions.manage")).toEqual(["permissions"]);
    expect(sectionsFor(() => false)).toEqual([]);
  });
});

describe("connected apps", () => {
  it("appears only for the Director on the pilot site, whatever the permissions", () => {
    expect(sectionsFor(() => true)).not.toContain("connected-apps");
    expect(sectionsFor(() => true, true).at(-1)).toBe("connected-apps");
    expect(sectionsFor(() => false, true)).toEqual(["connected-apps"]);
  });
});

describe("isSettingsSection", () => {
  it("knows its sections and nothing else", () => {
    expect(isSettingsSection("sign-in")).toBe(true);
    expect(isSettingsSection("security")).toBe(false);
  });
});
