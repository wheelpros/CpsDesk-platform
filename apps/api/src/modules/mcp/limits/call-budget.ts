import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { OAuthRedis, oauthKey } from "../../oauth/provider/oauth-redis";
import type { StaffPrincipal } from "../access/principal";

// Redis time and expiring leases let replicas share capacity even after a crash.
const acquire = `
local t=redis.call('TIME')
local now=t[1]*1000+math.floor(t[2]/1000)
for i,key in ipairs(KEYS) do
  redis.call('ZREMRANGEBYSCORE',key,'-inf',now)
  if redis.call('ZCARD',key)>=tonumber(ARGV[i+1]) then return 0 end
end
for i,key in ipairs(KEYS) do
  local ttl=i<=3 and 60000 or 15000
  redis.call('ZADD',key,now+ttl,ARGV[1])
  redis.call('PEXPIRE',key,ttl)
end
return 1`;

@Injectable()
export class CallBudget {
  constructor(private readonly redis: OAuthRedis) {}
  async take(p: StaffPrincipal) {
    const id = randomUUID();
    const keys = [
      oauthKey(p.agencyId, "agency", p.agencyId),
      oauthKey(p.agencyId, "app", p.applicationId),
      oauthKey(p.agencyId, "grant-budget", p.grantId),
    ];
    const leases = keys.map((key) => key + ":active");
    const ok = await this.redis.client.eval(
      acquire,
      6,
      ...keys,
      ...leases,
      id,
      300,
      150,
      30,
      24,
      12,
      3,
    );
    if (ok !== 1) return;
    return async () => {
      const batch = this.redis.client.multi();
      for (const key of leases) batch.zrem(key, id);
      await batch.exec().catch(() => undefined);
    };
  }
}
