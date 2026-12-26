import { and, clientStaff, eq, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();

describe("a teammate taken off the client's team", () => {
  it("still sees their post but isn't offered an edit that can't be saved", async () => {
    const author = await bed.f.staff("super_admin", "Left The Team");
    const place = { agencyId: bed.f.acmeId, clientAccountId: bed.f.northwind, userId: author.id };
    await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) => tx.insert(clientStaff).values(place));
    const title = `Left behind ${Date.now()}`;
    const id = await createPost(bed, author.cookie, { title });
    expect((await getPost(bed, author.cookie, id)).json().can.edit).toBe(true);

    await withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
      tx
        .delete(clientStaff)
        .where(
          and(eq(clientStaff.clientAccountId, bed.f.northwind), eq(clientStaff.userId, author.id)),
        ),
    );
    expect((await getPost(bed, author.cookie, id)).json().can.edit).toBe(false);
    const list = await bed.f.call(
      author.cookie,
      "GET",
      `/api/content?search=${encodeURIComponent(title)}`,
    );
    expect(list.json().items[0].can.edit).toBe(false);
    const late = await bed.f.call(
      author.cookie,
      "PATCH",
      `/api/content/${id}`,
      postBody(bed, { title, version: 1 }),
    );
    expect(late.statusCode).toBe(403);
  });
});
