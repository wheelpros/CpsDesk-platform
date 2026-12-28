import { describe, expect, it } from "vitest";
import { deskPagesFor, firstDeskPage, openDeskPage } from "./sales-navigation";

const person = (permissions: string[]) => ({
  kind: "staff" as const,
  permissions,
  ownsCompany: false,
});
const director = person(["settings.manage", "pages.projects"]);
const colleague = person(["pages.projects"]);

describe("the sales desk's pages", () => {
  it("are the Director's", () => {
    expect(deskPagesFor(director).map(({ to }) => to)).toEqual(["/demo-requests", "/demo-links"]);
    expect(openDeskPage(director, "/demo-links")?.label).toBe("sales.nav.demos");
    expect(firstDeskPage(director)).toBe("/demo-requests");
  });

  it("leave anyone else their own profile", () => {
    expect(deskPagesFor(colleague)).toEqual([]);
    expect(openDeskPage(colleague, "/demo-requests")).toBeUndefined();
    expect(openDeskPage(colleague, "/profile")).toBeDefined();
    expect(firstDeskPage(colleague)).toBe("/profile");
  });

  it("are not the portal's", () => {
    for (const path of ["/", "/projects", "/settings", "/demo-requests/42"])
      expect(openDeskPage(director, path), path).toBeUndefined();
  });
});
