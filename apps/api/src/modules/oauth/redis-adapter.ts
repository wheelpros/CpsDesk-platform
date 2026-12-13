import type { Db } from "@cpsdesk/db";
import { sessionStillValid } from "./staff.repository";
import type { Redis } from "ioredis";
import type { AdapterFactory, AdapterPayload } from "oidc-provider" with {
  "resolution-mode": "import",
};
import { hashToken } from "../../core/auth/tokens";

export const bindingKey = (agency: string, id: string) =>
  "mcp:" + agency + ":binding:" + hashToken(id);
export async function sharedStorage(
  redis: Redis,
  agencyId: string,
  db: Db,
): Promise<AdapterFactory> {
  const { errors } = await import("oidc-provider");
  const key = (model: string, id: string) => "mcp:" + agencyId + ":" + model + ":" + hashToken(id);
  return (model) => {
    const record = (id: string) => key(model, id);
    async function find(id: string): Promise<AdapterPayload | undefined> {
      const [json, consumed] = await redis.hmget(record(id), "payload", "consumed");
      if (!json) return;
      const payload = JSON.parse(json) as AdapterPayload;
      if (payload.grantId && (await redis.exists(key("revoked", payload.grantId)))) return;
      if (model === "Grant") {
        const session = await redis.get(bindingKey(agencyId, id));
        if (
          !session ||
          !payload.accountId ||
          !(await sessionStillValid(db, agencyId, session, payload.accountId))
        )
          return;
      }
      if (consumed) payload.consumed = Number(consumed);
      return { ...payload, jti: id };
    }
    return {
      find,
      async upsert(id, payload, ttl) {
        if (!ttl || ttl < 1) throw new Error("Expected an expiring test record");
        const batch = redis
          .multi()
          .hset(record(id), "payload", JSON.stringify({ ...payload, jti: undefined }))
          .expire(record(id), ttl);
        if (model === "Session" && payload.uid) batch.set(key("uid", payload.uid), id, "EX", ttl);
        const results = await batch.exec();
        if (!results || results.some(([error]) => error))
          throw new Error("Provider storage unavailable");
      },
      async findByUid(uid) {
        const id = await redis.get(key("uid", uid));
        return id ? find(id) : undefined;
      },
      async findByUserCode() {
        throw new Error("Device flow disabled");
      },
      async consume(id) {
        const ok = await redis.eval(
          `
 if redis.call('exists',KEYS[1]) == 0 then return 0 end
 return redis.call('hsetnx',KEYS[1],'consumed',ARGV[1])
 `,
          1,
          record(id),
          Math.floor(Date.now() / 1000),
        );
        if (ok !== 1) {
          const payload = await find(id);
          if (payload?.grantId) await this.revokeByGrantId(payload.grantId);
          throw new errors.InvalidGrant();
        }
      },
      async destroy(id) {
        await redis.del(record(id));
      },
      async revokeByGrantId(id) {
        const results = await redis
          .multi()
          .set(key("revoked", id), "1", "EX", 2592000)
          .del(key("Grant", id), bindingKey(agencyId, id))
          .exec();
        if (!results || results.some(([error]) => error)) throw new Error("Could not revoke grant");
      },
    };
  };
}
