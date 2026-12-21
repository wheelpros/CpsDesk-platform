import { allowed } from "./rate.js";
import { mcp } from "./mcp.js";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { ZodError } from "zod";
import type { Pool } from "pg";
import type { Redis } from "ioredis";
import { Connections } from "./connection.repository.js";
import { oauth } from "./oauth.js";
import { Portal } from "./portal.js";
import { page, styles } from "./pages.js";
import { origin } from "./profiles.js";
import { Registry } from "./registry.repository.js";
import { send, type Remote } from "./transport.js";
import { Tickets, Vault } from "./vault.js";

export function server(options: {
  pool: Pool;
  redis: Redis;
  key: string;
  remote?: Remote;
  challenge?: string;
  trustedProxy?: string;
  oauthTimeout?: number;
}) {
  const { pool, redis, key, remote = send } = options;
  const vault = new Vault(key);
  const tickets = new Tickets(redis, vault);
  const registry = new Registry(pool);
  const portal = new Portal(remote);
  const connections = new Connections(pool, vault, portal.renew.bind(portal));
  const app = Fastify({
    trustProxy: options.trustedProxy ?? false,
    logger: false,
    bodyLimit: 65536,
    requestTimeout: 10000,
  });
  app.register(cookie);
  app.addHook("onReady", async () => {
    await registry.ready();
  });
  let sweeping = false;
  const cleanup = setInterval(
    async () => {
      if (sweeping) return;
      sweeping = true;
      try {
        await connections.prune();
      } catch {
        console.error("Gateway credential cleanup unavailable");
      } finally {
        sweeping = false;
      }
    },
    15 * 60 * 1000,
  );
  cleanup.unref();
  app.addHook("onClose", async () => {
    clearInterval(cleanup);
  });
  app.setErrorHandler((error, _, reply) => {
    if (reply.sent) return;
    const bad =
      error instanceof ZodError ||
      (error instanceof Error && "statusCode" in error && Number(error.statusCode) < 500);
    return reply
      .code(bad ? 400 : 503)
      .send({ error: bad ? "invalid_request" : "temporarily_unavailable" });
  });
  app.setNotFoundHandler((_, reply) => reply.code(404).send({ error: "not_found" }));
  app.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string", bodyLimit: 16384 },
    (_req, data, done) => {
      const params = new URLSearchParams(String(data));
      if (new Set(params.keys()).size !== params.size) return done(new ZodError([]));
      done(null, Object.fromEntries(params));
    },
  );
  app.addHook("onRequest", async (req, reply) => {
    reply.headers({
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "content-security-policy":
        "default-src 'none'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'",
    });
    if (req.routeOptions.url === "/health") return;
    if ("https://" + req.headers.host !== origin)
      return reply.code(400).send({ error: "invalid_request" });
    if (req.routeOptions.url?.startsWith("/oauth/")) {
      const timer = setTimeout(() => {
        if (!reply.sent) reply.code(503).send({ error: "temporarily_unavailable" });
      }, options.oauthTimeout ?? 8500);
      timer.unref();
      reply.raw.once("close", () => clearTimeout(timer));
      reply.raw.once("finish", () => clearTimeout(timer));
      if (
        req.method === "POST" &&
        !/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers["content-type"] ?? "")
      )
        return reply.code(415).send({ error: "invalid_request" });
    }
  });
  app.addHook("onRequest", async (req, reply) => {
    const route = req.routeOptions.url;
    if (route === "/health" || route === "/connect.css" || !route) return;
    const group = route === "/mcp" ? "mcp" : route.startsWith("/oauth/") ? "oauth" : "public";
    if (
      !(await allowed(redis, group, req.ip, group === "mcp" ? 300 : group === "oauth" ? 90 : 180))
    )
      return reply.code(429).header("retry-after", "60").send({ error: "rate_limited" });
  });
  app.get("/health", async (_, reply) => {
    try {
      await Promise.all([registry.ready(), redis.ping()]);
      return { status: "ok" };
    } catch {
      return reply.code(503).send({ status: "unavailable" });
    }
  });
  mcp(app, connections, redis, remote);
  app.get("/connect.css", async (_, reply) => reply.type("text/css").send(styles));
  app.get("/", async (req, reply) =>
    reply.type("text/html").send(page(req.headers["accept-language"])),
  );
  app.get("/.well-known/openai-apps-challenge", async (_, reply) =>
    options.challenge ? reply.type("text/plain").send(options.challenge) : reply.callNotFound(),
  );
  oauth(app, { tickets, registry, connections, portal, remote });
  return app;
}
