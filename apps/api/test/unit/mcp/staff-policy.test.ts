import { it, expect } from "vitest";
import { PERMISSION_KEYS, type Permission } from "@cpsdesk/permissions";
import {
  allowedReads,
  captureConsent,
  type StaffAccess,
} from "../../../src/modules/connected-apps/access/staff-policy";

const applicationId = "app";
const all = new Set(PERMISSION_KEYS);
const policy: StaffAccess = {
  enabled: true,
  applicationId,
  allowed: {
    whoami: [],
    search_clients: ["clients.view_all"],
    get_client_overview: ["clients.view_all"],
    list_projects: PERMISSION_KEYS,
    get_project: PERMISSION_KEYS,
    list_meetings: ["clients.view_all"],
    list_my_notifications: [],
    get_my_work_summary: [],
  },
};
const requested = { applicationId, approved: policy.allowed };

it("freezes only usable operations and scopes at approval, even after promotion", () => {
  const consent = captureConsent(policy, requested, new Set(["clients.details"]));
  expect(consent.approved).toEqual({ whoami: [], search_clients: [], get_client_overview: [] });
  const reads = allowedReads(policy, consent, all);
  expect([...reads.keys()]).toEqual(["whoami", "search_clients", "get_client_overview"]);
  expect(reads.get("search_clients")).toEqual(new Set(["clients.details"]));
});

it("does not pool expanded scopes across operations or import unrelated permissions", () => {
  const grant = captureConsent(
    policy,
    {
      applicationId,
      approved: {
        search_clients: [],
        get_client_overview: ["clients.view_all"],
        get_project: PERMISSION_KEYS,
      },
    },
    all,
  );
  expect(grant.approved).toEqual({
    search_clients: [],
    get_client_overview: ["clients.view_all"],
    get_project: ["projects.view_all", "projects.be_manager"],
  });
  expect(allowedReads(policy, grant, all).get("search_clients")).toEqual(
    new Set(["clients.details"]),
  );
});

it("applies permission loss and narrower app policy immediately", () => {
  const grant = captureConsent(policy, requested, all);
  const held = new Set<Permission>(["pages.projects", "calendar.use", "clients.view_all"]);
  const reads = allowedReads(policy, grant, held);
  expect(reads.get("get_project")).toEqual(new Set(["pages.projects"]));
  expect(reads.get("list_meetings")).toEqual(new Set(["calendar.use", "clients.view_all"]));
  expect(reads.has("get_client_overview")).toBe(false);
  const reduced = allowedReads({ ...policy, allowed: { list_meetings: [] } }, grant, all);
  expect([...reduced]).toEqual([["list_meetings", new Set(["calendar.use"])]]);
});

it("fails closed for disabled or different apps and unknown operations", () => {
  expect(allowedReads({ ...policy, enabled: false }, requested, all).size).toBe(0);
  expect(allowedReads({ ...policy, applicationId: "other" }, requested, all).size).toBe(0);
  const unknown = JSON.parse('{"delete_client":[],"constructor":[]}');
  expect(
    allowedReads({ ...policy, allowed: unknown }, { applicationId, approved: unknown }, all).size,
  ).toBe(0);
});

it("requires each area's permission independently from the dashboard", () => {
  const reads = allowedReads(policy, requested, new Set(["pages.dashboard"]));
  expect([...reads.keys()]).toEqual(["whoami", "get_my_work_summary"]);
  expect(
    allowedReads(policy, requested, new Set(["pages.notifications"])).has("list_my_notifications"),
  ).toBe(true);
});
