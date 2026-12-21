import type { FastifyInstance, FastifyReply } from "fastify";
import { readNames, changeNames } from "@cpsdesk/contracts";
import type { Redis } from "ioredis";
import type { Connections } from "./connections/connection.repository.js";
import { allowed, limits } from "./rate.js";
import { origin, scopes } from "./oauth/profiles.js";
import type { Remote } from "./portal/transport.js";

const protocolHeaders = [
  "accept",
  "content-type",
  "mcp-method",
  "mcp-name",
  "mcp-protocol-version",
];
const tools = new Set<string>([...readNames, ...changeNames, "whoami", "confirm_change"]);
function challenge(reply: FastifyReply) {
  const info =
    'Bearer resource_metadata="' +
    origin +
    '/.well-known/oauth-protected-resource/mcp", scope="' +
    scopes.join(" ") +
    '"';
  return reply.header("www-authenticate", info).code(401).send();
}

export function mcp(app: FastifyInstance, connections: Connections, redis: Redis, remote: Remote) {
  // Preserve the MCP byte stream, including protocol metadata and JSON-RPC IDs.
  app.removeContentTypeParser("application/json");
  app.addContentTypeParser("application/json", { parseAs: "buffer" }, (_, bytes, done) =>
    done(null, bytes),
  );
  app.get("/mcp", { config: { rateLimit: limits.mcp } }, async (req, reply) =>
    req.headers.authorization ? reply.header("allow", "POST").code(405).send() : challenge(reply),
  );
  app.post("/mcp", { config: { rateLimit: limits.mcp } }, async (req, reply) => {
    const start = Date.now();
    if (req.headers.origin && req.headers.origin !== origin) return reply.code(403).send();
    const bearer = /^Bearer ([a-zA-Z0-9_-]{32,1024})$/i.exec(req.headers.authorization ?? "")?.[1];
    if (!bearer) return challenge(reply);
    const identity = await connections.resolve(bearer);
    if (!identity) return challenge(reply);
    if (!Buffer.isBuffer(req.body)) return reply.code(415).send();
    if (
      !(await allowed(redis, "company", identity.agency, 600)) ||
      !(await allowed(redis, "connection", identity.connection, 120))
    )
      return reply.header("retry-after", "60").code(429).send();
    const headers: Record<string, string> = { authorization: "Bearer " + identity.access };
    for (const key of protocolHeaders) {
      const value = req.headers[key];
      if (typeof value === "string") headers[key] = value;
    }
    const name = headers["mcp-name"] ?? "";
    const abort = new AbortController();
    reply.raw.once("close", () => {
      abort.abort();
      console.info(
        JSON.stringify({
          company: identity.agency,
          app: identity.app,
          tool: tools.has(name) ? name : "unknown",
          status: reply.statusCode,
          ms: Date.now() - start,
        }),
      );
    });
    const upstream = await remote(
      new URL("https://" + identity.host + "/api/mcp"),
      AbortSignal.any([abort.signal, AbortSignal.timeout(30000)]),
      { headers, body: req.body },
    );
    if (upstream.status === 401) {
      upstream.body.destroy();
      return challenge(reply);
    }
    if (upstream.retry && /^\d{1,6}$/.test(upstream.retry))
      reply.header("retry-after", upstream.retry);
    const type = upstream.type.split(";")[0]?.toLowerCase();
    if (type !== "application/json" && type !== "text/event-stream") {
      upstream.body.destroy();
      return reply.code(upstream.status === 200 ? 502 : upstream.status).send();
    }
    return reply.code(upstream.status).type(upstream.type).send(upstream.body);
  });
}
