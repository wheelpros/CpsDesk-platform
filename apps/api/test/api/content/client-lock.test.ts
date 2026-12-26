import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, inDays, postBody } from "./content-testbed";

const bed = contentTestbed();

const save = async (id: string, overrides: Record<string, unknown>) => {
  const { version } = (await getPost(bed, bed.as.director, id)).json();
  return bed.f.call(
    bed.as.director,
    "PATCH",
    `/api/content/${id}`,
    postBody(bed, { ...overrides, version }),
  );
};
const ask = async (id: string) => {
  const asked = await bed.f.call(bed.as.director, "POST", `/api/content/${id}/approval`, {
    note: "For Northwind only",
    memberId: null,
  });
  expect(asked.statusCode, asked.body).toBeLessThan(300);
};
const isLocked = async (id: string) =>
  (await getPost(bed, bed.as.director, id)).json().clientLocked as boolean;

describe("a post's client", () => {
  it("can change while no client was asked and none sees it", async () => {
    const draft = await createPost(bed, bed.as.director);
    expect(await isLocked(draft)).toBe(false);
    const moved = await save(draft, { clientId: bed.f.blueDune });
    expect(moved.statusCode, moved.body).toBe(200);
    expect(moved.json().client.id).toBe(bed.f.blueDune);

    const scheduled = { date: inDays(3), time: "18:00" };
    const later = await createPost(bed, bed.as.director, scheduled);
    expect((await save(later, { ...scheduled, clientId: bed.f.blueDune })).statusCode).toBe(200);
  });

  it("stays once a client was asked, for another client and for the public alike", async () => {
    const id = await createPost(bed, bed.as.director);
    await ask(id);
    expect(await isLocked(id)).toBe(true);
    for (const clientId of [bed.f.blueDune, null]) {
      const refused = await save(id, { clientId });
      expect(refused.statusCode, refused.body).toBe(409);
      expect(refused.json().error.code).toBe("client_locked");
    }
    expect((await save(id, { title: "Same client" })).statusCode).toBe(200);

    const withdrawn = await bed.f.call(bed.as.director, "DELETE", `/api/content/${id}/approval`);
    expect(withdrawn.statusCode, withdrawn.body).toBeLessThan(300);
    expect((await save(id, { clientId: bed.f.blueDune })).statusCode).toBe(409);
  });

  it("stays while its client sees it, and a public post can be narrowed to one client", async () => {
    const live = await createPost(bed, bed.as.director, { publishNow: true });
    expect(await isLocked(live)).toBe(true);
    const refused = await save(live, { publishNow: true, clientId: null });
    expect(refused.json().error?.code).toBe("client_locked");

    const open = await createPost(bed, bed.as.director, { publishNow: true, clientId: null });
    expect(await isLocked(open)).toBe(false);
    expect((await save(open, { publishNow: true })).statusCode).toBe(200);
  });
});
