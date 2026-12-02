import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();
const create = (cookie: string, overrides: Record<string, unknown> = {}) =>
  createPost(bed, cookie, overrides);
const get = (cookie: string, id: string) => getPost(bed, cookie, id);
const body = (overrides: Record<string, unknown> = {}) => postBody(bed, overrides);

describe("client approval", () => {
  it("runs a round from asking to the client's answer, first answer wins", async () => {
    const id = await create(bed.as.superAdmin, { teammates: [{ userId: bed.ids.admin }] });
    const asked = await bed.f.call(bed.as.superAdmin, "POST", `/api/content/${id}/approval`, {
      note: "Thoughts?",
    });
    expect(asked.statusCode, asked.body).toBe(201);
    expect(asked.json()).toMatchObject({ stage: "awaiting", approval: "pending" });
    expect(
      (await bed.f.call(bed.as.superAdmin, "POST", `/api/content/${id}/approval`, { note: null }))
        .statusCode,
    ).toBe(409);

    const seen = (await get(bed.as.client, id)).json();
    expect(seen).toMatchObject({ view: "client", can: { answer: true } });
    const answer = `/api/content/${id}/approval/answer`;
    expect(
      (
        await bed.f.call(bed.as.client, "POST", answer, {
          answer: "changes_requested",
          comment: "",
        })
      ).statusCode,
    ).toBe(400);
    const changes = await bed.f.call(bed.as.client, "POST", answer, {
      answer: "changes_requested",
      comment: "Shorter please",
    });
    expect(changes.statusCode, changes.body).toBe(201);
    expect(changes.json().approval).toBe("changes_requested");
    expect(
      (await bed.f.call(bed.as.client, "POST", answer, { answer: "approved", comment: null }))
        .statusCode,
    ).toBe(409);
    expect(changes.json().rounds[0]).toMatchObject({
      outcome: "changes_requested",
      comment: "Shorter please",
    });
  });

  it("restores the earlier state when the team takes an ask back", async () => {
    const id = await create(bed.as.manager);
    await bed.f.call(bed.as.manager, "POST", `/api/content/${id}/approval`, { note: null });
    const back = await bed.f.call(bed.as.manager, "DELETE", `/api/content/${id}/approval`);
    expect(back.statusCode).toBe(200);
    expect(back.json().approval).toBeNull();
    expect(back.json().rounds[0].outcome).toBe("withdrawn");
    expect((await get(bed.as.client, id)).statusCode).toBe(404);
  });

  it("marks an approved post edited when what the client saw changes, and never publishes it", async () => {
    const id = await create(bed.as.manager);
    await bed.f.call(bed.as.manager, "POST", `/api/content/${id}/approval`, { note: null });
    const approved = await bed.f.call(bed.as.client, "POST", `/api/content/${id}/approval/answer`, {
      answer: "approved",
      comment: null,
    });
    expect(approved.json()).toMatchObject({ approval: "approved", stage: "draft" });
    const post = (await get(bed.as.manager, id)).json();
    const edited = await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
      ...body({ title: "New title" }),
      version: post.version,
    });
    expect(edited.json().approval).toBe("edited");
  });

  it("lets only those on the post and the client's team ask, and never for a public post", async () => {
    const id = await create(bed.as.manager);
    expect(
      (await bed.f.call(bed.as.admin, "POST", `/api/content/${id}/approval`, { note: null }))
        .statusCode,
    ).toBe(404);
    const pub = await create(bed.as.manager, { clientId: null });
    expect(
      (await bed.f.call(bed.as.manager, "POST", `/api/content/${pub}/approval`, { note: null }))
        .statusCode,
    ).toBe(403);
    expect(
      (await bed.f.call(bed.as.client, "POST", `/api/content/${id}/approval`, { note: null }))
        .statusCode,
    ).toBe(403);
  });

  it("shows the client's profile what waits for them and what they see", async () => {
    const waiting = await create(bed.as.manager, { title: "Profile waiting" });
    await bed.f.call(bed.as.manager, "POST", `/api/content/${waiting}/approval`, { note: null });
    const live = await create(bed.as.manager, { title: "Profile live", publishNow: true });
    const page = (
      await bed.f.call(bed.as.director, "GET", `/api/clients/${bed.f.northwind}/content`)
    ).json();
    expect(page.awaiting.map((c: { id: string }) => c.id)).toContain(waiting);
    expect(page.items.map((c: { id: string }) => c.id)).toContain(live);
    expect(page.items.map((c: { id: string }) => c.id)).not.toContain(waiting);
  });
});
