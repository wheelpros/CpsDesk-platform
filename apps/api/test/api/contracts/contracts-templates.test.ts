import { describe, expect, it } from "vitest";
import { contractTemplateSchema, contractTemplatesSchema } from "@cpsdesk/contracts";
import { wording } from "../support/contract-fixtures";
import { replyOf } from "../support/reply";
import { contractsTest } from "./contracts-fixture";

const test = contractsTest();
const URL = "/api/contracts/templates";
const body = (name: string) => ({ name, type: "support", language: "ar", text: wording() });

describe("contract templates", () => {
  it("are kept, changed and deleted by whoever may write contracts", async () => {
    const { f, director } = test();
    const created = await f.call(director, "POST", URL, body("Support plan"));
    const template = replyOf(created, contractTemplateSchema, 201);
    expect(template).toMatchObject({ name: "Support plan", language: "ar", version: 1 });
    const at = `${URL}/${template.id}`;
    const save = (version: number) =>
      f.call(director, "PUT", at, { ...body("Care plan"), version });
    expect(replyOf(await save(1), contractTemplateSchema)).toMatchObject({ version: 2 });
    const late = await save(1);
    expect([late.statusCode, late.json().error.code]).toEqual([409, "template_changed"]);
    const all = replyOf(await f.call(director, "GET", URL), contractTemplatesSchema);
    expect(all.items.map((item) => item.name)).toEqual(["Care plan"]);
    expect((await f.call(director, "DELETE", at)).statusCode).toBe(400);
    expect((await f.call(director, "DELETE", at, { confirm: "DELETE" })).statusCode).toBe(204);
    expect((await f.call(director, "DELETE", at, { confirm: "DELETE" })).statusCode).toBe(404);
  });

  it("are closed to everyone else", async () => {
    const { f, client } = test();
    const reader = await f.staff("admin", "Rana Reader");
    for (const cookie of [reader.cookie, client]) {
      expect((await f.call(cookie, "GET", URL)).statusCode).toBe(403);
      expect((await f.call(cookie, "POST", URL, body("Mine"))).statusCode).toBe(403);
    }
  });
});
