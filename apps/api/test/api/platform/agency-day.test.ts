import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agencies, agencyToday, eq, sql, withTenant } from "@cpsdesk/db";
import { agencyIdOf } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

/* Fourteen hours ahead of UTC and twelve behind: at any moment their days differ. */
const AHEAD = "Pacific/Kiritimati";
const BEHIND = "Etc/GMT+12";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let client: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signIn(testApp.app, "acme", undefined, "client@acme.test");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const moveAcmeTo = (timeZone: string) =>
  f.owner.db.update(agencies).set({ timeZone }).where(eq(agencies.id, f.acmeId));

async function dayOf(agencyId: string): Promise<string> {
  const { rows } = await withTenant(f.owner.db, agencyId, (tx) =>
    tx.execute<{ day: string }>(sql`select ${agencyToday}::text as day`),
  );
  return rows[0]!.day;
}

const dayBefore = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

async function newProject(overrides: object) {
  const body = projectBody(f.northwind, { ...overrides });
  return (await f.call(director, "POST", "/api/projects", body)).json().id as string;
}

async function newPhase(projectId: string, overrides: object) {
  const res = await f.call(director, "POST", `/api/projects/${projectId}/phases`, {
    title: "Dated",
    link: "",
    description: "",
    date: null,
    time: null,
    dueDate: null,
    priority: "medium",
    notes: "",
    publishNow: false,
    teammates: [],
    ...overrides,
  });
  expect(res.statusCode).toBe(201);
  return res.json().id as string;
}

describe("the agency's day", () => {
  it("decides when a dated phase reaches the client", async () => {
    await moveAcmeTo(AHEAD);
    const today = await dayOf(f.acmeId);
    const projectId = await newProject({ startDate: today, endDate: today });
    const url = `/api/projects/${projectId}/phases/${await newPhase(projectId, { date: today })}`;
    expect((await f.call(client, "GET", url)).statusCode).toBe(200);
    expect((await f.call(director, "GET", url)).json().visibility).toBe("published");

    await moveAcmeTo(BEHIND);
    expect((await f.call(client, "GET", url)).statusCode).toBe(404);
    expect((await f.call(director, "GET", url)).json().visibility).toBe("scheduled");
  });

  it("decides what is overdue on the team's dashboard", async () => {
    await moveAcmeTo(AHEAD);
    const due = dayBefore(await dayOf(f.acmeId));
    const projectId = await newProject({});
    const phaseId = await newPhase(projectId, { publishNow: true, dueDate: due });
    const overdue = async () =>
      (await f.call(director, "GET", "/api/dashboard/team-work"))
        .json()
        .items.find((item: { phaseId: string }) => item.phaseId === phaseId).overdue;
    expect(await overdue()).toBe(true);
    await moveAcmeTo(BEHIND);
    expect(await overdue()).toBe(false);
  });

  it("is each agency's own", async () => {
    const beta = await agencyIdOf(testApp.app, "beta");
    const before = await dayOf(beta);
    await moveAcmeTo(AHEAD);
    const ahead = await dayOf(f.acmeId);
    await moveAcmeTo(BEHIND);
    expect(await dayOf(f.acmeId)).not.toBe(ahead);
    expect(await dayOf(beta)).toBe(before);
  });

  it("travels with the agency's public profile", async () => {
    await moveAcmeTo("Africa/Cairo");
    const agency = (await f.call(client, "GET", "/api/agency")).json();
    expect(agency.timeZone).toBe("Africa/Cairo");
  });
});
