import { describe, expect, it } from "vitest";
import { asDraft, contractBody, wording } from "../support/contract-fixtures";
import { caller, signInAs } from "../support/people";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

const templateBody = { name: "Isolation", type: "service", language: "en", text: wording() };

describe("contracts across agencies", () => {
  it("can't see, change, send, sign or read another agency's contract", async () => {
    const [client] = await clientsOf("beta");
    const created = await call("POST", "/api/contracts", host("beta"), contractBody(client!.id));
    expect(created.statusCode).toBe(201);
    const contract = created.json();
    const { id, version } = contract;
    const url = `/api/contracts/${id}`;
    const mine = `/api/me/contracts/${id}`;
    const asClient = caller(agencies.testApp.app);
    const clientCookie = await signInAs(agencies.testApp.app, "client");
    const signature = { version, fullName: "Someone", jobTitle: "Owner", agreed: true };
    const sending = {
      version,
      staffSignerId: contract.author.id,
      clientSignerId: contract.author.id,
      message: null,
      reminderDays: null,
      jobTitle: "",
    };
    const attempts = await Promise.all([
      call("GET", url, host("acme")),
      call("PUT", url, host("acme"), asDraft(contract)),
      call("PUT", `${url}/details`, host("acme"), {
        title: "Mine now",
        type: "other",
        price: "",
        startsOn: "2027-01-01",
        endsOn: "2027-12-31",
        version,
      }),
      call("DELETE", url, host("acme"), { version, confirm: "DELETE" }),
      call("POST", `${url}/copy`, host("acme")),
      call("POST", `${url}/renew`, host("acme")),
      call("GET", `${url}/signers`, host("acme")),
      call("POST", `${url}/send`, host("acme"), sending),
      call("POST", `${url}/take-back`, host("acme"), { version }),
      call("POST", `${url}/sign`, host("acme"), signature),
      call("POST", `${url}/file`, host("acme")),
      call("GET", `${url}/file/preview`, host("acme")),
      call("GET", `${url}/file/download`, host("acme")),
      call("GET", `/api/contracts/clients/${client!.id}/parties`, host("acme")),
      call("POST", "/api/contracts", host("acme"), contractBody(client!.id)),
      asClient(clientCookie, "GET", mine),
      asClient(clientCookie, "POST", `${mine}/sign`, signature),
      asClient(clientCookie, "POST", `${mine}/changes`, { version, note: "Mine now" }),
      asClient(clientCookie, "GET", `${url}/file/preview`),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 404));
    const listed = (await call("GET", "/api/contracts", host("acme"))).json().items;
    expect(listed.map((item: { id: string }) => item.id)).not.toContain(id);
    const offered = (await call("GET", "/api/contracts/clients", host("acme"))).json().items;
    expect(offered.map((item: { id: string }) => item.id)).not.toContain(client!.id);
    const own = (await asClient(clientCookie, "GET", "/api/me/contracts")).json().items;
    expect(own.map((item: { id: string }) => item.id)).not.toContain(id);
    expect((await call("GET", url, host("beta"))).json().version).toBe(version);
  });

  it("can't use, change or delete another agency's template", async () => {
    const url = "/api/contracts/templates";
    const template = (await call("POST", url, host("beta"), templateBody)).json();
    const at = `${url}/${template.id}`;
    const attempts = [
      await call("PUT", at, host("acme"), { ...templateBody, version: 1 }),
      await call("DELETE", at, host("acme"), { confirm: "DELETE" }),
    ];
    expect(attempts.map((res) => res.statusCode)).toEqual([404, 404]);
    expect((await call("GET", url, host("acme"))).json().items).toEqual([]);
    expect((await call("GET", url, host("beta"))).json().items).toHaveLength(1);
  });

  it("answers the same 404 for a malformed id", async () => {
    for (const path of ["/api/contracts/nope", "/api/contracts/nope/file/preview"]) {
      const res = await call("GET", path, host("acme"));
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });
});
