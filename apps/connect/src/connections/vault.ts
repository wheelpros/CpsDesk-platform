import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";
import type { Redis } from "ioredis";
import type { z } from "zod";

export const nonce = () => randomBytes(32).toString("base64url");
export const digest = (value: string) => createHash("sha256").update(value).digest("base64url");

export class Vault {
  private readonly key: Buffer;
  constructor(encoded: string) {
    this.key = Buffer.from(encoded, "base64");
    if (this.key.length !== 32 || this.key.toString("base64") !== encoded)
      throw Error("Invalid gateway encryption key");
  }
  seal(purpose: string, value: unknown) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    cipher.setAAD(Buffer.from(purpose));
    const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
  }
  open<T>(purpose: string, encrypted: string, schema: z.ZodType<T>): T {
    const bytes = Buffer.from(encrypted, "base64url");
    if (bytes.toString("base64url") !== encrypted || bytes.length < 29)
      throw Error("Invalid envelope");
    const cipher = createDecipheriv("aes-256-gcm", this.key, bytes.subarray(0, 12));
    cipher.setAAD(Buffer.from(purpose));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const data = Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]);
    return schema.parse(JSON.parse(data.toString("utf8")));
  }
}

export class Tickets {
  constructor(
    private redis: Redis,
    private vault: Vault,
  ) {}
  async issue(type: string, data: unknown, ttl = 600) {
    const token = nonce();
    const key = "connect:" + type + ":" + digest(token);
    if (!(await this.redis.set(key, this.vault.seal(key, data), "EX", ttl, "NX")))
      throw Error("Cannot create ticket");
    return token;
  }
  async take<T>(type: string, token: string, schema: z.ZodType<T>) {
    if (!/^[\w-]{43}$/.test(token)) return;
    const key = "connect:" + type + ":" + digest(token);
    const value = await this.redis.getdel(key);
    if (value) return this.vault.open(key, value, schema);
  }
}
