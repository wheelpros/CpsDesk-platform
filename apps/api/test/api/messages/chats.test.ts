import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { signIn } from "../support/test-app";
import { messagingPeople } from "./support/messaging-people";

const people = messagingPeople();
const { contactsOf, open } = people;

describe("who a client's owner can message", () => {
  it("is the Director and their account manager", async () => {
    const contacts = await contactsOf(people.client);
    expect(contacts.map((c) => [c.role, c.name])).toEqual([
      ["account_manager", "Sara Account Manager"],
      ["director", "Acme Director"],
    ]);
  });

  it("isn't anyone else on the staff, including for teammates", async () => {
    expect(
      (await open(people.client, { kind: "person", userId: people.ids["super-admin"] })).statusCode,
    ).toBe(404);
    expect(
      (
        await open(people.client, {
          kind: "client",
          clientId: people.northwind,
          memberId: people.ids.client,
        })
      ).statusCode,
    ).toBe(404);
    const teammate = await signIn(people.testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await people.call(teammate, "GET", "/api/messages/chats")).statusCode).toBe(200);
    expect((await people.call(teammate, "GET", "/api/auth/me")).json().ownsCompany).toBe(false);
  });

  it("opens one chat per person, the same one from either side", async () => {
    const fromClient = (
      await open(people.client, { kind: "person", userId: people.ids["account-manager"] })
    ).json();
    const fromManager = (
      await open(people.manager, {
        kind: "client",
        clientId: people.northwind,
        memberId: people.ids.client,
      })
    ).json();
    expect(fromManager.id).toBe(fromClient.id);
    expect(fromClient.counterpart).toMatchObject({ role: "account_manager", clientId: null });
    expect(fromManager.counterpart).toMatchObject({
      role: "client",
      name: "Northwind Owner",
      clientRole: "owner",
      company: { name: "Northwind Trading" },
    });

    const withDirector = (
      await open(people.client, { kind: "person", userId: people.ids.director })
    ).json();
    expect(withDirector.id).not.toBe(fromClient.id);
  });
});

describe("who staff can message", () => {
  it("is every colleague, and the clients they answer", async () => {
    const forManager = await contactsOf(people.manager);
    expect(forManager.filter((c) => c.role === "client").map((c) => c.name)).toEqual([
      "Nora Teammate",
      "Northwind Owner",
    ]);
    expect(forManager.some((c) => c.userId === people.ids["account-manager"])).toBe(false);
    const forDirector = await contactsOf(people.director);
    expect(forDirector.filter((c) => c.role === "client").map((c) => c.name)).toEqual([
      "Blue Dune Owner",
      "Nora Teammate",
      "Northwind Owner",
    ]);
    expect((await contactsOf(people.superAdmin)).some((c) => c.role === "client")).toBe(false);
  });

  it("refuses clients they don't answer with the same 404", async () => {
    for (const body of [
      { kind: "client", clientId: people.blueDune, memberId: people.ids["blue-dune"] },
      { kind: "client", clientId: crypto.randomUUID() },
    ]) {
      expect((await open(people.manager, body)).statusCode).toBe(404);
    }
    expect(
      (
        await open(people.superAdmin, {
          kind: "client",
          clientId: people.northwind,
          memberId: people.ids.client,
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (await open(people.manager, { kind: "person", userId: people.ids["account-manager"] }))
        .statusCode,
    ).toBe(404);
  });

  it("shares one staff chat between two colleagues", async () => {
    const a = (
      await open(people.manager, { kind: "person", userId: people.ids["super-admin"] })
    ).json();
    const b = (
      await open(people.superAdmin, {
        kind: "person",
        userId: people.ids["account-manager"],
      })
    ).json();
    expect(a.id).toBe(b.id);
    expect(a.kind).toBe("staff");
  });
});
