import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let manager: string;
let superAdmin: string;

let client: string;
let admin: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");

  client = await signInAs(testApp.app, "client");
  admin = await signInAs(testApp.app, "admin");
  const project = (
    await f.call(manager, "POST", "/api/projects", projectBody(f.northwind, { title: "Launch" }))
  ).json().id;
  const phase = (
    title: string,
    date: string | null,
    publishNow: boolean,
    time: string | null = null,
  ) =>
    f.call(superAdmin, "POST", `/api/projects/${project}/phases`, {
      title,
      link: null,
      description: "",
      date,
      time,
      dueDate: null,
      priority: "medium",
      notes: null,
      publishNow,
      teammates: [],
    });
  await phase("Kick-off", "2026-05-04", true, "09:30");
  await phase("Review", "2026-05-20", false);
  await phase("June work", "2026-06-02", true);
  await phase("Undated draft", null, false);
  await phase("Later", "2099-05-04", false);
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const schedule = (cookie: string, client = f.northwind, month = "2026-05") =>
  f.call(cookie, "GET", `/api/clients/${client}/schedule?month=${month}`);

describe("a client's schedule on their profile", () => {
  it("lists the month's dated phases of the client's projects, in date order", async () => {
    const res = (await schedule(director)).json();
    expect(res.month).toBe("2026-05");
    expect(
      res.items.map((p: { title: string; time: string | null; projectTitle: string }) => [
        p.title,
        p.time,
        p.projectTitle,
      ]),
    ).toEqual([
      ["Kick-off", "09:30", "Launch"],
      ["Review", null, "Launch"],
    ]);
  });

  it("marks phases the client won't see until their date, and leaves undated drafts off", async () => {
    const later = (await schedule(superAdmin, f.northwind, "2099-05")).json().items;
    expect(
      later.map((p: { title: string; visibility: string }) => [p.title, p.visibility]),
    ).toEqual([["Later", "scheduled"]]);
    const may = (await schedule(superAdmin)).json().items.map((p: { title: string }) => p.title);
    expect(may).not.toContain("Undated draft");
  });

  it("is for staff who can open the client", async () => {
    expect((await schedule(client)).statusCode).toBe(403);
    expect((await schedule(admin)).statusCode).toBe(403);
    expect((await schedule(manager, f.blueDune)).statusCode).toBe(404);
    expect((await schedule(director, "not-a-uuid")).statusCode).toBe(404);
    expect((await schedule(director, f.northwind, "2026-13")).json().month).toMatch(
      /^\d{4}-\d{2}$/,
    );
  });
});
