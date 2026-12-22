import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let manager: string;
let client: string;
let teammate: string;
let blueOwner: string;
let projectId: string;
const phases: Record<string, string> = {};

const today = new Date().toISOString().slice(0, 10);

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
  blueOwner = await signIn(testApp.app, "acme", DEMO_PASSWORD, "blue-dune@acme.test");
  const staff = await withTenant(f.owner.db, f.acmeId, (tx) => tx.select().from(users));
  const omar = staff.find((u) => u.email === "super-admin@acme.test")!.id;
  projectId = (
    await f.call(manager, "POST", "/api/projects", projectBody(f.northwind, { managerId: null }))
  ).json().id;
  await f.call(
    manager,
    "POST",
    "/api/projects",
    projectBody(f.northwind, { title: "Coming", startDate: "2099-01-01", endDate: "2099-06-01" }),
  );
  await f.call(
    manager,
    "POST",
    "/api/projects",
    projectBody(f.northwind, { title: "Done", status: "completed" }),
  );
  const add = async (key: string, overrides: Record<string, unknown>) => {
    const res = await f.call(manager, "POST", `/api/projects/${projectId}/phases`, {
      title: key,
      link: "https://example.com/brief",
      description: "<p>For the client</p>",
      date: null,
      time: null,
      dueDate: "2026-12-31",
      priority: "high",
      notes: "Internal only",
      publishNow: false,
      teammates: [{ userId: omar }],
      ...overrides,
    });
    phases[key] = res.json().id;
  };
  await add("live", { publishNow: true });
  await add("dated", { date: today });
  await add("draft", {});
  await add("future", { date: "2099-01-01" });
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

describe("a client's projects", () => {
  it("list their company's projects, with the tiles counted over the account", async () => {
    for (const cookie of [client, teammate]) {
      const page = (await f.call(cookie, "GET", "/api/projects")).json();
      // The three made here and the two the demo seed gives Northwind.
      expect(page.total).toBe(5);
      expect(page.stats).toEqual({ total: 5, active: 2, completed: 1, upcoming: 2 });
      expect(Object.keys(page.items[0]).sort()).toEqual(
        ["bucket", "endDate", "id", "progress", "startDate", "status", "title"].sort(),
      );
    }
    const blue = (await f.call(blueOwner, "GET", "/api/projects")).json();
    expect(blue.items.map((p: { title: string }) => p.title)).toEqual(["Menu refresh"]);
    expect((await f.call(blueOwner, "GET", `/api/projects/${projectId}`)).statusCode).toBe(404);
  });

  it("search like the staff list", async () => {
    const page = (await f.call(client, "GET", "/api/projects?q=Coming")).json();
    expect(page.items.map((p: { title: string }) => p.title)).toEqual(["Coming"]);
  });
});

describe("a client's view of phases", () => {
  it("shows only live ones: published, and dated today or earlier", async () => {
    const page = (
      await f.call(client, "GET", `/api/projects/${projectId}/phases?month=${today.slice(0, 7)}`)
    ).json();
    expect(page.view).toBe("client");
    expect(page.items.map((p: { title: string }) => p.title).sort()).toEqual(["dated", "live"]);
    expect(page.calendar.map((p: { title: string }) => p.title)).toEqual(["dated"]);
    expect(Object.keys(page.items[0]).sort()).toEqual([
      "approval",
      "coverUrl",
      "date",
      "id",
      "isComplete",
      "title",
    ]);
  });

  it("opens a live phase without the team, notes, team files, gallery or priority", async () => {
    const phase = (
      await f.call(client, "GET", `/api/projects/${projectId}/phases/${phases.live}`)
    ).json();
    expect(Object.keys(phase).sort()).toEqual(
      [
        "approval",
        "can",
        "clientFiles",
        "clientImages",
        "cover",
        "date",
        "description",
        "id",
        "isComplete",
        "link",
        "projectId",
        "rounds",
        "title",
        "view",
        "waitingFor",
      ].sort(),
    );
    expect(phase).toMatchObject({
      view: "client",
      title: "live",
      description: "<p>For the client</p>",
    });
  });

  it("never opens a draft or a phase dated later", async () => {
    for (const key of ["draft", "future"]) {
      const res = await f.call(client, "GET", `/api/projects/${projectId}/phases/${phases[key]}`);
      expect(res.statusCode, key).toBe(404);
    }
  });

  it("can't change anything", async () => {
    const one = `/api/projects/${projectId}/phases/${phases.live}`;
    for (const [method, url, payload] of [
      ["GET", `/api/projects/${projectId}/phases/team-options`, undefined],
      ["PUT", `${one}/my-status`, { status: "done" }],
      ["PUT", `${one}/my-estimate`, { estimateMinutes: 30 }],
      ["DELETE", one, { confirm: "DELETE" }],
      ["DELETE", `/api/projects/${projectId}`, { confirm: "DELETE" }],
    ] as const) {
      expect((await f.call(client, method, url, payload)).statusCode, `${method} ${url}`).toBe(403);
    }
  });
});
