import { describe, expect, it } from "vitest";
import { effectivePermissions, type Permission, type Role } from "@cpsdesk/permissions";
import ar from "@/locales/ar";
import en from "@/locales/en";
import {
  activeItem,
  canOpen,
  ACCOUNT_PROFILE,
  firstPage,
  menuFor,
  pageAt,
  type MenuPerson,
} from "./navigation";

const NO_ROWS = { role: {}, person: {} };

/** A staff member holding their role's defaults, adjusted by one-person Allow/Deny. */
function staff(role: Role, person: Partial<Record<Permission, boolean>> = {}): MenuPerson {
  return {
    kind: "staff",
    ownsCompany: false,
    permissions: effectivePermissions({ kind: "staff", role }, { ...NO_ROWS, person }),
  };
}

const client: MenuPerson = { kind: "client", permissions: [], ownsCompany: true };
const teammate: MenuPerson = { ...client, ownsCompany: false };
const paths = (person: MenuPerson, counts = {}) => menuFor(person, counts).map((item) => item.to);

describe("default menu per role", () => {
  it("gives the Director all 13 staff pages in the original order", () => {
    expect(paths(staff("director"))).toEqual([
      "/",
      "/forms",
      "/content",
      "/projects",
      "/inquiries",
      "/clients",
      "/documents",
      "/appointments",
      "/messages",
      "/notifications",
      "/tracking",
      "/activity-reports",
      "/settings",
    ]);
  });

  it.each([
    ["account_manager", 11, true],
    ["super_admin", 10, false],
    ["admin", 8, false],
  ] as const)("gives %s %i pages", (role, count, worksLeads) => {
    const menu = paths(staff(role));
    expect(menu).toHaveLength(count);
    // Account managers follow up the leads of the inquiries they own.
    expect(menu.includes("/inquiries")).toBe(worksLeads);
    expect(menu).not.toContain("/tracking");
  });

  it("keeps sent and answered team forms accessible without opening the client builder", () => {
    const person = staff("admin", { "pages.forms": false });
    expect(canOpen(person, "/forms")).toBe(false);
    expect(canOpen(person, "/forms", { teamForms: 1 })).toBe(true);
    expect(canOpen(person, "/forms", { teamForms: 0 })).toBe(true);
    expect(canOpen(person, "/forms/new", { teamForms: 1 })).toBe(false);
  });

  it("leaves clients and appointments out of the Admin's menu", () => {
    expect(paths(staff("admin"))).not.toEqual(
      expect.arrayContaining(["/clients", "/appointments"]),
    );
  });

  it("gives a company's owner their own 9 pages, whatever permissions say", () => {
    expect(paths(client)).toEqual([
      "/",
      "/forms",
      "/projects",
      "/content",
      "/documents",
      "/messages",
      "/notifications",
      "/settings",
      "/help",
    ]);
  });

  it("lets teammates open Messages and Notifications and keeps Settings owner-only", () => {
    expect(paths(teammate)).toContain("/messages");
    expect(paths(teammate)).toContain("/notifications");
    expect(paths(teammate)).not.toContain("/settings");
    expect(canOpen(teammate, "/settings")).toBe(false);
    expect(canOpen(teammate, "/messages", { messages: 3 })).toBe(true);
  });

  it("names staff and client pages that share a URL differently where the portal did", () => {
    expect(menuFor(staff("director")).find((i) => i.to === "/projects")?.label).toBe(
      "nav.projectManagement",
    );
    expect(menuFor(client).find((i) => i.to === "/projects")?.label).toBe("nav.projects");
  });
});

