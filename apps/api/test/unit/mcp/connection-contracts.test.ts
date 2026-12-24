import { describe, expect, it } from "vitest";
import { bulkDisconnect, connectionPolicyUpdate, staffConnectionQuery } from "@cpsdesk/contracts";
import { isDirector } from "@cpsdesk/permissions";

const policy = {
  revision: 0,
  staffEnabled: true,
  applications: [{ id: "cpsdesk-claude", access: ["clients:read"] }],
};

describe("connection management inputs", () => {
  it.each([
    { ...policy, applications: [] },
    { ...policy, applications: [policy.applications[0], { id: "cpsdesk-claude", access: [] }] },
    { ...policy, applications: ["cpsdesk-claude"] },
    { ...policy, applications: [{ id: "cpsdesk-claude", access: ["clients:delete"] }] },
    { ...policy, applications: [{ id: "cpsdesk-claude", access: ["work:read", "work:read"] }] },
    { ...policy, agencyId: "3f0b8f5e-8b1a-4f57-9f1c-1f3f5f7f9f11" },
    { ...policy, capabilities: ["search_clients"] },
    { ...policy, applications: [{ ...policy.applications[0], methods: "both" }] },
    { ...policy, revision: -1 },
  ])("refuses %o", (input) => {
    expect(connectionPolicyUpdate.safeParse(input).success).toBe(false);
  });

  it("lets the Director turn everything off with no application chosen", () => {
    const off = { revision: 3, staffEnabled: false, applications: [] };
    expect(connectionPolicyUpdate.parse(off)).toEqual(off);
  });

  it("never reads a bulk disconnect without a target as everyone", () => {
    for (const input of [{ revision: 1 }, { target: "person", revision: 1 }]) {
      expect(bulkDisconnect.safeParse(input).success).toBe(false);
    }
    const all = { target: "everyone", revision: 1, userId: "x" };
    expect(bulkDisconnect.safeParse(all).success).toBe(false);
  });

  it("refuses filters it does not know", () => {
    expect(staffConnectionQuery.safeParse({ agencyId: "x" }).success).toBe(false);
  });
});

it("keeps the Director rule on the role, not on permissions", () => {
  expect(isDirector({ kind: "staff", role: "director" })).toBe(true);
  expect(isDirector({ kind: "staff", role: "admin" })).toBe(false);
  expect(isDirector({ kind: "client", role: "director" })).toBe(false);
});
