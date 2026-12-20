import { describe, expect, it } from "vitest";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

type Contact = { userId: string | null; clientId: string | null };
const contactsOf = async (subdomain: string): Promise<Contact[]> =>
  (await call("GET", "/api/messages/contacts", host(subdomain))).json().items;

async function clientTarget(subdomain: string) {
  const member = (await contactsOf(subdomain)).find((c) => c.clientId && c.userId)!;
  return { kind: "client", clientId: member.clientId, memberId: member.userId };
}

describe("messages across agencies", () => {
  it("never opens a chat with another agency's client or staff", async () => {
    const betaPerson = (await contactsOf("beta")).find((c) => c.userId)!;
    for (const body of [
      await clientTarget("beta"),
      { kind: "person", userId: betaPerson.userId },
    ]) {
      const res = await call("POST", "/api/messages/chats", host("acme"), body);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });

  it("lists only the agency's own people, clients and chats", async () => {
    const betaChat = (
      await call("POST", "/api/messages/chats", host("beta"), await clientTarget("beta"))
    ).json();
    const betaIds = new Set((await contactsOf("beta")).map((c) => c.userId ?? c.clientId));
    const acme = await contactsOf("acme");
    expect(acme.some((c) => betaIds.has(c.userId ?? c.clientId))).toBe(false);
    const acmeChats = (await call("GET", "/api/messages/chats", host("acme"))).json().items;
    expect(acmeChats.map((c: { id: string }) => c.id)).not.toContain(betaChat.id);
  });

  it("never reads, writes to or marks another agency's chat", async () => {
    const betaChat = (
      await call("POST", "/api/messages/chats", host("beta"), await clientTarget("beta"))
    ).json();
    const sent = (
      await call("POST", `/api/messages/chats/${betaChat.id}/messages`, host("beta"), {
        body: "Hello",
        replyToId: null,
        link: null,
        clientRef: crypto.randomUUID(),
      })
    ).json();
    const url = `/api/messages/chats/${betaChat.id}`;
    const tries = [
      call("GET", url, host("acme")),
      call("POST", `${url}/messages`, host("acme"), {
        body: "Taken",
        replyToId: null,
        link: null,
        clientRef: crypto.randomUUID(),
      }),
      call("PATCH", `${url}/messages/${sent.id}`, host("acme"), { body: "Taken" }),
      call("DELETE", `${url}/messages/${sent.id}`, host("acme")),
      call("POST", `${url}/marks`, host("acme"), { seq: 1, read: true }),
    ];
    for (const res of await Promise.all(tries)) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    expect((await call("GET", url, host("beta"))).json().items).toHaveLength(1);
  });

  it("never links or offers another agency's portal items", async () => {
    type Option = { type: string; id: string };
    const optionsOf = async (subdomain: string): Promise<Option[]> =>
      (await call("GET", "/api/messages/link-options", host(subdomain))).json().items;
    const betaItems = await optionsOf("beta");
    expect(betaItems.length).toBeGreaterThan(0);
    const acmeIds = new Set((await optionsOf("acme")).map((o) => o.id));
    expect(betaItems.some((o) => acmeIds.has(o.id))).toBe(false);

    const acmeChat = (
      await call("POST", "/api/messages/chats", host("acme"), await clientTarget("acme"))
    ).json();
    for (const item of betaItems) {
      const res = await call("POST", `/api/messages/chats/${acmeChat.id}/messages`, host("acme"), {
        body: "See this",
        replyToId: null,
        link: { type: item.type, id: item.id },
        clientRef: crypto.randomUUID(),
      });
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });

  it("never finds another agency's messages", async () => {
    const betaChat = (
      await call("POST", "/api/messages/chats", host("beta"), await clientTarget("beta"))
    ).json();
    await call("POST", `/api/messages/chats/${betaChat.id}/messages`, host("beta"), {
      body: "Beta-only quarterly numbers",
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    });
    const find = (subdomain: string) =>
      call("GET", "/api/messages/search?q=quarterly%20numbers", host(subdomain));
    expect((await find("beta")).json().items).toHaveLength(1);
    expect((await find("acme")).json().items).toEqual([]);
  });

  it("never shows another agency's client chat on a profile", async () => {
    const target = await clientTarget("beta");
    const res = await call(
      "GET",
      `/api/messages/clients/${target.clientId}/chat?memberId=${target.memberId}`,
      host("acme"),
    );
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
  });

  it("gives the same response for a foreign, mismatched, missing or malformed member", async () => {
    const target = await clientTarget("acme");
    const other = (await clientsOf("acme")).find((c) => c.id !== target.clientId)!;
    const wrong = (await contactsOf("acme")).find((c) => c.clientId === other.id)!;
    for (const memberId of [
      (await clientTarget("beta")).memberId,
      wrong.userId,
      crypto.randomUUID(),
      "broken",
      null,
    ]) {
      const requests = [
        call("POST", "/api/messages/chats", host("acme"), { ...target, memberId }),
        call(
          "GET",
          `/api/messages/clients/${target.clientId}/chat?memberId=${memberId}`,
          host("acme"),
        ),
      ];
      for (const res of await Promise.all(requests)) {
        expect(res.statusCode).toBe(404);
        expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
      }
    }
  });

  it("never mutes another agency's chat", async () => {
    const betaChat = (
      await call("POST", "/api/messages/chats", host("beta"), await clientTarget("beta"))
    ).json();
    const res = await call("PUT", `/api/messages/chats/${betaChat.id}/mute`, host("acme"), {
      duration: "8h",
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
  });
});
