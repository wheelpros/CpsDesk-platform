import { describe, expect, it } from "vitest";
import { EVERYONE, people, PRIVATE, uploader } from "../support/library-fixtures";
import { hostOf as host, originOf, signIn } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call, clientsOf } = agencies;

describe("the Files library across agencies", () => {
  it("never opens, changes or shares another agency's file or folder", async () => {
    const beta = uploader(agencies.testApp, "beta");
    const file = await beta.upload(cookies.beta!, { name: "سري.pdf", team: EVERYONE });
    const folder = (
      await call("POST", "/api/library/folders", host("beta"), { name: "مجلد" })
    ).json();
    const [betaClient] = await clientsOf("beta");
    const url = `/api/library/files/${file.id}`;
    const audience = { team: PRIVATE, clientIds: [] };
    const tries = [
      call("GET", `${url}/preview`, host("acme")),
      call("GET", `${url}/download`, host("acme")),
      call("PATCH", url, host("acme"), { name: "taken.pdf" }),
      call("DELETE", url, host("acme"), { confirm: "DELETE" }),
      call("PUT", `${url}/audience`, host("acme"), audience),
      call("DELETE", `${url}/shares/${betaClient!.id}`, host("acme")),
      call("PATCH", `/api/library/folders/${folder.id}`, host("acme"), { name: "taken" }),
      call("DELETE", `/api/library/folders/${folder.id}`, host("acme")),
      call("GET", `/api/clients/${betaClient!.id}/files`, host("acme")),
      call("POST", "/api/library/shares", host("acme"), {
        fileIds: [file.id],
        clientIds: [betaClient!.id],
      }),
    ];
    for (const res of await Promise.all(tries)) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    const acmeFiles = (await call("GET", "/api/library/files", host("acme"))).json().items;
    expect(acmeFiles.map((item: { id: string }) => item.id)).not.toContain(file.id);
    const acmeFolders = (await call("GET", "/api/library/folders", host("acme"))).json().items;
    expect(acmeFolders).toEqual([]);
    expect((await call("GET", `${url}/preview`, host("beta"))).statusCode).toBe(200);
  });

  it("never offers, or accepts, another agency's people, clients or folders", async () => {
    const [betaClient] = await clientsOf("beta");
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const folder = (
      await call("POST", "/api/library/folders", host("beta"), { name: "آخر" })
    ).json();
    const options = (await call("GET", "/api/library/audience-options", host("acme"))).json();
    const offered = [...options.people, ...options.clients].map((o: { id: string }) => o.id);
    expect(offered).not.toContain(betaDirector);
    expect(offered).not.toContain(betaClient!.id);
    const acme = uploader(agencies.testApp, "acme");
    const named = await acme.send(cookies.acme!, { team: people(betaDirector) });
    expect(named.statusCode).toBe(400);
    expect((await acme.send(cookies.acme!, { folderId: folder.id })).statusCode).toBe(404);
    const mine = await acme.upload(cookies.acme!, { name: "acme.pdf" });
    const cross = await call("PUT", `/api/library/files/${mine.id}/audience`, host("acme"), {
      team: PRIVATE,
      clientIds: [betaClient!.id],
    });
    expect(cross.statusCode).toBe(404);
  });

  it("never shows a client another agency's shared files", async () => {
    const beta = uploader(agencies.testApp, "beta");
    const file = await beta.upload(cookies.beta!, { name: "للعميل.pdf" });
    const [betaClient] = await clientsOf("beta");
    await call("PUT", `/api/library/files/${file.id}/audience`, host("beta"), {
      team: PRIVATE,
      clientIds: [betaClient!.id],
    });
    const acmeClient = await signIn(agencies.testApp.app, "acme", undefined, "client@acme.test");
    const asClient = (method: "GET" | "POST", url: string) =>
      agencies.testApp.app.inject({
        method,
        url,
        headers: { host: host("acme"), origin: originOf("acme"), cookie: acmeClient },
      });
    const shared = (await asClient("GET", "/api/library/shared")).json().items;
    expect(shared.map((item: { id: string }) => item.id)).not.toContain(file.id);
    expect((await asClient("POST", `/api/library/shared/${file.id}/seen`)).statusCode).toBe(404);
    expect((await asClient("GET", `/api/library/files/${file.id}/preview`)).statusCode).toBe(404);
  });
});
