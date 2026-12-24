import { expect, it } from "vitest";
import type { AllowedApplication } from "@cpsdesk/contracts";
import {
  activeId,
  applicationIds,
  platformChoice,
  platforms,
  resolveApplications,
} from "../../../src/modules/connected-apps/director/platforms";
import { acceptedPolicy } from "../../../src/modules/connected-apps/policy/stored-policy";
import { registry } from "../../../src/modules/oauth/clients";

const id = "cpsdesk-claude";
const direct: AllowedApplication = { id, access: ["clients:read", "projects:read"] };
const gateway: AllowedApplication = { id: "gateway-claude", access: ["projects:read"] };

it("covers each registered identity once and keeps unknown IDs isolated", () => {
  expect(platforms.flatMap((app) => applicationIds(app.id)).sort()).toEqual(
    registry.applications.map((app) => app.id).sort(),
  );
  expect(applicationIds("other")).toEqual(["other"]);
  for (const enabled of [true, false]) expect(activeId("other", enabled)).toBe("other");
});

it("gives each platform the same plain name on both of its applications", () => {
  for (const { id, name } of platforms)
    expect(applicationIds(id).map(registry.applicationName)).toEqual([name, name]);
});

it("reads only the approval people connect through", () => {
  const both = [direct, gateway];
  expect(platformChoice(id, both, true)).toEqual({ allowed: true, access: gateway.access });
  expect(platformChoice(id, both, false)).toEqual({ allowed: true, access: direct.access });
  expect(platformChoice(id, [direct], true)).toEqual({ allowed: false, access: [] });
  expect(platformChoice(id, [gateway], false)).toEqual({ allowed: false, access: [] });
});

it("accepts one application of each platform for every audience", () => {
  const row = {
    revision: 1,
    staffEnabled: true,
    applications: { version: 3, clientsEnabled: true, applications: [direct, gateway] },
  };
  for (const audience of ["staff", "client", "all"] as const) {
    expect(acceptedPolicy(row, true, audience).allowed).toEqual([gateway.id]);
    expect(acceptedPolicy(row, false, audience).allowed).toEqual([direct.id]);
  }
});

it("stores only gateway approvals while the gateway is on", () => {
  for (const previous of [[], [direct], [gateway], [direct, gateway]]) {
    expect(resolveApplications([direct], previous, true)).toEqual([
      { id: gateway.id, access: direct.access },
    ]);
    expect(resolveApplications([], previous, true)).toEqual([]);
  }
});

it("does not widen dormant approvals while the gateway is off and still withdraws access", () => {
  expect(resolveApplications([direct], [], false)).toEqual([direct]);
  expect(resolveApplications([], [gateway], false)).toEqual([gateway]);
  expect(resolveApplications([direct], [direct, gateway], false)).toEqual([direct, gateway]);
  expect(resolveApplications([{ id, access: [] }], [direct, gateway], false)).toEqual([
    { id, access: [] },
    { id: gateway.id, access: [] },
  ]);
  expect(resolveApplications([], [direct, gateway], false)).toEqual([]);
});
