import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  and,
  auditEvents,
  eq,
  projectPhases,
  projects,
  storedFiles,
  users,
  withTenant,
} from "@cpsdesk/db";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { signInAs } from "../support/people";
import { projectBody, projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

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

describe("creating a project", () => {
  it("makes it for a client, with its manager and members", async () => {
    const id = await create(director, { managerId, memberIds: [superAdminId] });
    const project = (await get(director, id)).json();
    expect(project).toMatchObject({
      view: "staff",
      title: "Website relaunch",
      client: { id: f.northwind, name: "Northwind Trading" },
      manager: { id: managerId, name: "Sara Account Manager" },
      managerLostRole: false,
      members: [{ id: superAdminId, name: "Omar Super Admin", role: "super_admin" }],
      status: "active",
      progress: 40,
      clientLocked: false,
      can: { edit: true, delete: true, addPhase: true },
      version: 1,
    });
  });

  it("returns the first project when a retry sends the same key (D-06)", async () => {
    const idempotencyKey = crypto.randomUUID();
    const first = await create(director, { idempotencyKey, title: "Once only" });
    const again = await create(director, { idempotencyKey, title: "Once only" });
    expect(again).toBe(first);
    const made = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(projects).where(eq(projects.title, "Once only")),
    );
    expect(made).toHaveLength(1);
  });

  it("refuses an end before the start, and a body outside the contract", async () => {
    const backwards = projectBody(f.northwind, { startDate: "2026-05-01", endDate: "2026-04-01" });
    expect((await f.call(director, "POST", "/api/projects", backwards)).statusCode).toBe(400);
    const progress = projectBody(f.northwind, { progress: 101 });
    expect((await f.call(director, "POST", "/api/projects", progress)).statusCode).toBe(400);
  });

  it("only takes a manager who holds projects.be_manager, and staff as members", async () => {
    const [lina] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(users).where(eq(users.email, "admin@acme.test")),
    );
    const [owner] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(users).where(eq(users.email, "client@acme.test")),
    );
    const badManager = projectBody(f.northwind, { managerId: lina!.id });
    expect((await f.call(director, "POST", "/api/projects", badManager)).statusCode).toBe(400);
    const badMember = projectBody(f.northwind, { memberIds: [owner!.id] });
    expect((await f.call(director, "POST", "/api/projects", badMember)).statusCode).toBe(400);
  });

  it("puts projects only under clients the viewer reaches", async () => {
    const res = await f.call(superAdmin, "POST", "/api/projects", projectBody(f.blueDune));
    expect(res.statusCode).toBe(404);
    expect(
      (await f.call(superAdmin, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(201);
  });

  it("needs projects.create, and is never open to clients", async () => {
    expect(
      (await f.call(admin, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(403);
    expect(
      (await f.call(client, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(403);
  });
});

describe("the form's pickers", () => {
  it("offer managers who hold projects.be_manager and the clients the viewer reaches", async () => {
    const options = (await f.call(superAdmin, "GET", "/api/projects/form-options")).json();
    const managers = options.managers.map((m: { name: string }) => m.name);
    expect(managers).toContain("Sara Account Manager");
    expect(managers).toContain("Acme Director");
    expect(managers).not.toContain("Lina Admin");
    expect(options.clients.map((c: { name: string }) => c.name)).toEqual(["Northwind Trading"]);
    expect(options.members.map((m: { name: string }) => m.name)).toContain("Lina Admin");
  });

  it("are for staff only", async () => {
    expect((await f.call(client, "GET", "/api/projects/form-options")).statusCode).toBe(403);
  });
});

describe("who sees a project", () => {
  it("is the client's staff team, its members, and anyone with projects.view_all", async () => {
    const id = await create(director, { title: "Blue Dune menu", clientId: f.blueDune });
    const outsider = await f.staff("admin", "Outside Admin");
    expect((await get(admin, id)).statusCode).toBe(404);
    expect((await get(outsider.cookie, id)).statusCode).toBe(404);

    await edit(director, id, { clientId: f.blueDune, memberIds: [outsider.id] });
    expect((await get(outsider.cookie, id)).statusCode).toBe(200);

    const watcher = await f.staff("admin", "Watching Admin");
    await f.grant(watcher.id, "projects.view_all");
    expect((await get(watcher.cookie, id)).statusCode).toBe(200);
  });

  it("is its manager only while they still hold projects.be_manager (W-09)", async () => {
    const lead = await f.staff("account_manager", "Former Lead");
    const id = await create(director, { clientId: f.blueDune, managerId: lead.id, title: "W-09" });
    expect((await get(lead.cookie, id)).statusCode).toBe(200);
    expect(
      (await edit(lead.cookie, id, { clientId: f.blueDune, title: "Lead edit" })).statusCode,
    ).toBe(200);

    await f.setRole(lead.id, "admin");
    expect((await get(lead.cookie, id)).statusCode).toBe(404);
    expect((await get(director, id)).json()).toMatchObject({
      manager: { id: lead.id },
      managerLostRole: true,
    });
  });

  it("needs pages.projects for staff", async () => {
    const shut = await f.staff("admin", "Shut Out");
    await f.grant(shut.id, "pages.projects", false);
    expect((await f.call(shut.cookie, "GET", "/api/projects")).statusCode).toBe(403);
  });

  it("gives clients only their company's projects, in the client shape", async () => {
    const id = await create(director, {
      managerId,
      memberIds: [superAdminId],
      title: "Seen by client",
    });
    const hidden = await create(director, { clientId: f.blueDune, title: "Not Northwind's" });
    const page = (await f.call(client, "GET", "/api/projects")).json();
    expect(page.items.map((p: { id: string }) => p.id)).toContain(id);
    expect(page.items.map((p: { id: string }) => p.id)).not.toContain(hidden);
    expect(page.items[0]).not.toHaveProperty("client");
    expect(page).not.toHaveProperty("canCreate");

    const project = (await get(client, id)).json();
    expect(project.view).toBe("client");
    expect(Object.keys(project).sort()).toEqual(
      [
        "bucket",
        "description",
        "endDate",
        "id",
        "imageUrl",
        "progress",
        "startDate",
        "status",
        "title",
        "view",
      ].sort(),
    );
    expect((await get(client, hidden)).statusCode).toBe(404);
  });

  it("answers the same 404 for a missing, malformed or unseen id", async () => {
    for (const id of [crypto.randomUUID(), "not-a-uuid", "1' or '1'='1"]) {
      const res = await get(director, id);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });
});

describe("editing a project", () => {
  it("is for the creator, the acting manager, or projects.manage_any", async () => {
    const id = await create(superAdmin, { managerId, memberIds: [], title: "Omar's" });
    expect((await edit(superAdmin, id, { title: "By creator" })).statusCode).toBe(200);
    expect((await edit(manager, id, { title: "By manager" })).statusCode).toBe(200);
    expect((await edit(admin, id, { title: "By team admin" })).statusCode).toBe(403);
    const [lina] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(users).where(eq(users.email, "admin@acme.test")),
    );
    await f.grant(lina!.id, "projects.manage_any");
    expect((await edit(admin, id, { title: "By manage_any" })).statusCode).toBe(200);
    await f.grant(lina!.id, "projects.manage_any", false);
  });

  it("refuses a stale version with a 409 (D-05)", async () => {
    const id = await create(director);
    const stale = (await get(director, id)).json().version;
    expect((await edit(director, id, { title: "First" })).statusCode).toBe(200);
    const res = await edit(director, id, { title: "Second", version: stale });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.message).toBe(
      "Someone else changed this project. Reload to see their changes.",
    );
    expect((await get(director, id)).json()).toMatchObject({ title: "First", version: 2 });
  });

  it("records only the members who are new (W-16)", async () => {
    const id = await create(director, { memberIds: [superAdminId] });
    const newcomer = await f.staff("admin", "Newcomer");
    await edit(director, id, { memberIds: [superAdminId, newcomer.id] });
    await edit(director, id, { title: "Saved again", memberIds: [superAdminId, newcomer.id] });
    const added = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select({ after: auditEvents.after })
        .from(auditEvents)
        .where(and(eq(auditEvents.action, "project.members_added"), eq(auditEvents.targetId, id)))
        .orderBy(auditEvents.createdAt),
    );
    expect(added.map((row) => row.after)).toEqual([
      { userIds: [superAdminId] },
      { userIds: [newcomer.id] },
    ]);
  });

  it("keeps the client once a phase is published (W-08)", async () => {
    const id = await create(director);
    const moved = await edit(director, id, { clientId: f.blueDune });
    expect(moved.statusCode).toBe(200);
    await edit(director, id, { clientId: f.northwind });
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .insert(projectPhases)
        .values({ agencyId: f.acmeId, projectId: id, title: "Live", status: "published" }),
    );
    expect((await get(director, id)).json().clientLocked).toBe(true);
    const res = await edit(director, id, { clientId: f.blueDune });
    expect(res.statusCode).toBe(409);
    expect((await get(director, id)).json().client.id).toBe(f.northwind);
  });
});

describe("deleting a project", () => {
  it("is for the creator or projects.delete_any, and is typed out", async () => {
    const id = await create(superAdmin, { managerId });
    expect((await remove(manager, id)).statusCode).toBe(403);
    expect((await f.call(superAdmin, "DELETE", `/api/projects/${id}`, {})).statusCode).toBe(400);
    expect((await remove(superAdmin, id)).statusCode).toBe(204);
    expect((await get(director, id)).statusCode).toBe(404);
  });

  it("erases its stored files once the rows are gone (D-03, F-04)", async () => {
    const id = await create(director);
    const store = testApp.store as MemoryObjectStore;
    const key = `agencies/${f.acmeId}/projects/${id}/image`;
    await store.put(key, Buffer.from("x"), "image/webp");
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.insert(storedFiles).values({
        agencyId: f.acmeId,
        projectId: id,
        purpose: "project_image",
        name: "cover.webp",
        contentType: "image/webp",
        sizeBytes: 1,
        sha256: "0".repeat(64),
        storageKey: key,
      }),
    );
    expect((await remove(director, id)).statusCode).toBe(204);
    expect(store.objects.has(key)).toBe(false);
  });
});

describe("the projects list", () => {
  it("pages ten at a time on the server (P-06), counting tiles over the whole scope", async () => {
    const viewer = await f.staff("admin", "Lister");
    const ids: string[] = [];
    for (let i = 0; i < 11; i++) {
      ids.push(await create(director, { title: `Paged ${i}`, memberIds: [viewer.id] }));
    }
    await create(director, {
      title: "Paged upcoming",
      memberIds: [viewer.id],
      startDate: "2099-01-01",
      endDate: "2099-02-01",
    });
    await create(director, { title: "Paged done", memberIds: [viewer.id], status: "completed" });

    const first = (await f.call(viewer.cookie, "GET", "/api/projects")).json();
    expect(first).toMatchObject({ total: 13, page: 1, pageSize: 10, canCreate: false });
    expect(first.items).toHaveLength(10);
    expect(first.stats).toEqual({ total: 13, active: 11, completed: 1, upcoming: 1 });
    const second = (await f.call(viewer.cookie, "GET", "/api/projects?page=2")).json();
    expect(second.items).toHaveLength(3);

    const searched = (await f.call(viewer.cookie, "GET", "/api/projects?q=upcoming")).json();
    expect(
      searched.items.map((p: { title: string; bucket: string }) => [p.title, p.bucket]),
    ).toEqual([["Paged upcoming", "upcoming"]]);
    expect(searched.stats.total).toBe(13);
  });

  it("filters by client, and ignores a malformed client filter", async () => {
    const onlyBlue = (await f.call(director, "GET", `/api/projects?client=${f.blueDune}`)).json();
    expect(
      onlyBlue.items.every((p: { client: { id: string } }) => p.client.id === f.blueDune),
    ).toBe(true);
    const ignored = await f.call(director, "GET", "/api/projects?client=nope");
    expect(ignored.statusCode).toBe(200);
  });

  it("filters by status, keeps the tiles whole, and ignores an unknown status", async () => {
    const done = await create(director, { title: "Status filter done", status: "completed" });
    const page = (await f.call(director, "GET", "/api/projects?status=completed")).json();
    expect(page.items.map((p: { id: string }) => p.id)).toContain(done);
    expect(page.items.every((p: { bucket: string }) => p.bucket === "completed")).toBe(true);
    expect(page.stats.total).toBeGreaterThan(page.total);
    const unknown = await f.call(director, "GET", "/api/projects?status=nope");
    expect(unknown.statusCode).toBe(200);
  });

  it("says which rows the viewer may edit and delete", async () => {
    const id = await create(superAdmin, { title: "Row rights" });
    const rows = (await f.call(manager, "GET", "/api/projects?q=Row%20rights")).json().items;
    expect(rows.find((r: { id: string }) => r.id === id)).toMatchObject({
      canEdit: false,
      canDelete: false,
    });
    const own = (await f.call(superAdmin, "GET", "/api/projects?q=Row%20rights")).json().items;
    expect(own[0]).toMatchObject({ canEdit: true, canDelete: true });
  });
});
