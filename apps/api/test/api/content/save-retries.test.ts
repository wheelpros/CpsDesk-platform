import { describe, expect, it } from "vitest";
import { contentTestbed, createPost, getPost, postBody } from "./content-testbed";

const bed = contentTestbed();

const create = (key: string, title: string) =>
  bed.f.call(bed.as.director, "POST", "/api/content", {
    ...postBody(bed, { title }),
    idempotencyKey: key,
  });
const save = (id: string, title: string, version: number, saveKey?: string) =>
  bed.f.call(bed.as.director, "PATCH", `/api/content/${id}`, {
    ...postBody(bed, { title }),
    version,
    saveKey,
  });
const titleOf = async (id: string) => (await getPost(bed, bed.as.director, id)).json().title;

describe("trying a save again after its reply was lost", () => {
  it("says a repeated create changed nothing, and lets the same form save over it", async () => {
    const key = crypto.randomUUID();
    const first = (await create(key, "First words")).json();
    expect(first.isNew).toBe(true);
    const again = (await create(key, "Better words")).json();
    expect(again).toEqual({ id: first.id, isNew: false });
    expect(await titleOf(first.id)).toBe("First words");

    expect((await save(first.id, "Better words", 1, key)).statusCode).toBe(200);
    expect(await titleOf(first.id)).toBe("Better words");
  });

  it("accepts the same form's older version, until someone else has saved", async () => {
    const id = await createPost(bed, bed.as.director);
    const key = crypto.randomUUID();
    expect((await save(id, "Mine", 1, key)).statusCode).toBe(200);
    expect((await save(id, "Mine again", 1, key)).statusCode).toBe(200);
    expect((await save(id, "Not mine", 1, crypto.randomUUID())).statusCode).toBe(409);
    expect((await save(id, "No key", 1)).statusCode).toBe(409);

    expect((await save(id, "Theirs", 3, crypto.randomUUID())).statusCode).toBe(200);
    expect((await save(id, "Mine once more", 1, key)).statusCode).toBe(409);
    expect(await titleOf(id)).toBe("Theirs");
  });
});
