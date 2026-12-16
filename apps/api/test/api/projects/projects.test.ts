import { describe, expect, it } from "vitest";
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
import { projectBody } from "../support/project-fixtures";
import { projectSuite } from "./project-suite";

const fixture = projectSuite();

describe("creating a project", () => {
  it("makes it for a client, with its manager and members", async () => {
    const { f, director, managerId, superAdminId, create, get } = fixture();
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
    const { f, director, create } = fixture();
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
    const { f, director } = fixture();
    const backwards = projectBody(f.northwind, { startDate: "2026-05-01", endDate: "2026-04-01" });
    expect((await f.call(director, "POST", "/api/projects", backwards)).statusCode).toBe(400);
    const progress = projectBody(f.northwind, { progress: 101 });
    expect((await f.call(director, "POST", "/api/projects", progress)).statusCode).toBe(400);
  });

  it("only takes a manager who holds projects.be_manager, and staff as members", async () => {
    const { f, director } = fixture();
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
    const { f, superAdmin } = fixture();
    const res = await f.call(superAdmin, "POST", "/api/projects", projectBody(f.blueDune));
    expect(res.statusCode).toBe(404);
    expect(
      (await f.call(superAdmin, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(201);
  });

  it("needs projects.create, and is never open to clients", async () => {
    const { f, admin, client } = fixture();
    expect(
      (await f.call(admin, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(403);
    expect(
      (await f.call(client, "POST", "/api/projects", projectBody(f.northwind))).statusCode,
    ).toBe(403);
  });
});

describe("editing a project", () => {
  it("is for the creator, the acting manager, or projects.manage_any", async () => {
    const { f, manager, superAdmin, admin, managerId, create, edit } = fixture();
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
    const { director, create, get, edit } = fixture();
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
    const { f, director, superAdminId, create, edit } = fixture();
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
    const { f, director, create, get, edit } = fixture();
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
    const { f, director, manager, superAdmin, managerId, create, get, remove } = fixture();
    const id = await create(superAdmin, { managerId });
    expect((await remove(manager, id)).statusCode).toBe(403);
    expect((await f.call(superAdmin, "DELETE", `/api/projects/${id}`, {})).statusCode).toBe(400);
    expect((await remove(superAdmin, id)).statusCode).toBe(204);
    expect((await get(director, id)).statusCode).toBe(404);
  });

  it("erases its stored files once the rows are gone (D-03, F-04)", async () => {
    const { testApp, f, director, create, remove } = fixture();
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
