import { describe, expect, it } from "vitest";
import { contractDetailSchema, contractPartiesSchema } from "@cpsdesk/contracts";
import { asDraft, contractBody, wording } from "../support/contract-fixtures";
import { replyOf } from "../support/reply";
import { contractsTest } from "./contracts-fixture";

const test = contractsTest();

describe("who can write contracts", () => {
  it("lets the Director write one, and nobody else until they are given it", async () => {
    const { f, use, director } = test();
    const manager = await f.staff("account_manager", "Mona Manager");
    await use.assign(manager.id);
    const contract = await use.create(director);
    expect(contract).toMatchObject({ status: "draft", source: "written", released: false });
    expect(contract.can).toMatchObject({ edit: true, copy: true, delete: true, sign: false });

    const seen = await use.detail(manager.cookie, contract.id);
    expect(Object.values(seen.can)).toEqual([false, false, false, false, false, false]);
    const body = contractBody(f.northwind);
    expect((await f.call(manager.cookie, "POST", "/api/contracts", body)).statusCode).toBe(403);
    const edit = await f.call(manager.cookie, "PUT", use.at(contract.id), asDraft(contract));
    expect(edit.statusCode).toBe(403);

    await f.grant(manager.id, "contracts.create");
    expect((await use.create(manager.cookie)).author.name).toBe("Mona Manager");
  });

  it("shows staff only the contracts of clients in their reach", async () => {
    const { f, use, director } = test();
    const outsider = await f.staff("account_manager", "Omar Outsider");
    await f.grant(outsider.id, "contracts.create");
    const contract = await use.create(director);
    expect((await f.call(outsider.cookie, "GET", use.at(contract.id))).statusCode).toBe(404);
    expect((await use.list(outsider.cookie)).total).toBe(0);
    const body = contractBody(f.northwind);
    expect((await f.call(outsider.cookie, "POST", "/api/contracts", body)).statusCode).toBe(404);
    const parties = `/api/contracts/clients/${f.northwind}/parties`;
    expect((await f.call(outsider.cookie, "GET", parties)).statusCode).toBe(404);
  });

  it("is closed to staff without the Documents page and to clients", async () => {
    const { f, use, director, client } = test();
    const barred = await f.staff("admin", "Bea Barred");
    await f.grant(barred.id, "pages.files", false);
    const contract = await use.create(director);
    for (const cookie of [barred.cookie, client]) {
      expect((await f.call(cookie, "GET", "/api/contracts")).statusCode).toBe(403);
      expect((await f.call(cookie, "GET", use.at(contract.id))).statusCode).toBe(403);
      expect((await f.call(cookie, "GET", "/api/contracts/clients")).statusCode).toBe(403);
    }
    expect((await f.call(director, "GET", "/api/me/contracts")).statusCode).toBe(403);
  });
});

describe("a draft", () => {
  it("counts up in its reference and starts half empty", async () => {
    const { use, director } = test();
    const first = await use.create(director, {
      title: "",
      startsOn: null,
      endsOn: null,
      text: { fields: {}, sections: [], own: [] },
    });
    const second = await use.create(director);
    const numberOf = (reference: string) => Number(/^CON-(\d{3,})$/.exec(reference)![1]);
    expect(numberOf(second.reference)).toBe(numberOf(first.reference) + 1);
    expect(first.history.map((event) => event.kind)).toEqual(["created"]);
  });

  it("saves what was written, and refuses a save from an older version", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director);
    const text = wording({
      sections: ["confidentiality"],
      own: [{ id: "8c1f5e0e-7a5e-4a52-9a4e-0d8f7c1f2b11", title: "Travel", text: "Paid apart." }],
    });
    const save = (draft: object) => f.call(director, "PUT", use.at(contract.id), draft);
    const saved = replyOf(await save(asDraft(contract, { text })), contractDetailSchema);
    expect(saved.text).toEqual(text);
    expect(saved.version).toBe(contract.version + 1);
    const late = await save(asDraft(contract, { title: "Too late" }));
    expect(late.statusCode).toBe(409);
    expect(late.json().error.code).toBe("contract_changed");
    expect((await use.detail(director, contract.id)).title).toBe(contract.title);
  });

  it("can move to another client until its client has had it", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director);
    const move = async (draft: object) => f.call(director, "PUT", use.at(contract.id), draft);
    const moved = await move(asDraft(contract, { clientId: f.blueDune }));
    expect(moved.json().client.name).toBe("Blue Dune Cafe");
    const back = replyOf(
      await move(asDraft(moved.json(), { clientId: f.northwind })),
      contractDetailSchema,
    );
    const sent = await use.send(director, back);
    const url = use.at(contract.id, "take-back");
    const draft = (await f.call(director, "POST", url, { version: sent.version })).json();
    expect(draft).toMatchObject({ status: "draft", released: true });
    const refused = await move(asDraft(draft, { clientId: f.blueDune }));
    expect(refused.statusCode).toBe(400);
    expect(refused.json().error.code).toBe("client_locked");
  });

  it("is deleted with the typed word, by whoever may write it", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director);
    const remove = (body: object) => f.call(director, "DELETE", use.at(contract.id), body);
    expect((await remove({ version: contract.version })).statusCode).toBe(400);
    const typed = { confirm: "DELETE", version: contract.version };
    expect((await remove(typed)).statusCode).toBe(204);
    expect((await f.call(director, "GET", use.at(contract.id))).statusCode).toBe(404);
  });
});

