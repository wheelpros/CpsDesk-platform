import { expect, it } from "vitest";
import { handoffTarget, host } from "../../src/testing/gateway.js";
import { fixture } from "../fixture.js";
import { clients, resource, origin } from "../../src/oauth/profiles.js";
import { nonce } from "../../src/connections/vault.js";
import { server } from "../../src/server.js";

const context = fixture();
it("serves discovery and the exact plain text domain challenge", async () => {
  const { web } = context();
  const get = (url: string) => web.inject({ url, headers: { host } });
  expect((await get("/.well-known/oauth-protected-resource/mcp")).json()).toMatchObject({
    resource,
    authorization_servers: [origin],
  });
  expect((await get("/.well-known/oauth-authorization-server")).json()).toMatchObject({
    client_id_metadata_document_supported: true,
    token_endpoint_auth_methods_supported: ["none"],
  });
  expect((await get("/oauth/chatgpt.json")).json().redirect_uris).toEqual([
    origin + "/oauth/callback/chatgpt",
  ]);
  const challenge = await get("/.well-known/openai-apps-challenge");
  expect(challenge.headers["content-type"]).toContain("text/plain");
  expect(challenge.body).toBe("fixture-proof");
});
it("lets same-origin forms send their origin while keeping codes out of other sites", async () => {
  const { web, post } = context();
  const health = await web.inject({ url: "/health" });
  expect(health.headers["referrer-policy"]).toBe("same-origin");
  const forged = await web.inject({
    url: "/oauth/company",
    method: "POST",
    headers: { host, origin: "null", "content-type": "application/x-www-form-urlencoded" },
    payload: "ticket=x&company=alpha.example",
  });
  expect(forged.statusCode).toBe(400);
  expect((await post("/oauth/company", { ticket: "x", company: "alpha.example" })).statusCode).toBe(
    400,
  );
});
it("rejects unknown companies without a network request to the submitted host", async () => {
  const { choose, seen } = context();
  const pages = new Set<string>();
  for (const host of ["unknown.example", "127.0.0.1", "alpha.example@unknown.example", "alpha"]) {
    const { selected } = await choose("claude", host);
    expect(selected.statusCode).toBe(400);
    expect(selected.body).toContain('role="alert"');
    expect(seen.some((url) => url.includes(host))).toBe(false);
    pages.add(selected.body.replace(/name="ticket" value="[^"]+"/, ""));
  }
  expect(pages.size).toBe(1);
});
it("continues to the enrolled portal from a pasted address", async () => {
  const { choose } = context();
  const { selected } = await choose("claude", "https://ALPHA.example:443/en/login?next=/");
  expect(selected.statusCode).toBe(303);
  expect(new URL(String(selected.headers.location)).origin).toBe("https://alpha.example");
});
it("binds the callback to the issuer, browser, app and one-time state", async () => {
  const { web, redirect } = context();
  const { callback, headers } = await redirect("chatgpt", "alpha.example");
  const url = callback.pathname + callback.search;
  expect((await web.inject({ url, headers: { host } })).statusCode).toBe(400);
  expect(
    (await web.inject({ url: url.replace("alpha.example", "beta.example"), headers })).statusCode,
  ).toBe(400);
  expect((await web.inject({ url, headers })).statusCode).toBe(400);
  const next = await redirect("claude", "alpha.example");
  expect(
    (
      await web.inject({
        url: "/oauth/callback/chatgpt" + next.callback.search,
        headers: next.headers,
      })
    ).statusCode,
  ).toBe(400);
});
it("hands a refusal back to the app with a page that leaks nothing in referrers", async () => {
  const { web, redirect } = context();
  const { callback, headers } = await redirect("claude", "alpha.example");
  callback.searchParams.delete("code");
  callback.searchParams.set("error", "access_denied");
  const done = await web.inject({
    url: callback.pathname + callback.search,
    headers: { ...headers, "accept-language": "ar" },
  });
  expect(done.statusCode).toBe(200);
  expect(done.headers["referrer-policy"]).toBe("no-referrer");
  expect(done.headers["cache-control"]).toBe("no-store");
  expect(done.body).toContain('lang="ar" dir="rtl"');
  expect(done.body).not.toContain("<script");
  const back = handoffTarget(done.body);
  expect(back.origin + back.pathname).toBe(clients.claude.redirect);
  expect(back.searchParams.get("error")).toBe("access_denied");
  expect(back.searchParams.get("state")).toBe("original");
  expect(done.body).toContain('<a href="' + back.href.replaceAll("&", "&#38;") + '"');
});
it.each(["claude", "chatgpt"] as const)(
  "redeems %s only once with correct PKCE, client and resource",
  async (app) => {
    const { authorize, token, post } = context();
    const proof = await authorize(app, "alpha.example");
    expect((await token({ ...proof, resource: "https://beta.example/api/mcp" })).statusCode).toBe(
      400,
    );
    expect((await token({ ...proof, code_verifier: nonce() })).json().error).toBe("invalid_grant");
    expect((await token(proof)).statusCode).toBe(400);
    const valid = await authorize(app, "beta.example");
    const result = await token(valid);
    expect(result.statusCode, result.body).toBe(200);
    expect(result.body).not.toContain("portal-beta");
    expect(result.json().scope).toBe("whoami");
    expect((await token(valid)).statusCode).toBe(400);
    const refresh = {
      grant_type: "refresh_token",
      client_id: clients[app].id,
      refresh_token: result.json().refresh_token,
    };
    expect(
      (await token({ ...refresh, client_id: clients[app === "claude" ? "chatgpt" : "claude"].id }))
        .statusCode,
    ).toBe(400);
    const rotated = await token(refresh);
    expect(rotated.statusCode).toBe(200);
    expect(rotated.json().refresh_token).not.toBe(refresh.refresh_token);
    await post("/oauth/revoke", {
      client_id: refresh.client_id,
      token: rotated.json().access_token,
    });
    expect(
      (await token({ ...refresh, refresh_token: rotated.json().refresh_token })).json().error,
    ).toBe("invalid_grant");
  },
);
it("bounds an unresponsive identity service below the 10 second budget", async () => {
  const { pool, redis, key } = context();
  const web = server({
    pool,
    redis,
    key,
    remote: async () => new Promise(() => {}),
  });
  const query = new URLSearchParams({
    client_id: clients.claude.id,
    response_type: "code",
    redirect_uri: clients.claude.redirect,
    resource,
    code_challenge_method: "S256",
    code_challenge: nonce(),
    state: "test",
  });
  await web.ready();
  const before = performance.now();
  const result = await web.inject({ url: "/oauth/authorize?" + query, headers: { host } });
  expect(result.statusCode).toBe(503);
  const elapsed = performance.now() - before;
  expect(elapsed).toBeGreaterThanOrEqual(8400);
  expect(elapsed).toBeLessThan(10000);
  await web.close();
});
