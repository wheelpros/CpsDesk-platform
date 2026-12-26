import { describe, expect, it } from "vitest";
import type { StaffRoleChange } from "@cpsdesk/contracts";
import { clientStaff, eq, withTenant } from "@cpsdesk/db";
import { staffSuite } from "./staff-suite";

const { suite, asDirector, url, person, trackedFor } = staffSuite();

const joinTeam = async (clientId: string, userId: string) => {
  const res = await asDirector("POST", `/api/clients/${clientId}/staff`, { userId });
  expect(res.statusCode, res.body).toBe(200);
};
const teamOf = (clientId: string) => {
  const { f } = suite();
  return withTenant(f.owner.db, f.acmeId, async (tx) => {
    const rows = await tx
      .select({ id: clientStaff.userId })
      .from(clientStaff)
      .where(eq(clientStaff.clientAccountId, clientId));
    return rows.map((row) => row.id);
  });
};
const preview = async (id: string, role: string): Promise<StaffRoleChange> => {
  const res = await asDirector("GET", url(id, `/role-change?role=${role}`));
  expect(res.statusCode, res.body).toBe(200);
  return res.json();
};
const giveRole = async (name: string, id: string, role: string, over: object = {}) =>
  asDirector("PUT", url(id), {
    name,
    role,
    departmentId: null,
    reportsToId: null,
    version: (await person(name, id)).version,
    ...over,
  });

describe("giving someone another role", () => {
  it("won't leave a client with two Account Managers until the Director picks one", async () => {
    const { f } = suite();
    const current = await f.staff("account_manager", "Current Manager");
    const promoted = await f.staff("admin", "Promoted Admin");
    await joinTeam(f.blueDune, current.id);
    await joinTeam(f.blueDune, promoted.id);

    const { conflicts } = await preview(promoted.id, "account_manager");
    expect(conflicts).toEqual([
      {
        client: { id: f.blueDune, name: "Blue Dune Cafe" },
        manager: { id: current.id, name: "Current Manager" },
      },
    ]);
    const refused = await giveRole("Promoted Admin", promoted.id, "account_manager");
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe("account_manager_conflict");
    expect((await person("Promoted Admin", promoted.id)).role).toBe("admin");

    const saved = await giveRole("Promoted Admin", promoted.id, "account_manager", {
      managerChoices: [{ clientId: f.blueDune, keep: "new" }],
    });
    expect(saved.json()).toMatchObject({ role: "account_manager" });
    const team = await teamOf(f.blueDune);
    expect(team).toContain(promoted.id);
    expect(team).not.toContain(current.id);
  });

  it("takes the person off the team when the current manager stays", async () => {
    const { f } = suite();
    const second = await f.staff("super_admin", "Second Choice");
    await joinTeam(f.northwind, second.id);
    const saved = await giveRole("Second Choice", second.id, "account_manager", {
      managerChoices: [{ clientId: f.northwind, keep: "current" }],
    });
    expect(saved.statusCode, saved.body).toBe(200);
    expect(await teamOf(f.northwind)).not.toContain(second.id);
  });

  it("names the clients left without an Account Manager", async () => {
    const { f } = suite();
    const leaving = await f.staff("account_manager", "Leaving Manager");
    await joinTeam(f.blueDune, leaving.id);
    const { leftWithout } = await preview(leaving.id, "admin");
    expect(leftWithout).toEqual([{ id: f.blueDune, name: "Blue Dune Cafe" }]);
  });

  it("shows what the role adds and their own exceptions, which it can clear", async () => {
    const { f } = suite();
    const odd = await f.staff("admin", "Odd Permissions");
    await f.grant(odd.id, "announcements.send");
    const change = await preview(odd.id, "super_admin");
    expect(change.exceptions).toEqual([{ permission: "announcements.send", allowed: true }]);
    expect(change.gains.length).toBeGreaterThan(0);
    expect(change.gains).not.toContain("announcements.send");

    const kept = await giveRole("Odd Permissions", odd.id, "super_admin");
    expect(kept.statusCode, kept.body).toBe(200);
    expect((await preview(odd.id, "admin")).exceptions).toHaveLength(1);
    await giveRole("Odd Permissions", odd.id, "admin", { clearExceptions: true });
    expect((await preview(odd.id, "super_admin")).exceptions).toEqual([]);
    expect((await trackedFor(odd.id)).map((record) => record.action)).toContain(
      "permissions.person_changed",
    );
  });
});

describe("two people editing one person", () => {
  it("refuses the older form and keeps what was saved", async () => {
    const { f } = suite();
    const edited = await f.staff("admin", "Edited Twice");
    const { version } = await person("Edited Twice", edited.id);
    const first = await giveRole("Edited Twice", edited.id, "super_admin", { version });
    expect(first.json().version).toBe(version + 1);
    const second = await giveRole("Edited Twice", edited.id, "admin", { version });
    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe("staff_changed");
    expect((await person("Edited Twice", edited.id)).role).toBe("super_admin");
  });

  it("never lets two saves at once make a reporting loop", async () => {
    const { f } = suite();
    const a = await f.staff("admin", "Loop Ayla");
    const b = await f.staff("admin", "Loop Basil");
    const results = await Promise.all([
      giveRole("Loop Ayla", a.id, "admin", { reportsToId: b.id }),
      giveRole("Loop Basil", b.id, "admin", { reportsToId: a.id }),
    ]);
    expect(results.map((res) => res.statusCode).sort()).toEqual([200, 400]);
  });

  it("records nothing when nothing changed", async () => {
    const { f } = suite();
    const same = await f.staff("admin", "Same Again");
    const res = await giveRole("Same Again", same.id, "admin");
    expect(res.statusCode).toBe(200);
    expect(await trackedFor(same.id)).toEqual([]);
  });
});
