import { describe, expect, it } from "vitest";
import {
  clientProjectPageSchema,
  clientProjectSchema,
  staffProjectPageSchema,
  staffProjectSchema,
} from "@cpsdesk/contracts";
import { projectSuite } from "./project-suite";

const fixture = projectSuite();

describe("the form's pickers", () => {
  it("offer managers who hold projects.be_manager and the clients the viewer reaches", async () => {
    const { f, superAdmin } = fixture();
    const options = (await f.call(superAdmin, "GET", "/api/projects/form-options")).json();
    const managers = options.managers.map((m: { name: string }) => m.name);
    expect(managers).toContain("Sara Account Manager");
    expect(managers).toContain("Acme Director");
    expect(managers).not.toContain("Lina Admin");
    expect(options.clients.map((c: { name: string }) => c.name)).toEqual(["Northwind Trading"]);
    expect(options.members.map((m: { name: string }) => m.name)).toContain("Lina Admin");
  });

  it("are for staff only", async () => {
    const { f, client } = fixture();
    expect((await f.call(client, "GET", "/api/projects/form-options")).statusCode).toBe(403);
  });
});

describe("who sees a project", () => {
  it("is the client's staff team, its members, and anyone with projects.view_all", async () => {
    const { f, director, admin, create, get, edit } = fixture();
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
    const { f, director, create, get, edit } = fixture();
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
    const { f } = fixture();
    const shut = await f.staff("admin", "Shut Out");
    await f.grant(shut.id, "pages.projects", false);
    expect((await f.call(shut.cookie, "GET", "/api/projects")).statusCode).toBe(403);
  });

  it("gives clients only their company's projects, in the client shape", async () => {
    const { f, director, client, managerId, superAdminId, create, get } = fixture();
    const id = await create(director, {
      managerId,
      memberIds: [superAdminId],
      title: "Seen by client",
    });
    const hidden = await create(director, { clientId: f.blueDune, title: "Not Northwind's" });
    const page = (await f.call(client, "GET", "/api/projects")).json();
    expect(page).toStrictEqual(clientProjectPageSchema.parse(page));
    expect(page.items.map((p: { id: string }) => p.id)).toContain(id);
    expect(page.items.map((p: { id: string }) => p.id)).not.toContain(hidden);
    expect(page.items[0]).not.toHaveProperty("client");
    expect(page).not.toHaveProperty("canCreate");

    const project = (await get(client, id)).json();
    expect(project.view).toBe("client");
    expect(project).toStrictEqual(clientProjectSchema.parse(project));
    const staffView = (await get(director, id)).json();
    expect(staffView).toStrictEqual(staffProjectSchema.parse(staffView));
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
    const { director, get } = fixture();
    for (const id of [crypto.randomUUID(), "not-a-uuid", "1' or '1'='1"]) {
      const res = await get(director, id);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });
});

describe("the projects list", () => {
  it("pages ten at a time on the server (P-06), counting tiles over the whole scope", async () => {
    const { f, director, create } = fixture();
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
    expect(first).toStrictEqual(staffProjectPageSchema.parse(first));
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

  it("keeps filtered totals and visible stats on empty pages", async () => {
    const { f, director, create } = fixture();
    const viewer = await f.staff("admin", "Limited");
    const memberIds = [viewer.id];
    await create(director, { memberIds, title: "Visible" });
    await create(director, { memberIds, status: "completed" });
    await create(director, { memberIds, clientId: f.blueDune });
    await create(director, { title: "Hidden" });
    const stats = { total: 3, active: 2, completed: 1, upcoming: 0 };
    const list = async (q: string) =>
      (
        await f.call(viewer.cookie, "GET", `/api/projects?client=${f.northwind}&status=active&${q}`)
      ).json();
    expect(await list("q=Northwind")).toMatchObject({
      items: [{ title: "Visible" }],
      total: 1,
      stats,
    });
    expect(await list("q=Northwind&page=2")).toMatchObject({ items: [], total: 1, stats });
    expect(await list("q=Hidden")).toMatchObject({ items: [], total: 0, stats });
  });

  it("filters by client, and ignores a malformed client filter", async () => {
    const { f, director } = fixture();
    const onlyBlue = (await f.call(director, "GET", `/api/projects?client=${f.blueDune}`)).json();
    expect(
      onlyBlue.items.every((p: { client: { id: string } }) => p.client.id === f.blueDune),
    ).toBe(true);
    const ignored = await f.call(director, "GET", "/api/projects?client=nope");
    expect(ignored.statusCode).toBe(200);
  });

  it("filters by status, keeps the tiles whole, and ignores an unknown status", async () => {
    const { f, director, create } = fixture();
    const done = await create(director, { title: "Status filter done", status: "completed" });
    const page = (await f.call(director, "GET", "/api/projects?status=completed")).json();
    expect(page.items.map((p: { id: string }) => p.id)).toContain(done);
    expect(page.items.every((p: { bucket: string }) => p.bucket === "completed")).toBe(true);
    expect(page.stats.total).toBeGreaterThan(page.total);
    const unknown = await f.call(director, "GET", "/api/projects?status=nope");
    expect(unknown.statusCode).toBe(200);
  });

  it("says which rows the viewer may edit and delete", async () => {
    const { f, manager, superAdmin, create } = fixture();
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
