import { describe, expect, it } from "vitest";
import {
  contentTestbed,
  createPost,
  getPost,
  inDays,
  listIds as listIdsOf,
  postBody,
} from "./content-testbed";

const bed = contentTestbed();
const create = (cookie: string, overrides: Record<string, unknown> = {}) =>
  createPost(bed, cookie, overrides);
const get = (cookie: string, id: string) => getPost(bed, cookie, id);
const body = (overrides: Record<string, unknown> = {}) => postBody(bed, overrides);
const listIds = (cookie: string, query = "") => listIdsOf(bed, cookie, query);

describe("posts", () => {
  it("keeps a draft to its author and the people on it, and cleans the caption", async () => {
    const id = await create(bed.as.superAdmin, { teammates: [{ userId: bed.ids.admin }] });
    const offTeam = await create(bed.as.superAdmin);
    const post = (await get(bed.as.superAdmin, id)).json();
    expect(post).toMatchObject({
      view: "staff",
      stage: "draft",
      approval: null,
      author: "Omar Super Admin",
    });
    expect(post.caption).toBe("<p>Our <strong>holiday</strong> menu</p>");
    expect(post.teammates.map((m: { id: string }) => m.id)).toEqual([bed.ids.admin]);
    expect(await listIds(bed.as.admin)).toContain(id);
    expect((await get(bed.as.admin, id)).statusCode).toBe(200);
    expect(await listIds(bed.as.admin)).not.toContain(offTeam);
    expect((await get(bed.as.admin, offTeam)).statusCode).toBe(404);
    expect(await listIds(bed.as.manager)).toContain(id);
    expect(await listIds(bed.as.client)).not.toContain(id);
    expect((await get(bed.as.client, id)).statusCode).toBe(404);
  });

  it("tells each list row what its viewer may do to it", async () => {
    const title = `Row menu ${Date.now()}`;
    const cardFor = async (cookie: string, id: string) =>
      (await bed.f.call(cookie, "GET", `/api/content?search=${encodeURIComponent(title)}`))
        .json()
        .items.find((p: { id: string }) => p.id === id);
    const draft = await create(bed.as.superAdmin, { title });
    expect((await cardFor(bed.as.superAdmin, draft)).can).toEqual({ edit: true, manage: true });
    expect((await cardFor(bed.as.manager, draft)).can).toEqual({ edit: true, manage: true });

    const live = await create(bed.as.manager, {
      title,
      publishNow: true,
      teammates: [{ userId: bed.ids.admin }],
    });
    expect((await cardFor(bed.as.admin, live)).can).toEqual({ edit: true, manage: false });
    expect((await cardFor(bed.as.director, live)).can).toEqual({ edit: true, manage: true });
    expect((await cardFor(bed.as.client, live)).can).toBeNull();
  });

  it("lets only publishers schedule, publish or make public posts", async () => {
    const scheduled = { date: inDays(3), time: "18:00" };
    expect(
      (await bed.f.call(bed.as.superAdmin, "POST", "/api/content", body(scheduled))).statusCode,
    ).toBe(403);
    expect(
      (await bed.f.call(bed.as.superAdmin, "POST", "/api/content", body({ clientId: null })))
        .statusCode,
    ).toBe(403);
    expect((await bed.f.call(bed.as.admin, "POST", "/api/content", body())).statusCode).toBe(403);
    const id = await create(bed.as.manager, scheduled);
    expect((await get(bed.as.manager, id)).json().stage).toBe("scheduled");
    expect(await listIds(bed.as.client)).not.toContain(id);
  });

  it("refuses a schedule without its time, and an empty title", async () => {
    const untimed = await bed.f.call(
      bed.as.manager,
      "POST",
      "/api/content",
      body({ date: inDays(3), time: null }),
    );
    expect(untimed.statusCode).toBe(400);
    const untitled = await bed.f.call(
      bed.as.manager,
      "POST",
      "/api/content",
      body({ title: "  " }),
    );
    expect(untitled.statusCode).toBe(400);
  });

  it("shows live posts to their client and public ones to every client", async () => {
    const own = await create(bed.as.manager, { publishNow: true });
    const pub = await create(bed.as.manager, { publishNow: true, clientId: null });
    expect((await get(bed.as.manager, own)).json().stage).toBe("live");
    const seen = await listIds(bed.as.client);
    expect(seen).toEqual(expect.arrayContaining([own, pub]));
    const asClient = (await get(bed.as.client, own)).json();
    expect(asClient.view).toBe("client");
    expect(asClient).not.toHaveProperty("notes");
    expect(asClient).not.toHaveProperty("teammates");
  });

  it("stops non-publishers editing a post once it is scheduled or live", async () => {
    const id = await create(bed.as.superAdmin);
    const draft = (await get(bed.as.superAdmin, id)).json();
    const edit = await bed.f.call(bed.as.superAdmin, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Renamed" }),
      version: draft.version,
    });
    expect(edit.statusCode, edit.body).toBe(200);
    const published = await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Renamed", publishNow: true }),
      version: edit.json().version,
    });
    expect(published.statusCode, published.body).toBe(200);
    const late = await bed.f.call(bed.as.superAdmin, "PATCH", `/api/content/${id}`, {
      ...body({ title: "Again" }),
      version: published.json().version,
    });
    expect(late.statusCode).toBe(403);
    const stale = await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
      ...body({ publishNow: true }),
      version: 1,
    });
    expect(stale.statusCode).toBe(409);
  });

  it("takes teammates only from the client's team", async () => {
    const outsider = await bed.f.staff("admin", "Outside Admin");
    const res = await bed.f.call(
      bed.as.manager,
      "POST",
      "/api/content",
      body({ teammates: [{ userId: outsider.id }] }),
    );
    expect(res.statusCode).toBe(400);
    const options = (
      await bed.f.call(bed.as.manager, "GET", `/api/content/team-options?client=${bed.f.northwind}`)
    ).json();
    expect(options.people.map((p: { id: string }) => p.id)).toEqual(
      expect.arrayContaining([bed.ids.manager, bed.ids.superAdmin, bed.ids.admin]),
    );
    expect(options.people.map((p: { id: string }) => p.id)).not.toContain(outsider.id);
  });

  it("keeps progress an editor leaves out and requires requested estimates", async () => {
    const id = await create(bed.as.manager, {
      publishNow: true,
      teammates: [{ userId: bed.ids.admin, assignmentNote: "Design", requireEstimate: true }],
    });
    const made = (await get(bed.as.manager, id)).json();
    expect(made.teammates[0]).toMatchObject({ assignmentNote: "Design", status: "todo" });
    const url = `/api/content/${id}`;
    const start = { status: "in_progress" };
    expect(
      (await bed.f.call(bed.as.admin, "PUT", url + "/my-status", { status: "done" })).statusCode,
    ).toBe(422);
    expect((await bed.f.call(bed.as.admin, "PUT", url + "/my-status", start)).statusCode).toBe(422);
    const started = await bed.f.call(bed.as.admin, "PUT", url + "/my-status", {
      ...start,
      estimateMinutes: 45,
    });
    expect(started.statusCode).toBe(200);
    expect(
      (await bed.f.call(bed.as.admin, "PUT", url + "/my-status", { status: "todo" })).statusCode,
    ).toBe(409);
    expect(
      (await bed.f.call(bed.as.admin, "PUT", url + "/my-status", { status: "done" })).statusCode,
    ).toBe(200);
    expect(
      (await bed.f.call(bed.as.admin, "PUT", url + "/my-status", { status: "todo" })).statusCode,
    ).toBe(409);
    const reopened = await bed.f.call(bed.as.admin, "PUT", url + "/my-status", start);
    expect(reopened.json().teammates[0]).toMatchObject({ ...start, estimateMinutes: 45 });
    const kept = await bed.f.call(bed.as.manager, "PATCH", url, {
      ...body({
        publishNow: true,
        teammates: [{ userId: bed.ids.admin, assignmentNote: "Review" }],
      }),
      version: made.version,
    });
    expect(kept.json().teammates[0]).toMatchObject({
      ...start,
      estimateMinutes: 45,
      assignmentNote: "Review",
    });
  });

  it("lets each teammate set only their own part", async () => {
    const id = await create(bed.as.manager, {
      publishNow: true,
      teammates: [{ userId: bed.ids.admin }],
    });
    expect(await listIds(bed.as.admin)).toContain(id);
    const done = await bed.f.call(bed.as.admin, "PUT", `/api/content/${id}/my-status`, {
      status: "done",
    });
    expect(done.statusCode).toBe(200);
    expect(done.json().teammates[0].status).toBe("done");
    expect(
      (
        await bed.f.call(bed.as.superAdmin, "PUT", `/api/content/${id}/my-status`, {
          status: "done",
        })
      ).statusCode,
    ).toBe(404);
    const card = (await bed.f.call(bed.as.manager, "GET", "/api/content?search=Holiday"))
      .json()
      .items.find((c: { id: string }) => c.id === id);
    expect(card.progress).toEqual({ done: 1, total: 1 });
  });

  it("filters by stage, client and type", async () => {
    const id = await create(bed.as.director, {
      title: "Filter target zebra",
      type: "newsletter",
      clientId: bed.f.blueDune,
    });
    expect(await listIds(bed.as.director, "?search=zebra&stage=draft&type=newsletter")).toEqual([
      id,
    ]);
    expect(await listIds(bed.as.director, `?search=zebra&client=${bed.f.northwind}`)).toEqual([]);
    expect(await listIds(bed.as.director, "?search=zebra&stage=live")).toEqual([]);
  });

  it("deletes only for publishers and the author", async () => {
    const id = await create(bed.as.superAdmin, { teammates: [{ userId: bed.ids.admin }] });
    const offTeam = await create(bed.as.superAdmin);
    const remove = async (cookie: string, post: string) => {
      const url = `/api/content/${post}`;
      return (await bed.f.call(cookie, "DELETE", url, { confirm: "DELETE" })).statusCode;
    };
    expect(await remove(bed.as.admin, id)).toBe(403);
    expect(await remove(bed.as.admin, offTeam)).toBe(404);
    expect(await remove(bed.as.superAdmin, id)).toBe(204);
    expect((await get(bed.as.superAdmin, id)).statusCode).toBe(404);
  });
});
