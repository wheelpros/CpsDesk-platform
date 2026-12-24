import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, knownDevices, withTenant } from "@cpsdesk/db";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const setActive = async (id: string, active: boolean) => {
  const res = await f.call(director, "PUT", `/api/settings/staff/${id}/active`, { active });
  expect(res.statusCode).toBe(200);
};

const resend = (id: string) => f.call(director, "POST", `/api/settings/staff/${id}/invitation`);

const linkTokenOf = async (email: string) => {
  await testApp.mailSettled();
  return /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
};

const post = (url: string, payload: object) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: { host: hostOf("acme"), origin: originOf("acme") },
    payload,
  });

const accept = (token: string) =>
  post("/api/invitations/accept", { token, name: "Nadia", password: "nadia-passphrase-12" });

describe("deactivating someone", () => {
  it("cancels their invitation for good, and no new one goes out until they are back", async () => {
    const email = "nadia.leaver@acme.test";
    const invited = await f.call(director, "POST", "/api/settings/staff", {
      name: "Nadia",
      email,
      role: "admin",
      departmentId: null,
      reportsToId: null,
    });
    const id = invited.json().id as string;
    const first = await linkTokenOf(email);

    await setActive(id, false);
    const refused = await resend(id);
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe("staff_deactivated");
    expect(await linkTokenOf(email)).toBe(first);

    await setActive(id, true);
    expect((await accept(first)).statusCode).toBeGreaterThanOrEqual(400);
    expect((await resend(id)).statusCode).toBeLessThan(300);
    expect((await accept(await linkTokenOf(email))).statusCode).toBeLessThan(300);
  });

  it("cancels a password reset link they had not used", async () => {
    const email = "admin@acme.test";
    await post("/api/auth/password-reset", { email });
    const token = await linkTokenOf(email);
    const listed = await f.call(director, "GET", `/api/settings/staff?search=${email}`);
    const id = listed.json().items[0].id as string;

    await setActive(id, false);
    await setActive(id, true);
    const res = await post("/api/auth/password-reset/complete", {
      token,
      password: "another-passphrase-12",
    });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
  });

  it("forgets the browsers that skipped the two-step code", async () => {
    const { id } = await f.staff("admin", "Trusted Browser");
    const devicesOf = () =>
      withTenant(f.owner.db, f.acmeId, (tx) =>
        tx.select().from(knownDevices).where(eq(knownDevices.userId, id)),
      );
    const seeded = { agencyId: f.acmeId, userId: id, tokenHash: `trusted-${id}` };
    const trustedUntil = new Date(Date.now() + 86_400_000);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.insert(knownDevices).values({ ...seeded, trustedUntil }),
    );

    await setActive(id, false);
    await setActive(id, true);
    const devices = await devicesOf();
    expect(devices.length).toBeGreaterThan(0);
    for (const device of devices) {
      expect(device).toMatchObject({ trustedUntil: null, forgottenAt: expect.any(Date) });
    }
  });
});
