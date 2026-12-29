import { describe, expect, it } from "vitest";
import { isSettingsSection, sectionsFor, sectionTitleKey } from "./settings-sections";

describe("sectionsFor", () => {
  it("gives the Director every section, in hub order", () => {
    expect(sectionsFor(() => true)).toEqual([
      "general",
      "branding",
      "sign-in",
      "help-center",
      "staff",
      "permissions",
      "departments",
    ]);
  });

  it("opens each section with its own key, and nothing without one", () => {
    expect(sectionsFor((key) => key === "permissions.manage")).toEqual(["permissions"]);
    expect(sectionsFor((key) => key === "help.manage")).toEqual(["help-center"]);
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

describe("sectionTitleKey", () => {
  it("names each section's page, and nothing outside them", () => {
    expect(sectionTitleKey("/settings/sign-in")).toBe("settings.sections.signIn.title");
    expect(sectionTitleKey("/settings/staff/")).toBe("settings.sections.staff.title");
    expect(sectionTitleKey("/settings")).toBeUndefined();
    expect(sectionTitleKey("/settings/security")).toBeUndefined();
  });
});

describe("isSettingsSection", () => {
  it("knows its sections and nothing else", () => {
    expect(isSettingsSection("sign-in")).toBe(true);
    expect(isSettingsSection("security")).toBe(false);
  });
});
