import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const invitation = {
  company: "Riverside Dental",
  ownerName: "Emma Clark",
  ownerEmail: "Emma@Riverside.test",
};

describe("staff inviting a client", () => {
  it("creates the account and its owner, who sets a password from the email", async () => {
    const res = await call(director, "POST", "/api/clients", invitation);
    expect(res.statusCode).toBe(201);
    const { id } = res.json();

    const profile = (await call(director, "GET", `/api/clients/${id}`)).json();
    expect(profile).toMatchObject({
      name: "Riverside Dental",
      owner: { name: "Emma Clark", email: "emma@riverside.test" },
      people: [expect.objectContaining({ status: "invited", isOwner: true })],
    });

    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("emma@riverside.test")!;
    expect(mail.text).toContain("Acme Director");
    const token = /#token=([\w-]{43})/.exec(mail.text)![1];
    const accepted = await testApp.app.inject({
      method: "POST",
      url: "/api/invitations/accept",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { token, name: "Emma Clark", password: "emma-passphrase-12" },
    });
    expect(accepted.json()).toMatchObject({ kind: "client" });
    const after = (await call(director, "GET", `/api/clients/${id}`)).json();
    expect(after.people[0].status).toBe("active");
  });

  it("refuses an email that already has an account", async () => {
    const res = await call(director, "POST", "/api/clients", {
      ...invitation,
      ownerEmail: "client@acme.test",
    });
    expect(res.statusCode).toBe(409);
  });

  it("is for whoever approves sign-ups (clients.approve)", async () => {
    const manager = await signInAs(testApp.app, "account_manager");
    const res = await call(manager, "POST", "/api/clients", {
      ...invitation,
      ownerEmail: "someone@riverside.test",
    });
    expect(res.statusCode).toBe(403);
  });

  it("needs a company, a name and an email", async () => {
    for (const missing of ["company", "ownerName", "ownerEmail"]) {
      const res = await call(director, "POST", "/api/clients", { ...invitation, [missing]: " " });
      expect(res.statusCode, missing).toBe(400);
    }
  });
});
