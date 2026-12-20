import { describe, expect, it } from "vitest";
import { contentTestbed, createPost } from "./content-testbed";

const bed = contentTestbed();

const assigned = (requireEstimate = false) =>
  createPost(bed, bed.as.manager, {
    publishNow: true,
    teammates: [{ userId: bed.ids.admin, requireEstimate }],
  });
const put = (cookie: string, id: string, part: "estimate" | "status", body: object) =>
  bed.f.call(cookie, "PUT", `/api/content/${id}/my-${part}`, body);
const estimate = (cookie: string, id: string, estimateMinutes: number) =>
  put(cookie, id, "estimate", { estimateMinutes });

describe("my estimate", () => {
  it("is set on work in progress without being asked for, then changed, and both are audited", async () => {
    const id = await assigned();
    await put(bed.as.admin, id, "status", { status: "in_progress" });
    const first = await estimate(bed.as.admin, id, 45);
    expect(first.statusCode, first.body).toBe(200);
    expect(first.json().teammates[0]).toMatchObject({
      estimateMinutes: 45,
      status: "in_progress",
    });

    const second = await estimate(bed.as.admin, id, 120);
    expect(second.json().teammates[0]).toMatchObject({
      estimateMinutes: 120,
      status: "in_progress",
    });

    const trail = await bed.f.call(bed.as.director, "GET", "/api/audit-events");
    const changes = trail
      .json()
      .items.filter((event: { action: string }) => event.action === "content.own_estimate_changed")
      .flatMap((event: { changes: object[] }) => event.changes);
    expect(changes).toEqual([
      expect.objectContaining({ field: "estimateMinutes", before: 45, after: 120 }),
      expect.objectContaining({ field: "estimateMinutes", before: null, after: 45 }),
    ]);
  });

  it("belongs to the teammate alone", async () => {
    const id = await assigned();
    expect((await estimate(bed.as.manager, id, 30)).statusCode).toBe(403);
    expect((await estimate(bed.as.superAdmin, id, 30)).statusCode).toBe(404);
    expect((await estimate(bed.as.client, id, 30)).statusCode).toBe(403);
  });

  it("waits for the work to start, and is settled once it is done until reopened", async () => {
    const id = await assigned();
    expect((await estimate(bed.as.admin, id, 30)).statusCode).toBe(409);
    await put(bed.as.admin, id, "status", { status: "done" });
    expect((await estimate(bed.as.admin, id, 30)).statusCode).toBe(409);
    await put(bed.as.admin, id, "status", { status: "in_progress" });
    expect((await estimate(bed.as.admin, id, 30)).statusCode).toBe(200);
  });

  it("refuses a zero or fractional estimate", async () => {
    const id = await assigned();
    expect((await estimate(bed.as.admin, id, 0)).statusCode).toBe(400);
    expect((await estimate(bed.as.admin, id, 1.5)).statusCode).toBe(400);
  });

  it("is asked for before finishing work that was started without one", async () => {
    const id = await assigned();
    await put(bed.as.admin, id, "status", { status: "in_progress" });
    const post = (await bed.f.call(bed.as.manager, "GET", `/api/content/${id}`)).json();
    const asked = await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
      ...postUpdate(post),
      teammates: [{ userId: bed.ids.admin, requireEstimate: true }],
    });
    expect(asked.statusCode, asked.body).toBe(200);

    expect((await put(bed.as.admin, id, "status", { status: "done" })).statusCode).toBe(422);
    const finished = await put(bed.as.admin, id, "status", { status: "done", estimateMinutes: 60 });
    expect(finished.json().teammates[0]).toMatchObject({ status: "done", estimateMinutes: 60 });
  });
});

const postUpdate = (post: Record<string, unknown> & { client: { id: string } }) => ({
  title: post.title,
  clientId: post.client.id,
  platform: post.platform,
  type: post.type,
  shape: post.shape,
  caption: post.caption,
  link: post.link,
  priority: post.priority,
  dueDate: post.dueDate,
  notes: post.notes,
  date: null,
  time: null,
  publishNow: true,
  version: post.version,
});
