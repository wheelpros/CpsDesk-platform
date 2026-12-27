/*
 * The real gateway over throwaway stores, with scripted portals and directories behind it.
 * Import it from "@cpsdesk/connect/testing" in test code only.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import { RedisContainer } from "@testcontainers/redis";
import { Redis } from "ioredis";
import { database } from "./database.js";
import { server } from "../server.js";
import { Registry } from "../companies/registry.repository.js";
import { clients, origin, resource, documentFor, scopes } from "../oauth/profiles.js";
import type { App } from "../connections/connection.repository.js";
import { digest, nonce } from "../connections/vault.js";
import type { Remote } from "../portal/transport.js";

const json = (body: unknown, status = 200) => ({
  status,
  body: Readable.from([JSON.stringify(body)]),
  type: "application/json",
});
export const host = "mcp.cpsdesk.com";
const form = { host, origin, "content-type": "application/x-www-form-urlencoded" };

/** Where the callback's hand-off page sends the browser. */
export function handoffTarget(html: string) {
  const target = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
  assert.ok(target, html);
  return new URL(target.replaceAll("&#38;", "&"));
}

export type Gateway = Awaited<ReturnType<typeof startGateway>>;

export async function startGateway() {
  const seen: string[] = [];
  const state: {
    override?: Remote;
    approve?: (destination: URL) => Promise<string>;
    /** What the scripted portals advertise and grant. */
    advertised: string[];
    granted: string;
  } = { advertised: ["whoami", "work:read"], granted: "whoami" };
  const upstream: Remote = async (url, signal, post) => {
    seen.push(url.href);
    if (state.override) return state.override(url, signal, post);
    for (const app of ["claude", "chatgpt"] as const) {
      const profile = clients[app];
      if (url.href === profile.id)
        return json({
          ...documentFor(app),
          client_id: profile.id,
          redirect_uris: [profile.redirect],
        });
    }
    const base = url.origin;
    if (url.pathname === "/.well-known/oauth-authorization-server")
      return json({
        issuer: base,
        authorization_endpoint: base + "/api/oauth/authorize",
        token_endpoint: base + "/api/oauth/token",
        client_id_metadata_document_supported: true,
        scopes_supported: state.advertised,
      });
    if (url.pathname === "/api/oauth/token") {
      const body = new URLSearchParams(post?.body.toString());
      if (body.get("resource") !== base + "/api/mcp") throw Error();
      if (body.has("refresh_token") && body.get("refresh_token") !== "refresh-" + url.hostname)
        return json({ error: "invalid_grant" }, 400);
      return json({
        token_type: "Bearer",
        expires_in: 900,
        access_token: "portal-" + url.hostname,
        refresh_token: "refresh-" + url.hostname,
        scope: state.granted,
      });
    }
    if (url.pathname === "/api/oauth/revoke") return json({});
    if (
      url.pathname === "/api/mcp" &&
      post?.headers.authorization === "Bearer portal-" + url.hostname
    )
      return json({ company: url.hostname });
    return json({}, 401);
  };
  const key = randomBytes(32).toString("base64");
  const db = await database();
  const cache = await new RedisContainer("redis:8-alpine").start();
  const redis = new Redis(cache.getConnectionUrl());
  const registry = new Registry(db.owner);
  for (const slug of ["alpha", "beta"])
    await registry.manage(["add", slug, slug + ".example", slug]);
  const web = server({ pool: db.pool, redis, key, remote: upstream, challenge: "fixture-proof" });
  const post = (url: string, values: Record<string, string>, cookie = "") =>
    web.inject({
      url,
      method: "POST",
      headers: { ...form, cookie },
      payload: new URLSearchParams(values).toString(),
    });
  async function choose(app: App, company: string) {
    const verifier = nonce();
    const params = new URLSearchParams({
      response_type: "code",
      resource,
      client_id: clients[app].id,
      redirect_uri: clients[app].redirect,
      code_challenge_method: "S256",
      code_challenge: digest(verifier),
      scope: scopes.join(" "),
      state: "original",
    });
    const start = await web.inject({ url: "/oauth/authorize?" + params, headers: { host } });
    assert.equal(start.statusCode, 200);
    const ticket = start.body.match(/name="ticket" value="([^"]+)"/)![1]!;
    const selected = await post(
      "/oauth/company",
      { ticket, company },
      start.headers["set-cookie"]!.toString().split(";")[0],
    );
    return { verifier, selected };
  }
  async function approval(destination: URL) {
    return state.approve ? state.approve(destination) : "company-code";
  }
  async function redirect(app: App, company: string) {
    const { verifier, selected } = await choose(app, company);
    assert.equal(selected.statusCode, 303, selected.body);
    const destination = new URL(String(selected.headers.location));
    assert.equal(destination.host, company);
    const state = destination.searchParams.get("state")!;
    const cookie = selected.cookies.find((c) => c.name.endsWith(state))!;
    const callback = new URL(destination.searchParams.get("redirect_uri")!);
    callback.search = new URLSearchParams({
      iss: destination.origin,
      state,
      code: await approval(destination),
    }).toString();
    return { verifier, callback, headers: { host, cookie: cookie.name + "=" + cookie.value } };
  }
  async function authorize(app: App, company: string) {
    const { verifier, callback, headers } = await redirect(app, company);
    const done = await web.inject({ url: callback.pathname + callback.search, headers });
    assert.equal(done.statusCode, 200, done.body);
    const back = handoffTarget(done.body);
    assert.equal(back.origin + back.pathname, clients[app].redirect);
    assert.equal(back.searchParams.get("iss"), origin);
    assert.equal(back.searchParams.get("state"), "original");
    return {
      client_id: clients[app].id,
      resource,
      grant_type: "authorization_code",
      redirect_uri: clients[app].redirect,
      code: back.searchParams.get("code")!,
      code_verifier: verifier,
    };
  }
  const token = (fields: Record<string, string>) => post("/oauth/token", fields);
  async function login(app: App, company: string) {
    const pair = await token(await authorize(app, company));
    assert.equal(pair.statusCode, 200, pair.body);
    return pair.json<{ access_token: string; refresh_token: string; scope: string }>();
  }
  return {
    web,
    seen,
    state,
    post,
    choose,
    redirect,
    authorize,
    login,
    token,
    registry,
    pool: db.pool,
    redis,
    key,
    close: async () => {
      await web.close();
      redis.disconnect();
      await cache.stop();
      await db.close();
    },
  };
}
