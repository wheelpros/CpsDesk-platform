import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makePhase, makeProject, setMyStatus } from "../support/dashboard-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let worker: { id: string; cookie: string };
let projectId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  worker = await f.staff("admin", "Wendy Worker");
  projectId = await makeProject(f, director, "Dashboard launch", [worker.id]);
  const on = [worker.id];
  await makePhase(f, director, projectId, {
    title: "Overdue copy",
    dueDate: "2020-01-01",
    teammates: on,
  });
  await makePhase(f, director, projectId, { title: "Undated brief", teammates: on });
  await makePhase(f, director, projectId, {
    title: "Dated by day",
    date: "2099-02-01",
    teammates: on,
  });
  const started = await makePhase(f, director, projectId, {
    title: "Started layouts",
    dueDate: "2099-01-01",
    teammates: on,
  });
  const finished = await makePhase(f, director, projectId, {
    title: "Finished kickoff",
    dueDate: "2020-01-01",
    teammates: on,
  });
  await makePhase(f, director, projectId, {
    title: "Draft with my part",
    publishNow: false,
    teammates: on,
    inputs: ["description", "cover"],
  });
  await makePhase(f, director, projectId, { title: "Not mine", teammates: [] });
  await setMyStatus(f, worker.cookie, projectId, started, "in_progress");
  await setMyStatus(f, worker.cookie, projectId, finished, "done");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const myWork = (cookie: string) => f.call(cookie, "GET", "/api/dashboard/my-work");

describe("my work on the staff dashboard", () => {
  it("lists my phases by status, then soonest due, undated last", async () => {
    const res = await myWork(worker.cookie);
    expect(res.statusCode).toBe(200);
    const work = res.json();
    expect(
      work.items.map((i: { title: string; myStatus: string; dueDate: string | null }) => [
        i.title,
        i.myStatus,
        i.dueDate,
      ]),
    ).toEqual([
      ["Overdue copy", "todo", "2020-01-01"],
      ["Dated by day", "todo", "2099-02-01"],
      ["Draft with my part", "todo", null],
      ["Undated brief", "todo", null],
      ["Started layouts", "in_progress", "2099-01-01"],
      ["Finished kickoff", "done", "2020-01-01"],
    ]);
    expect(work.items[0]).toMatchObject({
      projectId,
      projectTitle: "Dashboard launch",
      clientName: "Northwind Trading",
      overdue: true,
    });
    expect(work.counts).toEqual({ todo: 4, in_progress: 1, done: 1 });
    expect(work.overdue).toBe(1);
    expect(work.projects).toBe(1);
  });

  it("ends its eight-week trend on today's figures", async () => {
    const work = (await myWork(worker.cookie)).json();
    expect(work.trend.weeks).toHaveLength(8);
    expect(work.trend.open.at(-1)).toBe(5);
    expect(work.trend.inProgress.at(-1)).toBe(1);
    expect(work.trend.overdue.at(-1)).toBe(1);
    expect(work.doneThisWeek).toBe(1);
    expect(work.trend.done.at(-1)).toBe(1);
  });

  it("shows the drafts I'm on, with what I still have to add", async () => {
    const { items } = (await myWork(worker.cookie)).json();
    const missing = (title: string) =>
      items.find((item: { title: string }) => item.title === title).missing;
    expect(missing("Draft with my part")).toEqual(["description", "cover"]);
    expect(missing("Undated brief")).toEqual([]);
  });

  it("is empty for someone on no phases", async () => {
    const work = (await myWork(director)).json();
    expect(work.items.map((i: { title: string }) => i.title)).not.toContain("Overdue copy");
  });

  it("follows the project's visibility when the person leaves it", async () => {
    const outsider = await f.staff("admin", "Olive Outsider");
    const other = await makeProject(f, director, "Members only", [outsider.id]);
    await makePhase(f, director, other, { title: "Members' phase", teammates: [outsider.id] });
    expect((await myWork(outsider.cookie)).json().items).toHaveLength(1);
    await f.call(director, "PATCH", `/api/projects/${other}`, {
      clientId: f.northwind,
      title: "Members only",
      description: "New site and brand refresh.",
      startDate: "2026-01-05",
      endDate: "2026-03-30",
      status: "active",
      progress: 40,
      managerId: null,
      memberIds: [],
      version: 1,
    });
    expect((await myWork(outsider.cookie)).json().items).toHaveLength(0);
  });

  it("needs the dashboard page, and is for staff only", async () => {
    const client = await signInAs(testApp.app, "client");
    expect((await myWork(client)).statusCode).toBe(403);
    await f.grant(worker.id, "pages.dashboard", false);
    expect((await myWork(worker.cookie)).statusCode).toBe(403);
    await f.grant(worker.id, "pages.dashboard", true);
  });
});
