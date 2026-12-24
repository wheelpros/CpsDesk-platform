import { afterEach, expect, it } from "vitest";
import { ACCESS_SCOPES } from "@cpsdesk/contracts";
import { host } from "../../src/testing/gateway.js";
import { fixture } from "../fixture.js";
import { clients } from "../../src/oauth/profiles.js";

const context = fixture();
const every = ["whoami", ...ACCESS_SCOPES];
afterEach(() => {
  context().state.advertised = ["whoami", "work:read"];
  context().state.granted = "whoami";
});

async function requested(company: string) {
  const { selected } = await context().choose("claude", company);
  expect(selected.statusCode, selected.body).toBe(303);
  const destination = new URL(String(selected.headers.location));
  return { destination, scope: destination.searchParams.get("scope")!.split(" ") };
}

it("offers every area a portal can release", async () => {
  const { web } = context();
  for (const path of ["oauth-authorization-server", "oauth-protected-resource/mcp"]) {
    const found = await web.inject({ url: "/.well-known/" + path, headers: { host } });
    expect(found.json().scopes_supported).toEqual(every);
  }
});

it("asks a portal only for the areas it advertises, whatever the app wants", async () => {
  expect((await requested("alpha.example")).scope).toEqual(["whoami", "work:read"]);
  context().state.advertised = ["whoami", "staff:write", "unknown:write"];
  expect((await requested("alpha.example")).scope).toEqual(["whoami", "staff:write"]);
});

it("carries every area within ordinary request limits", async () => {
  context().state.advertised = [...every].reverse();
  const { destination, scope } = await requested("alpha.example");
  expect(scope).toEqual(every);
  // Proxies commonly stop at 8 KiB for a request line or a header.
  expect(destination.href.length).toBeLessThan(4096);
  const challenged = await context().web.inject({ url: "/mcp", headers: { host } });
  expect(String(challenged.headers["www-authenticate"]).length).toBeLessThan(4096);
});

it("refuses an area nobody knows", async () => {
  const { web } = context();
  const query = new URLSearchParams({
    client_id: clients.claude.id,
    response_type: "code",
    redirect_uri: clients.claude.redirect,
    resource: "https://mcp.cpsdesk.com/mcp",
    code_challenge_method: "S256",
    code_challenge: "a".repeat(43),
    state: "test",
    scope: "whoami everything:write",
  });
  const refused = await web.inject({ url: "/oauth/authorize?" + query, headers: { host } });
  expect(refused.statusCode).toBe(302);
  expect(new URL(String(refused.headers.location)).searchParams.get("error")).toBe("invalid_scope");
});

it("refuses a grant with an area that was never requested", async () => {
  const { redirect, web, state } = context();
  state.granted = "whoami work:read staff:write";
  const { callback, headers } = await redirect("claude", "alpha.example");
  const done = await web.inject({ url: callback.pathname + callback.search, headers });
  expect(done.statusCode).toBe(503);
  expect(done.body).not.toContain("code=");
});

it("keeps an earlier connection on the areas it was approved with", async () => {
  const { login, state, token } = context();
  state.granted = "whoami work:read";
  const before = await login("claude", "beta.example");
  expect(before.scope).toBe("whoami work:read");

  // The portal switches more areas on afterwards.
  state.advertised = every;
  const refresh = (refresh_token: string) =>
    token({ client_id: clients.claude.id, grant_type: "refresh_token", refresh_token });
  const renewed = await refresh(before.refresh_token);
  expect(renewed.statusCode, renewed.body).toBe(200);
  expect(renewed.json().scope).toBe("whoami work:read");

  // Even a portal that answers with more can't widen it.
  state.granted = every.join(" ");
  expect((await refresh(renewed.json().refresh_token)).statusCode).toBe(503);
  state.granted = "whoami work:read";
  const again = await refresh(renewed.json().refresh_token);
  expect(again.statusCode, again.body).toBe(200);
  expect(again.json().scope).toBe("whoami work:read");
});
