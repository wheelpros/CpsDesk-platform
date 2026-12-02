import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { users, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;
let manager: string;
let superAdmin: string;
let admin: string;
let client: string;
let ids: Record<"manager" | "superAdmin" | "admin" | "director", string>;

const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  admin = await signInAs(testApp.app, "admin");
  client = await signInAs(testApp.app, "client");
  const people = await withTenant(f.owner.db, f.acmeId, (tx) => tx.select().from(users));
  const idOf = (email: string) => people.find((u) => u.email === email)!.id;
  ids = {
    director: idOf("director@acme.test"),
    manager: idOf("account-manager@acme.test"),
    superAdmin: idOf("super-admin@acme.test"),
    admin: idOf("admin@acme.test"),
  };
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const body = (overrides: Record<string, unknown> = {}) => ({
  title: "Holiday menu reel",
  clientId: f.northwind,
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

async function create(cookie: string, overrides: Record<string, unknown> = {}) {
  const res = await f.call(cookie, "POST", "/api/content", body(overrides));
  expect(res.statusCode, res.body).toBe(201);
  return res.json().id as string;
}

const get = (cookie: string, id: string) => f.call(cookie, "GET", `/api/content/${id}`);

const listIds = async (cookie: string, query = "") =>
  (await f.call(cookie, "GET", `/api/content${query}`))
    .json()
    .items.map((p: { id: string }) => p.id);

describe("posts", () => {
  it("keeps a draft to the people on it and cleans the caption", async () => {
    const id = await create(superAdmin, { teammates: [{ userId: ids.admin }] });
    const post = (await get(superAdmin, id)).json();
    expect(post).toMatchObject({
      view: "staff",
      stage: "draft",
      approval: null,
      author: "Omar Super Admin",
    });
    expect(post.caption).toBe("<p>Our <strong>holiday</strong> menu</p>");
    expect(post.teammates.map((m: { id: string }) => m.id)).toEqual([ids.admin]);
    expect(await listIds(admin)).toContain(id);
    expect(await listIds(manager)).toContain(id);
    expect(await listIds(client)).not.toContain(id);
    expect((await get(client, id)).statusCode).toBe(404);
  });

  it("lets only publishers schedule, publish or make public posts", async () => {
    const scheduled = { date: inDays(3), time: "18:00" };
    expect((await f.call(superAdmin, "POST", "/api/content", body(scheduled))).statusCode).toBe(
      403,
    );
    expect(
      (await f.call(superAdmin, "POST", "/api/content", body({ clientId: null }))).statusCode,
    ).toBe(403);
    expect((await f.call(admin, "POST", "/api/content", body())).statusCode).toBe(403);
    const id = await create(manager, scheduled);
    expect((await get(manager, id)).json().stage).toBe("scheduled");
    expect(await listIds(client)).not.toContain(id);
  });

  it("shows live posts to their client and public ones to every client", async () => {
    const own = await create(manager, { publishNow: true });
    const pub = await create(manager, { publishNow: true, clientId: null });
    expect((await get(manager, own)).json().stage).toBe("live");
    const seen = await listIds(client);
    expect(seen).toEqual(expect.arrayContaining([own, pub]));
    const asClient = (await get(client, own)).json();
    expect(asClient.view).toBe("client");
    expect(asClient).not.toHaveProperty("notes");
    expect(asClient).not.toHaveProperty("teammates");
  });

  it("stops non-publishers editing a post once it is scheduled or live", async () => {
    const id = await create(superAdmin);
    const draft = (await get(superAdmin, id)).json();
    const edit = await f.call(superAdmin, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Renamed" }),
      version: draft.version,
    });
    expect(edit.statusCode, edit.body).toBe(200);
    const published = await f.call(manager, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Renamed", publishNow: true }),
      version: edit.json().version,
    });
    expect(published.statusCode, published.body).toBe(200);
    const late = await f.call(superAdmin, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Again" }),
      version: published.json().version,
    });
    expect(late.statusCode).toBe(403);
    const stale = await f.call(manager, "PATCH", `/api/content/${id}`, {
      ...body({ publishNow: true }),
      version: 1,
    });
    expect(stale.statusCode).toBe(409);
  });

  it("takes teammates only from the client's team", async () => {
    const outsider = await f.staff("admin", "Outside Admin");
    const res = await f.call(
      manager,
      "POST",
      "/api/content",
      body({ teammates: [{ userId: outsider.id }] }),
    );
    expect(res.statusCode).toBe(400);
    const options = (
      await f.call(manager, "GET", `/api/content/team-options?client=${f.northwind}`)
    ).json();
    expect(options.people.map((p: { id: string }) => p.id)).toEqual(
      expect.arrayContaining([ids.manager, ids.superAdmin, ids.admin]),
    );
    expect(options.people.map((p: { id: string }) => p.id)).not.toContain(outsider.id);
  });

  it("lets each teammate set only their own part", async () => {
    const id = await create(manager, { teammates: [{ userId: ids.admin }] });
    const done = await f.call(admin, "PUT", `/api/content/${id}/my-status`, { status: "done" });
    expect(done.statusCode).toBe(200);
    expect(done.json().teammates[0].status).toBe("done");
    expect(
      (await f.call(superAdmin, "PUT", `/api/content/${id}/my-status`, { status: "done" }))
        .statusCode,
    ).toBe(404);
    const card = (await f.call(manager, "GET", "/api/content?search=Holiday"))
      .json()
      .items.find((c: { id: string }) => c.id === id);
    expect(card.progress).toEqual({ done: 1, total: 1 });
  });

  it("filters by stage, client and type", async () => {
    const id = await create(director, {
      title: "Filter target zebra",
      type: "newsletter",
      clientId: f.blueDune,
    });
    expect(await listIds(director, "?search=zebra&stage=draft&type=newsletter")).toEqual([id]);
    expect(await listIds(director, `?search=zebra&client=${f.northwind}`)).toEqual([]);
    expect(await listIds(director, "?search=zebra&stage=live")).toEqual([]);
  });

  it("deletes only for publishers and the author", async () => {
    const id = await create(superAdmin, { teammates: [{ userId: ids.admin }] });
    const confirm = { confirm: "DELETE" };
    expect((await f.call(admin, "DELETE", `/api/content/${id}`, confirm)).statusCode).toBe(403);
    expect((await f.call(superAdmin, "DELETE", `/api/content/${id}`, confirm)).statusCode).toBe(
      204,
    );
    expect((await get(superAdmin, id)).statusCode).toBe(404);
  });
});

