import { postSchema } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();

async function askedPost() {
  const id = await createPost(bed, bed.as.manager);
  await bed.f.call(bed.as.manager, "POST", `/api/content/${id}/approval`, { note: null });
  return id;
}

async function edit(id: string, overrides: Record<string, unknown>) {
  const { version } = (await getPost(bed, bed.as.manager, id)).json();
  const res = await bed.f.call(bed.as.manager, "PATCH", `/api/content/${id}`, {
    ...postBody(bed, overrides),
    version,
  });
  expect(res.statusCode, res.body).toBe(200);
}

const roundOf = async (id: string) =>
  (await getPost(bed, bed.as.client, id)).json().rounds[0] as { id: string; revision: number };

const approve = (id: string, seen: { id: string; revision: number }) =>
  bed.f.call(bed.as.client, "POST", `/api/content/${id}/approval/answer`, {
    answer: "approved",
    comment: null,
    roundId: seen.id,
    revision: seen.revision,
  });

describe("changing a post while the client is being asked", () => {
  it("keeps the ask open, marks it updated and refuses an answer to the old version", async () => {
    const id = await askedPost();
    const old = await roundOf(id);
    expect(old).toMatchObject({ revision: 1, revisedAt: null });

    await edit(id, { title: "New title" });
    const refused = await approve(id, old);
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe("approval_revised");

    const post = (await getPost(bed, bed.as.client, id)).json();
    expect(post).toStrictEqual(postSchema.parse(post));
    expect(post).toMatchObject({ approval: "pending", title: "New title" });
    expect(post.rounds[0]).toMatchObject({ revision: 2, revisedAt: expect.any(String) });
    expect((await approve(id, post.rounds[0])).json().approval).toBe("approved");
  });

  it("leaves the ask alone when only the team's part changes", async () => {
    const id = await askedPost();
    const seen = await roundOf(id);
    await edit(id, { notes: "Only for the team", priority: "low" });
    expect((await approve(id, seen)).statusCode).toBe(201);
  });

  it("refuses an answer to an ask that was taken back and made again", async () => {
    const id = await askedPost();
    const first = await roundOf(id);
    await bed.f.call(bed.as.manager, "DELETE", `/api/content/${id}/approval`);
    await bed.f.call(bed.as.manager, "POST", `/api/content/${id}/approval`, { note: null });
    expect((await approve(id, first)).json().error.code).toBe("approval_revised");
  });
});
