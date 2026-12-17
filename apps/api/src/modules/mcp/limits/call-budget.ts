import { randomUUID } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { OAuthRedis, oauthKey } from "../../oauth/provider/oauth-redis";
import type { StaffPrincipal } from "../access/principal";

// Redis time and expiring leases let replicas share capacity even after a crash.
// Check every constraint before charging any. Report the longest blocking window.
const acquire = `
local t=redis.call('TIME')
local now=t[1]*1000+math.floor(t[2]/1000)
local wait=0
for i,key in ipairs(KEYS) do
  redis.call('ZREMRANGEBYSCORE',key,'-inf',now)
  if redis.call('ZCARD',key)>=tonumber(ARGV[i+1]) then
    local first=redis.call('ZRANGE',key,0,0,'WITHSCORES')
    wait=math.max(wait,tonumber(first[2])-now)
  end
end
if wait>0 then return math.ceil(wait/1000) end
for i,key in ipairs(KEYS) do
  local ttl=i<=#KEYS/2 and 60000 or tonumber(ARGV[#ARGV])
  redis.call('ZADD',key,now+ttl,ARGV[1])
  redis.call('PEXPIRE',key,math.max(ttl,redis.call('PTTL',key)))
end
return 0`;

@Injectable()
export class CallBudget {
  private readonly logger = new Logger(CallBudget.name);
  constructor(private readonly redis: OAuthRedis) {}

  async take(p: StaffPrincipal, timeoutMs = 6000) {
    const id = randomUUID();
    const keys = [
      oauthKey(p.agencyId, "agency", p.agencyId),
      oauthKey(p.agencyId, "app", p.applicationId),
      oauthKey(p.agencyId, "grant-budget", p.grantId),
      oauthKey(p.agencyId, "staff-budget", p.userId),
    ];
    const leases = keys.map((key) => key + ":active");
    const seconds = await this.redis.client.eval(
      acquire,
      keys.length + leases.length,
      ...keys,
      ...leases,
      id,
      300,
      150,
      30,
      60,
      24,
      12,
      3,
      6,
      Math.max(15_000, timeoutMs + 5000),
    );
    if (typeof seconds !== "number" || seconds < 0) throw new Error("Invalid budget result");
    if (seconds > 0) return { allowed: false as const, retryAfter: seconds };
    return { allowed: true as const, release: () => this.release(leases, id) };
  }

  private async release(leases: string[], id: string) {
    const batch = this.redis.client.multi();
    for (const key of leases) batch.zrem(key, id);
    const results = await batch.exec().catch(() => null);
    if (!results || results.some(([error]) => error))
      this.logger.warn({ event: "mcp_lease_release_failed" });
  }
}
