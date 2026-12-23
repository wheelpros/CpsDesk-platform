import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import type { ChildProcess } from "node:child_process";
import { afterAll, beforeAll, expect, it } from "vitest";
import { mcpFixture } from "../api/support/mcp/fixture";
import { signInAs } from "../api/support/people";
import { hostOf } from "../api/support/test-app";
import { ask, start } from "./child";
import { summary, verdict, type Sample } from "./windows";

// Keep windows at 35 seconds or more: connecting the apps counts towards a per-minute limit.
const SECONDS = Number(process.env.LATENCY_SECONDS ?? 300);
const WARM_UP_SECONDS = Math.min(30, SECONDS);
const PORTAL_PER_SECOND = 10;
// Four staff may make 60 calls a minute each. Stay below that, so no call is throttled.
const MCP_PER_SECOND = 3.5;
// Alternate which side goes first, so drift over the run can't favour one of them.
const PAIRS = [
  ["baseline", "mixed"],
  ["mixed", "baseline"],
  ["baseline", "mixed"],
] as const;
const STAFF = ["director", "super_admin", "admin", "account_manager"] as const;
const PORTAL_PATHS = [
  "/api/auth/me",
  "/api/dashboard/my-work",
  "/api/projects?page=1",
  "/api/clients?page=1",
];

const fixture = mcpFixture();
const replicas: ChildProcess[] = [];
const ports: number[] = [];
let portalLoad: ChildProcess;
let mcpLoad: ChildProcess;

beforeAll(async () => {
  const { config } = fixture().portal;
  const env = {
    NODE_ENV: "production",
    DATABASE_URL: config.DATABASE_URL,
    REDIS_URL: config.REDIS_URL,
    BASE_DOMAIN: config.BASE_DOMAIN,
    TWO_STEP_SECRET: randomBytes(32).toString("base64"),
    MCP_PILOT: "true",
    MCP_COOKIE_SECRET: config.MCP_COOKIE_SECRET,
    WEB_URL_TEMPLATE: config.WEB_URL_TEMPLATE,
    TRUST_PROXY: "true",
    RATE_LIMIT_PER_MINUTE: "10000",
  };
  for (let i = 0; i < 2; i++) {
    const { child, hello } = await start("api-process.mjs", env);
    replicas.push(child);
    ports.push((hello as { port: number }).port);
  }
  portalLoad = (await start("load-process.mjs")).child;
  mcpLoad = (await start("load-process.mjs")).child;
});

afterAll(() => {
  portalLoad?.disconnect();
  mcpLoad?.disconnect();
  for (const child of replicas) child.send("stop");
});

const forwarded = {
  host: hostOf("demo"),
  "x-forwarded-proto": "https",
  "x-forwarded-host": hostOf("demo"),
};

// By default an admin can't open the clients list.
const pagesFor = (role: (typeof STAFF)[number]) =>
  PORTAL_PATHS.filter((path) => role !== "admin" || !path.startsWith("/api/clients"));

function portalRequests(cookies: string[]) {
  return cookies.flatMap((cookie, person) =>
    pagesFor(STAFF[person]!).map((path, i) => ({
      name: path,
      port: ports[(person + i) % ports.length],
      path,
      // Replicas run in production mode, where the session cookie carries this prefix.
      headers: { ...forwarded, cookie: `__Host-${cookie}` },
    })),
  );
}

/** A fresh connection per person and app, since an access token lasts 15 minutes. */
async function mcpRequests(cookies: string[]) {
  const requests = [];
  for (const client of ["ChatGPT", "Claude", "ChatGPT", "Claude"] as const) {
    for (const cookie of cookies) {
      const { access_token } = await fixture().tokens(cookie, client);
      requests.push({
        name: "whoami",
        port: ports[requests.length % ports.length],
        path: "/api/mcp",
        method: "POST",
        expect: '"structuredContent"',
        headers: {
          ...forwarded,
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          "mcp-method": "tools/call",
          "mcp-protocol-version": "2026-07-28",
          "mcp-name": "whoami",
          authorization: "Bearer " + access_token,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "whoami",
            arguments: {},
            _meta: {
              "io.modelcontextprotocol/protocolVersion": "2026-07-28",
              "io.modelcontextprotocol/clientInfo": { name: "probe", version: "1" },
              "io.modelcontextprotocol/clientCapabilities": {},
            },
          },
        }),
      });
    }
  }
  return requests;
}

async function measure(portal: object[], mcp: object[] | null, seconds: number) {
  await Promise.all(replicas.map((child) => ask(child, "reset")));
  const [reads, calls] = (await Promise.all([
    ask(portalLoad, { requests: portal, ratePerSecond: PORTAL_PER_SECOND, seconds }),
    mcp && ask(mcpLoad, { requests: mcp, ratePerSecond: MCP_PER_SECOND, seconds }),
  ])) as [Sample[], Sample[] | null];
  const paths = PORTAL_PATHS.map((path) => [
    path,
    summary(reads.filter((sample) => sample.name === path)),
  ]);
  return {
    portal: summary(reads),
    paths: Object.fromEntries(paths),
    mcp: calls && summary(calls),
    replicas: await Promise.all(replicas.map((child) => ask(child, "read"))),
  };
}

it(
  "keeps portal pages fast while connected apps are in use",
  async () => {
    const cookies: string[] = [];
    for (const person of STAFF) cookies.push(await signInAs(fixture().portal.app, person, "demo"));
    const portal = portalRequests(cookies);
    const warmUp = await measure(portal, await mcpRequests(cookies), WARM_UP_SECONDS);
    // Refused requests are quick, so their timings would look like a pass.
    expect(warmUp.portal.failed + warmUp.mcp!.failed).toBe(0);

    const report = [];
    for (const order of PAIRS) {
      const pair: Partial<Record<"baseline" | "mixed", Awaited<ReturnType<typeof measure>>>> = {};
      for (const side of order) {
        const mcp = side === "mixed" ? await mcpRequests(cookies) : null;
        pair[side] = await measure(portal, mcp, SECONDS);
      }
      const { baseline, mixed } = pair as Required<typeof pair>;
      report.push({
        order: order.join(" then "),
        ...verdict(baseline.portal.p95, mixed.portal.p95),
        baseline,
        mixed,
      });
      if (process.env.LATENCY_REPORT)
        writeFileSync(process.env.LATENCY_REPORT, JSON.stringify(report, null, 2));
    }
    console.info(JSON.stringify(report, null, 2));
    for (const { baseline, mixed, withinLimits } of report) {
      expect(baseline.portal.failed + mixed.portal.failed + mixed.mcp!.failed).toBe(0);
      expect(withinLimits).toBe(true);
    }
  },
  (SECONDS * 6 + 600) * 1000,
);
