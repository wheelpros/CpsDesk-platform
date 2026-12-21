import { expect, it } from "vitest";
import { database } from "../../src/testing/database.js";
import { Registry } from "../../src/companies/registry.repository.js";

it("limits enrollment to the operator and invalidates pending logins on disable", async () => {
  const db = await database();
  try {
    const read = new Registry(db.pool),
      operator = new Registry(db.owner);
    await expect(operator.ready()).rejects.toThrow();
    await read.ready();
    const add = ["add", "studio", "portal.studio.test", "Studio"];
    await expect(read.manage(add)).rejects.toThrow();
    await operator.manage(add);
    const company = await read.lookup("Portal.STUDIO.test");
    expect(company?.host).toBe("portal.studio.test");
    expect(await read.lookup("https://portal.studio.test:443/login")).toEqual(company);
    await expect(
      operator.manage(["add", "other", "https://other.studio.test", "Other"]),
    ).rejects.toThrow();
    for (const host of [
      "unknown.test",
      "https://unknown.test/portal.studio.test",
      "portal.studio.test@bad.test",
      "127.0.0.1",
    ])
      expect(await read.lookup(host)).toBeUndefined();
    await expect(operator.manage(["remove", "studio"])).rejects.toThrow();
    await operator.manage(["disable", "studio"]);
    expect(await read.lookup("portal.studio.test")).toBeUndefined();
    await operator.manage(["enable", "studio"]);
    expect(await read.current(company!)).toBe(false);
    await operator.manage(["disable", "studio"]);
    await operator.manage(["remove", "studio"]);
    expect(await read.lookup("portal.studio.test")).toBeUndefined();
  } finally {
    await db.close();
  }
});
