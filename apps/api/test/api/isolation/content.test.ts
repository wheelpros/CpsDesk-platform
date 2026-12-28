import { describe, expect, it } from "vitest";
import { multipartFile } from "../support/multipart";
import { hostOf as host, originOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call, clientsOf } = agencies;

const post = (clientId: string | null) => ({
  title: "Isolated post",
  clientId,
  platform: "Instagram",
  type: "social",
  shape: "square",
  caption: "<p>Hello</p>",
  link: null,
  priority: "medium",
  dueDate: null,
  notes: null,
  date: null,
  time: null,
  publishNow: false,
  teammates: [],
});

async function betaPost() {
  const [betaClient] = await clientsOf("beta");
  const res = await call("POST", "/api/content", host("beta"), post(betaClient!.id));
  return res.json().id as string;
}

describe("content across agencies", () => {
  it("never lists, opens, edits, answers or deletes another agency's post", async () => {
    const id = await betaPost();
    const acme = (await call("GET", "/api/content", host("acme"))).json();
    expect(acme.items.map((p: { id: string }) => p.id)).not.toContain(id);
    const one = `/api/content/${id}`;
    for (const [method, url, payload] of [
      ["GET", one, undefined],
      ["PATCH", one, { ...post(null), version: 1 }],
      ["PUT", `${one}/my-part`, { status: "done", workNote: null }],
      ["PUT", `${one}/my-status`, { status: "done" }],
      ["PUT", `${one}/my-estimate`, { estimateMinutes: 30 }],
      ["PUT", `${one}/my-note`, { workNote: "From another agency" }],
      ["POST", `${one}/approval`, { note: null }],
      ["DELETE", `${one}/approval`, undefined],
      ["DELETE", `${one}/files/${crypto.randomUUID()}`, undefined],
      ["DELETE", one, { confirm: "DELETE" }],
    ] as const) {
      expect((await call(method, url, host("acme"), payload)).statusCode, `${method} ${url}`).toBe(
        404,
      );
    }
    expect((await call("GET", one, host("beta"))).json().title).toBe("Isolated post");
  });

  it("answers a malformed id as it answers an unknown one", async () => {
    expect((await call("GET", "/api/content/not-an-id", host("acme"))).statusCode).toBe(404);
    expect(
      (await call("GET", `/api/content/${crypto.randomUUID()}`, host("acme"))).statusCode,
    ).toBe(404);
  });

  it("can't write for another agency's client or put its people on a post", async () => {
    const [betaClient] = await clientsOf("beta");
    const [acmeClient] = await clientsOf("acme");
    expect(
      (await call("POST", "/api/content", host("acme"), post(betaClient!.id))).statusCode,
    ).toBe(404);
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const smuggled = { ...post(acmeClient!.id), teammates: [{ userId: betaDirector }] };
    expect((await call("POST", "/api/content", host("acme"), smuggled)).statusCode).toBe(400);
    const options = (await call("GET", "/api/content/options", host("acme"))).json();
    expect(options.clients.map((c: { id: string }) => c.id)).not.toContain(betaClient!.id);
  });

  it("never uploads to or serves another agency's files", async () => {
    const id = await betaPost();
    const pdf = multipartFile("file", {
      name: "b.pdf",
      type: "application/pdf",
      content: Buffer.from("%PDF-1.7 beta"),
    });
    const send = (subdomain: string) =>
      agencies.testApp.app.inject({
        method: "POST",
        url: `/api/content/${id}/files?kind=client`,
        payload: pdf.payload,
        headers: {
          host: host(subdomain),
          origin: originOf(subdomain),
          cookie: cookies[subdomain]!,
          "content-type": pdf.contentType,
        },
      });
    const fileId = (await send("beta")).json().clientFiles[0].id as string;
    expect((await send("acme")).statusCode).toBe(404);
    expect((await call("GET", `/api/content/files/${fileId}`, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", `/api/content/files/${fileId}`, host("beta"))).statusCode).toBe(200);
  });

  it("never shows another agency's client profile content", async () => {
    const [betaClient] = await clientsOf("beta");
    const url = `/api/clients/${betaClient!.id}/content`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});
