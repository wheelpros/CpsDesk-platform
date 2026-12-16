import { describe, expect, it, vi } from "vitest";
import type { UserRow } from "../../../../src/core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../../../src/modules/shell/shell-counts";
import { ShellService } from "../../../../src/modules/shell/shell.service";

const permissions = { held: async () => [] };
const user = { id: "u1", kind: "staff", role: "admin" } as UserRow;

const source = (key: ShellCountSource["key"], count: number | undefined): ShellCountSource => ({
  key,
  count: async () => count,
});

describe("ShellService", () => {
  it("answers an empty object while no module has a badge", async () => {
    expect(await new ShellService([], permissions).counts("agency", user)).toEqual({});
  });

  it("leaves out the counts a person may not see", async () => {
    const service = new ShellService(
      [source("messages", 3), source("teamForms", undefined)],
      permissions,
    );
    expect(await service.counts("agency", user)).toEqual({ messages: 3 });
  });

  it("keeps a zero, which means nothing waiting rather than not allowed", async () => {
    const service = new ShellService([source("notifications", 0)], permissions);
    expect(await service.counts("agency", user)).toEqual({ notifications: 0 });
  });

  it("shares one lookup per request and retries a failed lookup on the next request", async () => {
    const held = vi
      .fn()
      .mockRejectedValueOnce(new Error("unavailable"))
      .mockResolvedValueOnce(["pages.messages"])
      .mockResolvedValueOnce([]);
    const badge: ShellCountSource = {
      key: "messages",
      count: async ({ holds }) => (holds.has("pages.messages") ? 2 : undefined),
    };
    const service = new ShellService([badge, source("notifications", 0)], { held });
    await expect(service.counts("agency", user)).rejects.toThrow("unavailable");
    expect(await service.counts("agency", user)).toEqual({ messages: 2, notifications: 0 });
    expect(await service.counts("agency", user)).toEqual({ notifications: 0 });
    expect(held).toHaveBeenCalledTimes(3);
    expect(held).toHaveBeenCalledWith("agency", user);
  });

  it("asks each source for the host's agency and the signed-in person", async () => {
    const asked: [string, string][] = [];
    const spy: ShellCountSource = {
      key: "activityReports",
      count: async ({ agencyId, user }) => (asked.push([agencyId, user.id]), 1),
    };
    await new ShellService([spy], permissions).counts("agency-a", user);
    expect(asked).toEqual([["agency-a", "u1"]]);
  });
});
