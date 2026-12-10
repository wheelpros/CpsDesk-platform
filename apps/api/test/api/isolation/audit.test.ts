import { describe, expect, it } from "vitest";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

const history = async (subdomain: string, query = "") =>
  (await call("GET", `/api/audit-events${query}`, host(subdomain))).json();

describe("tracking across agencies", () => {
  it("never lists another agency's changes, even filtered to its people or clients", async () => {
    await call("POST", "/api/clients", host("beta"), {
      company: "Beta Secret Co",
      ownerName: "Owner",
      ownerEmail: "owner@beta-secret.test",
    });
    const theirs = (await history("beta")).items[0];
    const [theirClient] = await clientsOf("beta");

    const mine = await history("acme");
    expect(mine.items.map((e: { id: string }) => e.id)).not.toContain(theirs.id);
    const byTheirPerson = await history("acme", `?person=${theirs.actor.id}`);
    expect(byTheirPerson.total).toBe(0);
    const byTheirClient = await history("acme", `?client=${theirClient!.id}`);
    expect(byTheirClient.total).toBe(0);
    const bySearch = await history("acme", "?q=Beta%20Secret");
    expect(bySearch.total).toBe(0);
  });

  it("offers only the agency's own people and clients as filters", async () => {
    const theirs = await (await call("GET", "/api/audit-events/filters", host("beta"))).json();
    const mine = await (await call("GET", "/api/audit-events/filters", host("acme"))).json();
    const ids = (list: { id: string }[]) => list.map((item) => item.id);
    for (const id of ids(theirs.people)) expect(ids(mine.people)).not.toContain(id);
    for (const id of ids(theirs.clients)) expect(ids(mine.clients)).not.toContain(id);
  });
});