describe("starting one from another", () => {
  it("copies the words, parties and dates into a new draft", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director, { title: "Monthly care" });
    const res = await f.call(director, "POST", use.at(contract.id, "copy"));
    const copy = replyOf(res, contractDetailSchema, 201);
    expect(copy.id).not.toBe(contract.id);
    expect(asDraft(copy, {})).toEqual({ ...asDraft(contract), version: 1 });
  });

  it("only renews a signed one", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director);
    const renewed = await f.call(director, "POST", use.at(contract.id, "renew"));
    expect(renewed.statusCode).toBe(409);
  });
});

describe("filling one in", () => {
  it("finds clients by name or by someone's email", async () => {
    const { f, director } = test();
    const search = async (q: string) =>
      (await f.call(director, "GET", `/api/contracts/clients?q=${encodeURIComponent(q)}`)).json()
        .items as { name: string; email: string }[];
    expect((await search("northw")).map((item) => item.name)).toEqual(["Northwind Trading"]);
    expect((await search("client@acme.test")).map((item) => item.name)).toEqual([
      "Northwind Trading",
    ]);
    expect(await search("no such client")).toEqual([]);
  });

  it("offers both sides' details as they were last written", async () => {
    const { f, use, director } = test();
    const parties = async (clientId: string) =>
      replyOf(
        await f.call(director, "GET", `/api/contracts/clients/${clientId}/parties`),
        contractPartiesSchema,
      );
    const secondParty = {
      name: "Northwind Trading LLC",
      legalStatus: "Limited company",
      registration: "CR 1010",
      address: "Riyadh",
      email: "legal@northwind.test",
      phone: "+966 11 000 0000",
    };
    await use.create(director, { secondParty });
    expect((await parties(f.northwind)).secondParty).toEqual(secondParty);
    const fresh = await parties(f.blueDune);
    expect(fresh.secondParty.name).toBe("Blue Dune Cafe");
    expect(fresh.firstParty.name).toBe("Acme Studio");
  });
});

describe("the list", () => {
  it("finds by title, client or reference, and counts under the same search", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director, { title: "Zebra crossing", clientId: f.blueDune });
    const titles = async (query: string) =>
      (await use.list(director, query)).items.map((item) => item.title);
    expect(await titles("?q=zebra")).toEqual(["Zebra crossing"]);
    expect(await titles(`?q=${contract.reference.toLowerCase()}`)).toEqual(["Zebra crossing"]);
    expect(await titles(`?client=${f.blueDune}&q=zebra&type=project`)).toEqual(["Zebra crossing"]);
    expect(await titles("?q=zebra&type=supply")).toEqual([]);
    const page = await use.list(director, "?q=zebra&status=waiting");
    expect(page.total).toBe(0);
    expect(page.counts).toEqual({ waiting: 0, signed: 0, ending: 0, draft: 1 });
  });
});