describe("client approval", () => {
  it("runs a round from asking to the client's answer, first answer wins", async () => {
    const id = await create(superAdmin, { teammates: [{ userId: ids.admin }] });
    const asked = await f.call(superAdmin, "POST", `/api/content/${id}/approval`, {
      note: "Thoughts?",
    });
    expect(asked.statusCode, asked.body).toBe(201);
    expect(asked.json()).toMatchObject({ stage: "awaiting", approval: "pending" });
    expect(
      (await f.call(superAdmin, "POST", `/api/content/${id}/approval`, { note: null })).statusCode,
    ).toBe(409);

    const seen = (await get(client, id)).json();
    expect(seen).toMatchObject({ view: "client", can: { answer: true } });
    const answer = `/api/content/${id}/approval/answer`;
    expect(
      (await f.call(client, "POST", answer, { answer: "changes_requested", comment: "" }))
        .statusCode,
    ).toBe(400);
    const changes = await f.call(client, "POST", answer, {
      answer: "changes_requested",
      comment: "Shorter please",
    });
    expect(changes.statusCode, changes.body).toBe(201);
    expect(changes.json().approval).toBe("changes_requested");
    expect(
      (await f.call(client, "POST", answer, { answer: "approved", comment: null })).statusCode,
    ).toBe(409);
    expect(changes.json().rounds[0]).toMatchObject({
      outcome: "changes_requested",
      comment: "Shorter please",
    });
  });

  it("restores the earlier state when the team takes an ask back", async () => {
    const id = await create(manager);
    await f.call(manager, "POST", `/api/content/${id}/approval`, { note: null });
    const back = await f.call(manager, "DELETE", `/api/content/${id}/approval`);
    expect(back.statusCode).toBe(200);
    expect(back.json().approval).toBeNull();
    expect(back.json().rounds[0].outcome).toBe("withdrawn");
    expect((await get(client, id)).statusCode).toBe(404);
  });

  it("marks an approved post edited when what the client saw changes, and never publishes it", async () => {
    const id = await create(manager);
    await f.call(manager, "POST", `/api/content/${id}/approval`, { note: null });
    const approved = await f.call(client, "POST", `/api/content/${id}/approval/answer`, {
      answer: "approved",
      comment: null,
    });
    expect(approved.json()).toMatchObject({ approval: "approved", stage: "draft" });
    const post = (await get(manager, id)).json();
    const edited = await f.call(manager, "PATCH", `/api/content/${id}`, {
      ...body({ title: "New title" }),
      version: post.version,
    });
    expect(edited.json().approval).toBe("edited");
  });

  it("lets only those on the post and the client's team ask, and never for a public post", async () => {
    const id = await create(manager);
    expect(
      (await f.call(admin, "POST", `/api/content/${id}/approval`, { note: null })).statusCode,
    ).toBe(404);
    const pub = await create(manager, { clientId: null });
    expect(
      (await f.call(manager, "POST", `/api/content/${pub}/approval`, { note: null })).statusCode,
    ).toBe(403);
    expect(
      (await f.call(client, "POST", `/api/content/${id}/approval`, { note: null })).statusCode,
    ).toBe(403);
  });

  it("shows the client's profile what waits for them and what they see", async () => {
    const waiting = await create(manager, { title: "Profile waiting" });
    await f.call(manager, "POST", `/api/content/${waiting}/approval`, { note: null });
    const live = await create(manager, { title: "Profile live", publishNow: true });
    const page = (await f.call(director, "GET", `/api/clients/${f.northwind}/content`)).json();
    expect(page.awaiting.map((c: { id: string }) => c.id)).toContain(waiting);
    expect(page.items.map((c: { id: string }) => c.id)).toContain(live);
    expect(page.items.map((c: { id: string }) => c.id)).not.toContain(waiting);
  });
});
