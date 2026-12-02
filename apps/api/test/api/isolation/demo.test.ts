import { describe, expect, it } from "vitest";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies({ demo: true });
const { call } = agencies;

const accountsOf = async (subdomain: string): Promise<{ id: string; email: string }[]> =>
  (await call("GET", "/api/demo/accounts", host(subdomain))).json();

describe("demo account switching across agencies", () => {
  it("lists only the host agency's accounts", async () => {
    const acme = await accountsOf("acme");
    const beta = await accountsOf("beta");
    expect(acme.length).toBeGreaterThan(0);
    const betaIds = new Set(beta.map((a) => a.id));
    expect(acme.some((a) => betaIds.has(a.id))).toBe(false);
  });

  it("can't switch into another agency's account", async () => {
    const [betaDirector] = await accountsOf("beta");
    const res = await call("POST", "/api/demo/accounts/switch", host("acme"), {
      userId: betaDirector!.id,
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
  });
});
