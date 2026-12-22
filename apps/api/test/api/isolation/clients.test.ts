import { describe, expect, it } from "vitest";
import { hostOf as host, originOf, signIn } from "../support/test-app";
import { uploadLogo } from "../support/company-logo";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

describe("client accounts across agencies", () => {
  it("lists only the host's agency", async () => {
    const acme = await clientsOf("acme");
    const beta = await clientsOf("beta");
    expect(acme.map((c) => c.name)).toEqual(["Blue Dune Cafe", "Northwind Trading"]);
    expect(beta.map((c) => c.name)).not.toContain("Northwind Trading");
  });

  it("never finds another agency's client by search", async () => {
    const res = await call("GET", "/api/clients?search=Falcon", host("acme"));
    expect(res.json()).toMatchObject({ items: [], total: 0 });
  });

  it("returns 404 for another agency's id", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("GET", `/api/clients/${betaClient!.id}`, host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("won't list another agency's client members, nor tell a malformed id apart", async () => {
    const [betaClient] = await clientsOf("beta");
    for (const id of [betaClient!.id, crypto.randomUUID(), "not-a-uuid"]) {
      const res = await call("GET", `/api/clients/${id}/members`, host("acme"));
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });

  it("keeps staff teams inside their agency", async () => {
    const [acmeClient] = await clientsOf("acme");
    const betaClient = (await clientsOf("beta")).find((c) => c.name === "مطاعم الواحة");
    const betaTeam = (
      await call("GET", `/api/clients/${betaClient!.id}/staff`, host("beta"))
    ).json();
    const betaManager = betaTeam.columns[0].members[0].id;
    // Another agency's client, from this host.
    expect(
      (await call("GET", `/api/clients/${betaClient!.id}/staff`, host("acme"))).statusCode,
    ).toBe(404);
    const steal = `/api/clients/${betaClient!.id}/staff/${betaManager}`;
    expect((await call("DELETE", steal, host("acme"))).statusCode).toBe(404);
    // Another agency's person, onto this agency's client.
    const add = await call("POST", `/api/clients/${acmeClient!.id}/staff`, host("acme"), {
      userId: betaManager,
    });
    expect(add.statusCode).toBe(404);
  });

  it("keeps people and owners isolated, including on retired merge routes", async () => {
    const [acmeClient] = await clientsOf("acme");
    const [betaClient] = await clientsOf("beta");
    const betaProfile = (await call("GET", `/api/clients/${betaClient!.id}`, host("beta"))).json();
    const betaOwner = betaProfile.owner.id;
    const beta = `/api/clients/${betaClient!.id}`;
    const acme = `/api/clients/${acmeClient!.id}`;
    expect((await call("DELETE", `${beta}/people/${betaOwner}`, host("acme"))).statusCode).toBe(
      404,
    );
    expect((await call("DELETE", `${acme}/people/${betaOwner}`, host("acme"))).statusCode).toBe(
      404,
    );
    const owner = { personId: betaOwner, confirm: "OWNER" };
    expect((await call("POST", `${acme}/owner`, host("acme"), owner)).statusCode).toBe(404);
    expect(
      (await call("GET", `${acme}/merge-preview?from=${betaClient!.id}`, host("acme"))).statusCode,
    ).toBe(404);
    const merge = { from: betaClient!.id, confirm: "MERGE" };
    expect((await call("POST", `${acme}/merge`, host("acme"), merge)).statusCode).toBe(404);
    expect((await call("GET", beta, host("beta"))).json().owner.id).toBe(betaOwner);
  });

  it("can't edit, note or delete another agency's client", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}`;
    const edit = { company: "Hijacked", phone: "", whatsapp: "", website: "", description: "" };
    expect((await call("PATCH", url, host("acme"), edit)).statusCode).toBe(404);
    expect((await call("PUT", `${url}/note`, host("acme"), { body: "x" })).statusCode).toBe(404);
    const remove = { confirm: "DELETE", ownerEmail: betaClient!.ownerEmail };
    expect((await call("DELETE", url, host("acme"), remove)).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).json().name).toBe(betaClient!.name);
  });

  it("returns 404, not a server error, for a malformed id", async () => {
    const res = await call("GET", "/api/clients/not-a-uuid", host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("invites into the host's agency even when the body names another", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("POST", "/api/clients", host("acme"), {
      company: "Desert Rose",
      ownerName: "Huda",
      ownerEmail: "huda@desert-rose.test",
      agencyId: betaClient!.id,
    });
    expect(res.statusCode).toBe(201);
    expect((await clientsOf("acme")).map((c) => c.name)).toContain("Desert Rose");
    expect((await clientsOf("beta")).map((c) => c.name)).not.toContain("Desert Rose");
  });

  it("validates the body with the shared contract", async () => {
    const res = await call("POST", "/api/clients", host("acme"), {
      company: "   ",
      ownerName: "X",
      ownerEmail: "x@x.test",
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("bad_request");
  });
});

describe("a client's own profile and team across agencies", () => {
  it("won't answer one agency's client on another agency's host", async () => {
    const client = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    for (const [method, url] of [
      ["GET", "/api/me/profile"],
      ["GET", "/api/me/team"],
      ["POST", "/api/me/team/invites"],
      ["DELETE", "/api/me/photo"],
      ["GET", "/api/me/company"],
      ["PATCH", "/api/me/company"],
      ["PUT", "/api/me/company/logo"],
      ["DELETE", "/api/me/company/logo"],
    ] as const) {
      const res = await agencies.testApp.app.inject({
        method,
        url,
        payload: method === "POST" ? { email: "x@beta-side.test" } : undefined,
        headers: { host: host("beta"), origin: originOf("beta"), cookie: client },
      });
      expect(res.statusCode, url).toBe(401);
    }
  });

  it("can't revoke or remove another agency's people from a team", async () => {
    const acmeOwner = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    const betaProfile = (await call("GET", "/api/clients?search=Falcon", host("beta"))).json();
    const betaClient = (
      await call("GET", `/api/clients/${betaProfile.items[0].id}`, host("beta"))
    ).json();
    const betaOwner = betaClient.owner.id;
    for (const url of [`/api/me/team/invites/${betaOwner}`, `/api/me/team/${betaOwner}`]) {
      const res = await agencies.testApp.app.inject({
        method: "DELETE",
        url,
        headers: { host: host("acme"), origin: originOf("acme"), cookie: acmeOwner },
      });
      expect(res.statusCode, url).toBe(404);
    }
  });

  it("never shows a photo on another agency's host", async () => {
    const res = await call("GET", `/api/people/${crypto.randomUUID()}/photo`, host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("answers another agency's company logo, an unknown one and a malformed id alike", async () => {
    const acmeOwner = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    const uploaded = await uploadLogo(agencies.testApp.app, acmeOwner);
    expect(uploaded.statusCode).toBe(200);
    const path = uploaded.json().logoUrl;
    expect((await call("GET", path, host("acme"))).statusCode).toBe(200);
    const refused = await Promise.all(
      [path, `/api/companies/${crypto.randomUUID()}/logo`, "/api/companies/nope/logo"].map((url) =>
        call("GET", url, host("beta")),
      ),
    );
    for (const res of refused) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual(refused[0]!.json());
    }
  });
});
