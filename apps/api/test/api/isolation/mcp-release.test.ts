import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { clientId } from "../support/mcp/oauth/issuer";
import { allowApps } from "../support/mcp/policy";
import { staticGrant } from "../support/mcp/static-grant";
import { replica } from "../support/mcp/replica";
import { invoke } from "../support/mcp/requests";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

const scripts = resolve(__dirname, "../../../../../scripts");
const serverPath = "/.well-known/oauth-authorization-server";
const rootPath = "/.well-known/oauth-protected-resource";
const scopedPath = rootPath + "/api/mcp";
const issuer = "https://" + hostOf("acme");
const control = "https://" + hostOf("beta");
type Send = Awaited<ReturnType<typeof replica>>["fetch"];

let portal: TestApp;
let cookie: string;
let prior: Awaited<ReturnType<typeof staticGrant>>;
beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true });
  cookie = await signIn(portal.app, "acme");
  await allowApps(portal, [clientId], "acme");
  const original = await replica(portal);
  try {
    prior = await staticGrant(original, "acme", cookie);
  } finally {
    await original.close();
  }
});
afterAll(async () => {
  await portal?.close();
});

async function json(reply: Promise<Response>) {
  const response = await reply;
  expect(response.headers.get("content-type")).toContain("application/json");
  return { status: response.status, body: await response.json() };
}

function hasHtml(response: Response) {
  return response.headers.get("content-type")?.toLowerCase().includes("html") ?? false;
}

async function closed(send: Send, host: string) {
  const responses = await Promise.all([
    send(host + serverPath),
    send(host + rootPath),
    send(host + scopedPath),
    send(host + "/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }),
    send(host + "/api/oauth/authorize"),
  ]);
  const [server, root, scoped, post, authorize] = responses.map((response) => response.status);
  const html = responses.some(hasHtml);
  return { server, root, scoped, post, authorize, html };
}

async function disabled(server: Awaited<ReturnType<typeof replica>>) {
  const send = server.fetch;
  const routes = await closed(send, issuer);
  const headers = { cookie };
  const form = (path: string, body: string) =>
    send(issuer + path, {
      method: "POST",
      headers: { ...headers, origin: issuer, "content-type": "application/x-www-form-urlencoded" },
      body,
    });
  const replies = await Promise.all([
    form("/api/oauth/token", "grant_type=authorization_code"),
    form("/api/oauth/revoke", "token=fixture"),
    send(issuer + "/api/oauth/connect/fixture", { headers }),
    send(issuer + "/api/settings/connected-apps", { headers }),
    prior.call(server),
    prior.refresh(server),
  ]);
  const [token, revoke, consent, management, oldBearer, refresh] = replies.map((r) => r.status);
  return {
    ...routes,
    html: routes.html || replies.some(hasHtml),
    token,
    revoke,
    consent,
    management,
    oldBearer,
    refresh,
  };
}

async function enabled(send: Send) {
  const post = await invoke(send, "", { host: "acme" });
  const badOrigin = await invoke(send, "", { host: "acme", headers: { origin: control } });
  return {
    server: await json(send(issuer + serverPath)),
    root: await json(send(issuer + rootPath)),
    scoped: await json(send(issuer + scopedPath)),
    post: post.status,
    challenge: post.headers.get("www-authenticate"),
    get: (await send(issuer + "/api/mcp")).status,
    badOrigin: badOrigin.status,
  };
}

it.each(["off", "static", "cimd"])(
  "checks loopback responses with the %s release profile",
  async (mode) => {
    // Artifact and store aliases are synthetic. Only HTTP observations come from running replicas.
    const manifest = JSON.parse(readFileSync(join(scripts, "fixtures/mcp-manifest.json"), "utf8"));
    const pilot = mode !== "off";
    const cimd = mode === "cimd";
    Object.assign(manifest.release, { pilot, cimd });
    const config = {
      ...portal.config,
      MCP_PILOT: pilot,
      MCP_OAUTH_CIMD: cimd,
      MCP_AGENCIES: ["acme"],
    };
    const rows = [];
    for (const target of manifest.targets) {
      const server = await replica({ ...portal, config });
      try {
        const { fetch: send } = server;
        expect((await send(issuer + "/api/auth/me", { headers: { cookie } })).status).toBe(200);
        rows.push({
          target,
          issuer,
          release: manifest.release,
          health: await json(send(issuer + "/api/health")),
          routes: pilot ? await enabled(send) : await disabled(server),
          control: { issuer: control, ...(await closed(send, control)) },
        });
      } finally {
        await server.close();
      }
    }
    const folder = mkdtempSync(join(tmpdir(), "mcp-release-"));
    const file = join(folder, "manifest.json");
    writeFileSync(file, JSON.stringify(manifest));
    try {
      const check = spawnSync(
        process.execPath,
        [join(scripts, "mcp-readiness.mjs"), "fleet", file],
        {
          input: JSON.stringify(rows),
          encoding: "utf8",
        },
      );
      expect(check.status, check.stderr).toBe(0);
    } finally {
      unlinkSync(file);
      rmdirSync(folder);
    }
  },
);
