import { afterAll, beforeAll, expect, it } from "vitest";
import { ProjectReads } from "../../../src/modules/projects/briefs/projects.mcp";
import { ProjectBriefService } from "../../../src/modules/projects/briefs/project-brief.service";
import {
  StaffAccessService,
  type StaffConnection,
} from "../../../src/modules/connected-apps/access/staff-access.service";
import { agencyIdOf, caller } from "../support/people";
import { projectBody } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let portal: TestApp;
let connection: StaffConnection;
let reads: ProjectReads;
let id: string;
let foreign: string;
let browser: ReturnType<typeof caller>;
let director: string;

async function makeProject(host: string, cookie: string) {
  const call = caller(portal.app, host);
  const client = (await call(cookie, "GET", "/api/clients")).json().items[0];
  const reply = await call(cookie, "POST", "/api/projects", projectBody(client.id));
  expect(reply.json().id).toBeTruthy();
  return reply.json().id as string;
}

beforeAll(async () => {
  portal = await startTestApp({ pilot: true, redis: true });
  const { app } = portal;
  browser = caller(app, "demo");
  director = await signIn(app, "demo");
  id = await makeProject("demo", director);
  foreign = await makeProject("beta", await signIn(app, "beta"));
  const userId = (await browser(director, "GET", "/api/auth/me")).json().id;
  const identity = { agencyId: await agencyIdOf(app, "demo"), userId };
  const access = app.get(StaffAccessService);
  reads = new ProjectReads(access, app.get(ProjectBriefService));
  const applicationId = "cpsdesk-claude";
  const allowed = {
    list_projects: ["projects.view_all"],
    get_project: ["projects.view_all"],
  } as const;
  const policy = { enabled: true, applicationId, allowed };
  const consent = await access.approve(identity, policy, { applicationId, approved: allowed });
  connection = { ...identity, policy, consent };
}, 120_000);
afterAll(async () => {
  await portal?.close();
});

it("applies each operation's scope before the list total and detail lookup", async () => {
  const page = await reads.list(connection, {});
  expect(page.items).toEqual([{ id, title: "Website relaunch", status: "active" }]);
  expect(page.total).toBe((await browser(director, "GET", "/api/projects")).json().total);
  const policy = { ...connection.policy, allowed: { list_projects: [], get_project: [] } };
  const limited = { ...connection, policy };
  expect(await reads.list(limited, {})).toMatchObject({ items: [], total: 0 });
  await expect(reads.get(limited, { id })).rejects.toMatchObject({ status: 404 });
  for (const other of [foreign, "bad-id"]) {
    await expect(reads.get(connection, { id: other })).rejects.toMatchObject({ status: 404 });
  }
});

it("includes only live milestones even for the Director's own drafts", async () => {
  const path = "/api/projects/" + id + "/phases";
  for (const [title, date, publishNow] of [
    ["Ready", null, true],
    ["Private", null, false],
    ["Later", "2099-01-01", false],
  ] as const) {
    const result = await browser(director, "POST", path, {
      title,
      date,
      publishNow,
      time: null,
      link: null,
      description: "Private description",
      notes: "Internal",
      priority: "low",
      dueDate: null,
      teammates: [],
    });
    expect(result.json().id).toBeTruthy();
  }
  expect((await browser(director, "GET", path)).json().total).toBe(3);
  expect(await reads.get(connection, { id })).toEqual({
    id,
    title: "Website relaunch",
    status: "active",
    endDate: "2026-03-30",
    milestones: { items: [{ title: "Ready", dueDate: null }], page: 1, pageSize: 10, total: 1 },
  });
  expect((await reads.get(connection, { id, page: 2 })).milestones).toMatchObject({
    items: [],
    total: 1,
  });
});
