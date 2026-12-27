import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** 32 random bytes, so a plain SHA-256 is enough to store it safely. */
export const newPortalKey = () => randomBytes(32).toString("base64url");

export const hashPortalKey = (key: string) => createHash("sha256").update(key).digest("hex");

export const portalKeyMatches = (key: string, keyHash: string) =>
  timingSafeEqual(Buffer.from(hashPortalKey(key), "hex"), Buffer.from(keyHash, "hex"));
