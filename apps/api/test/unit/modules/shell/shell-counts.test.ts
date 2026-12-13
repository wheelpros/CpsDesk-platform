import { describe, expect, it } from "vitest";
import type { UserRow } from "../../../../src/core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../../../src/modules/shell/shell-counts";
import { ShellService } from "../../../../src/modules/shell/shell.service";

const user = { id: "u1", kind: "staff", role: "admin" } as UserRow;

const source = (key: ShellCountSource["key"], count: number | undefined): ShellCountSource => ({
  key,
  count: async () => count,
});

describe("ShellService", () => {
  it("answers an empty object while no module has a badge", async () => {
    expect(await new ShellService([]).counts("agency", user)).toEqual({});
  });

  it("leaves out the counts a person may not see", async () => {
    const service = new ShellService([source("messages", 3), source("teamForms", undefined)]);
    expect(await service.counts("agency", user)).toEqual({ messages: 3 });
  });

  it("keeps a zero, which means nothing waiting rather than not allowed", async () => {
    const service = new ShellService([source("notifications", 0)]);
    expect(await service.counts("agency", user)).toEqual({ notifications: 0 });
  });

  it("asks each source for the host's agency and the signed-in person", async () => {
    const asked: [string, string][] = [];
    const spy: ShellCountSource = {
      key: "activityReports",
      count: async (agencyId, person) => (asked.push([agencyId, person.id]), 1),
    };
    await new ShellService([spy]).counts("agency-a", user);
    expect(asked).toEqual([["agency-a", "u1"]]);
  });
});
