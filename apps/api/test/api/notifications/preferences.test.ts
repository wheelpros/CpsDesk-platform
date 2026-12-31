import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let client: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signInAs(testApp.app, "director");
  client = await signInAs(testApp.app, "client");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const preferences = async (cookie: string) =>
  (await call(cookie, "GET", "/api/notifications/preferences")).json();

type Row = { category: string; email: boolean; push: boolean };
const rowOf = (prefs: { categories: Row[] }, category: string) =>
  prefs.categories.find((row) => row.category === category);

describe("notification preferences", () => {
  it("start from each side's categories and defaults, with the sound on", async () => {
    const staff = await preferences(director);
    expect(staff.sound).toBe(true);
    expect(rowOf(staff, "leads")).toEqual({ category: "leads", email: true, push: true });
    // Contract notices, as clients get for files and contracts.
    expect(rowOf(staff, "files")).toEqual({ category: "files", email: true, push: false });

    const owner = await preferences(client);
    expect(rowOf(owner, "files")).toEqual({ category: "files", email: true, push: false });
    expect(rowOf(owner, "leads")).toBeUndefined();
  });

  it("save the person's choices, never email where the portal sends none", async () => {
    const saved = (
      await call(director, "PUT", "/api/notifications/preferences", {
        categories: [
          { category: "forms", email: false, push: false },
          { category: "content", email: true, push: true },
        ],
        sound: false,
      })
    ).json();
    expect(saved.sound).toBe(false);
    expect(rowOf(saved, "forms")).toMatchObject({ email: false, push: false });
    expect(rowOf(saved, "content")).toMatchObject({ email: false, push: true });
    expect(await preferences(director)).toEqual(saved);
  });

  it("leave out a category the person never gets", async () => {
    const saved = await call(client, "PUT", "/api/notifications/preferences", {
      categories: [{ category: "leads", email: true, push: true }],
      sound: true,
    });
    expect(rowOf(saved.json(), "leads")).toBeUndefined();
  });

  it("refuse a category listed twice", async () => {
    const twice = { category: "forms", email: true, push: true };
    const res = await call(director, "PUT", "/api/notifications/preferences", {
      categories: [twice, twice],
      sound: true,
    });
    expect(res.statusCode).toBe(400);
  });

  it("are each client person's own", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/notifications/preferences")).statusCode).toBe(200);
  });
});
