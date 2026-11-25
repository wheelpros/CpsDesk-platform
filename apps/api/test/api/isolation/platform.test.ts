import { describe, expect, it } from "vitest";
import { hostOf as host, originOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { cookies, call } = agencies;

describe("host to agency", () => {
  it("answers the health check on any host", async () => {
    const res = await call("GET", "/api/health", "localhost");
    expect(res.json()).toEqual({ status: "ok", database: "up" });
  });

  it("brands the shell with the host's agency", async () => {
    const res = await call("GET", "/api/agency", host("beta"));
    expect(res.json()).toMatchObject({ subdomain: "beta", defaultLocale: "ar" });
  });

  it.each(["nobody.cpsdesk.test", "cpsdesk.test", "acme.other.test", "localhost"])(
    "gives %s the same 404 as an unknown page",
    async (hostName) => {
      const res = await call("GET", "/api/clients", hostName);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    },
  );

  it("ignores X-Forwarded-Host unless the proxy is trusted", async () => {
    const res = await agencies.testApp.app.inject({
      method: "GET",
      url: "/api/agency",
      headers: { host: host("acme"), "x-forwarded-host": host("beta") },
    });
    expect(res.json().subdomain).toBe("acme");
  });
});

describe("branding across agencies", () => {
  it("gives each host its own colour and logo", async () => {
    const acme = (await call("GET", "/api/agency", host("acme"))).json();
    const beta = (await call("GET", "/api/agency", host("beta"))).json();
    expect(acme.brand).toMatchObject({
      color: null,
      logoUrl: expect.stringMatching(/^\/api\/agency\/logo\?v=/),
    });
    expect(beta.brand).toEqual({ color: "#0f766e", logoUrl: null, logoDarkUrl: null });
  });

  it("serves a logo only to its own agency's host", async () => {
    const acme = await call("GET", "/api/agency/logo", host("acme"));
    expect(acme.statusCode).toBe(200);
    expect(acme.headers["content-type"]).toBe("image/png");
    expect(acme.rawPayload.subarray(1, 4).toString()).toBe("PNG");
    expect((await call("GET", "/api/agency/logo", host("beta"))).statusCode).toBe(404);
    expect((await call("GET", "/api/agency/logo", "nobody.cpsdesk.test")).statusCode).toBe(404);
  });
});

describe("shell counts across agencies", () => {
  it("won't answer one agency's session on another agency's host", async () => {
    const res = await agencies.testApp.app.inject({
      method: "GET",
      url: "/api/shell/counts",
      headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
    });
    expect(res.statusCode).toBe(401);
  });

  it("answers on the session's own host", async () => {
    expect((await call("GET", "/api/shell/counts", host("acme"))).statusCode).toBe(200);
  });
});

describe("the time zone across agencies", () => {
  const url = "/api/settings/time-zone";

  it("changes only the host's agency, whatever the body says", async () => {
    const before = (await call("GET", url, host("beta"))).json();
    const betaId = (await call("GET", "/api/agency", host("beta"))).json().id;
    const body = { timeZone: "Asia/Tokyo", agencyId: betaId };
    expect((await call("PUT", url, host("acme"), body)).statusCode).toBe(200);
    expect((await call("GET", url, host("acme"))).json().timeZone).toBe("Asia/Tokyo");
    expect((await call("GET", url, host("beta"))).json()).toEqual(before);
  });

  it("won't answer one agency's session on another agency's host", async () => {
    for (const [method, path] of [
      ["GET", url],
      ["PUT", url],
      ["POST", `${url}/detected`],
    ] as const) {
      const res = await agencies.testApp.app.inject({
        method,
        url: path,
        payload: method === "GET" ? undefined : { timeZone: "Asia/Tokyo" },
        headers: { host: host("beta"), origin: originOf("beta"), cookie: cookies.acme },
      });
      expect(res.statusCode).toBe(401);
    }
  });
});