describe("overrides", () => {
  it("adds a page the Director allowed one person", () => {
    expect(paths(staff("admin", { "inquiries.read": true }))).toContain("/inquiries");
  });

  it("removes a page the Director denied one person", () => {
    expect(paths(staff("account_manager", { "pages.messages": false }))).not.toContain("/messages");
  });

  it("sends staff with no pages left to their profile", () => {
    const nothing = staff("admin", {
      "pages.dashboard": false,
      "pages.forms": false,
      "pages.content": false,
      "pages.projects": false,
      "pages.files": false,
      "pages.messages": false,
      "pages.notifications": false,
      "pages.daily_reports": false,
    });
    expect(paths(nothing)).toEqual([]);
    expect(firstPage(nothing)).toBe("/profile");
    expect(canOpen(nothing, "/profile")).toBe(true);
  });

  it("keeps Settings for the Director, whatever was granted before", () => {
    const granted = staff("super_admin", { "settings.manage": true, "permissions.manage": true });
    expect(paths(granted)).not.toContain("/settings");
    expect(canOpen(granted, "/settings")).toBe(false);
    expect(canOpen(granted, "/settings/permissions")).toBe(false);
    expect(canOpen(granted, "/connected-apps")).toBe(true);
    expect(canOpen(staff("director"), "/settings/permissions")).toBe(true);
  });

  it("opens Settings to someone given only the Help Center", () => {
    const writer = staff("admin", { "help.manage": true });
    expect(paths(writer).at(-1)).toBe("/settings");
    expect(canOpen(writer, "/settings/help-center")).toBe(true);
  });

  it("shows Activity Reports while a report waits, even with the page switched off", () => {
    const off = staff("admin", { "pages.daily_reports": false });
    expect(paths(off)).not.toContain("/activity-reports");
    expect(paths(off, { activityReports: 0 })).not.toContain("/activity-reports");
    expect(paths(off, { activityReports: 1 })).toContain("/activity-reports");
    expect(canOpen(off, "/activity-reports", { activityReports: 1 })).toBe(true);
  });

  it("does not let a waiting count open any other page", () => {
    const off = staff("admin", { "pages.messages": false });
    expect(paths(off, { messages: 4 })).not.toContain("/messages");
  });
});

describe("active item", () => {
  const menu = menuFor(staff("director"));

  it("keeps the parent item active on a page under it", () => {
    expect(activeItem(menu, "/projects")?.to).toBe("/projects");
    expect(activeItem(menu, "/projects/42/tasks/7")?.to).toBe("/projects");
    expect(activeItem(menu, "/clients/9")?.to).toBe("/clients");
  });

  it("matches the dashboard only on its own path", () => {
    expect(activeItem(menu, "/")?.to).toBe("/");
    expect(activeItem(menu, "/unknown")).toBeUndefined();
  });

  it("does not mistake a longer name for a page under another", () => {
    expect(activeItem(menu, "/formsx")).toBeUndefined();
  });
});

describe("who may open a URL", () => {
  it("closes a staff page without its permission", () => {
    expect(canOpen(staff("admin"), "/tracking")).toBe(false);
    expect(canOpen(staff("admin"), "/clients/3")).toBe(false);
    expect(canOpen(staff("director"), "/tracking")).toBe(true);
  });

  it("closes staff-only pages to clients and client-only pages to staff", () => {
    expect(canOpen(client, "/settings")).toBe(true);
    expect(canOpen(client, "/tracking")).toBe(false);
    expect(canOpen(client, "/clients")).toBe(false);
    expect(canOpen(client, "/profile")).toBe(true);
    expect(canOpen(staff("director"), "/help")).toBe(false);
    expect(canOpen(staff("director"), "/profile")).toBe(true);
  });

  it("sends someone to the first page they can open", () => {
    expect(firstPage(staff("admin", { "pages.dashboard": false }))).toBe("/forms");
    expect(firstPage(client)).toBe("/");
  });

  it("finds the account menu's Profile page for a client", () => {
    expect(pageAt(client, "/profile")).toBe(ACCOUNT_PROFILE);
  });
});

describe("labels", () => {
  const every = [...menuFor(staff("director")), ...menuFor(client), ACCOUNT_PROFILE];
  const lookup = (tree: unknown, key: string) =>
    key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], tree);

  it.each(every.map((item) => item.label))("%s is in both languages", (key) => {
    expect(typeof lookup(en, key)).toBe("string");
    expect(typeof lookup(ar, key)).toBe("string");
  });
});
