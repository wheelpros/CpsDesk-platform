import {
  auditPageSchema,
  type AuditPage,
  currentUserSchema,
  personPermissionsSchema,
  rolePermissionsSchema,
} from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();

async function settingsHistory(subdomain: string) {
  const response = await agencies.call("GET", "/api/audit-events?area=settings", hostOf(subdomain));
  expect(response.statusCode).toBe(200);
  return auditPageSchema.parse(response.json());
}

async function expectChangeAndReset(
  subdomain: string,
  before: AuditPage,
  target: { type: "agency" | "user"; id: string },
  permission: string,
) {
  const me = await agencies.call("GET", "/api/auth/me", hostOf(subdomain));
  const director = currentUserSchema.parse(me.json());
  const after = await settingsHistory(subdomain);
  expect(after.total).toBe(before.total + 2);
  const previous = new Set(before.items.map((event) => event.id));
  const added = after.items.filter((event) => !previous.has(event.id));
  expect(added).toHaveLength(2);
  for (const event of added) {
    expect(event).toMatchObject({
      action: target.type === "agency" ? "permissions.role_changed" : "permissions.person_changed",
      actor: { id: director.id, role: "director" },
      via: "browser",
      target,
    });
  }
  const kind = { kind: "permission" };
  const changes = added.flatMap((event) => event.changes);
  expect(changes.filter((change) => change.field === permission)).toEqual(
    expect.arrayContaining([
      { field: permission, kind, before: "inherited", after: "allowed" },
      { field: permission, kind, before: "allowed", after: "inherited" },
    ]),
  );
}

async function adminOf(subdomain: string) {
  const { app } = agencies.testApp;
  const call = caller(app, subdomain);
  const admin = await signInAs(app, "admin", subdomain);
  return async () => {
    const me = await call(admin, "GET", "/api/auth/me");
    expect(me.statusCode).toBe(200);
    return currentUserSchema.parse(me.json());
  };
}

describe("Directors' permission choices across agencies", () => {
  it("applies and resets the same role setting independently for each agency", async () => {
    const acme = await adminOf("acme");
    const beta = await adminOf("beta");
    const permission = "announcements.send";

    async function setRole(subdomain: string, allowed: true | null) {
      const saved = await agencies.call(
        "PUT",
        "/api/settings/permissions/roles",
        hostOf(subdomain),
        {
          changes: [{ role: "admin", permission, allowed }],
        },
      );
      expect(saved.statusCode).toBe(200);
      const { rows } = rolePermissionsSchema.parse(saved.json());
      expect(rows.find((row) => row.permission === permission)?.admin).toEqual({
        allowed: allowed === true,
        changed: allowed !== null,
      });
    }

    async function expectAdmins(acmeAllowed: boolean, betaAllowed: boolean) {
      expect((await acme()).permissions.includes(permission), "Acme admin").toBe(acmeAllowed);
      expect((await beta()).permissions.includes(permission), "Beta admin").toBe(betaAllowed);
    }

    const acmeHistory = await settingsHistory("acme");
    const betaHistory = await settingsHistory("beta");
    await expectAdmins(false, false);
    await setRole("acme", true);
    await expectAdmins(true, false);
    await setRole("beta", true);
    await expectAdmins(true, true);
    await setRole("acme", null);
    await expectAdmins(false, true);
    await setRole("beta", null);
    await expectAdmins(false, false);
    const acmeSite = {
      type: "agency" as const,
      id: await agencyIdOf(agencies.testApp.app, "acme"),
    };
    const betaSite = {
      type: "agency" as const,
      id: await agencyIdOf(agencies.testApp.app, "beta"),
    };
    await expectChangeAndReset("acme", acmeHistory, acmeSite, permission);
    await expectChangeAndReset("beta", betaHistory, betaSite, permission);
  });

  it("keeps an individual override and reset with the selected staff member", async () => {
    const acme = await adminOf("acme");
    const beta = await adminOf("beta");
    const permission = "projects.view_all";
    const personId = (await beta()).id;

    async function setOverride(allowed: true | null) {
      const saved = await agencies.call(
        "PUT",
        `/api/settings/permissions/people/${personId}`,
        hostOf("beta"),
        { changes: [{ permission, allowed }] },
      );
      expect(saved.statusCode).toBe(200);
      const { person, rows } = personPermissionsSchema.parse(saved.json());
      expect(person.id).toBe(personId);
      expect(rows.find((row) => row.permission === permission)).toEqual({
        permission,
        allowed: allowed === true,
        source: allowed === null ? "default" : "override",
        roleAllows: false,
      });
    }

    expect((await beta()).permissions).not.toContain(permission);
    const acmeHistory = await settingsHistory("acme");
    const betaHistory = await settingsHistory("beta");
    await setOverride(true);
    expect((await beta()).permissions).toContain(permission);
    expect((await acme()).permissions).not.toContain(permission);
    await setOverride(null);
    expect((await beta()).permissions).not.toContain(permission);
    expect((await acme()).permissions).not.toContain(permission);
    await expectChangeAndReset("beta", betaHistory, { type: "user", id: personId }, permission);
    expect(await settingsHistory("acme")).toEqual(acmeHistory);
  });
});
