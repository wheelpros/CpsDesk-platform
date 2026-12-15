import { Logger } from "@nestjs/common";
import { normalizeIP } from "@fastify/rate-limit";
import type { FastifyInstance, FastifyReply } from "fastify";
import type { Redis } from "ioredis";
import type { AppConfig } from "../../../config";
import { hashToken } from "../../../core/auth/tokens";
import { trafficPolicy, type PilotOperation } from "../../oauth/traffic";
import { providerRoutes } from "../../oauth/policy";

const log = new Logger("McpIngress");

// Stop allocating source keys once the agency budget is full. Every key expires.
const admit = `
local wait=0
for i,key in ipairs(KEYS) do
  if tonumber(redis.call('GET',key) or '0') >= tonumber(ARGV[i]) then
    wait=math.max(wait,1,redis.call('PTTL',key))
  end
end
if wait>0 then return math.ceil(wait/1000) end
for _,key in ipairs(KEYS) do
  if redis.call('INCR',key)==1 then redis.call('EXPIRE',key,60) end
end
return 0`;

export async function retryAfter(
  redis: Redis,
  agency: string,
  operation: PilotOperation,
  ip: string,
) {
  const policy = trafficPolicy[operation];
  const key = "mcp:ingress:" + agency + ":" + operation;
  const source = hashToken(normalizeIP(ip));
  const result = await redis.eval(admit, 2, key, key + ":" + source, policy.agency, policy.source);
  if (typeof result !== "number" || result < 0) throw new Error("Invalid admission result");
  return result;
}

// Reserve capacity for browser requests in each replica's ten-connection pool.
// This is an early admission bound, independent of the distributed tool leases.
export class InFlight {
  private readonly counts = new Map<string, number>();
  private total = 0;

  take(agency: string) {
    const used = this.counts.get(agency) ?? 0;
    if (used >= 6 || this.total >= 8) return;
    this.total++;
    this.counts.set(agency, used + 1);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.total--;
      const remaining = (this.counts.get(agency) ?? 1) - 1;
      if (remaining) this.counts.set(agency, remaining);
      else this.counts.delete(agency);
    };
  }
}

function reject(reply: FastifyReply, status: 429 | 503, seconds: number) {
  return reply.code(status).header("Retry-After", String(seconds)).send();
}

export function registerIngress(server: FastifyInstance, config: AppConfig, redis: Redis) {
  const hosts = new Map(
    (config.MCP_AGENCIES ?? ["demo"]).map((id) => [id + "." + config.BASE_DOMAIN, id]),
  );
  const slots = new InFlight();
  server.addHook("onRoute", (route) => {
    const options = route.config;
    if (!options?.pilotOperation) return;
    // The pilot has its own distributed source and agency limits. It must not
    // charge the portal's shared address budget as well.
    options.rateLimit = false;
    route.bodyLimit = 64 * 1024;
    // Provider callbacks own their raw response after hijacking it.
    route.handlerTimeout = 8500;
    if (route.url === providerRoutes.revocation) options.pilotOperation = "revoke";
    if (route.url === providerRoutes.authorization + "/:uid") options.pilotOperation = "resume";
  });
  server.addHook("onRequest", async (req, reply) => {
    const operation = req.routeOptions.config.pilotOperation;
    if (!operation) return;
    reply.header("Cache-Control", "no-store");
    const agency = hosts.get(req.host.toLowerCase());
    if (!agency)
      return reply.code(404).send({ error: { code: "not_found", message: "Not found" } });
    const release = slots.take(agency);
    if (!release) {
      log.warn({ event: "mcp_overload", operation });
      return reject(reply, 503, 1);
    }
    const start = performance.now();
    const done = () => {
      reply.raw.off("close", done);
      reply.raw.off("finish", done);
      release();
      log.log({
        event: "mcp_request",
        operation,
        status: reply.raw.writableFinished ? reply.raw.statusCode : 499,
        durationMs: Math.round(performance.now() - start),
      });
    };
    reply.raw.once("close", done);
    reply.raw.once("finish", done);
    try {
      const seconds = await retryAfter(redis, agency, operation, req.ip);
      if (reply.raw.destroyed || reply.sent) return reply;
      if (seconds) return reject(reply, 429, seconds);
    } catch {
      log.warn({ event: "mcp_admission_unavailable", operation });
      return reject(reply, 503, 1);
    }
  });
}
