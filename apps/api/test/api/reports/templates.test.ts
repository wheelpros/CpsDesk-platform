import { describe, expect, it } from "vitest";
import { call, ok, reportsTestbed } from "./reports-testbed";

const bed = reportsTestbed();
const body = { name: "Front desk", activities: [{ title: "Answer calls", details: null }] };
const names = async (cookie: string) =>
  (await ok(bed, cookie, "GET", "/templates")).items.map((t: { name: string }) => t.name);

describe("report templates", () => {
  it("are kept by whoever requests reports and loaded by whoever writes one", async () => {
    const { id } = await ok(bed, bed.as.director, "POST", "/templates", body);
    expect(await names(bed.as.manager)).toContain("Front desk");
    expect((await call(bed, bed.as.admin, "GET", "/templates")).statusCode).toBe(403);
    for (const [method, path] of [
      ["POST", "/templates"],
      ["PUT", `/templates/${id}`],
      ["DELETE", `/templates/${id}`],
    ] as const) {
      const res = await call(bed, bed.as.manager, method, path, { ...body, version: 1 });
      expect(res.statusCode).toBe(403);
    }
  });

  it("refuse an empty list and a stale change, and go when deleted", async () => {
    const empty = await call(bed, bed.as.director, "POST", "/templates", {
      ...body,
      activities: [],
    });
    expect(empty.statusCode).toBe(400);
    const { id } = await ok(bed, bed.as.director, "POST", "/templates", body);
    const change = () =>
      call(bed, bed.as.director, "PUT", `/templates/${id}`, {
        ...body,
        name: "Reception",
        version: 1,
      });
    expect((await change()).statusCode).toBe(204);
    expect((await change()).statusCode).toBe(409);
    expect(await names(bed.as.director)).toContain("Reception");
    const remove = () => call(bed, bed.as.director, "DELETE", `/templates/${id}`);
    expect((await remove()).statusCode).toBe(204);
    expect((await remove()).statusCode).toBe(404);
    expect(await names(bed.as.director)).not.toContain("Reception");
  });
});
