import { expect, it } from "vitest";
import type { AllowedApplication, ConnectionPolicyUpdate } from "@cpsdesk/contracts";
import {
  methodIds,
  platformChoice,
  platforms,
  resolveApplications,
} from "../../../src/modules/connected-apps/director/platforms";
import { registry } from "../../../src/modules/oauth/clients";
import { selectedApplications } from "../../../src/modules/connected-apps/policy/stored-policy";

const id = "cpsdesk-claude";
const direct: AllowedApplication = { id, access: ["clients:read", "projects:read"] };
const directory: AllowedApplication = { id: "gateway-claude", access: ["projects:read"] };
const preserve: ConnectionPolicyUpdate["applications"][number] = {
  id,
  methods: "preserve",
  access: [],
};

it("covers each registered identity once and keeps unknown IDs isolated", () => {
  expect(platforms.flatMap((app) => methodIds(app.id)).sort()).toEqual(
    registry.applications.map((app) => app.id).sort(),
  );
  expect(methodIds("other")).toEqual(["other"]);
});

it("keeps directory-only and differing permissions intact until explicitly shared", () => {
  for (const existing of [[directory], [direct, directory]]) {
    const choice = platformChoice(id, existing, true);
    expect(choice.allowed).toBe(true);
    expect(choice.directory?.mode).toBe(existing.length === 1 ? "directoryOnly" : "different");
    expect(choice.access).toEqual(["projects:read"]);
    expect(resolveApplications([preserve], existing, true)).toEqual(existing);
    expect(
      resolveApplications([{ id, methods: "both", access: choice.access }], existing, true),
    ).toEqual([{ id, access: ["projects:read"] }, directory]);
    expect(resolveApplications([], existing, true)).toEqual([]);
  }
});

it("edits the one approved method without approving the other", () => {
  const single = { id, methods: "single" as const, access: direct.access };
  expect(resolveApplications([{ ...single, access: [] }], [direct], true)).toEqual([
    { id, access: [] },
  ]);
  expect(resolveApplications([single], [directory], true)).toEqual([
    { id: directory.id, access: direct.access },
  ]);
  for (const existing of [[], [direct, directory]])
    expect(resolveApplications([single], existing, true)).toBeUndefined();
  expect(resolveApplications([single], [direct], false)).toBeUndefined();
});

it("treats equivalent grants as shared regardless of order and rejects invented approvals", () => {
  const same = [direct, { ...directory, access: direct.access.toReversed() }];
  expect(platformChoice(id, same, true).directory?.mode).toBe("shared");
  for (const existing of [same, []]) {
    expect(resolveApplications([preserve], existing, true)).toBeUndefined();
  }
});

it("does not widen dormant grants while routing is off and still withdraws access", () => {
  expect(platformChoice(id, [directory], false)).toEqual({ allowed: false, access: [] });
  expect(resolveApplications([direct], [], false)).toEqual([direct]);
  expect(resolveApplications([], [directory], false)).toEqual([directory]);
  expect(resolveApplications([direct], [direct, directory], false)).toEqual([direct, directory]);
  expect(resolveApplications([{ id, access: [] }], [direct, directory], false)).toEqual([
    { id, access: [] },
    { id: directory.id, access: [] },
  ]);
  expect(resolveApplications([], [direct, directory], false)).toEqual([]);
});

it("rejects form-only fields in stored OAuth approvals", () => {
  expect(
    selectedApplications({
      revision: 1,
      staffEnabled: true,
      applications: { version: 2, applications: [{ ...direct, methods: "both" }] },
    }),
  ).toEqual([]);
});
