import { beforeAll, describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();
const teamOf = (post: { teammates: { id: string }[] }) => post.teammates.map((mate) => mate.id);

/** The admin is on the client's team, but not on these posts, and never a publisher. */
describe("a holder of content.edit", () => {
  beforeAll(async () => {
    await bed.f.grant(bed.ids.admin, "content.view_all");
    await bed.f.grant(bed.ids.admin, "content.edit");
  });

  const patch = (id: string, overrides: Record<string, unknown>) =>
    bed.f.call(bed.as.admin, "PATCH", `/api/content/${id}`, postBody(bed, overrides));

  it("edits someone else's draft and leaves its team as it was", async () => {
    const id = await createPost(bed, bed.as.superAdmin, {
      teammates: [{ userId: bed.ids.superAdmin }],
    });
    const before = (await getPost(bed, bed.as.admin, id)).json();
    expect(before.can).toMatchObject({ edit: true, manage: false, publish: false });

    const saved = await patch(id, {
      title: "Better title",
      teammates: [{ userId: bed.ids.admin }],
      version: before.version,
    });
    expect(saved.statusCode, saved.body).toBe(200);
    expect(saved.json().title).toBe("Better title");
    expect(teamOf(saved.json())).toEqual([bed.ids.superAdmin]);
  });

  it("can't publish or delete that draft", async () => {
    const id = await createPost(bed, bed.as.superAdmin);
    expect((await patch(id, { publishNow: true, version: 1 })).statusCode).toBe(403);
    const deletion = await bed.f.call(bed.as.admin, "DELETE", `/api/content/${id}`, {
      confirm: "DELETE",
    });
    expect(deletion.statusCode).toBe(403);
    expect((await getPost(bed, bed.as.superAdmin, id)).json().stage).toBe("draft");
  });

  it("can't touch a post once it is live", async () => {
    const id = await createPost(bed, bed.as.manager, { publishNow: true });
    const live = (await getPost(bed, bed.as.admin, id)).json();
    expect(live.can.edit).toBe(false);
    expect((await patch(id, { title: "Too late", version: live.version })).statusCode).toBe(403);
  });

  it("still reaches only the posts they can see", async () => {
    const editor = await bed.f.staff("admin", "Editor Only");
    await bed.f.grant(editor.id, "content.edit");
    const id = await createPost(bed, bed.as.superAdmin);
    const refused = await bed.f.call(
      editor.cookie,
      "PATCH",
      `/api/content/${id}`,
      postBody(bed, { version: 1 }),
    );
    expect(refused.statusCode).toBe(404);
  });
});
