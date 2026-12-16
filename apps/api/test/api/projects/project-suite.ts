import { afterAll, beforeAll } from "vitest";
import { users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

export function projectSuite() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let director: string;
  let manager: string;
  let superAdmin: string;
  let admin: string;
  let client: string;
  let managerId: string;
  let superAdminId: string;

  beforeAll(async () => {
    testApp = await startTestApp();
    f = await projectFixtures(testApp);
    director = await signIn(testApp.app, "acme");
    manager = await signInAs(testApp.app, "account_manager");
    superAdmin = await signInAs(testApp.app, "super_admin");
    admin = await signInAs(testApp.app, "admin");
    client = await signInAs(testApp.app, "client");
    const staff = await withTenant(f.owner.db, f.acmeId, (tx) => tx.select().from(users));
    managerId = staff.find((u) => u.email === "account-manager@acme.test")!.id;
    superAdminId = staff.find((u) => u.email === "super-admin@acme.test")!.id;
  }, 120_000);

  afterAll(async () => {
    await f?.close();
    await testApp?.close();
  });

  async function create(cookie: string, overrides: Record<string, unknown> = {}) {
    const res = await f.call(cookie, "POST", "/api/projects", projectBody(f.northwind, overrides));
    if (res.statusCode !== 201) throw new Error(`create failed: ${res.statusCode} ${res.body}`);
    return res.json().id as string;
  }

  const get = (cookie: string, id: string) => f.call(cookie, "GET", `/api/projects/${id}`);
  const edit = async (cookie: string, id: string, overrides: Record<string, unknown> = {}) => {
    const current = (await get(director, id)).json();
    return f.call(cookie, "PATCH", `/api/projects/${id}`, {
      ...projectBody(current.client.id, {
        title: current.title,
        managerId: current.manager?.id ?? null,
        memberIds: current.members.map((m: { id: string }) => m.id),
      }),
      version: current.version,
      ...overrides,
    });
  };
  const remove = (cookie: string, id: string) =>
    f.call(cookie, "DELETE", `/api/projects/${id}`, { confirm: "DELETE" });

  return () => ({
    testApp,
    f,
    director,
    manager,
    superAdmin,
    admin,
    client,
    managerId,
    superAdminId,
    create,
    get,
    edit,
    remove,
  });
}
