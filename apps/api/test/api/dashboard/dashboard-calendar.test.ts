import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makePhase, makeProject } from "../support/dashboard-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let client: string;
let northwindProject: string;
let blueDuneProject: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  northwindProject = await makeProject(f, director, "Calendar launch");
  blueDuneProject = await makeProject(f, director, "Someone else's", [], f.blueDune);
  const phase = (title: string, date: string | null, time: string | null = null, publish = true) =>
    makePhase(f, director, northwindProject, { title, date, time, publishNow: publish });
  await phase("Kick-off", "2026-11-02", "09:30");
  await phase("Review", "2026-11-10");
  await phase("Morning check", "2026-11-10", "08:00");
  await phase("October work", "2026-10-01");
  await phase("Not live yet", "2099-11-01");
  await phase("Undated draft", null, null, false);
  await makePhase(f, director, blueDuneProject, { title: "Blue Dune's day", date: "2026-11-05" });
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const calendar = (cookie: string, from: string, to: string) =>
  f.call(cookie, "GET", `/api/dashboard/calendar?from=${from}&to=${to}`);

interface Item {
  title: string;
  date: string;
  time: string | null;
  projectId: string;
  projectTitle: string;
  isComplete: boolean;
}

describe("the client dashboard's calendar", () => {
  it("lists the live updates of the client's projects in the range, by day and time", async () => {
    const res = await calendar(client, "2026-11-01", "2026-11-30");
    expect(res.statusCode).toBe(200);
    const items: Item[] = res.json().items;
    expect(items.every((i) => i.projectId !== blueDuneProject)).toBe(true);
    const ours = items.filter((i) => i.projectId === northwindProject);
    expect(ours.map((i) => [i.title, i.date, i.time])).toEqual([
      ["Kick-off", "2026-11-02", "09:30"],
      ["Review", "2026-11-10", null],
      ["Morning check", "2026-11-10", "08:00"],
    ]);
    expect(ours[0]).toMatchObject({ projectTitle: "Calendar launch", isComplete: false });
  });

  it("never shows a phase before its day", async () => {
    const res = await calendar(client, "2099-10-20", "2099-11-20");
    expect(res.json().items).toEqual([]);
  });

  it("refuses a backwards range or one longer than six weeks", async () => {
    expect((await calendar(client, "2026-11-10", "2026-11-01")).statusCode).toBe(400);
    expect((await calendar(client, "2026-11-01", "2026-12-13")).statusCode).toBe(400);
    expect((await calendar(client, "2026-11-01", "2026-12-12")).statusCode).toBe(200);
    expect((await f.call(client, "GET", "/api/dashboard/calendar")).statusCode).toBe(400);
  });

  it("is for clients only", async () => {
    expect((await calendar(director, "2026-11-01", "2026-11-30")).statusCode).toBe(403);
  });
});
