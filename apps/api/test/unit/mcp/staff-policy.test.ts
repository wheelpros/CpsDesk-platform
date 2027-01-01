import { expect, it } from "vitest";
import { ACCESS_SCOPES } from "@cpsdesk/contracts";
import { PERMISSION_KEYS, type Permission } from "@cpsdesk/permissions";
import {
  captureCeiling,
  liveAccess,
  offeredAccess,
} from "../../../src/modules/connected-apps/access/staff-policy";

const all = new Set(PERMISSION_KEYS);
const holding = (...keys: Permission[]) => new Set(keys);

it("offers only what was asked for, is allowed and the person can open", () => {
  const held = holding("clients.details", "pages.projects");
  expect(offeredAccess(ACCESS_SCOPES, ACCESS_SCOPES, held)).toEqual([
    "clients:read",
    "projects:read",
    "summaries:read",
    "projects:write",
    "phases:write",
    "profile:write",
    "phase_deletion:write",
    "profile_photo:write",
    "team_forms:read",
    "team_form_answers:write",
    "clients:write",
    "project_details:write",
    "work_notes:write",
    "assigned_inputs:write",
  ]);
  expect(offeredAccess(ACCESS_SCOPES, ["projects:read"], held)).toEqual(["projects:read"]);
  expect(offeredAccess(["clients:read"], ACCESS_SCOPES, held)).toEqual(["clients:read"]);
  expect(offeredAccess(ACCESS_SCOPES, [], all)).toEqual([]);
});

it("freezes the widening permissions held at approval, even after promotion", () => {
  const approved = captureCeiling(["clients:read"], holding("clients.details"));
  expect(approved).toEqual({ "clients:read": [] });
  const live = liveAccess({ allowed: ACCESS_SCOPES, approved }, all);
  expect([...live]).toEqual([["clients:read", holding("clients.details")]]);
});

it("keeps each area's permissions apart", () => {
  const approved = captureCeiling(["clients:read", "projects:read"], all);
  expect(approved).toEqual({
    "clients:read": ["clients.view_all"],
    "projects:read": ["projects.view_all", "projects.be_manager"],
  });
  const live = liveAccess({ allowed: ACCESS_SCOPES, approved }, all);
  expect(live.get("clients:read")).toEqual(holding("clients.details", "clients.view_all"));
});

it("applies permission loss and a narrower app policy immediately", () => {
  const approved = captureCeiling(ACCESS_SCOPES, all);
  const held = holding("pages.projects", "calendar.use", "clients.view_all");
  const live = liveAccess({ allowed: ACCESS_SCOPES, approved }, held);
  expect(live.get("projects:read")).toEqual(holding("pages.projects"));
  expect(live.get("meetings:read")).toEqual(holding("calendar.use", "clients.view_all"));
  expect(live.has("clients:read")).toBe(false);
  const reduced = liveAccess({ allowed: ["meetings:read"], approved }, all);
  expect([...reduced.keys()]).toEqual(["meetings:read"]);
});

it("opens nothing without an approval or an allowed app", () => {
  expect(liveAccess({ allowed: ACCESS_SCOPES, approved: {} }, all).size).toBe(0);
  const approved = captureCeiling(ACCESS_SCOPES, all);
  expect(liveAccess({ allowed: [], approved }, all).size).toBe(0);
});

it("requires each area's permission independently from the dashboard", () => {
  const approved = captureCeiling(ACCESS_SCOPES, all);
  const open = (key: Permission) => [
    ...liveAccess({ allowed: ACCESS_SCOPES, approved }, holding(key)).keys(),
  ];
  expect(open("pages.dashboard")).toEqual([
    "work:read",
    "profile:write",
    "profile_photo:write",
    "team_forms:read",
    "team_form_answers:write",
  ]);
  expect(open("pages.notifications")).toEqual([
    "notifications:read",
    "announcements:read",
    "notifications:write",
    "profile:write",
    "profile_photo:write",
    "team_forms:read",
    "team_form_answers:write",
    "notification_settings:write",
  ]);
});

it("requires both page and note rights, with separate approval for private notes", () => {
  const allowed = ACCESS_SCOPES;
  for (const key of ["clients.edit", "clients.details"] as const) {
    expect(offeredAccess(allowed, allowed, holding(key))).not.toContain("client_notes:read");
    expect(
      liveAccess({ allowed, approved: captureCeiling(allowed, all) }, holding(key)).has(
        "client_notes:read",
      ),
    ).toBe(false);
  }
  const approved = captureCeiling(["clients:read", "projects:read"], all);
  expect([...liveAccess({ allowed, approved }, all).keys()]).toEqual([
    "clients:read",
    "projects:read",
  ]);
});

it("caps report and form permissions at approval and records Director status separately", () => {
  const held = holding("pages.daily_reports", "pages.forms", "pages.messages", "pages.content");
  const approved = captureCeiling(
    ["reports:read", "messages:read", "forms:read", "content:read"],
    held,
  );
  const access = liveAccess({ allowed: ACCESS_SCOPES, approved }, all);
  expect(access.get("forms:read")).toEqual(holding("pages.forms"));
  expect(access.get("reports:read")).toEqual(holding("pages.daily_reports"));
  expect(access.get("content:read")).toEqual(holding("pages.content"));
  expect(approved["messages:read"]).toEqual([]);
  expect(captureCeiling(["messages:read"], all, "director")["messages:read"]).toEqual([
    "role.director",
  ]);
});

it("binds staff and permission approvals to the approving role and caps phase deletion", () => {
  const allowed = ["staff:write", "permissions:write", "phase_deletion:write"] as const;
  const held = holding("staff.manage", "permissions.manage", "pages.projects");
  const approved = captureCeiling(allowed, held, "admin");
  const access = liveAccess({ allowed, approved }, all, "admin");
  expect([...access.keys()]).toEqual(allowed);
  expect(access.get("phase_deletion:write")).toEqual(holding("pages.projects"));
  for (const role of ["super_admin", "account_manager", "director"])
    expect([...liveAccess({ allowed, approved }, all, role).keys()]).toEqual([
      "phase_deletion:write",
    ]);
  expect(liveAccess({ allowed, approved }, holding(), "admin").size).toBe(0);
});

it("freezes who may read every team form answer and requires the right to send", () => {
  const allowed = ["team_forms:read", "team_forms:write"] as const;
  expect(offeredAccess(allowed, allowed, holding())).toEqual(["team_forms:read"]);
  const approved = captureCeiling(allowed, holding("team_forms.send"), "admin");
  const access = liveAccess({ allowed, approved }, all, "director");
  expect(access.get("team_forms:read")).toEqual(holding());
  expect(approved["team_forms:write"]).toEqual([]);
  expect(captureCeiling(allowed, all, "director")).toEqual({
    "team_forms:read": ["team_forms.responses", "role.director"],
    "team_forms:write": ["role.director"],
  });
});

it("offers form deletion to whoever may delete either kind, within what they held", () => {
  const allowed = ["form_deletion:write"] as const;
  expect(offeredAccess(allowed, allowed, holding("pages.projects"))).toEqual([]);
  for (const key of ["pages.forms", "team_forms.send"] as const)
    expect(offeredAccess(allowed, allowed, holding(key))).toEqual(allowed);
  const approved = captureCeiling(allowed, holding("pages.forms"), "admin");
  const access = liveAccess({ allowed, approved }, all, "director");
  expect(access.get("form_deletion:write")).toEqual(holding("pages.forms"));
  expect(captureCeiling(allowed, all, "director")["form_deletion:write"]).toContain(
    "role.director",
  );
});
