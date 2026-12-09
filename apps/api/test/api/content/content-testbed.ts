import { afterAll, beforeAll, expect } from "vitest";
import { users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

type Role = "director" | "manager" | "superAdmin" | "admin" | "client";
type Staff = Exclude<Role, "client">;

export interface ContentTestbed {
  testApp: TestApp;
  f: ProjectFixtures;
  /** Session cookies, by who is signed in. */
  as: Record<Role, string>;
  /** Staff user ids, by role. */
  ids: Record<Staff, string>;
}

/**
 * One app and the demo people for a content test file: started before its
 * tests, closed after. The returned object fills in once `beforeAll` has run.
 */
export function contentTestbed(): ContentTestbed {
  let testApp: TestApp;
  const bed = {} as ContentTestbed;

  beforeAll(async () => {
    testApp = await startTestApp();
    bed.testApp = testApp;
    bed.f = await projectFixtures(testApp);
    bed.as = {
      director: await signIn(testApp.app, "acme"),
      manager: await signInAs(testApp.app, "account_manager"),
      superAdmin: await signInAs(testApp.app, "super_admin"),
      admin: await signInAs(testApp.app, "admin"),
      client: await signInAs(testApp.app, "client"),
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
    await testApp?.close();
  });

  return bed;
}

export const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A valid post for Northwind, with what the test changes on top. */
export const postBody = (bed: ContentTestbed, overrides: Record<string, unknown> = {}) => ({
  title: "Holiday menu reel",
  clientId: bed.f.northwind,
  platform: "Instagram",
  type: "videos",
  shape: "story",
  caption: "<p>Our <strong>holiday</strong> menu</p><script>alert(1)</script>",
  link: "https://northwind.example/menu",
  priority: "high",
  dueDate: null,
  notes: "Use the July shots",
  date: null,
  time: null,
  publishNow: false,
  teammates: [],
  ...overrides,
});

export async function createPost(
  bed: ContentTestbed,
  cookie: string,
  overrides: Record<string, unknown> = {},
) {
  const res = await bed.f.call(cookie, "POST", "/api/content", postBody(bed, overrides));
  expect(res.statusCode, res.body).toBe(201);
  return res.json().id as string;
}

export const getPost = (bed: ContentTestbed, cookie: string, id: string) =>
  bed.f.call(cookie, "GET", `/api/content/${id}`);

export const listIds = async (bed: ContentTestbed, cookie: string, query = "") =>
  (await bed.f.call(cookie, "GET", `/api/content${query}`))
    .json()
    .items.map((p: { id: string }) => p.id);
