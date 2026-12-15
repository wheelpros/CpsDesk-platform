import { z } from "zod";
import type { ClientsRepository } from "../registrations/clients.repository";
import { clientAdapter } from "./client-adapter";
import type { GrantBindings } from "./grant-bindings";
import { oauthKey } from "./oauth-redis";
import type { Redis } from "ioredis";
import type { AdapterFactory, AdapterPayload } from "oidc-provider" with {
  "resolution-mode": "import",
};

// Validate the fields used by this adapter. The provider owns the rest of its record.
const recordSchema = z.looseObject({
  grantId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  accountId: z.string().min(1).optional(),
  exp: z.number().int().positive().optional(),
});

const consumeOnce = `
 if redis.call('exists',KEYS[1]) == 0 then return 0 end
 return redis.call('hsetnx',KEYS[1],'consumed',ARGV[1])
`;

export async function sharedStorage(
  redis: Redis,
  agencyId: string,
  bindings: GrantBindings,
  clients: ClientsRepository,
): Promise<AdapterFactory> {
  const { errors } = await import("oidc-provider");
  return (model) =>
    model === "Client"
      ? clientAdapter(agencyId, clients)
      : new ProviderRecords(redis, agencyId, model, bindings, () => new errors.InvalidGrant());
}

class ProviderRecords {
  constructor(
    private redis: Redis,
    private agency: string,
    private model: string,
    private bindings: GrantBindings,
    private invalidGrant: () => Error,
  ) {}
  private key(id: string, kind = this.model) {
    return oauthKey(this.agency, kind, id);
  }
  async find(id: string): Promise<AdapterPayload | undefined> {
    const [json, consumed] = await this.redis.hmget(this.key(id), "payload", "consumed");
    if (!json) return;
    const payload: AdapterPayload = recordSchema.parse(JSON.parse(json));
    if (payload.grantId && (await this.redis.exists(this.key(payload.grantId, "revoked")))) return;
    if (this.model === "Grant" && !(await this.bindings.eligible(this.agency, id, payload))) return;
    if (consumed != null) {
      const timestamp = Number(consumed);
      if (!Number.isSafeInteger(timestamp) || timestamp < 1) throw this.invalidGrant();
      payload.consumed = timestamp;
    }
    return { ...payload, jti: id };
  }
  async upsert(id: string, payload: AdapterPayload, ttl?: number) {
    if (!ttl || !Number.isSafeInteger(ttl) || ttl < 1)
      throw new Error("Expected an expiring provider record");
    const record = this.key(id);
    const batch = this.redis
      .multi()
      .hset(record, "payload", JSON.stringify({ ...payload, jti: undefined }))
      .expire(record, ttl);
    if (this.model === "Session" && payload.uid)
      batch.set(this.key(payload.uid, "uid"), id, "EX", ttl);
    const results = await batch.exec();
    if (!results || results.some(([error]) => error))
      throw new Error("Provider storage unavailable");
  }
  async findByUid(uid: string) {
    const id = await this.redis.get(this.key(uid, "uid"));
    return id ? this.find(id) : undefined;
  }
  async findByUserCode(): Promise<never> {
    throw new Error("Device flow disabled");
  }
  async consume(id: string) {
    const ok = await this.redis.eval(consumeOnce, 1, this.key(id), Math.floor(Date.now() / 1000));
    if (ok === 1) return;
    const payload = await this.find(id);
    if (payload?.grantId) await this.revokeByGrantId(payload.grantId);
    throw this.invalidGrant();
  }
  async destroy(id: string) {
    await this.redis.del(this.key(id));
  }
  async revokeByGrantId(id: string) {
    await this.bindings.revoke(this.agency, id);
  }
}
