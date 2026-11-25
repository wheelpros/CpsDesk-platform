import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makePhase, makeProject, setMyStatus } from "../support/dashboard-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let amal: { id: string; cookie: string };
let badr: { id: string; cookie: string };
let projectId: string;

interface Item {
  title: string;
  projectId: string;
  status: string;
  overdue: boolean;
  progress: { done: number; total: number };
  people: { userId: string; name: string; status: string }[];
}

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  amal = await f.staff("admin", "Amal Teamwork");
  badr = await f.staff("admin", "Badr Teamwork");
  projectId = await makeProject(f, director, "Team board", [amal.id, badr.id]);
  const both = await makePhase(f, director, projectId, {
    title: "Shared design",
    dueDate: "2020-03-01",
    teammates: [amal.id, badr.id],
  });
  const solo = await makePhase(f, director, projectId, {
    title: "Solo copy",
    dueDate: "2099-03-01",
    teammates: [badr.id],
  });
  await makePhase(f, director, projectId, { title: "Waiting for people" });
  await makePhase(f, director, projectId, { title: "Hidden draft", publishNow: false });
  await setMyStatus(f, amal.cookie, projectId, both, "done");
  await setMyStatus(f, badr.cookie, projectId, solo, "done");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const teamWork = (cookie: string, query = "") =>
  f.call(cookie, "GET", `/api/dashboard/team-work${query}`);

const ours = (items: Item[]) => items.filter((item) => item.projectId === projectId);

describe("the team's work on the Director's dashboard", () => {
  it("lists every phase in scope with its people and the team's status", async () => {
    const res = await teamWork(director);
    expect(res.statusCode).toBe(200);
    const items = ours(res.json().items);
    expect(items.map((i) => [i.title, i.status, i.overdue, i.progress])).toEqual([
      ["Hidden draft", "todo", false, { done: 0, total: 0 }],
      ["Waiting for people", "todo", false, { done: 0, total: 0 }],
      ["Shared design", "in_progress", true, { done: 1, total: 2 }],
      ["Solo copy", "done", false, { done: 1, total: 1 }],
    ]);
    const shared = items.find((i) => i.title === "Shared design")!;
    expect(shared.people.map((p) => [p.name, p.status])).toEqual([
      ["Amal Teamwork", "done"],
      ["Badr Teamwork", "todo"],
    ]);
  });

  it("flags the phases nobody is on and lists everyone on one", async () => {
    const work = (await teamWork(director)).json();
    const unassigned = work.unassigned.filter(
      (p: { projectId: string }) => p.projectId === projectId,
    );
    expect(
      unassigned.map((p: { title: string; clientName: string }) => [p.title, p.clientName]),
    ).toEqual([
      ["Hidden draft", "Northwind Trading"],
      ["Waiting for people", "Northwind Trading"],
    ]);
    const names = work.people.map((p: { name: string }) => p.name);
    expect(names).toEqual(expect.arrayContaining(["Amal Teamwork", "Badr Teamwork"]));
    expect(work.projects).toBeGreaterThanOrEqual(1);
    expect(work.counts.overdue).toBeGreaterThanOrEqual(1);
  });

  it("narrows to one person's phases at their own status", async () => {
    const work = (await teamWork(director, `?person=${amal.id}`)).json();
    expect(work.items.map((i: Item) => [i.title, i.status, i.overdue])).toEqual([
      ["Shared design", "done", false],
    ]);
    expect(work.counts).toEqual({ todo: 0, in_progress: 0, done: 1, overdue: 0 });
  });

  it("gives a trend for the person's phases that ends on their figures", async () => {
    const work = (await teamWork(director, `?person=${amal.id}`)).json();
    expect(work.trend.open.at(-1)).toBe(0);
    expect(work.doneThisWeek).toBe(1);
  });

  it("ignores a malformed person filter", async () => {
    const res = await teamWork(director, "?person=nope");
    expect(res.statusCode).toBe(200);
    expect(ours(res.json().items)).toHaveLength(4);
  });

  it("follows the viewer's draft rule", async () => {
    await f.grant(amal.id, "team.overview");
    const titles = ours((await teamWork(amal.cookie)).json().items).map((i) => i.title);
    expect(titles).not.toContain("Hidden draft");
    expect(titles).toContain("Shared design");
    await f.grant(amal.id, "team.overview", false);
  });

  it("answers 404 to anyone without team.overview, clients included", async () => {
    const manager = await signInAs(testApp.app, "account_manager");
    const client = await signInAs(testApp.app, "client");
    for (const cookie of [manager, client, amal.cookie]) {
      const res = await teamWork(cookie);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });
});
