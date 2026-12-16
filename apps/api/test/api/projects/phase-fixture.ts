import { afterAll, beforeAll } from "vitest";
import { users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

export function phaseFixture() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let director: string;
  let manager: string;
  let superAdmin: string;
  let admin: string;
  let ids: Record<"manager" | "superAdmin" | "admin", string>;
  let projectId: string;

  const today = new Date().toISOString().slice(0, 10);
  const inDays = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

  beforeAll(async () => {
    testApp = await startTestApp();
    f = await projectFixtures(testApp);
    director = await signIn(testApp.app, "acme");
    manager = await signInAs(testApp.app, "account_manager");
    superAdmin = await signInAs(testApp.app, "super_admin");
    admin = await signInAs(testApp.app, "admin");
    const people = await withTenant(f.owner.db, f.acmeId, (tx) => tx.select().from(users));
    const idOf = (email: string) => people.find((u) => u.email === email)!.id;
    ids = {
      manager: idOf("account-manager@acme.test"),
      superAdmin: idOf("super-admin@acme.test"),
      admin: idOf("admin@acme.test"),
    };
    projectId = await newProject();
  }, 120_000);

  afterAll(async () => {
    await f?.close();
    await testApp?.close();
  });

  async function newProject(overrides: Record<string, unknown> = {}) {
    const res = await f.call(
      director,
      "POST",
      "/api/projects",
      projectBody(f.northwind, overrides),
    );
    return res.json().id as string;
  }

  const phaseBody = (overrides: Record<string, unknown> = {}) => ({
    title: "Homepage design",
    link: "https://figma.example/file",
    description: "<p>Hero, <strong>nav</strong> and footer.</p>",
    date: null,
    time: null,
    dueDate: null,
    priority: "medium",
    notes: "## Steps\n\n- Sketch",
    publishNow: true,
    teammates: [],
    ...overrides,
  });

  const base = (project = projectId) => `/api/projects/${project}/phases`;

  async function addPhase(
    cookie: string,
    overrides: Record<string, unknown> = {},
    project = projectId,
  ) {
    const res = await f.call(cookie, "POST", base(project), phaseBody(overrides));
    if (res.statusCode !== 201) throw new Error(`phase failed: ${res.statusCode} ${res.body}`);
    return res.json().id as string;
  }

  const getPhase = (cookie: string, id: string, project = projectId) =>
    f.call(cookie, "GET", `${base(project)}/${id}`);

  async function editPhase(cookie: string, id: string, overrides: Record<string, unknown> = {}) {
    const current = (await getPhase(director, id)).json();
    return f.call(cookie, "PATCH", `${base()}/${id}`, {
      ...phaseBody({
        title: current.title,
        teammates: current.teammates.map((t: { id: string }) => ({ userId: t.id })),
      }),
      version: current.version,
      ...overrides,
    });
  }

  return () => ({
    testApp,
    f,
    director,
    manager,
    superAdmin,
    admin,
    ids,
    projectId,
    today,
    inDays,
    newProject,
    phaseBody,
    base,
    addPhase,
    getPhase,
    editPhase,
  });
}
