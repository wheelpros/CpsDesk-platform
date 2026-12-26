import { contentPosts, eq, withTenant } from "@cpsdesk/db";
import { beforeEach, describe, expect, it } from "vitest";
import { PostGoingLiveService } from "../../../src/modules/content/going-live/post-going-live.service";
import { noticesOf } from "../notifications/notices";
import { contentTestbed, createPost, getPost, inDays, postBody } from "./content-testbed";

const bed = contentTestbed();
let title: string;

beforeEach(() => {
  title = `Reel ${crypto.randomUUID()}`;
});

const told = async () =>
  (await noticesOf(bed, bed.as.client, "content.published")).filter(
    (notice) => notice.params.title === title,
  );
const announce = (id: string) =>
  bed.testApp.app.get(PostGoingLiveService).announce(bed.f.acmeId, id);
const scheduled = () => ({ title, date: inDays(1), time: "10:00" });

/** As if its day had come. */
const letItsTimeCome = (id: string) =>
  withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
    tx
      .update(contentPosts)
      .set({ date: inDays(-1) })
      .where(eq(contentPosts.id, id)),
  );

async function edit(id: string, overrides: Record<string, unknown>) {
  const { version } = (await getPost(bed, bed.as.director, id)).json();
  const res = await bed.f.call(bed.as.director, "PATCH", `/api/content/${id}`, {
    ...postBody(bed, { title, ...overrides }),
    version,
  });
  expect(res.statusCode, res.body).toBe(200);
}

describe("telling the client a post is live", () => {
  it("happens once, with the save that makes it live", async () => {
    const id = await createPost(bed, bed.as.director, { title });
    expect(await told()).toHaveLength(0);
    await edit(id, { publishNow: true });
    expect(await told()).toMatchObject([{ target: { id } }]);

    await edit(id, { keepDraft: true });
    await edit(id, { publishNow: true });
    expect(await told()).toHaveLength(1);
  });

  it("waits for a scheduled post's time, and happens once then", async () => {
    const id = await createPost(bed, bed.as.director, scheduled());
    await announce(id);
    expect(await told()).toHaveLength(0);

    await letItsTimeCome(id);
    await announce(id);
    await announce(id);
    expect(await told()).toHaveLength(1);
  });

  it("doesn't happen for a post taken back before its time, or for a public one", async () => {
    const id = await createPost(bed, bed.as.director, scheduled());
    await edit(id, { ...scheduled(), keepDraft: true });
    await letItsTimeCome(id);
    await announce(id);

    await createPost(bed, bed.as.director, { title, clientId: null, publishNow: true });
    expect(await told()).toHaveLength(0);
  });

  it("doesn't happen for an old live post that is only edited", async () => {
    const id = await createPost(bed, bed.as.director, scheduled());
    await letItsTimeCome(id);
    await edit(id, { publishNow: true });
    expect(await told()).toHaveLength(0);
  });
});

describe("a draft's planned date", () => {
  it("is kept without scheduling the post, and unpublishing keeps it too", async () => {
    const plan = { date: inDays(3), time: "09:30" };
    const id = await createPost(bed, bed.as.director, { title, ...plan, keepDraft: true });
    expect((await getPost(bed, bed.as.director, id)).json()).toMatchObject({
      ...plan,
      stage: "draft",
      published: false,
    });
    await edit(id, plan);
    expect((await getPost(bed, bed.as.director, id)).json().stage).toBe("scheduled");
    await edit(id, { ...plan, keepDraft: true });
    expect((await getPost(bed, bed.as.director, id)).json()).toMatchObject({
      ...plan,
      stage: "draft",
    });
  });
});
