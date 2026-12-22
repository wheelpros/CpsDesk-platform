import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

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

beforeEach(() => {
  testApp.mail.isDown = false;
});

async function whileMailIsDown(work: () => Promise<{ statusCode: number; body: string }>) {
  testApp.mail.isDown = true;
  const res = await work();
  expect(res.statusCode, res.body).toBeLessThan(300);
  await testApp.mailSettled();
  testApp.mail.isDown = false;
}

describe("an invitation whose email didn't go out", () => {
  it("shows on the client's page until a new one gets through", async () => {
    let id = "";
    await whileMailIsDown(async () => {
      const res = await call(director, "POST", "/api/clients", {
        company: "Lost Post",
        ownerName: "Lina",
        ownerEmail: "lina@lost-post.test",
      });
      id = res.json().id;
      return res;
    });
    const person = async () =>
      (await call(director, "GET", `/api/clients/${id}`)).json().people[0] as object;
    expect(await person()).toMatchObject({ status: "invited", emailFailed: true });
  });

  it("shows to the client's owner on their own team, and clears on resend", async () => {
    const owner = await signInAs(testApp.app, "client");
    const invites = async () => (await call(owner, "GET", "/api/me/team")).json().invites;
    await whileMailIsDown(() =>
      call(owner, "POST", "/api/me/team/invites", { email: "mate@northwind.test" }),
    );
    const find = async () =>
      (await invites()).find((i: { email: string }) => i.email === "mate@northwind.test");
    const { id, emailFailed } = await find();
    expect(emailFailed).toBe(true);
    await call(owner, "POST", `/api/me/team/invites/${id}/resend`);
    await testApp.mailSettled();
    expect((await find()).emailFailed).toBe(false);
  });
});
