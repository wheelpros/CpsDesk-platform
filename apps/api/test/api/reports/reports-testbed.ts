import { afterAll, beforeAll, expect } from "vitest";
import { activityReports, eq, users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

type Staff = "director" | "manager" | "superAdmin" | "admin";
type Method = Parameters<ProjectFixtures["call"]>[1];

export interface ReportsTestbed {
  testApp: TestApp;
  f: ProjectFixtures;
  as: Record<Staff | "client", string>;
  ids: Record<Staff, string>;
}

/** One app and the demo staff for a reports test file; filled in once `beforeAll` has run. */
export function reportsTestbed(): ReportsTestbed {
  const bed = {} as ReportsTestbed;

  beforeAll(async () => {
    bed.testApp = await startTestApp();
    const { app } = bed.testApp;
    bed.f = await projectFixtures(bed.testApp);
    bed.as = {
      director: await signIn(app, "acme"),
      manager: await signInAs(app, "account_manager"),
      superAdmin: await signInAs(app, "super_admin"),
      admin: await signInAs(app, "admin"),
      client: await signInAs(app, "client"),
    };
    const people = await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) => tx.select().from(users));
    const idOf = (email: string) => people.find((u) => u.email === email)!.id;
    bed.ids = {
      director: idOf("director@acme.test"),
      manager: idOf("account-manager@acme.test"),
      superAdmin: idOf("super-admin@acme.test"),
      admin: idOf("admin@acme.test"),
    };
  }, 120_000);

  afterAll(async () => {
    await bed.f?.close();
    await bed.testApp?.close();
  });

  return bed;
}

/** A day in UTC; two days either way is past or future in every time zone. */
export const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export const NO_ANSWERS = {
  outstanding: null,
  priorities: null,
  challenges: null,
  challengePriority: null,
};

export const activity = (title: string, overrides: Record<string, unknown> = {}) => ({
  title,
  details: null,
  status: "todo",
  outcome: null,
  ...overrides,
});

export const ownBody = (bed: ReportsTestbed, overrides: Record<string, unknown> = {}) => ({
  title: "Renewals",
  reviewerIds: [bed.ids.superAdmin],
  activities: [activity("List the renewals"), activity("Call the clients")],
  endOfDay: NO_ANSWERS,
  ...overrides,
});

export const requestBody = (bed: ReportsTestbed, overrides: Record<string, unknown> = {}) => ({
  title: "Week 50",
  personIds: [bed.ids.admin],
  dueDate: inDays(2),
  activities: [
    { title: "Sort the post", details: "Front desk" },
    { title: "Order supplies", details: null },
  ],
  ...overrides,
});

const at = (path: string) => `/api/activity-reports${path}`;

export const call = (
  bed: ReportsTestbed,
  cookie: string,
  method: Method,
  path: string,
  body?: object,
) => bed.f.call(cookie, method, at(path), body);

/** Calls and expects success, answering the body. */
export async function ok(
  bed: ReportsTestbed,
  cookie: string,
  method: Method,
  path: string,
  body?: object,
) {
  const res = await call(bed, cookie, method, path, body);
  expect(res.statusCode, `${method} ${path}: ${res.body}`).toBeLessThan(300);
  return res.json();
}

export const createOwn = async (
  bed: ReportsTestbed,
  cookie: string,
  overrides: Record<string, unknown> = {},
): Promise<string> => (await ok(bed, cookie, "POST", "", ownBody(bed, overrides))).id;

/** Requested by the Director. */
export const requestOne = async (
  bed: ReportsTestbed,
  overrides: Record<string, unknown> = {},
): Promise<string> =>
  (await ok(bed, bed.as.director, "POST", "/requests", requestBody(bed, overrides))).ids[0];

/** Moves the due day into the past, which a request can't ask for. */
export const makeLate = (bed: ReportsTestbed, id: string) =>
  withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
    tx
      .update(activityReports)
      .set({ dueDate: inDays(-3) })
      .where(eq(activityReports.id, id)),
  );

export const open = (bed: ReportsTestbed, cookie: string, id: string) =>
  ok(bed, cookie, "GET", `/${id}`);

export const idsIn = (page: { items: { id: string }[] }) => page.items.map((item) => item.id);
